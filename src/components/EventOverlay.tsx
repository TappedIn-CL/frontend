import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Calendar, CalendarCheck, CalendarPlus, ChevronLeft, Heart, Mail, MapPin, Share2, X } from 'lucide-react'
import api from '../api'
import EventLocationMap from './EventLocationMap'
import { hasMappableAddress, hasValidCoords } from '../lib/staticMapUrl'
import { formatDate, formatPrice, formatTime } from '../services/eventsApi'
import { useGoingTo } from '../context/GoingToContext'
import { useFavorites } from '../context/FavoritesContext'
import { getGoogleCalendarAuthUrl } from '../services/userApi'

type FriendUser = { id: string; username: string | null; avatar_url: string | null }

export type EventOverlayEvent = {
  id?: string | number
  name: string
  time: string
  date: string
  address: string
  imageUrl?: string
  description?: string
  vibe_tags?: string[]
  special_tags?: string[]
  friendsGoing?: FriendUser[]
  /** Real lat/lng only — omit pseudo coords from rail cards */
  mapCoords?: { lat: number; lng: number }
}

type EventApiResponse = {
  title?: string
  location?: string | null
  cost: number
  latitude?: number | null
  longitude?: number | null
  description?: string | null
  date?: string
  special_tags?: string[]
  vibe_tags?: string[]
}

type FullEventData = EventOverlayEvent & {
  longDescription?: string
  cost?: number
}

type EventOverlayProps = {
  event: EventOverlayEvent
  onClose: () => void
}

function splitAddress(address: string): [string, string] {
  const idx = address.indexOf(',')
  if (idx === -1) return [address, '']
  return [address.slice(0, idx), address.slice(idx + 1).trim()]
}

function toDateKey(d: string) {
  const [m, day, y] = d.split('/')
  return `${y}-${m.padStart(2, '0')}-${day.padStart(2, '0')}`
}

