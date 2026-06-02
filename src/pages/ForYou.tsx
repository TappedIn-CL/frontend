import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import EventCard from "../components/EventCard";
import EventOverlay from "../components/EventOverlay";
import { fetchAllEvents, fetchForYouEvents, type DbEvent } from "../services/eventsApi";
import { textStyles } from "../styles/tokens";
import { useFavorites } from "../context/FavoritesContext";
import { useAuth } from "../context/AuthContext";

type Card = DbEvent;
const MAX_EVENTS_PER_ROW = 20;

function ScrollButton({
  direction,
  onClick,
}: {
  direction: "left" | "right";
  onClick: () => void;
}) {
  const Icon = direction === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={direction === "left" ? "Scroll events left" : "Scroll events right"}
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-stone-200 text-stone-700 transition hover:bg-stone-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-500"
    >
      <Icon className="h-5 w-5" strokeWidth={2.5} />
    </button>
  );
}

function CardSkeleton() {
  return (
    <div className="w-[280px] shrink-0 overflow-hidden rounded-[22px] bg-white shadow-[0_8px_20px_rgba(0,0,0,0.06)]">
      <div className="h-[160px] animate-pulse bg-stone-200" />
      <div className="space-y-2 p-4">
        <div className="h-4 w-2/3 animate-pulse rounded bg-stone-200" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-stone-100" />
        <div className="h-3 w-full animate-pulse rounded bg-stone-100" />
      </div>
    </div>
  );
}

function Section({
  title,
  cards,
  isLast,
  onCardSelect,
  loading,
}: {
  title: string;
  cards: Card[];
  isLast: boolean;
  onCardSelect: (card: Card) => void;
  loading: boolean;
}) {
  const { isFavorite, toggle } = useFavorites();
  const rowRef = useRef<HTMLDivElement>(null);
  const visibleCards = cards.slice(0, MAX_EVENTS_PER_ROW);

  const scrollRow = (direction: "left" | "right") => {
    rowRef.current?.scrollBy({
      left: direction === "left" ? -660 : 660,
      behavior: "smooth",
    });
  };

  return (
    <section className="px-5 py-10">
      <div className="mb-7 flex items-center justify-between gap-4">
        <h2 className={textStyles.sectionHeading}>{title}</h2>
        <div className="flex items-center gap-2">
          <ScrollButton direction="left" onClick={() => scrollRow("left")} />
          <ScrollButton direction="right" onClick={() => scrollRow("right")} />
        </div>
      </div>

      <div
        ref={rowRef}
        className="scrollbar-hide flex snap-x snap-mandatory gap-7.5 overflow-x-auto scroll-smooth pb-2"
      >
        {loading
          ? Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)
          : visibleCards.map((card, i) => {
              const favId = String(card.id);
              return (
                <div
                  role="button"
                  tabIndex={0}
                  key={`${card.id}-${i}`}
                  onClick={() => onCardSelect(card)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onCardSelect(card);
                    }
                  }}
                  className="block shrink-0 snap-start cursor-pointer text-left transition hover:-translate-y-0.5"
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
                  />
                </div>
              );
            })}
      </div>

      {!isLast && <div className="mt-10 h-px w-full bg-stone-300" />}
    </section>
  );
}

function ForYou() {
  const [recommendedEvents, setRecommendedEvents] = useState<Card[]>([]);
  const [allEvents, setAllEvents] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);

  useAuth();

  // Fetches recommendations once on mount.
  useEffect(() => {
    Promise.all([
      fetchForYouEvents(),
      fetchAllEvents(),
    ])
      .then(([recommended, all]) => {
        setRecommendedEvents(recommended);
        setAllEvents(all);
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load events"),
      )
      .finally(() => setLoading(false));
  }, []);

  const chunk = (offset: number, count = MAX_EVENTS_PER_ROW): Card[] =>
    Array.from(
      { length: Math.min(count, allEvents.length) },
      (_, i) => allEvents[(offset + i) % allEvents.length],
    );

  const sections = [
    {
      title: "Happening Now",
      cards: chunk(0),
    },
    {
      title: "Recommended for you",
      cards: recommendedEvents.length > 0 ? recommendedEvents.slice(0, MAX_EVENTS_PER_ROW) : chunk(0),
    },
    {
      title: "Recently posted events",
      cards: chunk(Math.floor(allEvents.length / 3)),
    },
    {
      title: "Popular events in Los Angeles",
      cards: chunk(Math.floor((allEvents.length * 2) / 3)),
    },
  ];

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(to bottom, #ffffff 0%, #ffe4d8 40%, #ffc9b5 100%)' }}>
      {selectedCard && (
        <EventOverlay
          event={selectedCard}
          onClose={() => setSelectedCard(null)}
        />
      )}

      <div className="mx-auto max-w-350 px-15 py-5">
        {error && (
          <p className="px-5 py-4 text-sm text-red-600">{error}</p>
        )}
        {sections.map((section, idx) => (
          <Section
            key={section.title}
            title={section.title}
            cards={section.cards}
            isLast={idx === sections.length - 1}
            onCardSelect={setSelectedCard}
            loading={loading}
          />
        ))}
      </div>
    </div>
  );
}

export default ForYou;
