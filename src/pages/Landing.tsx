import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import FloatingOrbs from "../components/FloatingOrbs";
import { Heart, SlidersHorizontal } from "lucide-react";
import { useLocation } from "react-router-dom";
import { APIProvider, AdvancedMarker, Map } from "@vis.gl/react-google-maps";
import EventOverlay from "../components/EventOverlay";
import FilterModal, { MAX_PRICE } from "../components/FilterModal";
import LoadingSpinner from "../components/LoadingSpinner";
import type { FilterState } from "../components/FilterModal";
import { useFavorites } from "../context/FavoritesContext";
import { useAuth } from "../context/AuthContext";
import { useAuthPrompt } from "../context/AuthPromptContext";
import { runAgentSearch, type UIFilters } from "../features/search/agentSearch";
import { useLocation as useGeoLocation } from "../context/LocationContext";
import { applyRailImages } from "../lib/categoryEventImages";
import { mockEvents } from "../data/mockEvents";
// ─── constants ────────────────────────────────────────────────────────────────

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? "";
const GOOGLE_MAPS_ID = import.meta.env.VITE_GOOGLE_MAPS_ID ?? "tappedin_map";
const LA_CENTER = { lat: 34.05, lng: -118.3 };

const VIBE_CHIPS = [
  ["Happening Now", "Chill", "Hype", "Adventurous", "Nightlife", "Comedy"],
  ["With Friends", "Creative", "Foodie", "Cozy", "Date Night", "Music"],
] as const;

// ─── types ────────────────────────────────────────────────────────────────────

type SearchEvent = {
  id: string;
  imageUrl?: string;
  imageVariant?: number;
  name: string;
  time: string;
  date: string;
  address: string;
  category: string;
  description: string;
  tags: string[];
  vibe_tags?: string[];
  special_tags?: string[];
  locationName: string;
  priceLabel: string;
  marker: { top: string; left: string };
  coords: { lat: number; lng: number };
};

type ChatTurn = {
  id: number;
  query: string;
  results: SearchEvent[];
  isLoading?: boolean;
  phase?: string;
  error?: string;
  // Set on turns produced by the Happening Now button so the toggle-off path
  // can drop the right turn without depending on the query string.
  isHappeningNow?: boolean;
};

type TransitionPhase = "idle" | "docking" | "chat" | "map";

// ─── mock data ────────────────────────────────────────────────────────────────

