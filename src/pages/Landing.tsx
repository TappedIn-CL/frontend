import { useEffect, useRef, useState } from 'react'
import { ArrowUp, Heart, Search, SlidersHorizontal, Star } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { APIProvider, AdvancedMarker, Map } from '@vis.gl/react-google-maps'
import AuthModal from '../components/AuthModal'
import EventOverlay from '../components/EventOverlay'
import FilterModal from '../components/FilterModal'
import type { FilterState } from '../components/FilterModal'
import { mockEvents } from '../data/mockEvents'
import { useFavorites } from '../context/FavoritesContext'
import { runAgentSearch } from '../features/search/agentSearch'
import { listEvents, type EventResponse } from '../api'

// ─── constants ───────────────────────────────────────────────────────────────

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? ''
const GOOGLE_MAPS_ID = import.meta.env.VITE_GOOGLE_MAPS_ID ?? 'tappedin_map'
const LA_CENTER = { lat: 34.05, lng: -118.30 }

const moodTags = [
  'Chill', 'Hype', 'Creative', 'Adventurous', 'Foodie', 'Music',
  'Nightlife', 'Comedy', 'Wellness', 'Solo', 'Date Night', 'With Friends',
] as const

const rotatingPhrases = [
  'the latest food spots...',
  'events this weekend...',
  'chill vibes...',
] as const

const TYPING_SPEED_MS = 70
const DELETING_SPEED_MS = 40
const HOLD_MS = 1400

// ─── types ────────────────────────────────────────────────────────────────────

type SearchEvent = {
  id: string
  imageUrl?: string
  name: string
  recommendationScore: number
  time: string
  date: string
  address: string
  category: string
  description: string
  tags: string[]
  vibe_tags?: string[]
  special_tags?: string[]
  locationName: string
  priceLabel: string
  marker: { top: string; left: string }
  coords: { lat: number; lng: number }
}

type ChatTurn = {
  id: number
  query: string
  results: SearchEvent[]
  isLoading?: boolean
  phase?: string
  error?: string
}

type TransitionPhase = 'idle' | 'docking' | 'chat' | 'map'

// ─── mock data ────────────────────────────────────────────────────────────────

