import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import EventCard from "../components/EventCard";
import EventOverlay from "../components/EventOverlay";
import { fetchAllEvents, fetchForYouEvents, type DbEvent } from "../services/eventsApi";
import { textStyles } from "../styles/tokens";
import { useFavorites } from "../context/FavoritesContext";
import { useAuth } from "../context/AuthContext";
import { useFriendAttendance, type AttendingFriend } from "../hooks/useFriendAttendance";

type Card = DbEvent;

function SeeMoreButton() {
  return (
    <button
      type="button"
      className="inline-flex h-9.25 shrink-0 items-center justify-center gap-2.5 whitespace-nowrap rounded-[70px] bg-[#f6ad23] px-5.25 py-1.75 font-semibold text-[15.4px] text-white transition hover:opacity-90"
    >
      <Search className="h-[18px] w-[18px]" strokeWidth={2.5} />
      See more
    </button>
  );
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
  getFriendsAttending,
}: {
  title: string;
  cards: Card[];
  isLast: boolean;
  onCardSelect: (card: Card) => void;
  loading: boolean;
  getFriendsAttending: (eventId: string) => AttendingFriend[];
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
                    friendsAttending={getFriendsAttending(favId)}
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

  useAuth();
  const getFriendsAttending = useFriendAttendance();

  useEffect(() => {
    Promise.all([fetchForYouEvents(), fetchAllEvents()])
      .then(([recommended, all]) => {
        setRecommendedEvents(recommended)
        setAllEvents(all)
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
            loading={loading}
            getFriendsAttending={getFriendsAttending}
          />
        ))}
      </div>
    </div>
  )
}

export default ForYou
