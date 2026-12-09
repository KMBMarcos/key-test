import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react'
import {
  classifyHidError,
  closeDevice,
  describeDevice,
  getAuthorizedDevices,
  getHid,
  getHidSupport,
  openDevice,
  requestDevices,
  subscribeToHidConnections,
  subscribeToInputReports,
} from '../services/hid.service'
import type {
  HidDeviceEntry,
  HidDeviceLike,
  HidNotice,
  HidReportStats,
  HidSupport,
} from '../types/device.types'
import {
  accumulateReport,
  createHidState,
  hidReducer,
} from '../utils/hid-session'

export interface UseHidResult {
  support: HidSupport
  devices: readonly HidDeviceEntry[]
  requesting: boolean
  notice: HidNotice | null
  request(): void
  open(id: string): void
  close(id: string): void
}

const FLUSH_MS = 200

// Use once at app level. WebHID is an inspector only: nothing here feeds the keyboard session.
export function useHID(): UseHidResult {
  const support = useMemo(() => getHidSupport(), [])
  const [state, dispatch] = useReducer(hidReducer, undefined, createHidState)

  const idsRef = useRef(new WeakMap<HidDeviceLike, string>())
  const counterRef = useRef(0)
  const devicesRef = useRef(new Map<string, HidDeviceLike>())
  const subsRef = useRef(new Map<string, () => void>())
  const pendingStatsRef = useRef(new Map<string, HidReportStats>())
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  )
  const aliveRef = useRef(false)
  const genRef = useRef(0)
  const requestingRef = useRef(false)
  useEffect(() => {
    requestingRef.current = state.requesting
  }, [state.requesting])

  const describe = useCallback((d: HidDeviceLike) => {
    let id = idsRef.current.get(d)
    if (!id) {
      id = `hid-${++counterRef.current}`
      idsRef.current.set(d, id)
    }
    devicesRef.current.set(id, d)
    return describeDevice(d, id)
  }, [])

  const totalsRef = useRef(new Map<string, { stats: HidReportStats | null }>())

  const unsubscribe = useCallback((id: string) => {
    subsRef.current.get(id)?.()
    subsRef.current.delete(id)
    pendingStatsRef.current.delete(id)
  }, [])

  const closeAll = useCallback(() => {
    genRef.current++ // invalidates in-flight open()/close() (pagehide, unmount)
    for (const [id, off] of subsRef.current) {
      off()
      const d = devicesRef.current.get(id)
      if (d) closeDevice(d).catch(() => {})
    }
    subsRef.current.clear()
    pendingStatsRef.current.clear()
    clearTimeout(flushTimerRef.current)
    flushTimerRef.current = undefined
    dispatch({ type: 'detached' })
  }, [])

  useEffect(() => {
    const hid = getHid()
    if (!hid) return
    aliveRef.current = true // re-armed on every effect run (StrictMode remount)
    let cancelled = false

    const offConn = subscribeToHidConnections(hid, {
      onConnect: (d) =>
        dispatch({ type: 'enumerated', devices: [describe(d)] }),
      onDisconnect: (d) => {
        const id = idsRef.current.get(d)
        if (!id) return
        unsubscribe(id)
        devicesRef.current.delete(id)
        dispatch({ type: 'disconnected', id })
      },
    })

    getAuthorizedDevices(hid).then(
      (list) => {
        if (!cancelled) {
          dispatch({ type: 'enumerated', devices: list.map(describe) })
        }
      },
      (e) => {
        if (!cancelled) dispatch({ type: 'failed', error: classifyHidError(e) })
      },
    )

    window.addEventListener('pagehide', closeAll)
    return () => {
      cancelled = true
      aliveRef.current = false
      offConn()
      window.removeEventListener('pagehide', closeAll)
      closeAll()
    }
  }, [describe, unsubscribe, closeAll])

  const request = useCallback(() => {
    const hid = getHid()
    if (!hid || requestingRef.current) return
    dispatch({ type: 'requestStarted' })
    // requestDevice needs transient user activation: call it in the same tick
    // as the click, with nothing awaited before it.
    requestDevices(hid).then(
      (list) =>
        dispatch({ type: 'requestFinished', devices: list.map(describe) }),
      (e) => dispatch({ type: 'failed', error: classifyHidError(e) }),
    )
  }, [describe])

  const flush = useCallback(() => {
    flushTimerRef.current = undefined
    const batch = [...pendingStatsRef.current]
    pendingStatsRef.current.clear()
    for (const [id, stats] of batch) dispatch({ type: 'reports', id, stats })
  }, [])

  const listen = useCallback(
    (id: string, d: HidDeviceLike) => {
      const totals = totalsRef.current.get(id) ?? { stats: null }
      totalsRef.current.set(id, totals)
      subsRef.current.set(
        id,
        subscribeToInputReports(d, (e) => {
          totals.stats = accumulateReport(totals.stats, e)
          pendingStatsRef.current.set(id, totals.stats)
          flushTimerRef.current ??= setTimeout(flush, FLUSH_MS)
        }),
      )
    },
    [flush],
  )

  const open = useCallback(
    (id: string) => {
      const d = devicesRef.current.get(id)
      if (!d) return
      const gen = genRef.current
      dispatch({ type: 'pending', id, op: 'open' })
      unsubscribe(id)
      totalsRef.current.set(id, { stats: null })
      listen(id, d)
      openDevice(d).then(
        () => {
          if (genRef.current !== gen || devicesRef.current.get(id) !== d) {
            unsubscribe(id)
            closeDevice(d).catch(() => {})
            return
          }
          dispatch({ type: 'opened', id })
        },
        (e) => {
          unsubscribe(id)
          dispatch({ type: 'failed', error: classifyHidError(e), id })
        },
      )
    },
    [listen, unsubscribe],
  )

  const close = useCallback(
    (id: string) => {
      const d = devicesRef.current.get(id)
      if (!d) return
      const gen = genRef.current
      dispatch({ type: 'pending', id, op: 'close' })
      unsubscribe(id)
      closeDevice(d).then(
        () => dispatch({ type: 'closed', id }),
        (e) => {
          // Still physically open: make the inspector live again, keep counters.
          if (genRef.current === gen && devicesRef.current.get(id) === d)
            listen(id, d)
          dispatch({
            type: 'failed',
            error: classifyHidError(e),
            id,
            op: 'close',
          })
        },
      )
    },
    [listen, unsubscribe],
  )

  return {
    support,
    devices: state.devices,
    requesting: state.requesting,
    notice: state.notice,
    request,
    open,
    close,
  }
}