const searchEvents: SearchEvent[] = [
  {
    id: '1',
    imageUrl: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=800&q=80',
    name: 'Sunset Mixer',
    recommendationScore: 8.4,
    time: '6:00-9:00 PM',
    date: '04/22/2026',
    address: '330 De Neve Dr, Los Angeles, CA 90024',
    category: 'Social',
    description: 'A mellow rooftop social with city views and easy conversation.',
    tags: ['rooftop', 'relaxing', 'social', 'sunset'],
    vibe_tags: ['chill', 'social'],
    special_tags: ['21+', 'Rooftop'],
    locationName: 'Westwood',
    priceLabel: '$24',
    marker: { top: '26%', left: '34%' },
    coords: { lat: 34.0710, lng: -118.4504 },
  },
  {
    id: '2',
    imageUrl: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=800&q=80',
    name: 'Rooftop DJ Night',
    recommendationScore: 9.1,
    time: '9:00-11:30 PM',
    date: '04/24/2026',
    address: '500 S Grand Ave, Los Angeles, CA 90071',
    category: 'Nightlife',
    description: 'An upbeat downtown set with dancing, lounge seating, and skyline views.',
    tags: ['dj', 'nightlife', 'music', 'downtown'],
    vibe_tags: ['hype', 'energetic'],
    special_tags: ['21+', 'Late Night'],
    locationName: 'DTLA',
    priceLabel: '$32',
    marker: { top: '52%', left: '57%' },
    coords: { lat: 34.0506, lng: -118.2545 },
  },
  {
    id: '3',
    imageUrl: 'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?w=800&q=80',
    name: 'Sound Bath Social',
    recommendationScore: 8.8,
    time: '7:00-8:30 PM',
    date: '04/26/2026',
    address: '8512 Melrose Ave, West Hollywood, CA 90069',
    category: 'Wellness',
    description: 'Soft lighting, guided breathwork, and a low-key post-session hang.',
    tags: ['wellness', 'relaxing', 'self-care', 'sound bath'],
    vibe_tags: ['chill', 'intimate'],
    special_tags: ['All Ages', 'Limited Capacity'],
    locationName: 'West Hollywood',
    priceLabel: '$18',
    marker: { top: '33%', left: '46%' },
    coords: { lat: 34.0837, lng: -118.3742 },
  },
  {
    id: '4',
    imageUrl: mockEvents[1]?.images?.[0],
    name: 'DTLA Coffee Crawl',
    recommendationScore: 8.7,
    time: '10:00 AM-12:30 PM',
    date: '04/25/2026',
    address: 'Arts District, Los Angeles, CA 90013',
    category: 'Food',
    description: 'Three cafe stops, easy walking, and a social Saturday morning pace.',
    tags: ['coffee', 'food', 'weekend', 'arts district'],
    vibe_tags: ['social', 'creative'],
    special_tags: ['Free Entry', 'Dog Friendly'],
    locationName: 'Arts District',
    priceLabel: '$12',
    marker: { top: '58%', left: '61%' },
    coords: { lat: 34.0418, lng: -118.2354 },
  },
  {
    id: '5',
    imageUrl: mockEvents[2]?.images?.[0],
    name: 'Venice Boardwalk Run Club',
    recommendationScore: 8.2,
    time: '8:00-9:30 AM',
    date: '04/27/2026',
    address: '1800 Ocean Front Walk, Venice, CA 90291',
    category: 'Fitness',
    description: 'A social oceanfront run followed by smoothies and conversation.',
    tags: ['fitness', 'outdoors', 'run club', 'social'],
    vibe_tags: ['energetic', 'social'],
    special_tags: ['Free', 'All Paces Welcome'],
    locationName: 'Venice',
    priceLabel: 'Free',
    marker: { top: '72%', left: '22%' },
    coords: { lat: 33.9870, lng: -118.4730 },
  },
  {
    id: '6',
    imageUrl: mockEvents[0]?.images?.[0],
    name: 'Silver Lake Sunset Picnic',
    recommendationScore: 8.9,
    time: '6:30-8:30 PM',
    date: '04/23/2026',
    address: '2450 Glendale Blvd, Los Angeles, CA 90039',
    category: 'Outdoors',
    description: 'Blankets, acoustic music, and a casual golden-hour meetup.',
    tags: ['outdoors', 'sunset', 'picnic', 'relaxing'],
    vibe_tags: ['chill', 'social'],
    special_tags: ['All Ages', 'BYO Food & Drinks'],
    locationName: 'Silver Lake',
    priceLabel: '$10',
    marker: { top: '40%', left: '54%' },
    coords: { lat: 34.1099, lng: -118.2604 },
  },
]

// ─── shared search bar shell ──────────────────────────────────────────────────

function SearchBarShell({
  value,
  onChange,
  placeholder,
  submitLabel,
  onFilterClick,
}: {
  value: string
  onChange: (v: string) => void
  placeholder: string
  submitLabel: string
  onFilterClick?: () => void
}) {
  return (
    <label className="block">
      <span className="sr-only">Search events</span>
      <div className="flex items-center gap-3 rounded-[1.9rem] border border-white/70 bg-[linear-gradient(180deg,rgba(214,212,219,0.96),rgba(203,201,208,0.92))] px-5 py-4 text-left shadow-[0_18px_40px_rgba(29,25,34,0.12),inset_0_1px_0_rgba(255,255,255,0.45)] backdrop-blur-md transition-all duration-200 ease-out hover:shadow-[0_20px_44px_rgba(29,25,34,0.14),inset_0_1px_0_rgba(255,255,255,0.5)] focus-within:shadow-[0_20px_44px_rgba(29,25,34,0.14),inset_0_1px_0_rgba(255,255,255,0.5)]">
        <button
          type="button"
          aria-label="Open filters"
          onClick={onFilterClick}
          className="flex-none text-stone-700 transition hover:text-stone-900"
        >
          <SlidersHorizontal className="h-[18px] w-[18px]" />
        </button>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full border-0 bg-transparent text-[15px] font-normal text-stone-800 outline-none placeholder:text-stone-600"
        />
        <button
          type="submit"
          aria-label={submitLabel}
          className="flex-none text-stone-700 transition hover:text-stone-900"
        >
          <Search className="h-[18px] w-[18px]" />
        </button>
      </div>
    </label>
  )
}

