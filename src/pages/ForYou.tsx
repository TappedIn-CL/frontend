import { Search } from "lucide-react";
import { useState } from "react";
import EventCard from "../components/EventCard";
import EventOverlay from "../components/EventOverlay";
import { mockEvents } from "../data/mockEvents";
import { textStyles } from "../styles/tokens";
import { useFavorites } from "../context/FavoritesContext";

type Card = {
  id: number;
  name: string;
  recommendationScore: number;
  time: string;
  date: string;
  address: string;
  imageUrl?: string;
  description?: string;
  vibe_tags?: string[];
  special_tags?: string[];
};

const sourceCards: Card[] = mockEvents.map((event, idx) => ({
  id: event.id,
  name: event.title,
  recommendationScore: 4.7 + (idx % 3) * 0.1,
  time: "6:00-9:00 PM",
  date: "04/22/2026",
  address: "330 De Neve Dr, Los Angeles, CA 90024",
  imageUrl: event.images?.[0],
  description: event.longDescription ?? event.description,
  vibe_tags: event.vibe_tags,
  special_tags: event.special_tags,
}));

const repeated = (offset: number, count = 4): Card[] =>
  Array.from(
    { length: count },
    (_, i) => sourceCards[(offset + i) % sourceCards.length],
  );

const sections: { title: string; cards: Card[] }[] = [
  { title: "Recommended for you", cards: repeated(0) },
  { title: "Recently posted events", cards: repeated(1) },
  { title: "Popular events in Los Angeles", cards: repeated(2) },
];

function SeeMoreButton() {
  return (
    <button
      type="button"
      className="inline-flex h-9.25 shrink-0 items-center justify-center gap-2.5 whitespace-nowrap rounded-[70px] bg-[#757575] px-5.25 py-1.75 font-semibold text-[15.4px] text-white transition hover:opacity-90"
    >
      <Search className="h-[18px] w-[18px]" strokeWidth={2.5} />
      See more
    </button>
  );
}

function Section({
  title,
  cards,
  isLast,
  onCardSelect,
}: {
  title: string;
  cards: Card[];
  isLast: boolean;
  onCardSelect: (card: Card) => void;
}) {
  const { isFavorite, toggle } = useFavorites();
  return (
    <section className="px-5 py-10">
      <div className="mb-7 flex items-center justify-between gap-4">
        <h2 className={textStyles.sectionHeading}>{title}</h2>
        <SeeMoreButton />
      </div>

      <div className="flex gap-7.5 overflow-x-auto pb-2">
        {cards.map((card, i) => {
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
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);

  return (
    <div className="bg-white">
      {selectedCard && (
        <EventOverlay
          event={selectedCard}
          onClose={() => setSelectedCard(null)}
        />
      )}

      <div className="mx-auto max-w-350 px-15 py-5">
        {sections.map((section, idx) => (
          <Section
            key={section.title}
            title={section.title}
            cards={section.cards}
            isLast={idx === sections.length - 1}
            onCardSelect={setSelectedCard}
          />
        ))}
      </div>
    </div>
  );
}

export default ForYou;
