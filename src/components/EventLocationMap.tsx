import { useState } from 'react'
import { MapPin } from 'lucide-react'
import {
  buildGoogleStaticMapUrl,
  externalMapUrl,
  hasMappableAddress,
  resolveMapTarget,
} from '../lib/staticMapUrl'

type EventLocationMapProps = {
  address: string
  coords?: { lat: number; lng: number }
}

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? ''

export default function EventLocationMap({ address, coords }: EventLocationMapProps) {
  const target = resolveMapTarget(address, coords)
  const mapUrl = target ? buildGoogleStaticMapUrl(target, GOOGLE_MAPS_API_KEY) : null
  const [failed, setFailed] = useState(false)

  // No mappable location, no API key, or the tile failed to load → show a fallback.
  if (!target || !mapUrl || failed) {
    return (
      <div className="relative flex aspect-[4/3] flex-col items-center justify-center gap-2 overflow-hidden rounded-[14px] bg-stone-200 px-4 text-center">
        <MapPin className="h-10 w-10 stroke-stone-400" strokeWidth={1.5} />
        <p className="text-sm font-medium text-stone-500">
          {target ? 'Map unavailable' : 'Location not available'}
        </p>
        {target && hasMappableAddress(address) && (
          <p className="line-clamp-2 text-xs text-stone-400">{address}</p>
        )}
        {target && <ExpandLink href={externalMapUrl(target)} />}
      </div>
    )
  }

  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-[14px] bg-stone-200">
      <img
        src={mapUrl}
        alt={`Map of ${address}`}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
      />
      <ExpandLink href={externalMapUrl(target)} />
    </div>
  )
}

function ExpandLink({ href }: { href: string }) {
  return (
    <a
      href={href}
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
