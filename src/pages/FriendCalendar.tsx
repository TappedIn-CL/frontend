import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, useLocation } from 'react-router-dom'
import { ArrowLeft, ChevronLeft, ChevronRight, Users } from 'lucide-react'
import { motion } from 'framer-motion'
import EventOverlay, { type EventOverlayEvent } from '../components/EventOverlay'
import { colors, textStyles } from '../styles/tokens'
import { fetchFriendGoingTo, fetchUserProfile } from '../services/friendsApi'
import { applyRailImages } from '../lib/categoryEventImages'
import { fetchEventsByIds, type DbEvent } from '../services/eventsApi'

const DOW_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const PASTEL_PALETTE = [
  { bg: '#fce4ec', text: '#b5294e' },
  { bg: '#e8f5e9', text: '#2e7d32' },
  { bg: '#dbeafe', text: '#1d4ed8' },
  { bg: '#fef3c7', text: '#b45309' },
  { bg: '#ede9fe', text: '#6d28d9' },
  { bg: '#ccfbf1', text: '#0f766e' },
  { bg: '#fee2e2', text: '#b91c1c' },
  { bg: '#fae8ff', text: '#86198f' },
]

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

function getStartTime(time: string): string {
  if (!time) return ''
  const start = time.split('-')[0].trim()
  if (!/[ap]m/i.test(start)) {
    if (/PM/i.test(time) && !/AM/i.test(time)) return `${start} PM`
    if (/AM/i.test(time)) return `${start} AM`
  }
  return start
}

