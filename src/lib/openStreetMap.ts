/** OpenStreetMap embed + Nominatim geocoding — no Google API keys required. */

export function osmEmbedUrl(lat: number, lng: number): string {
  const delta = 0.012
  const bbox = [lng - delta, lat - delta, lng + delta, lat + delta].join(',')
  const marker = `${lat}%2C${lng}`
  return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${marker}`
}

export async function geocodeAddress(
  address: string,
): Promise<{ lat: number; lng: number } | null> {
  try {
    const params = new URLSearchParams({
      format: 'json',
      q: address,
      limit: '1',
    })
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?${params}`,
      {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'TappedIn/1.0 (event overlay map)',
        },
      },
    )
    if (!res.ok) return null
    const data: { lat?: string; lon?: string }[] = await res.json()
    if (!Array.isArray(data) || data.length === 0) return null
    const lat = parseFloat(data[0].lat ?? '')
    const lng = parseFloat(data[0].lon ?? '')
    if (Number.isNaN(lat) || Number.isNaN(lng)) return null
    return { lat, lng }
  } catch {
    return null
  }
}
