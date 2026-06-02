import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react'
import EventOverlay, { type EventOverlayEvent } from '../components/EventOverlay'
import { colors, textStyles } from '../styles/tokens'
import { fetchFriendGoingTo, fetchUserProfile } from '../services/friendsApi'
import { applyRailImages } from '../lib/categoryEventImages'
import { fetchEventsByIds, type DbEvent } from '../services/eventsApi'

const DOW_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function buildCalendarDays(year: number, month: number): { date: Date; isCurrentMonth: boolean }[] {
  const first = new Date(year, month, 1)
  const startOffset = (first.getDay() + 6) % 7
  const days: { date: Date; isCurrentMonth: boolean }[] = []
  for (let i = startOffset - 1; i >= 0; i--) {
    days.push({ date: new Date(year, month, -i), isCurrentMonth: false })
  }
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  for (let d = 1; d <= daysInMonth; d++) {
    days.push({ date: new Date(year, month, d), isCurrentMonth: true })
  }
  const trailing = 42 - days.length
  for (let d = 1; d <= trailing; d++) {
    days.push({ date: new Date(year, month + 1, d), isCurrentMonth: false })
  }
  return days
}

function toDateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function FriendCalendar() {
  const { userId } = useParams<{ userId: string }>()
  const navigate = useNavigate()

  const [friendProfile, setFriendProfile] = useState<{
    username: string | null; avatar_url: string | null; is_friend: boolean
  } | null>(null)
  const [goingToEvents, setGoingToEvents] = useState<DbEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [selectedEvent, setSelectedEvent] = useState<EventOverlayEvent | null>(null)
  const [pickerDay, setPickerDay] = useState<string | null>(null)

  const today = new Date()
  const [viewYear, setViewYear] = useState(today.getFullYear())
  const [viewMonth, setViewMonth] = useState(today.getMonth())

  const load = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    setError('')
    try {
      const [profile, ids] = await Promise.all([
        fetchUserProfile(userId),
        fetchFriendGoingTo(userId),
      ])
      setFriendProfile(profile)
      if (ids.length > 0) {
        const events = await fetchEventsByIds(ids)
        setGoingToEvents(applyRailImages(events))
      } else {
        setGoingToEvents([])
      }
    } catch {
      setError('Could not load this calendar. You may not be friends with this user.')
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => { void load() }, [load])

  const prevMonth = () => {
    if (viewMonth === 0) { setViewYear(y => y - 1); setViewMonth(11) }
    else setViewMonth(m => m - 1)
    setPickerDay(null)
  }
  const nextMonth = () => {
    if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0) }
    else setViewMonth(m => m + 1)
    setPickerDay(null)
  }

  const eventsByDate = useMemo(() => {
    const map: Record<string, DbEvent[]> = {}
    for (const ev of goingToEvents) {
      if (!ev.date) continue
      const [mm, dd, yyyy] = ev.date.split('/')
      if (!mm || !dd || !yyyy) continue
      const key = `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`
      if (!map[key]) map[key] = []
      map[key].push(ev)
    }
    return map
  }, [goingToEvents])

  const days = useMemo(() => buildCalendarDays(viewYear, viewMonth), [viewYear, viewMonth])
  const todayKey = toDateKey(today)
  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleString('default', { month: 'long', year: 'numeric' })

  const displayName = friendProfile?.username ?? 'Friend'
  const avatarSrc = friendProfile?.avatar_url
    ?? `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(displayName)}`

  return (
    <div className="min-h-screen bg-white pb-24">
      <div className="mx-10 mt-8">
        {/* Back button */}
        <button
          type="button"
          onClick={() => navigate('/profile')}
          className="cursor-pointer flex items-center gap-2 text-stone-500 hover:text-black transition mb-6 font-sans text-[14px]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to profile
        </button>

        {loading && (
          <p className="text-sm text-stone-400 font-sans py-10">Loading calendar…</p>
        )}

        {error && (
          <div className="py-10 text-center">
            <p className="text-[15px] text-stone-500 font-sans">{error}</p>
          </div>
        )}

        {!loading && !error && (
          <>
            {/* Friend header */}
            <div className="flex items-center gap-4 mb-8">
              <img src={avatarSrc} alt={displayName} className="w-14 h-14 rounded-full object-cover" />
              <div>
                <h1 className={textStyles.pageHeading}>{displayName}'s Calendar</h1>
                <p className="text-[14px] text-stone-500 font-sans mt-0.5">
                  {goingToEvents.length} upcoming event{goingToEvents.length !== 1 ? 's' : ''}
                </p>
              </div>
            </div>

            <div className="flex flex-col items-center">
            <div className="w-full max-w-lg">
              {/* Month nav */}
              <div className="flex items-center justify-between mb-5">
                <span className="font-bold text-[18px] text-black font-sans">{monthLabel}</span>
                <div className="flex items-center gap-2">
                  {(viewYear !== today.getFullYear() || viewMonth !== today.getMonth()) && (
                    <button
                      onClick={() => { setViewYear(today.getFullYear()); setViewMonth(today.getMonth()); setPickerDay(null) }}
                      className="cursor-pointer text-[13px] font-medium text-stone-600 hover:text-black border border-stone-300 hover:border-stone-500 rounded-full px-3 py-1 transition font-sans"
                    >
                      Today
                    </button>
                  )}
                  <div className="flex gap-1">
                    <button onClick={prevMonth} className="cursor-pointer p-2 rounded-full hover:bg-stone-100 transition" aria-label="Previous month">
                      <ChevronLeft className="h-4 w-4 text-stone-600" />
                    </button>
                    <button onClick={nextMonth} className="cursor-pointer p-2 rounded-full hover:bg-stone-100 transition" aria-label="Next month">
                      <ChevronRight className="h-4 w-4 text-stone-600" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Day-of-week headers */}
              <div className="grid grid-cols-7 mb-1">
                {DOW_LABELS.map(d => (
                  <div key={d} className="text-center text-[12px] font-semibold text-stone-400 font-sans py-1">{d}</div>
                ))}
              </div>

              {/* Day grid */}
              <div className="grid grid-cols-7">
                {days.map(({ date, isCurrentMonth }, i) => {
                  const key = toDateKey(date)
                  const events = eventsByDate[key] ?? []
                  const hasEvents = events.length > 0
                  const isToday = key === todayKey
                  const isPicker = key === pickerDay

                  return (
                    <div key={i} className="flex flex-col items-center py-1">
                      <button
                        type="button"
                        onClick={() => {
                          if (!hasEvents) return
                          if (events.length === 1) { setSelectedEvent(events[0]); setPickerDay(null) }
                          else setPickerDay(isPicker ? null : key)
                        }}
                        className={`relative flex items-center justify-center w-9 h-9 rounded-full text-[14px] font-sans transition
                          ${hasEvents ? 'cursor-pointer' : 'cursor-default'}
                          ${hasEvents ? 'text-white font-semibold' : isCurrentMonth ? 'text-black' : 'text-stone-300'}
                        `}
                        style={hasEvents ? { background: colors.calendarEventDot } : isToday ? { background: colors.calendarToday, color: '#000' } : {}}
                        disabled={!hasEvents}
                      >
                        {date.getDate()}
                        {hasEvents && events.length > 1 && (
                          <span className="absolute -top-1 -right-1 flex items-center justify-center w-4 h-4 rounded-full bg-black text-white text-[9px] font-bold">
                            {events.length}
                          </span>
                        )}
                      </button>
                    </div>
                  )
                })}
              </div>

              {/* Multi-event day picker */}
              {pickerDay && (eventsByDate[pickerDay] ?? []).length > 1 && (
                <div className="mt-4 rounded-2xl border border-stone-200 overflow-hidden">
                  <div className="px-4 py-2 bg-stone-50 border-b border-stone-200">
                    <span className="text-[13px] font-semibold text-stone-600 font-sans">
                      {(eventsByDate[pickerDay] ?? []).length} events on {new Date(pickerDay + 'T12:00:00').toLocaleDateString('default', { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                  {(eventsByDate[pickerDay] ?? []).map((ev) => (
                    <button
                      key={String(ev.id)}
                      type="button"
                      onClick={() => { setSelectedEvent(ev); setPickerDay(null) }}
                      className="cursor-pointer w-full flex items-center justify-between gap-3 px-4 py-3 hover:bg-stone-50 border-b border-stone-100 last:border-b-0 text-left transition"
                    >
                      <div>
                        <p className="text-[14px] font-semibold text-black font-sans leading-tight">{ev.name}</p>
                        <p className="text-[12px] text-stone-500 font-sans">{ev.time} · {ev.locationName}</p>
                      </div>
                      <span className="text-[12px] text-stone-400 font-sans shrink-0">{ev.priceLabel}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Upcoming events list below calendar */}
              {goingToEvents.length > 0 && (
                <div className="mt-8">
                  <h2 className={textStyles.sectionHeading + ' mb-4'}>All Upcoming</h2>
                  <div className="flex flex-col divide-y divide-stone-100">
                    {[...goingToEvents]
                      .sort((a, b) => a.date.localeCompare(b.date))
                      .map((ev) => (
                        <button
                          key={String(ev.id)}
                          type="button"
                          onClick={() => setSelectedEvent(ev)}
                          className="cursor-pointer w-full flex items-center justify-between gap-3 py-4 text-left hover:bg-stone-50 rounded-xl px-2 transition"
                        >
                          <div>
                            <p className="text-[15px] font-semibold text-black font-sans leading-tight">{ev.name}</p>
                            <p className="text-[13px] text-stone-500 font-sans mt-0.5">{ev.date} · {ev.time} · {ev.locationName}</p>
                          </div>
                          <span className="text-[13px] text-stone-400 font-sans shrink-0">{ev.priceLabel}</span>
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </div>
            </div>
          </>
        )}
      </div>

      {selectedEvent && (
        <EventOverlay event={selectedEvent} onClose={() => setSelectedEvent(null)} />
      )}
    </div>
  )
}

export default FriendCalendar