const searchEvents: SearchEvent[] = [
  {
    id: "1",
    imageUrl:
      "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=800&q=80",
    name: "Sunset Mixer",
    time: "6:00-9:00 PM",
    date: "04/22/2026",
    address: "330 De Neve Dr, Los Angeles, CA 90024",
    category: "Social",
    description:
      "A mellow rooftop social with city views and easy conversation.",
    tags: ["rooftop", "relaxing", "social", "sunset"],
    vibe_tags: ["chill", "social"],
    special_tags: ["21+", "Rooftop"],
    locationName: "Westwood",
    priceLabel: "$24",
    marker: { top: "26%", left: "34%" },
    coords: { lat: 34.071, lng: -118.4504 },
  },
  {
    id: "2",
    imageUrl:
      "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=800&q=80",
    name: "Rooftop DJ Night",
    time: "9:00-11:30 PM",
    date: "04/24/2026",
    address: "500 S Grand Ave, Los Angeles, CA 90071",
    category: "Nightlife",
    description:
      "An upbeat downtown set with dancing, lounge seating, and skyline views.",
    tags: ["dj", "nightlife", "music", "downtown"],
    vibe_tags: ["hype", "energetic"],
    special_tags: ["21+", "Late Night"],
    locationName: "DTLA",
    priceLabel: "$32",
    marker: { top: "52%", left: "57%" },
    coords: { lat: 34.0506, lng: -118.2545 },
  },
  {
    id: "3",
    imageUrl:
      "https://images.unsplash.com/photo-1517457373958-b7bdd4587205?w=800&q=80",
    name: "Sound Bath Social",
    time: "7:00-8:30 PM",
    date: "04/26/2026",
    address: "8512 Melrose Ave, West Hollywood, CA 90069",
    category: "Wellness",
    description:
      "Soft lighting, guided breathwork, and a low-key post-session hang.",
    tags: ["wellness", "relaxing", "self-care", "sound bath"],
    vibe_tags: ["chill", "intimate"],
    special_tags: ["All Ages", "Limited Capacity"],
    locationName: "West Hollywood",
    priceLabel: "$18",
    marker: { top: "33%", left: "46%" },
    coords: { lat: 34.0837, lng: -118.3742 },
  },
  {
    id: "4",
    imageUrl: mockEvents[1]?.images?.[0],
    name: "DTLA Coffee Crawl",
    time: "10:00 AM-12:30 PM",
    date: "04/25/2026",
    address: "Arts District, Los Angeles, CA 90013",
    category: "Food",
    description:
      "Three cafe stops, easy walking, and a social Saturday morning pace.",
    tags: ["coffee", "food", "weekend", "arts district"],
    vibe_tags: ["social", "creative"],
    special_tags: ["Free Entry", "Dog Friendly"],
    locationName: "Arts District",
    priceLabel: "$12",
    marker: { top: "58%", left: "61%" },
    coords: { lat: 34.0418, lng: -118.2354 },
  },
  {
    id: "5",
    imageUrl: mockEvents[2]?.images?.[0],
    name: "Venice Boardwalk Run Club",
    time: "8:00-9:30 AM",
    date: "04/27/2026",
    address: "1800 Ocean Front Walk, Venice, CA 90291",
    category: "Fitness",
    description:
      "A social oceanfront run followed by smoothies and conversation.",
    tags: ["fitness", "outdoors", "run club", "social"],
    vibe_tags: ["energetic", "social"],
    special_tags: ["Free", "All Paces Welcome"],
    locationName: "Venice",
    priceLabel: "Free",
    marker: { top: "72%", left: "22%" },
    coords: { lat: 33.987, lng: -118.473 },
  },
  {
    id: "6",
    imageUrl: mockEvents[0]?.images?.[0],
    name: "Silver Lake Sunset Picnic",
    time: "6:30-8:30 PM",
    date: "04/23/2026",
    address: "2450 Glendale Blvd, Los Angeles, CA 90039",
    category: "Outdoors",
    description: "Blankets, acoustic music, and a casual golden-hour meetup.",
    tags: ["outdoors", "sunset", "picnic", "relaxing"],
    vibe_tags: ["chill", "social"],
    special_tags: ["All Ages", "BYO Food & Drinks"],
    locationName: "Silver Lake",
    priceLabel: "$10",
    marker: { top: "40%", left: "54%" },
    coords: { lat: 34.1099, lng: -118.2604 },
  },
];

// ─── interactive background ───────────────────────────────────────────────────

// ─── search bar ───────────────────────────────────────────────────────────────

