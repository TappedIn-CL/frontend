const GENERIC_ADDRESSES = new Set([
  'los angeles, ca',
  'los angeles',
])

export function hasValidCoords(
  lat: number | null | undefined,
  lng: number | null | undefined,
): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    !(lat === 0 && lng === 0)
  )
}

export function hasMappableAddress(address: string | null | undefined): boolean {
  const trimmed = address?.trim()
  if (!trimmed) return false
  return !GENERIC_ADDRESSES.has(trimmed.toLowerCase())
}

export type MapTarget =
  | { kind: 'coords'; lat: number; lng: number }
  | { kind: 'address'; address: string }

export function resolveMapTarget(
  address: string,
  coords?: { lat: number; lng: number } | null,
): MapTarget | null {
  if (coords && hasValidCoords(coords.lat, coords.lng)) {
    return { kind: 'coords', lat: coords.lat, lng: coords.lng }
  }
  if (hasMappableAddress(address)) {
    return { kind: 'address', address: address.trim() }
  }
  return null
}

export function externalMapUrl(
  target: MapTarget,
  center?: { lat: number; lng: number } | null,
): string {
  if (center) {
    return `https://www.openstreetmap.org/?mlat=${center.lat}&mlon=${center.lng}#map=15/${center.lat}/${center.lng}`
  }
  const query =
    target.kind === 'coords'
      ? `${target.lat},${target.lng}`
      : target.address
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
}
