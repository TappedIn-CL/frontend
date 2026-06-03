import { useEffect, useState } from 'react'
import { MapPin } from 'lucide-react'
import { geocodeAddress, osmEmbedUrl } from '../lib/openStreetMap'
import {
  externalMapUrl,
  hasMappableAddress,
  resolveMapTarget,
  type MapTarget,
} from '../lib/staticMapUrl'

type EventLocationMapProps = {
  address: string
  coords?: { lat: number; lng: number }
}

type MapCenter = { lat: number; lng: number }

export default function EventLocationMap({ address, coords }: EventLocationMapProps) {
  const target = resolveMapTarget(address, coords)
  const [center, setCenter] = useState<MapCenter | null>(null)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)

  const targetKey = target
    ? target.kind === 'coords'
      ? `coords:${target.lat},${target.lng}`
      : `addr:${target.address}`
    : 'none'

  useEffect(() => {
    if (!target) {
      setCenter(null)
      setLoading(false)
      setFailed(false)
      return
    }

    if (target.kind === 'coords') {
      setCenter({ lat: target.lat, lng: target.lng })
      setLoading(false)
      setFailed(false)
      return
    }

    let cancelled = false
    setLoading(true)
    setFailed(false)
    setCenter(null)

    geocodeAddress(target.address).then((result) => {
      if (cancelled) return
      setLoading(false)
      if (result) {
        setCenter(result)
      } else {
        setFailed(true)
      }
    })

    return () => {
      cancelled = true
    }
  }, [targetKey])

  if (!target) {
    return (
      <div className="relative flex aspect-[4/3] flex-col items-center justify-center gap-2 overflow-hidden rounded-[14px] bg-stone-200 px-4 text-center">
        <MapPin className="h-10 w-10 stroke-stone-400" strokeWidth={1.5} />
        <p className="text-sm font-medium text-stone-500">Location not available</p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="relative flex aspect-[4/3] flex-col items-center justify-center gap-2 overflow-hidden rounded-[14px] bg-stone-200">
        <MapPin className="h-8 w-8 animate-pulse stroke-stone-400" strokeWidth={1.5} />
        <p className="text-sm font-medium text-stone-500">Loading map…</p>
      </div>
    )
  }

  if (failed || !center) {
    return (
      <div className="relative aspect-[4/3] overflow-hidden rounded-[14px] bg-stone-200">
        <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center">
          <MapPin className="h-10 w-10 stroke-stone-400" strokeWidth={1.5} />
          <p className="text-sm font-medium text-stone-500">Map unavailable</p>
          {hasMappableAddress(address) && (
            <p className="line-clamp-2 text-xs text-stone-400">{address}</p>
          )}
        </div>
        <ExpandLink target={target} center={center} />
      </div>
    )
  }

  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-[14px] bg-stone-200">
      <iframe
        title="Event location map"
        src={osmEmbedUrl(center.lat, center.lng)}
        className="pointer-events-none h-full w-full border-0"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
      <ExpandLink target={target} center={center} />
      <p className="pointer-events-none absolute bottom-1 right-2 text-[9px] text-stone-500/80">
        © OpenStreetMap
      </p>
    </div>
  )
}

function ExpandLink({
  target,
  center,
}: {
  target: MapTarget
  center: MapCenter | null
}) {
  return (
    <a
      href={externalMapUrl(target, center)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Open map in new tab"
      className="absolute right-3 top-3 z-10 rounded-full bg-white/80 p-1 transition hover:bg-white"
    >
      <svg width="21" height="21" viewBox="0 0 21 21" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M13.125 2.625H18.375M18.375 2.625V7.875M18.375 2.625L12.25 8.75M7.875 18.375H2.625M2.625 18.375V13.125M2.625 18.375L8.75 12.25"
          stroke="#1E1E1E"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </a>
  )
}