function SearchBarShell({
  value,
  onChange,
  placeholder,
  submitLabel,
  onFilterClick,
  onHappeningNowClick,
  happeningNowActive = false,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  submitLabel: string;
  onFilterClick?: () => void;
  onHappeningNowClick?: () => void;
  happeningNowActive?: boolean;
}) {
  return (
    <motion.div
      whileHover={{ scale: 1.015, boxShadow: '0 8px 40px rgba(246,173,35,0.2), 0 2px 12px rgba(46,36,7,0.08)' }}
      transition={{ type: 'spring', stiffness: 300, damping: 22 }}
      className="flex items-center gap-3 rounded-full border border-white/80 bg-white pl-4 pr-2 py-2 shadow-[0_4px_30px_-4px_rgba(46,36,7,0.10),inset_0_1px_0_rgba(255,255,255,0.9)]"
    >
      <motion.button
        type="button"
        aria-label="Open filters"
        onClick={onFilterClick}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.94 }}
        className="flex-none rounded-full bg-black p-2 text-white"
      >
        <SlidersHorizontal className="h-[18px] w-[18px]" />
      </motion.button>

      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={submitLabel}
        className="w-full border-0 bg-transparent text-[15px] font-medium text-stone-800 outline-none placeholder:text-stone-400 placeholder:font-normal"
      />

      <motion.button
        type="button"
        aria-label="Show events happening now"
        aria-pressed={happeningNowActive}
        onClick={onHappeningNowClick}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.96 }}
        className={`flex flex-none items-center gap-2 rounded-full px-4 py-2.5 text-[14px] font-medium shadow-[0_2px_8px_rgba(0,0,0,0.08)] transition-colors duration-200 ${
          happeningNowActive
            ? "bg-stone-900 text-white"
            : "bg-[#f3f4f8] text-stone-800 hover:bg-stone-200"
        }`}
      >
        <span className="relative flex h-3.5 w-3.5 flex-none items-center justify-center">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
        </span>
        <span className="whitespace-nowrap">Happening Now</span>
      </motion.button>
    </motion.div>
  );
}


// ─── result card ──────────────────────────────────────────────────────────────

function ResultCard({
  event,
  onOpen,
  liked,
  onToggleLike,
}: {
  event: SearchEvent;
  onOpen: () => void;
  liked: boolean;
  onToggleLike: () => void;
}) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2, boxShadow: "0 16px 40px rgba(46,36,7,0.12)" }}
      whileTap={{ scale: 0.99 }}
      onClick={onOpen}
      className="cursor-pointer overflow-hidden rounded-2xl bg-white shadow-[0_6px_20px_rgba(46,36,7,0.07)] transition-shadow duration-200"
    >
      <div className="grid sm:grid-cols-[160px_minmax(0,1fr)]">
        <div className="relative h-[140px] bg-stone-100 sm:h-full">
          {event.imageUrl && (
            <img
              src={event.imageUrl}
              alt={event.name}
              className="h-full w-full object-cover"
            />
          )}
          <motion.button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleLike();
            }}
            whileHover={{ scale: 1.15 }}
            whileTap={{ scale: 0.9 }}
            aria-label={liked ? "Remove from saved" : "Save event"}
            className="absolute right-2.5 top-2.5 rounded-full bg-white/90 p-1.5 shadow-sm"
          >
            <Heart
              className="h-3.5 w-3.5 text-stone-800"
              strokeWidth={2}
              fill={liked ? "currentColor" : "none"}
            />
          </motion.button>
        </div>
        <div className="flex flex-col gap-2.5 p-4">
          <div>
            <p className="font-semibold tracking-tight text-black leading-snug">
              {event.name}
            </p>
            <p className="mt-0.5 text-[13px] text-stone-500">
              {event.category} · {event.locationName}
            </p>
          </div>
          <p className="text-[13px] leading-5 text-stone-600 line-clamp-2">
            {event.description}
          </p>
          <div className="text-[12px] text-stone-400 space-y-0.5">
            <p>
              {event.time} · {event.date}
            </p>
            <p className="truncate">{event.address}</p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ─── main component ───────────────────────────────────────────────────────────

