import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bookmark, Calendar, CalendarCheck, CalendarPlus, ChevronLeft, Mail, MapPin, Share2, X } from 'lucide-react'
import api from '../api'
import EventLocationMap from './EventLocationMap'
import { hasMappableAddress, hasValidCoords } from '../lib/staticMapUrl'
import { formatDate, formatTime } from '../services/eventsApi'
import { useGoingTo } from '../context/GoingToContext'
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
  latitude?: number | null
  longitude?: number | null
  description?: string | null
  date?: string
  special_tags?: string[]
  vibe_tags?: string[]
}

type FullEventData = EventOverlayEvent & {
  longDescription?: string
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
  const eventId = fullData.id != null ? String(fullData.id) : undefined
  const going = eventId ? isGoing(eventId) : false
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
      <div className="relative flex max-h-[90vh] w-full max-w-5xl flex-col overflow-y-auto rounded-[40px] bg-white shadow-[0_32px_80px_rgba(0,0,0,0.2)]">
        {/* Back button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Back to previous view"
          className="absolute left-6 top-6 z-10 inline-flex h-10 items-center gap-1.5 rounded-full bg-stone-100 px-4 text-sm font-medium text-stone-700 transition hover:bg-stone-200"
        >
          <ChevronLeft className="h-4 w-4" />
          Back
        </button>

        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close overlay"
          className="absolute right-6 top-6 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-stone-100 text-stone-600 transition hover:bg-stone-200"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex flex-col gap-8 p-10 pt-20 md:flex-row md:items-start md:gap-8">
          {/* ── Left: Description ── */}
          <div className="flex min-w-0 flex-1 flex-col gap-5">
            {/* Title row */}
            <div className="flex items-start justify-between gap-4">
              <h2 className="font-[Geist,Inter,sans-serif] text-[2rem] font-bold leading-tight text-black md:text-[2.5rem]">
                {fullData.name}
              </h2>
              <div className="mt-1 flex shrink-0 items-center gap-2">
                {eventId && (
                  <button
                    type="button"
                    onClick={() => toggle(eventId)}
                    aria-label={going ? 'Remove from calendar' : 'Add to calendar'}
                    aria-pressed={going}
                    className="rounded-full p-1 transition hover:bg-stone-100"
                  >
                    {going ? (
                      <CalendarCheck className="h-9 w-9 stroke-[#f6ad23]" strokeWidth={2.5} />
                    ) : (
                      <CalendarPlus className="h-9 w-9 stroke-[#1E1E1E]" strokeWidth={2.5} />
                    )}
                  </button>
                )}
                <Bookmark className="h-9 w-9 stroke-[#1E1E1E]" strokeWidth={2.5} />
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
                    className="rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-700 capitalize"
                  >
                    {tag}
                  </span>
                ))}
                {fullData.special_tags?.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {/* Time + Location */}
            <div className="flex flex-wrap items-start gap-6">
              {/* Time */}
              <div className="flex items-center gap-2.5">
                <Calendar className="h-10 w-10 shrink-0 stroke-[#1E1E1E]" strokeWidth={2} />
                <div className="flex flex-col gap-1">
                  <span className="text-[1.1rem] font-medium text-black">{fullData.date}</span>
                  <span className="text-[0.95rem] font-medium text-[#4F4F4F]">{fullData.time}</span>
                </div>
              </div>

              {/* Location */}
              <div className="flex items-center gap-2.5">
                <MapPin className="h-10 w-10 shrink-0 stroke-[#1E1E1E]" strokeWidth={2} />
                <div className="flex flex-col gap-1">
                  <span className="text-[1.1rem] font-medium text-black">{street}</span>
                  <span className="text-[0.95rem] font-medium text-[#4F4F4F]">{cityState}</span>
                </div>
              </div>
            </div>

            {/* About Event */}
            {description && (
              <div className="flex flex-col gap-2">
                <p className="text-[1.1rem] font-bold text-[#707070]">About Event</p>
                <p className="text-[1rem] font-medium leading-7 text-black">{description}</p>
              </div>
            )}

            {/* Organized By */}
            <div className="flex flex-col gap-2">
              <p className="text-[1.1rem] font-bold text-[#707070]">Organized By</p>
              <div className="flex items-center justify-between">
                <span className="text-[1.1rem] font-medium text-black">TappedIn Team</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Instagram"
                    className="rounded-full p-1 transition hover:bg-stone-100"
                  >
                    <Share2 className="h-9 w-9 stroke-[#1E1E1E]" strokeWidth={2} />
                  </button>
                  <button
                    type="button"
                    aria-label="Email"
                    className="rounded-full p-1 transition hover:bg-stone-100"
                  >
                    <Mail className="h-9 w-9 stroke-[#1E1E1E]" strokeWidth={2} />
                  </button>
                </div>
              </div>
            </div>

            {/* Recommended Events placeholder */}
            <div className="mt-2">
              <p className="text-xl font-medium text-black">Recommended Events:</p>
            </div>
          </div>

          {/* ── Right: Images + Ticket ── */}
          <div className="flex w-full flex-col gap-5 md:w-[340px] md:shrink-0">
            {/* Main image */}
            <div className="relative aspect-[4/3] overflow-hidden rounded-[14px] bg-stone-200">
              {fullData.imageUrl && (
                <img
                  src={fullData.imageUrl}
                  alt={fullData.name}
                  className="h-full w-full object-cover"
                />
              )}
              {/* Carousel arrow */}
              <div className="absolute right-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-white/80">
                <svg width="9" height="14" viewBox="0 0 9 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path fillRule="evenodd" clipRule="evenodd" d="M0.324 13.683C-0.108 13.251-0.108 12.551 0.324 12.119L5.44 7.003 0.324 1.888C-0.108 1.456-0.108 0.756 0.324 0.324 0.756-0.108 1.456-0.108 1.888 0.324L7.785 6.221C8.217 6.653 8.217 7.353 7.785 7.785L1.888 13.683C1.456 14.115 0.756 14.115 0.324 13.683Z" fill="black" />
                </svg>
              </div>
              {/* Dots */}
              <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1">
                <span className="h-1 w-1 rounded-full bg-[rgba(60,60,67,0.60)]" />
                <span className="h-1 w-1 rounded-full bg-[rgba(60,60,67,0.18)]" />
              </div>
            </div>

            <EventLocationMap
              key={String(fullData.id ?? fullData.address)}
              address={fullData.address}
              coords={mapCoords}
            />

            {/* Price + CTA */}
            <div className="flex items-center justify-between">
              <div className="flex flex-col gap-1">
                <span className="text-[1.1rem] font-medium text-black">Price</span>
                <span className="text-[0.95rem] font-medium text-black">From 10.50$</span>
              </div>
              <button
                type="button"
                className="rounded-full bg-[#868686] px-7 py-3 text-[1rem] font-bold text-white transition hover:bg-[#666]"
              >
                GET TICKETS
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
