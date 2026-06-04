import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import EventCard from '../components/EventCard'
import EventOverlay from '../components/EventOverlay'
import FloatingOrbs from '../components/FloatingOrbs'
import LoadingSpinner from '../components/LoadingSpinner'
import { applyRailImages } from '../lib/categoryEventImages'
import {
  fetchAllEvents,
  fetchForYouEvents,
  fetchHappeningTodayEvents,
  fetchPopularEvents,
  fetchRecentlyPostedEvents,
  type DbEvent,
} from '../services/eventsApi'
import { fetchFriendsGoingMap } from '../services/friendsApi'
import { useFavorites } from '../context/FavoritesContext'
import { useAuth } from '../context/AuthContext'
import { useAuthPrompt } from '../context/AuthPromptContext'

type Card = DbEvent
const MAX_EVENTS_PER_ROW = 20

function ScrollButton({
  direction,
  onClick,
}: {
  direction: 'left' | 'right'
  onClick: () => void
}) {
  const Icon = direction === 'left' ? ChevronLeft : ChevronRight
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={direction === 'left' ? 'Scroll events left' : 'Scroll events right'}
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-black/7 bg-white text-stone-600 shadow-sm transition hover:bg-stone-50 hover:shadow-md active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400"
    >
      <Icon className="h-5 w-5" strokeWidth={2.5} />
    </button>
  )
}

function CardSkeleton() {
  return (
    <div className="h-76.75 w-full rounded-[20px] bg-white/60 shadow-[1px_1px_5px_0px_rgba(46,36,7,0.08)]">
      <div className="m-3 h-49.25 animate-pulse rounded-[15px] bg-stone-200" />
      <div className="space-y-2 px-3 pt-2">
        <div className="h-4 w-2/3 animate-pulse rounded bg-stone-200" />
        <div className="h-3 w-full animate-pulse rounded bg-stone-100" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-stone-100" />
      </div>
    </div>
  )
}

