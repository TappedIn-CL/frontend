import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import EventCard from "../components/EventCard";
import EventOverlay from "../components/EventOverlay";
import { fetchAllEvents, fetchForYouEvents, type DbEvent } from "../services/eventsApi";
import { textStyles } from "../styles/tokens";
import { useFavorites } from "../context/FavoritesContext";
import { useAuth } from "../context/AuthContext";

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
  return (
    <section className="px-5 py-10">
      <div className="mb-7 flex items-center justify-between gap-4">
        <h2 className={textStyles.sectionHeading}>{title}</h2>
        <SeeMoreButton />
      </div>

      <div className="flex gap-7.5 overflow-x-auto pb-2">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)
          : cards.map((card, i) => {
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
                  className="block shrink-0 cursor-pointer text-left transition hover:-translate-y-0.5"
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

  const { profile } = useAuth();
  const { favorites } = useFavorites();

  // Keeps the ref in sync with the latest favorites on every heart toggle.
  // This is cheap — just one assignment, no fetch triggered.
  const favoritesRef = useRef(favorites);
  useEffect(() => {
    favoritesRef.current = favorites;
  }, [favorites]);

  // Fetches recommendations only on mount, navigation, or interest change.
  // Reads favoritesRef.current for the latest favorites without subscribing to them.
  useEffect(() => {
    const interests = profile?.interests ?? [];
    const favoriteIds = Array.from(favoritesRef.current);

    Promise.all([
      fetchForYouEvents(interests, favoriteIds),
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
  }, [profile?.interests]);

  const chunk = (offset: number, count = 4): Card[] =>
    Array.from(
      { length: Math.min(count, allEvents.length) },
      (_, i) => allEvents[(offset + i) % allEvents.length],
    );

  const sections = [
    {
      title: "Recommended for you",
      cards: recommendedEvents.length > 0 ? recommendedEvents.slice(0, 4) : chunk(0),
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
