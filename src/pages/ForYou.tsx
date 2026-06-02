import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import EventCard from '../components/EventCard'
import EventOverlay from '../components/EventOverlay'
import FloatingOrbs from '../components/FloatingOrbs'
import LoadingSpinner from '../components/LoadingSpinner'
import { fetchAllEvents, fetchForYouEvents, type DbEvent } from '../services/eventsApi'
import { fetchFriendsGoingMap } from '../services/friendsApi'
import { useFavorites } from '../context/FavoritesContext'
import { useAuth } from '../context/AuthContext'
import { useAuthPrompt } from '../context/AuthPromptContext'

type Card = DbEvent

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

  const scroll = (dir: 'left' | 'right') => {
    rowRef.current?.scrollBy({ left: dir === 'right' ? 340 : -340, behavior: 'smooth' })
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] as [number, number, number, number], delay: index * 0.1 }}
    >
      {/* Section header */}
      <div className="mb-7.5 flex items-center justify-between">
        <h2
          className="font-bold text-[30px] leading-none text-black"
          style={{ fontFamily: 'Geist, Inter, sans-serif' }}
        >
          {title}
        </h2>
        <div className="flex items-center gap-1.5">
          <motion.button
            type="button"
            onClick={() => scroll('left')}
            whileHover={{ scale: 1.1, backgroundColor: 'rgba(0,0,0,0.08)' }}
            whileTap={{ scale: 0.93 }}
            transition={{ type: 'spring', stiffness: 340, damping: 20 }}
            className="flex h-6.25 w-6.25 items-center justify-center rounded-full"
          >
            <ChevronLeft className="h-4 w-4 text-stone-700" strokeWidth={2} />
          </motion.button>
          <motion.button
            type="button"
            onClick={() => scroll('right')}
            whileHover={{ scale: 1.1, backgroundColor: 'rgba(0,0,0,0.08)' }}
            whileTap={{ scale: 0.93 }}
            transition={{ type: 'spring', stiffness: 340, damping: 20 }}
            className="flex h-6.25 w-6.25 items-center justify-center rounded-full"
          >
            <ChevronRight className="h-4 w-4 text-stone-700" strokeWidth={2} />
          </motion.button>
        </div>
      </div>

      {/* Card grid */}
      <div ref={rowRef} className="grid grid-cols-4 gap-8 overflow-x-hidden">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)
          : cards.map((card, i) => {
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
                  className="cursor-pointer rounded-[20px]"
                >
                  <EventCard
                    imageUrl={card.imageUrl}
                    name={card.name}
                    recommendationScore={card.recommendationScore}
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
    Promise.all([fetchForYouEvents(), fetchAllEvents(), fetchFriendsGoingMap().catch(() => new Map())])
      .then(([recommended, all, friendsMap]) => {
        const enrich = (e: DbEvent): DbEvent => ({ ...e, friendsGoing: friendsMap.get(String(e.id)) ?? [] })
        setRecommendedEvents(recommended.map(enrich))
        setAllEvents(all.map(enrich))
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load events'))
      .finally(() => setLoading(false))
  }, [])

  const chunk = (offset: number, count = 4): Card[] =>
    Array.from(
      { length: Math.min(count, allEvents.length) },
      (_, i) => allEvents[(offset + i) % allEvents.length],
    )

  const sections = [
    { title: 'Happening Now',                cards: chunk(0) },
    { title: 'Recommended for you',          cards: recommendedEvents.length > 0 ? recommendedEvents.slice(0, 4) : chunk(0) },
    { title: 'Recently Posted Events',       cards: chunk(Math.floor(allEvents.length / 3)) },
    { title: 'Popular Events In Los Angeles', cards: chunk(Math.floor((allEvents.length * 2) / 3)) },
  ]

  if (loading) {
    return (
      <div className="relative min-h-screen z-1 flex items-center justify-center">
        <FloatingOrbs />
        <div className="relative z-10">
          <LoadingSpinner size="lg" label="Loading events…" />
        </div>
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