export default function EventOverlay({ event, onClose }: EventOverlayProps) {
  const [fullData, setFullData] = useState<FullEventData>(event)
  const [mapCoords, setMapCoords] = useState<{ lat: number; lng: number } | undefined>(
    event.mapCoords,
  )
  const navigate = useNavigate()

  useEffect(() => {
    setFullData(event)
    setMapCoords(event.mapCoords)
    if (!event.id) return
    api
      .get<EventApiResponse>(`/events/${event.id}`)
      .then(({ data }) => {
        if (!data || typeof data !== 'object') return

        setFullData((prev) => {
          const apiLocation = data.location?.trim()
          const nextAddress =
            apiLocation && hasMappableAddress(apiLocation)
              ? apiLocation
              : hasMappableAddress(prev.address)
                ? prev.address
                : apiLocation || prev.address

          const next: FullEventData = {
            ...prev,
            name: data.title ?? prev.name,
            address: nextAddress,
            description: data.description ?? prev.description,
            cost: data.cost,
          }

          if (data.date?.includes('T')) {
            next.time = formatTime(data.date)
            next.date = formatDate(data.date)
          }

          if (data.vibe_tags) next.vibe_tags = data.vibe_tags
          if (data.special_tags) next.special_tags = data.special_tags

          return next
        })

        if (hasValidCoords(data.latitude, data.longitude)) {
          setMapCoords({ lat: data.latitude!, lng: data.longitude! })
        }
      })
      .catch(() => {
        // backend not ready — fall through to props data
      })
  }, [event.id])

  const [street, cityState] = splitAddress(fullData.address)
  const description = fullData.longDescription ?? fullData.description

  const { isGoing, toggle, syncErrors } = useGoingTo()
  const { isFavorite, toggle: toggleFavorite } = useFavorites()
  const eventId = fullData.id != null ? String(fullData.id) : undefined
  const going = eventId ? isGoing(eventId) : false
  const liked = eventId ? isFavorite(eventId) : false
  const syncError = eventId ? syncErrors[eventId] : undefined
  const syncErrorMessage =
    syncError === 'needs_reconnect'
      ? 'Added to TappedIn, but reconnect Google Calendar to sync it.'
      : syncError === 'missing_time'
        ? "Added to TappedIn — this event has no start time, so it wasn't added to your calendar."
        : syncError
          ? "Added to TappedIn, but we couldn't sync it to Google Calendar."
          : undefined

  // Transient success banner. We watch `going` transitioning from false → true
  // for the current event; if no syncError is set within the same render pass,
  // show "Added to your calendar" for 3 seconds. Comparing against a ref avoids
  // firing on the initial mount when going may already be true from prior state.
  const [recentlyAdded, setRecentlyAdded] = useState(false)
  const prevGoingRef = useRef<boolean>(going)
  useEffect(() => {
    if (going && !prevGoingRef.current && !syncError) {
      setRecentlyAdded(true)
      const timer = setTimeout(() => setRecentlyAdded(false), 3000)
      prevGoingRef.current = going
      return () => clearTimeout(timer)
    }
    prevGoingRef.current = going
  }, [going, syncError])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="relative flex max-h-[90vh] w-full max-w-5xl flex-col overflow-y-auto rounded-[28px] bg-[#fefcf9] shadow-[0_48px_120px_rgba(0,0,0,0.28),0_0_0_1px_rgba(0,0,0,0.05)]">
        {/* Back button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Back to previous view"
          className="absolute left-6 top-6 z-10 inline-flex h-9 items-center gap-1 rounded-full border border-black/7 bg-white/80 px-3.5 text-[13px] font-semibold text-stone-700 shadow-sm backdrop-blur-md transition hover:bg-white hover:shadow-md"
        >
          <ChevronLeft className="h-4 w-4" />
          Back
        </button>

        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close overlay"
          className="absolute right-6 top-6 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-black/7 bg-white/80 text-stone-500 shadow-sm backdrop-blur-md transition hover:bg-white hover:text-stone-800 hover:shadow-md"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex flex-col gap-8 p-10 pt-20 md:flex-row md:items-start md:gap-8">
          {/* ── Left: Description ── */}
          <div className="flex min-w-0 flex-1 flex-col gap-5">
            {/* Title row */}
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-[1.85rem] font-bold leading-tight tracking-tight text-black md:text-[2.25rem]">
                {fullData.name}
              </h2>
              <div className="mt-1 flex shrink-0 items-center gap-2">
                {eventId && (
                  <button
                    type="button"
                    onClick={() => toggle(eventId)}
                    aria-label={going ? 'Remove from calendar' : 'Add to calendar'}
                    aria-pressed={going}
                    className={`flex h-10 w-10 items-center justify-center rounded-full border shadow-sm transition hover:shadow-md active:scale-95 ${going ? 'border-amber-300 bg-amber-50' : 'border-black/7 bg-white hover:bg-stone-50'}`}
                  >
                    {going ? (
                      <CalendarCheck className="h-5 w-5 stroke-[#f6ad23]" strokeWidth={2.5} />
                    ) : (
                      <CalendarPlus className="h-5 w-5 stroke-[#1E1E1E]" strokeWidth={2.5} />
                    )}
                  </button>
                )}
                {eventId && (
                  <button
                    type="button"
                    onClick={() => toggleFavorite(eventId)}
                    aria-label={liked ? 'Remove from saved' : 'Save event'}
                    aria-pressed={liked}
                    className={`flex h-10 w-10 items-center justify-center rounded-full border shadow-sm transition hover:shadow-md active:scale-95 ${liked ? 'border-red-200 bg-red-50' : 'border-black/7 bg-white hover:bg-stone-50'}`}
                  >
                    <Heart
                      className={`h-5 w-5 ${liked ? 'text-[#ff5656]' : 'stroke-[#1E1E1E]'}`}
                      strokeWidth={2.5}
                      fill={liked ? 'currentColor' : 'none'}
                    />
                  </button>
                )}
              </div>
            </div>

            {/* Calendar sync success — transient green message that auto-
                dismisses after 3s. Suppressed if there's any syncError so we
                don't show conflicting signals. */}
            {recentlyAdded && !syncErrorMessage && (
              <p className="-mt-2 text-sm font-medium text-green-600">
                ✓ Added to your calendar
              </p>
            )}

            {/* Calendar sync notice. needs_reconnect is the only reason we can
                actually fix from here — clicking the link kicks off the same
                OAuth flow the Settings page button uses. */}
            {syncErrorMessage && (
              <p className="-mt-2 text-sm font-medium text-amber-600">
                {syncError === 'needs_reconnect' ? (
                  <>
                    Added to TappedIn, but{' '}
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const url = await getGoogleCalendarAuthUrl()
                          window.location.href = url
                        } catch {
                          /* leave the warning; user can retry from Settings */
                        }
                      }}
                      className="cursor-pointer underline underline-offset-2 hover:text-amber-700"
                    >
                      reconnect Google Calendar
                    </button>{' '}
                    to sync it.
                  </>
                ) : (
                  syncErrorMessage
                )}
              </p>
            )}

            {/* Friends going */}
            {(fullData.friendsGoing?.length ?? 0) > 0 && (() => {
              const friends = fullData.friendsGoing!
              const visible = friends.slice(0, 4)
              const count = friends.length
              return (
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center">
                    {visible.map((f, i) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => navigate(`/friend/${f.id}/calendar`, { state: { dateKey: toDateKey(fullData.date) } })}
                        className="h-7 w-7 rounded-full border-2 border-white overflow-hidden bg-stone-200 shrink-0 cursor-pointer"
                        style={{ marginLeft: i === 0 ? 0 : -8 }}
                      >
                        <img
                          src={f.avatar_url ?? `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(f.username ?? f.id)}`}
                          alt={f.username ?? ''}
                          className="h-full w-full object-cover"
                        />
                      </button>
                    ))}
                    {count > 4 && (
                      <div className="h-7 w-7 rounded-full border-2 border-white bg-stone-200 shrink-0 flex items-center justify-center -ml-2">
                        <span className="text-[9px] font-bold text-stone-600">+{count - 4}</span>
                      </div>
                    )}
                  </div>
                  <span className="text-[0.95rem] font-medium text-stone-600">
                    {count === 1 ? '1 friend going' : `${count} friends going`}
                  </span>
                </div>
              )
            })()}

            {/* Vibe + Special tags */}
            {((fullData.vibe_tags?.length ?? 0) > 0 || (fullData.special_tags?.length ?? 0) > 0) && (
              <div className="flex flex-wrap gap-2">
                {fullData.vibe_tags?.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-violet-600"
                  >
                    {tag}
                  </span>
                ))}
                {fullData.special_tags?.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-amber-700"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {/* Time + Location */}
            <div className="flex flex-wrap items-start gap-3">
              {/* Time */}
              <div className="flex items-center gap-3 rounded-2xl border border-black/6 bg-white px-4 py-3 shadow-sm">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-stone-100">
                  <Calendar className="h-4.5 w-4.5 stroke-[#1E1E1E]" strokeWidth={2} />
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-[0.9rem] font-semibold leading-tight text-black">{fullData.date}</span>
                  <span className="text-[0.8rem] font-medium leading-tight text-stone-500">{fullData.time}</span>
                </div>
              </div>

              {/* Location */}
              <div className="flex items-center gap-3 rounded-2xl border border-black/6 bg-white px-4 py-3 shadow-sm">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-stone-100">
                  <MapPin className="h-4.5 w-4.5 stroke-[#1E1E1E]" strokeWidth={2} />
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-[0.9rem] font-semibold leading-tight text-black">{street}</span>
                  <span className="text-[0.8rem] font-medium leading-tight text-stone-500">{cityState}</span>
                </div>
              </div>
            </div>

            {/* About Event */}
            {description && (
              <div className="flex flex-col gap-3 rounded-2xl border border-black/6 bg-white p-5 shadow-sm">
                <p className="text-[0.7rem] font-bold uppercase tracking-widest text-stone-400">About this event</p>
                <p className="text-[0.95rem] font-normal leading-[1.75] text-stone-700">{description}</p>
              </div>
            )}

            {/* Organized By */}
            <div className="flex items-center justify-between rounded-2xl border border-black/6 bg-white px-5 py-4 shadow-sm">
              <div className="flex flex-col gap-0.5">
                <p className="text-[0.7rem] font-bold uppercase tracking-widest text-stone-400">Organized by</p>
                <span className="text-[0.95rem] font-semibold text-black">TappedIn Team</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Share"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-black/6 bg-stone-50 text-stone-600 shadow-sm transition hover:bg-stone-100"
                >
                  <Share2 className="h-4 w-4" strokeWidth={2} />
                </button>
                <button
                  type="button"
                  aria-label="Email"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-black/6 bg-stone-50 text-stone-600 shadow-sm transition hover:bg-stone-100"
                >
                  <Mail className="h-4 w-4" strokeWidth={2} />
                </button>
              </div>
            </div>
          </div>

          {/* ── Right: Images + Ticket ── */}
          <div className="flex w-full flex-col gap-4 md:w-85 md:shrink-0">
            {/* Main image — gradient overlay is a flagged wrapper div */}
            <div className="relative aspect-4/3 overflow-hidden rounded-2xl bg-stone-200 shadow-[0_4px_24px_rgba(0,0,0,0.12)]">
              {fullData.imageUrl && (
                <img
                  src={fullData.imageUrl}
                  alt={fullData.name}
                  className="h-full w-full object-cover"
                />
              )}
              {/* gradient overlay: adds cinematic depth to the event image */}
              <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/40 via-transparent to-transparent" />
            </div>

            <EventLocationMap
              key={String(fullData.id ?? fullData.address)}
              address={fullData.address}
              coords={mapCoords}
            />

            {/* Price + CTA */}
            <div className="flex flex-col gap-3 rounded-2xl border border-black/6 bg-white p-4 shadow-sm">
              <div className="flex items-baseline justify-between">
                <span className="text-[0.7rem] font-bold uppercase tracking-widest text-stone-400">Price</span>
                <span className="text-[1.25rem] font-bold tracking-tight text-black">
                  {fullData.cost === undefined ? '—' : formatPrice(fullData.cost)}
                </span>
              </div>
              <button
                type="button"
                className="w-full rounded-xl bg-black py-3.5 text-[0.9rem] font-bold tracking-wide text-white shadow-[0_4px_16px_rgba(0,0,0,0.2)] transition hover:bg-stone-800 hover:shadow-[0_8px_24px_rgba(0,0,0,0.28)] active:scale-[0.98]"
              >
                Get Tickets
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