// ─── skeleton ────────────────────────────────────────────────────────────────

function ResultCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-[22px] bg-white shadow-[0_10px_24px_rgba(0,0,0,0.08)]">
      <div className="grid gap-0 sm:grid-cols-[180px_minmax(0,1fr)]">
        <div className="h-[160px] animate-pulse bg-stone-200 sm:h-full" />
        <div className="flex flex-col gap-3 p-4">
          <div className="h-5 w-2/3 animate-pulse rounded-md bg-stone-200" />
          <div className="h-4 w-1/3 animate-pulse rounded-md bg-stone-200" />
          <div className="space-y-2">
            <div className="h-3 w-full animate-pulse rounded bg-stone-100" />
            <div className="h-3 w-5/6 animate-pulse rounded bg-stone-100" />
          </div>
          <div className="h-3 w-1/2 animate-pulse rounded bg-stone-100" />
        </div>
      </div>
    </div>
  )
}

// ─── component ────────────────────────────────────────────────────────────────

function Landing() {
  const location = useLocation()
  const [query, setQuery] = useState('')
  const [chatReply, setChatReply] = useState('')
  const [authOpen, setAuthOpen] = useState(false)
  const [phraseIndex, setPhraseIndex] = useState(0)
  const [typedText, setTypedText] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)
  const [chatTurns, setChatTurns] = useState<ChatTurn[]>([])
  const { isFavorite, toggle: toggleFavorite } = useFavorites()
  const [selectedEvent, setSelectedEvent] = useState<SearchEvent | null>(null)
  const [transitionPhase, setTransitionPhase] = useState<TransitionPhase>('idle')
  const [filterOpen, setFilterOpen] = useState(false)
  const [filters, setFilters] = useState<FilterState>({
    category: 'All',
    priceMin: 0,
    priceMax: 720,
    showFreeOnly: false,
    dateFrom: null,
    dateTo: null,
    location: '',
  })
  const transitionTimeouts = useRef<number[]>([])

  const currentPhrase = rotatingPhrases[phraseIndex]
  const showResults = chatTurns.length > 0
  const latestTurn = chatTurns.at(-1) ?? null
  const filteredEvents = latestTurn?.results ?? []
  const isDockingComposer = transitionPhase !== 'idle'
  const showChatShell = transitionPhase === 'chat' || transitionPhase === 'map'
  const showMapPanel = transitionPhase === 'map'

  // Typewriter effect
  useEffect(() => {
    let id: number

    if (!isDeleting && typedText === currentPhrase) {
      id = window.setTimeout(() => setIsDeleting(true), HOLD_MS)
      return () => window.clearTimeout(id)
    }

    if (isDeleting && typedText === '') {
      setIsDeleting(false)
      setPhraseIndex((i) => (i + 1) % rotatingPhrases.length)
      return
    }

    id = window.setTimeout(() => {
      setTypedText(
        isDeleting
          ? currentPhrase.slice(0, typedText.length - 1)
          : currentPhrase.slice(0, typedText.length + 1),
      )
    }, isDeleting ? DELETING_SPEED_MS : TYPING_SPEED_MS)

    return () => window.clearTimeout(id)
  }, [currentPhrase, isDeleting, typedText])

  // Cleanup transition timers on unmount
  useEffect(() => {
    return () => {
      transitionTimeouts.current.forEach((id) => window.clearTimeout(id))
    }
  }, [])

  // Reset hero state when navigating back via header logo
  useEffect(() => {
    if (!location.state || typeof location.state !== 'object') return
    if (!('resetLanding' in location.state)) return
    setQuery('')
    setChatReply('')
    setChatTurns([])
    setTransitionPhase('idle')
  }, [location.state])

  const getFilteredEvents = (searchQuery: string) => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return []
    return searchEvents.filter((event) => {
      const matchesQuery = [event.name, event.description, event.address, event.category, event.locationName, ...event.tags]
        .some((field) => field.toLowerCase().includes(q))

      const matchesCategory =
        filters.category === 'All' ||
        event.category.toLowerCase().includes(filters.category.toLowerCase()) ||
        event.tags.some((tag) => tag.toLowerCase().includes(filters.category.toLowerCase()))

      const price = event.priceLabel.toLowerCase() === 'free'
        ? 0
        : Number(event.priceLabel.replace(/[^0-9.]/g, ''))

      const matchesPrice =
        Number.isFinite(price) &&
        price >= filters.priceMin &&
        price <= filters.priceMax &&
        (!filters.showFreeOnly || price === 0)

      const locationFilter = filters.location.trim().toLowerCase()
      const matchesLocation =
        !locationFilter ||
        event.locationName.toLowerCase().includes(locationFilter) ||
        event.address.toLowerCase().includes(locationFilter)

      return matchesQuery && matchesCategory && matchesPrice && matchesLocation
    })
  }

  const toSearchEvent = (event: EventResponse, index: number): SearchEvent => {
    const visualFallback = searchEvents[index % searchEvents.length]
    const eventDate = new Date(event.date)
    const date = Number.isNaN(eventDate.getTime())
      ? event.date
      : eventDate.toLocaleDateString('en-US', {
          month: '2-digit',
          day: '2-digit',
          year: 'numeric',
        })
    const time = Number.isNaN(eventDate.getTime())
      ? ''
      : eventDate.toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
        })

    return {
      id: event.id,
      imageUrl: visualFallback.imageUrl,
      name: event.title,
      recommendationScore: visualFallback.recommendationScore,
      time,
      date,
      address: event.location ?? 'Los Angeles, CA',
      category: event.category ?? 'Other',
      description: event.description ?? 'No description available yet.',
      tags: [event.category ?? 'Other'].filter(Boolean),
      locationName: event.location ?? 'Los Angeles',
      priceLabel: event.cost === 0 ? 'Free' : `$${event.cost}`,
      marker: visualFallback.marker,
      coords: visualFallback.coords,
    }
  }

  const fetchFilteredEvents = async (searchQuery: string, activeFilters: FilterState) => {
    try {
      const events = await listEvents({
        q: searchQuery,
        category: activeFilters.category,
        priceMin: activeFilters.priceMin,
        priceMax: activeFilters.priceMax,
        freeOnly: activeFilters.showFreeOnly,
        dateFrom: activeFilters.dateFrom,
        dateTo: activeFilters.dateTo,
      })

      return events.map(toSearchEvent)
    } catch {
      return getFilteredEvents(searchQuery)
    }
  }

  const runMockSearch = (searchQuery: string): Promise<SearchEvent[]> =>
    fetchFilteredEvents(searchQuery, filters)

  const submitPrompt = async (nextPrompt: string, source: 'search' | 'chat') => {
    const trimmed = nextPrompt.trim()
    if (!trimmed) return

    transitionTimeouts.current.forEach((id) => window.clearTimeout(id))
    transitionTimeouts.current = []

    const turnId = Date.now()
    const isFirstTurn = chatTurns.length === 0

    setChatTurns((prev) => [
      ...prev,
      { id: turnId, query: trimmed, results: [], isLoading: true, phase: 'Searching events...' },
    ])

    if (isFirstTurn) {
      setTransitionPhase('docking')
      transitionTimeouts.current = [
        window.setTimeout(() => setTransitionPhase('chat'), 260),
        window.setTimeout(() => setTransitionPhase('map'), 1160),
      ]
    } else {
      setTransitionPhase('map')
    }

    if (source === 'search') setQuery('')
    else setChatReply('')

    await runAgentSearch(
      { query: trimmed },
      {
        onResults: (results) =>
          setChatTurns((prev) =>
            prev.map((t) => (t.id === turnId ? { ...t, results, isLoading: false, phase: undefined } : t)),
          ),
        onError: (message) =>
          setChatTurns((prev) =>
            prev.map((t) => (t.id === turnId ? { ...t, isLoading: false, error: message, phase: undefined } : t)),
          ),
      },
      runMockSearch,
    )
  }

  const handleSearchSubmit = () => submitPrompt(query, 'search')
  const handleChatReplySubmit = () => submitPrompt(chatReply, 'chat')
  const toggleLiked = (id: string) => toggleFavorite(id)
  const openOverlay = (event: SearchEvent) => setSelectedEvent(event)
  const closeOverlay = () => setSelectedEvent(null)
  const handleFilterSave = (nextFilters: FilterState) => {
    setFilters(nextFilters)

    const turnToRefresh = chatTurns.at(-1)
    if (!turnToRefresh) return

    setChatTurns((prev) =>
      prev.map((turn) =>
        turn.id === turnToRefresh.id
          ? { ...turn, isLoading: true, phase: 'Applying filters...', error: undefined }
          : turn,
      ),
    )

    fetchFilteredEvents(turnToRefresh.query, nextFilters)
      .then((results) =>
        setChatTurns((prev) =>
          prev.map((turn) =>
            turn.id === turnToRefresh.id
              ? { ...turn, results, isLoading: false, phase: undefined }
              : turn,
          ),
        ),
      )
      .catch((err) =>
        setChatTurns((prev) =>
          prev.map((turn) =>
            turn.id === turnToRefresh.id
              ? {
                  ...turn,
                  isLoading: false,
                  phase: undefined,
                  error: err instanceof Error ? err.message : 'Could not apply filters.',
                }
              : turn,
          ),
        ),
      )
  }

  return (
    <section
      className={`relative overflow-hidden ${
        showResults || isDockingComposer
          ? 'h-[calc(100svh-73px)] bg-[#f4f1eb]'
          : 'px-6 py-8 md:px-10 md:py-10'
      }`}
    >
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
      <FilterModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        onSave={handleFilterSave}
        initial={filters}
      />
      {selectedEvent && (
        <EventOverlay event={selectedEvent} onClose={closeOverlay} />
      )}

      {showResults || isDockingComposer ? (
        // ── Results view: chat panel (left) + mock map (right) ──────────────
        <div className="mx-auto flex h-full max-w-[1600px] gap-6 px-6 py-6 pb-24 md:px-8 md:pb-28">

          {/* Chat panel */}
          <div
            className={`flex min-h-0 flex-1 flex-col rounded-[32px] border border-white/70 bg-white/78 p-4 shadow-[0_24px_60px_rgba(0,0,0,0.08)] backdrop-blur-sm transition-all duration-500 ease-out md:max-w-[57%] ${
              showChatShell ? 'translate-y-0 opacity-100 landing-chat-panel-enter' : 'pointer-events-none translate-y-8 opacity-0'
            }`}
          >
            <div className="px-2 pb-4">
              <div className="mx-auto max-w-[760px]">
                <div className="inline-flex items-center gap-2 rounded-full bg-stone-100 px-4 py-2 text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-stone-700">
                  <span className="h-2 w-2 rounded-full bg-stone-400" />
                  Recommendation chat
                </div>
              </div>
            </div>

            <div className="chat-scroll min-h-0 flex-1 overflow-y-auto px-2 pb-6">
              <div className="mx-auto flex max-w-[760px] flex-col gap-5">
                {chatTurns.map((turn, index) => {
                  const hasResults = turn.results.length > 0
                  const label = turn.query || 'something fun'

                  return (
                    <div key={turn.id} className="flex flex-col gap-4">
                      {/* User bubble */}
                      <div className="flex justify-end">
                        <div className="max-w-[78%] rounded-[22px] rounded-tr-[8px] bg-stone-900 px-4 py-3 text-sm font-medium text-white shadow-[0_10px_25px_rgba(0,0,0,0.14)]">
                          {turn.query}
                        </div>
                      </div>

                      {/* Assistant reply */}
                      <div className="flex justify-start">
                        <div className="max-w-[88%] rounded-[24px] rounded-tl-[8px] bg-[#f6f2ea] px-5 py-4 text-sm text-stone-700 shadow-[0_12px_28px_rgba(0,0,0,0.06)]">
                          {turn.isLoading ? (
                            <>
                              <p className="text-[15px] leading-6 text-stone-500">{turn.phase ?? 'Searching events...'}</p>
                              <div className="mt-4 space-y-3">
                                <ResultCardSkeleton />
                                <ResultCardSkeleton />
                                <ResultCardSkeleton />
                              </div>
                            </>
                          ) : turn.error ? (
                            <p className="text-[15px] leading-6 text-red-600">{turn.error}</p>
                          ) : hasResults ? (
                            <>
                              <p className="text-[15px] leading-6 text-stone-700">
                                {`Here are some "${label}" event recommendations that feel like a good match so far.`}
                              </p>

                              <div className="mt-4 space-y-3">
                                  {turn.results.slice(0, 3).map((event) => (
                                    <div
                                      key={event.id}
                                      onClick={() => openOverlay(event)}
                                      className="overflow-hidden rounded-[22px] bg-white shadow-[0_10px_24px_rgba(0,0,0,0.08)] cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_32px_rgba(0,0,0,0.14)] hover:ring-1 hover:ring-stone-200 active:scale-[0.99]"
                                    >
                                      <div className="grid gap-0 sm:grid-cols-[180px_minmax(0,1fr)]">
                                        <div className="relative h-[160px] bg-stone-200 sm:h-full">
                                          {event.imageUrl && (
                                            <img
                                              src={event.imageUrl}
                                              alt={event.name}
                                              className="h-full w-full object-cover"
                                            />
                                          )}
                                          <button
                                            type="button"
                                            onClick={(clickEvent) => {
                                              clickEvent.stopPropagation()
                                              toggleLiked(event.id)
                                            }}
                                            aria-label={isFavorite(event.id) ? 'Remove from saved' : 'Save event'}
                                            aria-pressed={isFavorite(event.id)}
                                            className="absolute right-3 top-3 rounded-full bg-white/90 p-2 text-stone-900 shadow-[0_6px_12px_rgba(0,0,0,0.1)]"
                                          >
                                            <Heart
                                              className="h-4 w-4"
                                              strokeWidth={2}
                                              fill={isFavorite(event.id) ? 'currentColor' : 'none'}
                                            />
                                          </button>
                                        </div>

                                        <div className="flex flex-col gap-3 p-4">
                                          <div className="flex items-start justify-between gap-4">
                                            <div>
                                              <p className="text-lg font-semibold tracking-tight text-black">
                                                {event.name}
                                              </p>
                                              <p className="mt-1 text-sm text-stone-700">
                                                {event.category} in {event.locationName}
                                              </p>
                                            </div>
                                            <div className="flex items-center gap-1 rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700">
                                              <Star className="h-3.5 w-3.5 fill-current" strokeWidth={0} />
                                              {event.recommendationScore.toFixed(1)}
                                            </div>
                                          </div>

                                          <p className="text-sm leading-6 text-stone-600">
                                            {event.description}
                                          </p>

                                          <div className="space-y-1 text-sm text-stone-600">
                                            <p>{event.time} | {event.date}</p>
                                            <p>{event.address}</p>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                            </>
                          ) : (
                            // Empty state: search completed with zero results
                            <p className="text-[15px] leading-6 text-stone-500">
                              No events match. Try removing a filter or expanding your distance.
                            </p>
                          )}
                        </div>
                      </div>

                      {index === chatTurns.length - 1 && hasResults && (
                        <div className="flex justify-start">
                          <div className="max-w-[68%] rounded-[20px] rounded-tl-[8px] bg-white px-4 py-3 text-sm leading-6 text-stone-700 shadow-[0_8px_18px_rgba(0,0,0,0.06)]">
                            Want me to make this more chill, more social, or more last-minute?
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* In-panel chat composer */}
            <div className="border-t border-stone-200/75 px-2 pt-4">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleChatReplySubmit()
              }}
              className="mx-auto flex w-full max-w-[900px] justify-center"
            >
                <div className="flex w-full max-w-[760px] items-center gap-2 rounded-full border border-stone-200/90 bg-[linear-gradient(180deg,rgba(249,249,253,0.98),rgba(242,242,248,0.96))] px-4 py-2.5 shadow-[0_12px_24px_rgba(0,0,0,0.05),inset_0_1px_0_rgba(255,255,255,0.7)]">
                  <input
                    type="text"
                    value={chatReply}
                    onChange={(e) => setChatReply(e.target.value)}
                    placeholder="Talk with TappedIn about vibe, budget, neighborhood, or timing..."
                    className="w-full border-0 bg-transparent px-2 text-[13px] leading-5 text-stone-700 outline-none placeholder:text-stone-600"
                  />
                  <button
                    type="submit"
                    aria-label="Send chat reply"
                    className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-full bg-stone-900 text-white shadow-[0_8px_18px_rgba(0,0,0,0.14)] transition hover:scale-[1.02] hover:bg-stone-700"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Google Maps panel */}
          <aside
            className={`relative hidden min-h-0 flex-1 overflow-hidden rounded-[32px] border border-white/70 bg-[#ece8df] shadow-[0_20px_60px_rgba(0,0,0,0.08)] transition-all duration-700 ease-out md:block ${
              showMapPanel ? 'translate-x-0 opacity-100 landing-map-panel-enter' : 'pointer-events-none translate-x-10 opacity-0'
            }`}
          >
            {GOOGLE_MAPS_API_KEY ? (
              <APIProvider apiKey={GOOGLE_MAPS_API_KEY}>
                <Map
                  mapId={GOOGLE_MAPS_ID}
                  defaultCenter={LA_CENTER}
                  defaultZoom={11}
                  gestureHandling="greedy"
                  disableDefaultUI={false}
                  className="h-full w-full"
                >
                  {filteredEvents.map((event) => (
                    <AdvancedMarker
                      key={event.id}
                      position={event.coords}
                      onClick={() => openOverlay(event)}
                    >
                      <div className="rounded-full bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white shadow-[0_12px_24px_rgba(0,0,0,0.18)] transition-transform hover:scale-105">
                        {event.priceLabel}
                      </div>
                    </AdvancedMarker>
                  ))}
                </Map>
              </APIProvider>
            ) : (
              <div className="flex h-full w-full items-center justify-center p-10 text-center">
                <div className="max-w-md space-y-2">
                  <p className="text-sm font-semibold uppercase tracking-[0.18em] text-stone-600">
                    Google Maps not configured
                  </p>
                  <p className="text-base text-stone-700">
                    Add <code className="rounded bg-stone-200 px-1.5 py-0.5 text-sm">VITE_GOOGLE_MAPS_API_KEY</code> to your <code className="rounded bg-stone-200 px-1.5 py-0.5 text-sm">frontend/.env</code> file and restart the dev server.
                  </p>
                </div>
              </div>
            )}
          </aside>
        </div>
      ) : (
        // ── Hero / idle state ────────────────────────────────────────────────
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto flex min-h-[calc(100svh-148px)] max-w-5xl flex-col items-center justify-center pb-8 text-center">

            <h1
              className="max-w-none text-[2.5rem] font-semibold tracking-[-0.06em] text-balance text-black md:text-[4.6rem] md:leading-[0.96] lg:whitespace-nowrap"
              style={{ color: '#000' }}
            >
              Find {typedText}
              <span className="ml-1 inline-block h-[0.9em] w-[0.08em] translate-y-[0.08em] animate-pulse bg-black align-baseline" />
            </h1>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleSearchSubmit()
              }}
              className="mt-8 w-full max-w-[44rem] px-6 md:px-8"
            >
              <SearchBarShell
                value={query}
                onChange={setQuery}
                placeholder="I want something relaxing for next weekend..."
                submitLabel="Search events"
                onFilterClick={() => setFilterOpen(true)}
              />
            </form>

            <div className="mt-6 flex max-w-[52rem] flex-wrap justify-center gap-2.5">
              {moodTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setQuery(tag)}
                  className="rounded-full bg-stone-200/95 px-5 py-2 text-[15px] font-medium leading-none text-black shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-all duration-200 ease-out hover:-translate-y-0.5 hover:bg-stone-300 hover:shadow-[0_10px_20px_rgba(24,24,27,0.08)]"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Docked search bar — only rendered in results / docking state */}
      {(showResults || isDockingComposer) && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            handleSearchSubmit()
          }}
          className="absolute z-20 px-6 md:px-8 landing-search-bar-docked"
        >
          <SearchBarShell
            value={query}
            onChange={setQuery}
            placeholder="Refine the search, map area, or mood..."
            submitLabel="Send message"
            onFilterClick={() => setFilterOpen(true)}
          />
        </form>
      )}
    </section>
  )
}

export default Landing
