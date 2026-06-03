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

/** Query string for a target — `lat,lng` when we have coords, else the address. */
function targetQuery(target: MapTarget): string {
  return target.kind === 'coords' ? `${target.lat},${target.lng}` : target.address
}

/**
 * Google Maps Static API image URL for a target. Returns null when no API key
 * is configured so the caller can render a fallback. Google geocodes the
 * address itself, so no client-side geocoding is needed.
 */
export function buildGoogleStaticMapUrl(
  target: MapTarget,
  apiKey: string,
): string | null {
  if (!apiKey) return null
  const center = encodeURIComponent(targetQuery(target))
  return (
    'https://maps.googleapis.com/maps/api/staticmap' +
    `?center=${center}&zoom=15&size=600x450&scale=2&maptype=roadmap` +
    `&markers=${encodeURIComponent('color:red|')}${center}&key=${apiKey}`
  )
}

/** Link target for the "open in maps" expand button. */
export function externalMapUrl(target: MapTarget): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(targetQuery(target))}`
}