function Section({
  title,
  cards,
  isLast,
  onCardSelect,
  loading,
  index,
}: {
  title: string
  cards: Card[]
  isLast: boolean
  onCardSelect: (card: Card) => void
  loading: boolean
  index: number
}) {
  const { isFavorite, toggle } = useFavorites()
  const rowRef = useRef<HTMLDivElement>(null)
  const visibleCards = cards.slice(0, MAX_EVENTS_PER_ROW)

  const scrollRow = (dir: 'left' | 'right') => {
    rowRef.current?.scrollBy({ left: dir === 'right' ? 660 : -660, behavior: 'smooth' })
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] as [number, number, number, number], delay: index * 0.1 }}
    >
      {/* Section header */}
      <div className="mb-7.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="h-2 w-2 rounded-full bg-[#f6ad23]" />
          <h2 className="font-bold text-[26px] leading-none tracking-tight text-black">
            {title}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <ScrollButton direction="left" onClick={() => scrollRow('left')} />
          <ScrollButton direction="right" onClick={() => scrollRow('right')} />
        </div>
      </div>

      {/* Card row */}
      <div
        ref={rowRef}
        className="scrollbar-hide flex snap-x snap-mandatory gap-7.5 overflow-x-auto scroll-smooth pb-2"
      >
        {loading
          ? Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)
          : visibleCards.map((card, i) => {
              const favId = String(card.id)
              return (
                <motion.div
                  key={`${card.id}-${i}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => onCardSelect(card)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onCardSelect(card) }
                  }}
                  whileHover={{ y: -4, boxShadow: '0 16px 36px rgba(46,36,7,0.12)' }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 22 }}
                  className="w-72 shrink-0 snap-start cursor-pointer rounded-[20px]"
                >
                  <EventCard
                    imageUrl={card.imageUrl}
                    name={card.name}
                    time={card.time}
                    date={card.date}
                    address={card.address}
                    priceLabel={card.priceLabel}
                    liked={isFavorite(favId)}
                    onLikeToggle={() => toggle(favId)}
                    friendsGoing={card.friendsGoing}
                  />
                </motion.div>
              )
            })}
      </div>

      {!isLast && <div className="mt-12.5 h-px w-full bg-stone-200" />}
    </motion.section>
  )
}

function ForYou() {
  const [recommendedEvents, setRecommendedEvents] = useState<Card[]>([])
  const [popularEvents, setPopularEvents] = useState<Card[]>([])
  const [happeningTodayEvents, setHappeningTodayEvents] = useState<Card[]>([])
  const [recentlyPostedEvents, setRecentlyPostedEvents] = useState<Card[]>([])
  const [allEvents, setAllEvents] = useState<Card[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedCard, setSelectedCard] = useState<Card | null>(null)

  const { user, isLoading: authLoading } = useAuth()
  const { promptSignIn } = useAuthPrompt()
  const navigate = useNavigate()

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/', { replace: true })
      promptSignIn()
    }
  }, [authLoading, user, navigate, promptSignIn])

  useEffect(() => {
    Promise.all([
      fetchForYouEvents(),
      fetchPopularEvents(),
      fetchHappeningTodayEvents(),
      fetchRecentlyPostedEvents(),
      fetchAllEvents(),
      fetchFriendsGoingMap().catch(() => new Map()),
    ])
      .then(([recommended, popular, happeningToday, recentlyPosted, all, friendsMap]) => {
        const enrich = (e: DbEvent): DbEvent => ({ ...e, friendsGoing: friendsMap.get(String(e.id)) ?? [] })
        setRecommendedEvents(recommended.map(enrich))
        setPopularEvents(popular.map(enrich))
        setHappeningTodayEvents(happeningToday.map(enrich))
        setRecentlyPostedEvents(recentlyPosted.map(enrich))
        setAllEvents(all.map(enrich))
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load events'))
      .finally(() => setLoading(false))
  }, [])

  const sections = useMemo(() => {
    const chunk = (offset: number, count = MAX_EVENTS_PER_ROW): Card[] =>
      Array.from(
        { length: Math.min(count, allEvents.length) },
        (_, i) => allEvents[(offset + i) % allEvents.length],
      )

    return [
      {
        title: 'Happening Now',
        cards: applyRailImages(
          happeningTodayEvents.length > 0
            ? happeningTodayEvents.slice(0, MAX_EVENTS_PER_ROW)
            : chunk(0),
        ),
      },
      {
        title: 'Recommended for you',
        cards: applyRailImages(
          recommendedEvents.length > 0 ? recommendedEvents.slice(0, MAX_EVENTS_PER_ROW) : chunk(0),
        ),
      },
      {
        title: 'Recently Posted Events',
        cards: applyRailImages(
          recentlyPostedEvents.length > 0
            ? recentlyPostedEvents.slice(0, MAX_EVENTS_PER_ROW)
            : chunk(Math.floor(allEvents.length / 3)),
        ),
      },
      {
        title: 'Popular Events In Los Angeles',
        cards: applyRailImages(
          popularEvents.length > 0
            ? popularEvents.slice(0, MAX_EVENTS_PER_ROW)
            : chunk(Math.floor((allEvents.length * 2) / 3)),
        ),
      },
    ]
  }, [allEvents, recommendedEvents, popularEvents, happeningTodayEvents, recentlyPostedEvents])

  if (loading) {
    return (
      <div className="flex min-h-[calc(100svh-73px)] items-center justify-center">
        <LoadingSpinner size="lg" label="Loading events…" />
      </div>
    )
  }

  return (
    <div className="relative min-h-screen z-1">
      <FloatingOrbs />

      {selectedCard && (
        <EventOverlay event={selectedCard} onClose={() => setSelectedCard(null)} />
      )}

      <div className="relative z-10 mx-auto max-w-328.25 px-16.25 pt-10 pb-16 space-y-12.5">
        {error && <p className="text-sm text-red-600">{error}</p>}
        {sections.map((section, idx) => (
          <Section
            key={section.title}
            title={section.title}
            cards={section.cards}
            isLast={idx === sections.length - 1}
            onCardSelect={setSelectedCard}
            loading={false}
            index={idx}
          />
        ))}
      </div>
    </div>
  )
}

export default ForYou