function FriendCalendar() {
  const { userId } = useParams<{ userId: string }>()
  const navigate = useNavigate()
  const { state: routeState } = useLocation()

  const [friendProfile, setFriendProfile] = useState<{
    username: string | null; avatar_url: string | null; is_friend: boolean
  } | null>(null)
  const [goingToEvents, setGoingToEvents] = useState<DbEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [selectedEvent, setSelectedEvent] = useState<EventOverlayEvent | null>(null)
  const [selectedDay, setSelectedDay] = useState<string | null>(
    (routeState as { dateKey?: string } | null)?.dateKey ?? null
  )

  const today = new Date()
  const initialDate = (routeState as { dateKey?: string } | null)?.dateKey
  const [viewYear, setViewYear] = useState(initialDate ? parseInt(initialDate.slice(0, 4)) : today.getFullYear())
  const [viewMonth, setViewMonth] = useState(initialDate ? parseInt(initialDate.slice(5, 7)) - 1 : today.getMonth())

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
    setSelectedDay(null)
  }
  const nextMonth = () => {
    if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0) }
    else setViewMonth(m => m + 1)
    setSelectedDay(null)
  }

  const eventColorMap = useMemo(() => {
    const map = new Map<string, { bg: string; text: string }>()
    goingToEvents.forEach((ev, i) => {
      map.set(String(ev.id), PASTEL_PALETTE[i % PASTEL_PALETTE.length])
    })
    return map
  }, [goingToEvents])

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
  const selectedEvents = selectedDay ? (eventsByDate[selectedDay] ?? []) : []

  const displayName = friendProfile?.username ?? 'Friend'
  const avatarSrc = friendProfile?.avatar_url
    ?? `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(displayName)}`

  return (
    <div className="min-h-screen pb-24">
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

            {/* Month nav */}
            <div className="flex items-center justify-between mb-4">
              <span className="font-bold text-[18px] text-black font-sans">{monthLabel}</span>
              <div className="flex items-center gap-2">
                {(viewYear !== today.getFullYear() || viewMonth !== today.getMonth()) && (
                  <button
                    onClick={() => { setViewYear(today.getFullYear()); setViewMonth(today.getMonth()); setSelectedDay(null) }}
                    className="cursor-pointer text-[13px] font-medium text-stone-600 hover:text-black rounded-full px-3 py-1 transition font-sans"
                    style={{ border: `1px solid ${colors.warmBorder}` }}
                  >
                    Today
                  </button>
                )}
                <div className="flex gap-1">
                  <button onClick={prevMonth} className="cursor-pointer p-2 rounded-full transition" onMouseEnter={e => (e.currentTarget.style.background = colors.warmFill)} onMouseLeave={e => (e.currentTarget.style.background = '')} aria-label="Previous month">
                    <ChevronLeft className="h-4 w-4 text-stone-600" />
                  </button>
                  <button onClick={nextMonth} className="cursor-pointer p-2 rounded-full transition" onMouseEnter={e => (e.currentTarget.style.background = colors.warmFill)} onMouseLeave={e => (e.currentTarget.style.background = '')} aria-label="Next month">
                    <ChevronRight className="h-4 w-4 text-stone-600" />
                  </button>
                </div>
              </div>
            </div>

            {/* DOW headers */}
            <div className="grid grid-cols-7 mb-1">
              {DOW_LABELS.map(d => (
                <div key={d} className="text-center text-[11px] font-semibold text-stone-400 font-sans py-1 uppercase tracking-wide">{d}</div>
              ))}
            </div>

            {/* Calendar grid */}
            <div
              className="grid grid-cols-7"
              style={{ border: '1px solid #f0ede8', borderRadius: '16px', overflow: 'hidden' }}
            >
              {days.map(({ date, isCurrentMonth }, i) => {
                const key = toDateKey(date)
                const events = eventsByDate[key] ?? []
                const hasEvents = events.length > 0
                const isToday = key === todayKey
                const isSelected = key === selectedDay
                const showRight = (i + 1) % 7 !== 0
                const showBottom = i < days.length - 7

                return (
                  <div
                    key={i}
                    onClick={() => {
                      if (!hasEvents) { setSelectedDay(null); return }
                      if (events.length === 1) { setSelectedEvent(events[0]); setSelectedDay(null); return }
                      setSelectedDay(isSelected ? null : key)
                    }}
                    className={`min-h-[88px] p-1.5 flex flex-col gap-0.5 transition-colors ${hasEvents ? 'cursor-pointer' : 'cursor-default'}`}
                    style={{
                      background: isSelected ? '#fff8f0' : isToday ? '#fdfaf6' : '#fff',
                      borderRight: showRight ? '1px solid #f0ede8' : 'none',
                      borderBottom: showBottom ? '1px solid #f0ede8' : 'none',
                    }}
                  >
                    <div className="flex justify-center mb-0.5">
                      <span
                        className="inline-flex items-center justify-center w-6 h-6 rounded-full text-[12px] font-sans font-medium transition-colors"
                        style={
                          isToday
                            ? { background: '#000', color: '#fff', fontWeight: 700 }
                            : isCurrentMonth
                              ? { color: '#1c1917' }
                              : { color: '#d4d4d4' }
                        }
                      >
                        {date.getDate()}
                      </span>
                    </div>

                    {events.slice(0, 2).map((ev) => {
                      const color = eventColorMap.get(String(ev.id)) ?? PASTEL_PALETTE[0]
                      return (
                        <div
                          key={String(ev.id)}
                          className="rounded-[5px] px-1.5 py-0.5 leading-tight"
                          style={{ background: color.bg }}
                        >
                          <p className="text-[10px] font-semibold truncate" style={{ color: color.text }}>{ev.name}</p>
                          <p className="text-[9px] truncate" style={{ color: color.text, opacity: 0.75 }}>{getStartTime(ev.time)}</p>
                        </div>
                      )
                    })}

                    {events.length > 2 && (
                      <div className="rounded-[5px] px-1.5 py-0.5 bg-stone-100">
                        <p className="text-[10px] font-medium text-stone-500">+{events.length - 2} more</p>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            {/* Selected day detail panel */}
            {selectedDay && selectedEvents.length > 1 && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="mt-4 rounded-2xl overflow-hidden"
                style={{ border: `1px solid ${colors.warmBorder}` }}
              >
                <div className="px-4 py-2.5 border-b" style={{ background: colors.warmFill, borderColor: colors.warmBorder }}>
                  <span className="text-[13px] font-semibold text-stone-600 font-sans">
                    {new Date(selectedDay + 'T12:00:00').toLocaleDateString('default', { weekday: 'long', month: 'long', day: 'numeric' })}
                  </span>
                </div>
                {selectedEvents.map((ev) => {
                  const color = eventColorMap.get(String(ev.id)) ?? PASTEL_PALETTE[0]
                  return (
                    <button
                      key={String(ev.id)}
                      type="button"
                      onClick={() => { setSelectedEvent(ev); setSelectedDay(null) }}
                      className="cursor-pointer w-full flex items-center gap-3 px-4 py-3 border-b last:border-b-0 text-left transition"
                      style={{ borderColor: colors.warmFill }}
                      onMouseEnter={e => (e.currentTarget.style.background = colors.warmFill)}
                      onMouseLeave={e => (e.currentTarget.style.background = '')}
                    >
                      <div className="w-1.5 self-stretch rounded-full flex-none" style={{ background: color.bg, border: `1.5px solid ${color.text}20` }} />
                      <div className="flex-1 min-w-0">
                        <p className="text-[14px] font-semibold text-black font-sans leading-tight truncate">{ev.name}</p>
                        <p className="text-[12px] text-stone-500 font-sans mt-0.5">{ev.time} · {ev.locationName}</p>
                      </div>
                      <span className="text-[12px] text-stone-400 font-sans shrink-0">{ev.priceLabel}</span>
                    </button>
                  )
                })}
              </motion.div>
            )}

            {/* All Upcoming list */}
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

            {/* Empty state */}
            {goingToEvents.length === 0 && (
              <div className="flex flex-col items-center gap-3 py-16 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full" style={{ background: colors.warmFill }}>
                  <Users className="h-6 w-6" style={{ color: colors.warmBorder }} strokeWidth={1.75} />
                </div>
                <p className={textStyles.sectionHeading}>No upcoming events</p>
                <p className="mt-0.5 text-sm text-stone-500 font-sans">{displayName} hasn't marked any events as going yet.</p>
              </div>
            )}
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
