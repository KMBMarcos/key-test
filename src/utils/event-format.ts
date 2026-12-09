const LOCATION_LABELS = ['STANDARD', 'LEFT', 'RIGHT', 'NUMPAD'] as const

export function formatLocation(location: number): string {
  return LOCATION_LABELS[location] ?? String(location)
}

export function formatEventKey(key: string): string {
  return key.trim() === '' ? JSON.stringify(key) : key
}

// Seconds on the performance timeline (since page load).
export function formatEventTime(timestamp: number): string {
  return (timestamp / 1000).toFixed(3)
}
