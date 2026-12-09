import {
  Activity,
  Circle,
  CircleAlert,
  CircleDot,
  LoaderCircle,
} from 'lucide-react'
import type { HidDeviceStatus } from '../../types/device.types'
import '../../styles/dashboard.css'

interface DeviceStatusProps {
  status: HidDeviceStatus
}

const ICON_PROPS = { size: 16, strokeWidth: 1.5, 'aria-hidden': true } as const

// status 'error' only occurs while closed, so it always means the open failed.
export default function DeviceStatus({ status }: DeviceStatusProps) {
  let icon = <Circle {...ICON_PROPS} />
  let text = 'Autorizado · cerrado'
  if (status === 'opening' || status === 'closing') {
    icon = <LoaderCircle {...ICON_PROPS} />
    text = status === 'opening' ? 'Abriendo…' : 'Cerrando…'
  } else if (status === 'open') {
    icon = <CircleDot {...ICON_PROPS} />
    text = 'Abierto · sin reportes'
  } else if (status === 'receiving') {
    icon = <Activity {...ICON_PROPS} />
    text = 'Abierto · recibe reportes (no se usan como teclas)'
  } else if (status === 'error') {
    icon = <CircleAlert {...ICON_PROPS} />
    text = 'Autorizado · no se pudo abrir'
  }
  return (
    <span className="device-status" data-status={status}>
      {icon}
      {text}
    </span>
  )
}