function Landing() {
  const location = useLocation();
  const [query, setQuery] = useState("");
  const [selectedChips, setSelectedChips] = useState<string[]>([]);
  const [chatTurns, setChatTurns] = useState<ChatTurn[]>([]);
  const { isFavorite, toggle: toggleFavorite } = useFavorites();
  const { user } = useAuth();
  const { promptSignIn } = useAuthPrompt();
  const { requestLocation } = useGeoLocation();
  const [selectedEvent, setSelectedEvent] = useState<SearchEvent | null>(null);
  const [transitionPhase, setTransitionPhase] =
    useState<TransitionPhase>("idle");
  const [filterOpen, setFilterOpen] = useState(false);
  const [happeningNowActive, setHappeningNowActive] = useState(false);
  const [filters, setFilters] = useState<FilterState>({
    category: "All",
    priceMin: 0,
    priceMax: MAX_PRICE,
    showFreeOnly: false,
    dateFrom: null,
    dateTo: null,
    location: "",
  });
  const transitionTimeouts = useRef<number[]>([]);

  const showResults = chatTurns.length > 0;
  const latestTurn = chatTurns.at(-1) ?? null;
  const filteredEvents = latestTurn?.results ?? [];
  const isDockingComposer = transitionPhase !== "idle";
  const showChatShell = transitionPhase === "chat" || transitionPhase === "map";
  const showMapPanel = transitionPhase === "map";

  useEffect(
    () => () => {
      transitionTimeouts.current.forEach((id) => window.clearTimeout(id));
    },
    [],
  );

  useEffect(() => {
    if (!location.state || typeof location.state !== "object") return;
    if (!("resetLanding" in location.state)) return;
    const id = window.setTimeout(() => {
      setQuery("");
      setChatTurns([]);
      setTransitionPhase("idle");
      setHappeningNowActive(false);
    }, 0);
    return () => window.clearTimeout(id);
  }, [location.state]);

  const getFilteredEvents = (searchQuery: string) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return searchEvents.filter((event) => {
      const matchesQuery = [
        event.name,
        event.description,
        event.address,
        event.category,
        event.locationName,
        ...event.tags,
      ].some((field) => field.toLowerCase().includes(q));
      const matchesCategory =
        filters.category === "All" ||
        event.category.toLowerCase().includes(filters.category.toLowerCase()) ||
        event.tags.some((tag) =>
          tag.toLowerCase().includes(filters.category.toLowerCase()),
        );
      const price =
        event.priceLabel.toLowerCase() === "free"
          ? 0
          : Number(event.priceLabel.replace(/[^0-9.]/g, ""));
      const matchesPrice =
        Number.isFinite(price) &&
        price >= filters.priceMin &&
        price <= filters.priceMax &&
        (!filters.showFreeOnly || price === 0);
      const locationFilter = filters.location.trim().toLowerCase();
      const matchesLocation =
        !locationFilter ||
        event.locationName.toLowerCase().includes(locationFilter) ||
        event.address.toLowerCase().includes(locationFilter);
      return matchesQuery && matchesCategory && matchesPrice && matchesLocation;
    });
  };

  const runMockSearch = (searchQuery: string): Promise<SearchEvent[]> =>
    new Promise((resolve) =>
      setTimeout(
        () => resolve(applyRailImages(getFilteredEvents(searchQuery))),
        400,
      ),
    );

  // Map the FilterModal state onto the backend ui_filters contract. Price
  // bounds are only sent when the user narrowed that side of the slider, so an
  // untouched slider adds no price constraint; free-only overrides the slider.
  const buildUiFilters = (f: FilterState): UIFilters => {
    const out: UIFilters = {};
    if (f.category && f.category !== "All") out.category = f.category;
    if (f.showFreeOnly) {
      out.show_free_only = true;
    } else {
      if (f.priceMin > 0) out.price_min = f.priceMin;
      if (f.priceMax < MAX_PRICE) out.price_max = f.priceMax;
    }
    if (f.dateFrom) out.date_from = f.dateFrom;
    if (f.dateTo) out.date_to = f.dateTo;
    return out;
  };

  // Runs the agent search for an existing chat turn and streams results into
  // it. Shared by submitPrompt (new turn) and the filter Save handler (re-runs
  // the latest turn in place so applying filters updates results, not appends).
  const runSearchForTurn = async (
    turnId: number,
    searchQuery: string,
    chipsForRequest: string[],
    uiFilters: UIFilters,
  ) => {
    // Prompt for location on submit (first time only); resolves with real
    // coords or the UCLA fallback on denial — never blocks the search.
    const { lat, lng } = await requestLocation();
    await runAgentSearch(
      {
        query: searchQuery,
        chips: chipsForRequest,
        user_lat: lat,
        user_lng: lng,
        ui_filters: uiFilters,
      },
      {
        onPhase: (phase) =>
          setChatTurns((prev) =>
            prev.map((t) => (t.id === turnId ? { ...t, phase } : t)),
          ),
        onResults: (results) =>
          setChatTurns((prev) =>
            prev.map((t) =>
              t.id === turnId
                ? {
                    ...t,
                    results: applyRailImages(results),
                    isLoading: false,
                    phase: undefined,
                  }
                : t,
            ),
          ),
        onError: (message) =>
          setChatTurns((prev) =>
            prev.map((t) =>
              t.id === turnId
                ? { ...t, isLoading: false, error: message, phase: undefined }
                : t,
            ),
          ),
      },
      runMockSearch,
    );
  };

  const submitPrompt = async (
    nextPrompt: string,
    source: "search" | "chat",
  ) => {
    const trimmed = nextPrompt.trim();
    if (!trimmed) return;
    if (!user) { promptSignIn(); return; }
    transitionTimeouts.current.forEach((id) => window.clearTimeout(id));
    transitionTimeouts.current = [];
    setHappeningNowActive(false);
    const turnId = Date.now();
    const isFirstTurn = chatTurns.length === 0;
    setChatTurns((prev) => [
      ...prev,
      {
        id: turnId,
        query: trimmed,
        results: [],
        isLoading: true,
        phase: "Searching events...",
      },
    ]);
    if (isFirstTurn) {
      setTransitionPhase("docking");
      transitionTimeouts.current = [
        window.setTimeout(() => setTransitionPhase("chat"), 260),
        window.setTimeout(() => setTransitionPhase("map"), 1160),
      ];
    } else {
      setTransitionPhase("map");
    }
    setQuery("");
    const chipsForRequest = source === "search" ? selectedChips : [];
    if (source === "search") setSelectedChips([]);
    await runSearchForTurn(turnId, trimmed, chipsForRequest, buildUiFilters(filters));
  };

  const handleSearchSubmit = () => submitPrompt(query, "search");

  const handleHappeningNowClick = async () => {
    if (!user) { promptSignIn(); return; }
    // Toggle OFF: drop the most recent happening-now turn so the user returns
    // to whatever search they had before clicking the button (or the empty
    // chat if this was their first turn).
    if (happeningNowActive) {
      setHappeningNowActive(false);
      setChatTurns((prev) => {
        for (let i = prev.length - 1; i >= 0; i--) {
          if (prev[i].isHappeningNow) return [...prev.slice(0, i), ...prev.slice(i + 1)];
        }
        return prev;
      });
      return;
    }
    transitionTimeouts.current.forEach((id) => window.clearTimeout(id));
    transitionTimeouts.current = [];
    // If the user typed a query before clicking, honor it ("house music" +
    // Happening Now → house-music events happening now). Otherwise show all
    // in-progress events. Either way, happeningNow=true forces the time filter.
    const typed = query.trim();
    const effectiveQuery = typed || "Events happening now";
    const turnId = Date.now();
    const isFirstTurn = chatTurns.length === 0;
    setHappeningNowActive(true);
    setChatTurns((prev) => [
      ...prev,
      {
        id: turnId,
        query: effectiveQuery,
        results: [],
        isLoading: true,
        phase: "Finding events in progress...",
        isHappeningNow: true,
      },
    ]);
    if (isFirstTurn) {
      setTransitionPhase("docking");
      transitionTimeouts.current = [
        window.setTimeout(() => setTransitionPhase("chat"), 260),
        window.setTimeout(() => setTransitionPhase("map"), 1160),
      ];
    } else {
      setTransitionPhase("map");
    }
    setQuery("");
    setSelectedChips([]);
    const { lat, lng } = await requestLocation();
    await runAgentSearch(
      {
        query: effectiveQuery,
        chips: [],
        user_lat: lat,
        user_lng: lng,
        happeningNow: true,
      },
      {
        onPhase: (phase) =>
          setChatTurns((prev) =>
            prev.map((t) => (t.id === turnId ? { ...t, phase } : t)),
          ),
        onResults: (results) =>
          setChatTurns((prev) =>
            prev.map((t) =>
              t.id === turnId
                ? {
                    ...t,
                    results: applyRailImages(results),
                    isLoading: false,
                    phase: undefined,
                  }
                : t,
            ),
          ),
        onError: (message) =>
          setChatTurns((prev) =>
            prev.map((t) =>
              t.id === turnId
                ? { ...t, isLoading: false, error: message, phase: undefined }
                : t,
            ),
          ),
      },
      runMockSearch,
    );
  };

  return (
    <section
      className="relative z-1"
      style={{
        // Idle state: transparent — the Layout gradient shows through
        // Results state: own gradient so the map/chat bg looks right
        background: showResults || isDockingComposer
          ? "linear-gradient(170deg, #fff 0%, #fff8f0 60%, #ffecd0 100%)"
          : "transparent",
        minHeight: "calc(100svh - 73px)",
        height: showResults || isDockingComposer ? "calc(100svh - 73px)" : undefined,
        paddingLeft: showResults || isDockingComposer ? undefined : "1.5rem",
        paddingRight: showResults || isDockingComposer ? undefined : "1.5rem",
        paddingTop: showResults || isDockingComposer ? undefined : "2rem",
        paddingBottom: showResults || isDockingComposer ? undefined : "2rem",
        transition: "background 0.6s ease",
      }}
    >
      {/* Always-present background orbs */}
      <FloatingOrbs />

      <FilterModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        onSave={(f) => {
          setFilters(f);
          // Re-run the most recent query with the new filters, updating that
          // turn in place rather than appending a redundant one. Pass `f`
          // explicitly so we don't read stale filter state from setFilters.
          const latest = chatTurns.at(-1);
          if (!latest) return;
          setHappeningNowActive(false);
          setChatTurns((prev) =>
            prev.map((t) =>
              t.id === latest.id
                ? { ...t, isLoading: true, phase: "Applying filters…", error: undefined }
                : t,
            ),
          );
          void runSearchForTurn(latest.id, latest.query, [], buildUiFilters(f));
        }}
        initial={filters}
      />
      {selectedEvent && (
        <EventOverlay
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
        />
      )}

      <AnimatePresence mode="wait">
        {showResults || isDockingComposer ? (
          // ── Results view ────────────────────────────────────────────────────
          <motion.div
            key="results"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="mx-auto flex h-full max-w-[1600px] gap-5 px-6 py-6 pb-24 md:px-8 md:pb-28"
          >
            {/* Chat panel */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={
                showChatShell ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }
              }
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="flex min-h-0 flex-1 flex-col rounded-[28px] border border-white/60 bg-white/85 shadow-[0_20px_60px_rgba(46,36,7,0.09)] backdrop-blur-md md:max-w-[57%]"
            >
              <div className="px-5 pt-5 pb-3 border-b border-stone-100/80">
                <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                  Recommendations
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 space-y-6">
                {chatTurns.map((turn, index) => {
                  const hasResults = turn.results.length > 0;
                  const label = turn.query || "something fun";

                  return (
                    <div key={turn.id} className="flex flex-col gap-3">
                      {/* User bubble */}
                      <div className="flex justify-end">
                        <motion.div
                          initial={{ opacity: 0, x: 10, scale: 0.97 }}
                          animate={{ opacity: 1, x: 0, scale: 1 }}
                          transition={{ duration: 0.25 }}
                          className="max-w-[76%] rounded-[20px] rounded-tr-[6px] bg-stone-900 px-4 py-3 text-[13.5px] font-medium text-white shadow-[0_8px_24px_rgba(0,0,0,0.18)]"
                        >
                          {turn.query}
                        </motion.div>
                      </div>

                      {/* Assistant reply */}
                      <div className="flex justify-start">
                        <motion.div
                          initial={{ opacity: 0, x: -10, scale: 0.97 }}
                          animate={{ opacity: 1, x: 0, scale: 1 }}
                          transition={{ duration: 0.3, delay: 0.08 }}
                          className="max-w-[90%] rounded-[22px] rounded-tl-[6px] border border-[#f6c89a]/30 bg-[#fff8f0] px-5 py-4 text-[13.5px] text-stone-700 shadow-[0_8px_28px_rgba(46,36,7,0.08)]"
                        >
                          {turn.isLoading ? (
                            <LoadingSpinner size="sm" label="Loading events..." />
                          ) : turn.error ? (
                            <p className="text-[14px] leading-6 text-red-500">
                              {turn.error}
                            </p>
                          ) : hasResults ? (
                            <>
                              <p className="text-[14px] leading-6 text-stone-600 mb-3">
                                Here are some{" "}
                                <span className="font-medium text-stone-800">
                                  "{label}"
                                </span>{" "}
                                events that feel like a good match.
                              </p>
                              <div className="space-y-2.5">
                                {turn.results.map((event) => (
                                  <ResultCard
                                    key={event.id}
                                    event={event}
                                    onOpen={() => setSelectedEvent(event)}
                                    liked={isFavorite(event.id)}
                                    onToggleLike={() =>
                                      toggleFavorite(event.id)
                                    }
                                  />
                                ))}
                              </div>
                            </>
                          ) : (
                            <p className="text-[14px] leading-6 text-stone-400">
                              No events match. Try removing a filter or
                              expanding your search.
                            </p>
                          )}
                        </motion.div>
                      </div>

                      {index === chatTurns.length - 1 && hasResults && (
                        <motion.div
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.2 }}
                          className="flex justify-start"
                        >
                          <div className="max-w-[66%] rounded-[18px] rounded-tl-[6px] bg-white px-4 py-3 text-[13px] leading-5 text-stone-500 shadow-[0_6px_16px_rgba(46,36,7,0.06)]">
                            Want me to make this more chill, more social, or
                            more last-minute?
                          </div>
                        </motion.div>
                      )}
                    </div>
                  );
                })}
              </div>
            </motion.div>

            {/* Map panel */}
            <motion.aside
              initial={{ opacity: 0, x: 20 }}
              animate={
                showMapPanel ? { opacity: 1, x: 0 } : { opacity: 0, x: 20 }
              }
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="relative hidden min-h-0 flex-1 overflow-hidden rounded-[28px] border border-white/60 bg-[#f5ede0] shadow-[0_20px_60px_rgba(46,36,7,0.09)] md:block"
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
                        onClick={() => setSelectedEvent(event)}
                      >
                        <motion.div
                          whileHover={{ scale: 1.1 }}
                          className="rounded-full bg-stone-900 px-3 py-1.5 text-xs font-bold text-white shadow-[0_4px_16px_rgba(0,0,0,0.25),0_0_0_2px_rgba(255,255,255,0.9)] cursor-pointer tracking-wide"
                        >
                          {event.priceLabel}
                        </motion.div>
                      </AdvancedMarker>
                    ))}
                  </Map>
                </APIProvider>
              ) : (
                <div className="flex h-full w-full items-center justify-center p-10 text-center">
                  <div className="max-w-sm space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-500">
                      Map not configured
                    </p>
                    <p className="text-sm text-stone-600">
                      Add{" "}
                      <code className="rounded bg-stone-200 px-1 py-0.5 text-xs">
                        VITE_GOOGLE_MAPS_API_KEY
                      </code>{" "}
                      to{" "}
                      <code className="rounded bg-stone-200 px-1 py-0.5 text-xs">
                        frontend/.env
                      </code>
                    </p>
                  </div>
                </div>
              )}
            </motion.aside>
          </motion.div>
        ) : (
          // ── Hero / idle state ────────────────────────────────────────────────
          <motion.div
            key="hero"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="relative mx-auto max-w-7xl"
          >
            <div className="mx-auto flex min-h-[calc(100svh-148px)] max-w-4xl flex-col items-center justify-center pb-8 text-center">
              {/* Heading */}
              <motion.h1
                initial={{ opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className="text-[2.75rem] font-bold tracking-tight text-black md:text-[3.25rem] leading-[1.02]"
              >
                Search for events based on your vibe
              </motion.h1>

              {/* Subtitle */}
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.6,
                  ease: [0.22, 1, 0.36, 1],
                  delay: 0.1,
                }}
                className="mt-6 text-[1rem] font-medium text-stone-400 max-w-sm mx-auto"
              >
                Type your vibe to discover events tailored just for you.
              </motion.p>

              {/* Search bar */}
              <motion.form
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.6,
                  ease: [0.22, 1, 0.36, 1],
                  delay: 0.2,
                }}
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSearchSubmit();
                }}
                className="mt-7 w-full max-w-[42rem] px-4 md:px-0"
              >
                <SearchBarShell
                  value={query}
                  onChange={setQuery}
                  placeholder="I want something relaxing for next weekend..."
                  submitLabel="Search events"
                  onFilterClick={() => setFilterOpen(true)}
                  onHappeningNowClick={handleHappeningNowClick}
                  happeningNowActive={happeningNowActive}
                />
              </motion.form>

              {/* Vibe chips */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.55,
                  ease: [0.22, 1, 0.36, 1],
                  delay: 0.32,
                }}
                className="mt-5 flex flex-col items-center gap-2.5"
              >
                {VIBE_CHIPS.map((row, rowIdx) => (
                  <div
                    key={rowIdx}
                    className="flex flex-wrap justify-center gap-2"
                  >
                    {row.map((tag) => {
                      const isSelected = selectedChips.includes(tag);
                      return (
                        <motion.button
                          key={tag}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() =>
                            setSelectedChips((prev) =>
                              prev.includes(tag)
                                ? prev.filter((t) => t !== tag)
                                : [...prev, tag],
                            )
                          }
                          whileHover={{
                            y: -2,
                            boxShadow: "0 8px 20px rgba(46,36,7,0.10)",
                          }}
                          whileTap={{ scale: 0.95 }}
                          className={`rounded-full px-5 py-2.5 text-[14px] font-semibold leading-none transition-all duration-150 ${
                            isSelected
                              ? "bg-stone-900 text-white shadow-[0_4px_16px_rgba(0,0,0,0.2)]"
                              : "border border-black/8 bg-white text-stone-700 shadow-[0_2px_10px_rgba(46,36,7,0.06)] hover:border-black/15 hover:shadow-[0_4px_16px_rgba(46,36,7,0.1)]"
                          }`}
                        >
                          {tag}
                        </motion.button>
                      );
                    })}
                  </div>
                ))}
              </motion.div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Docked search bar in results mode */}
      {(showResults || isDockingComposer) && (
        <motion.form
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
          onSubmit={(e) => {
            e.preventDefault();
            handleSearchSubmit();
          }}
          className="absolute z-20 px-6 md:px-8 landing-search-bar-docked"
        >
          <SearchBarShell
            value={query}
            onChange={setQuery}
            placeholder="Refine the search, map area, or mood..."
            submitLabel="Send message"
            onFilterClick={() => setFilterOpen(true)}
            onHappeningNowClick={handleHappeningNowClick}
            happeningNowActive={happeningNowActive}
          />
        </motion.form>
      )}
    </section>
  );
}

export default Landing;
