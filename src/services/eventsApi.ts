import { supabase } from './supabaseClient'
import api from '../api'
import type { FriendUser } from './friendsApi'
import { hasValidCoords } from '../lib/staticMapUrl'

type RawEvent = {
  id: string
  title: string
  description: string | null
  date: string | null
  cost: number | null
  location: string | null
  latitude?: number | null
  longitude?: number | null
  category: string
  special_tags: string | string[] | null
  vibe_tags: string | string[] | null
}

function dbEventCoords(
  id: string,
  idx: number,
  lat?: number | null,
  lng?: number | null,
): { lat: number; lng: number } {
  if (hasValidCoords(lat, lng)) {
    return { lat: lat!, lng: lng! }
  }
  return pseudoCoords(id, idx)
}

export type DbEvent = {
  id: string
  name: string
  description: string
  date: string
  time: string
  address: string
  locationName: string
  category: string
  priceLabel: string
  special_tags: string[]
  vibe_tags: string[]
  tags: string[]
  imageUrl?: string
  imageVariant?: number
  coords: { lat: number; lng: number }
  /** Real lat/lng for maps — omitted when only pseudo coords exist */
  mapCoords?: { lat: number; lng: number }
  marker: { top: string; left: string }
  friendsGoing?: FriendUser[]
}

const LA_CENTER = { lat: 34.05, lng: -118.3 }

/** Postgres stores scraped event times as naive UTC; treat missing offsets as UTC. */
export function parseUtcIso(iso: string | null): Date | null {
  if (!iso) return null
  const trimmed = iso.trim().replace(' ', 'T')
  if (!trimmed) return null

  if (/[zZ]$/.test(trimmed) || /[+-]\d{2}:\d{2}$/.test(trimmed)) {
    const d = new Date(trimmed)
    return Number.isNaN(d.getTime()) ? null : d
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const d = new Date(`${trimmed}T00:00:00Z`)
    return Number.isNaN(d.getTime()) ? null : d
  }

  const d = new Date(`${trimmed}Z`)
  return Number.isNaN(d.getTime()) ? null : d
}

export function formatDate(iso: string | null): string {
  const d = parseUtcIso(iso)
  if (!d) return ''
  return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}/${d.getFullYear()}`
}

export function formatTime(iso: string | null): string {
  const d = parseUtcIso(iso)
  if (!d) return ''
  const h = d.getHours()
  const m = d.getMinutes()
  const ampm = h >= 12 ? 'PM' : 'AM'
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${ampm}`
}

export function formatPrice(cost: number | null | undefined): string {
  return !cost ? 'Free' : `$${cost.toFixed(2)}`
}

// Spread markers around LA using a deterministic offset from the event ID
export function pseudoCoords(id: string, idx: number): { lat: number; lng: number } {
  const a = id.charCodeAt(0) + idx
  const b = id.charCodeAt(id.length - 1) + idx * 3
  return {
    lat: LA_CENTER.lat + ((a % 21) - 10) * 0.014,
    lng: LA_CENTER.lng + ((b % 25) - 12) * 0.012,
  }
}

const TOP_OFFSETS = ['18%', '28%', '38%', '48%', '58%', '68%', '76%']
const LEFT_OFFSETS = ['18%', '28%', '38%', '48%', '58%', '68%', '78%']

export function pseudoMarker(idx: number): { top: string; left: string } {
  return {
    top: TOP_OFFSETS[idx % TOP_OFFSETS.length],
    left: LEFT_OFFSETS[(idx + 3) % LEFT_OFFSETS.length],
  }
}

function toDbEvent(raw: RawEvent, idx: number): DbEvent {
  const priceLabel =
    raw.cost == null || raw.cost === 0 ? 'Free' : `$${raw.cost}`
  const locationName =
    raw.location?.split(',')[0]?.trim() ?? 'Los Angeles'
  const specialTags = Array.isArray(raw.special_tags)
    ? raw.special_tags
    : raw.special_tags
      ? raw.special_tags.split(',').map((s) => s.trim()).filter(Boolean)
      : []
  const vibeTags = Array.isArray(raw.vibe_tags)
    ? raw.vibe_tags
    : raw.vibe_tags
      ? raw.vibe_tags.split(',').map((s) => s.trim()).filter(Boolean)
      : []
  
  const mapCoords = hasValidCoords(raw.latitude, raw.longitude)
    ? { lat: raw.latitude!, lng: raw.longitude! }
    : undefined

  return {
    id: raw.id,
    name: raw.title,
    description: raw.description ?? '',
    date: formatDate(raw.date),
    time: formatTime(raw.date),
    address: raw.location ?? 'Los Angeles, CA',
    locationName,
    category: raw.category,
    priceLabel,
    special_tags: specialTags,
    vibe_tags: vibeTags,
    tags: [raw.category.toLowerCase()],
    coords: dbEventCoords(raw.id, idx, raw.latitude, raw.longitude),
    mapCoords,
    marker: pseudoMarker(idx),
  }
}

const EVENT_FIELDS =
  'id, title, description, date, cost, location, latitude, longitude, category, special_tags, vibe_tags'

// Shape returned by GET /for-you (HydratedEventResponse from backend)
type HydratedEvent = {
  id: string
  title: string
  description: string | null
  category: string | null
  tags: string[]
  vibe_tags: string[]
  venue_name: string | null
  address: string | null
  city: string | null
  price_min: number | null
  price_max: number | null
  start_time: string | null
  image_url: string | null
  latitude: number | null
  longitude: number | null
  score: number | null  // Pinecone cosine similarity (0–1); null for fallback events
}

function hydratedToDbEvent(e: HydratedEvent, idx: number): DbEvent {
  const priceLabel = !e.price_min || e.price_min === 0 ? 'Free' : `$${e.price_min}`
  const locationName = e.venue_name ?? e.address?.split(',')[0]?.trim() ?? 'Los Angeles'
  const mapCoords = hasValidCoords(e.latitude, e.longitude)
    ? { lat: e.latitude!, lng: e.longitude! }
    : undefined

  return {
    id: e.id,
    name: e.title,
    description: e.description ?? '',
    date: formatDate(e.start_time),
    time: formatTime(e.start_time),
    address: e.address ?? 'Los Angeles, CA',
    locationName,
    category: e.category ?? 'Other',
    priceLabel,
    special_tags: e.tags ?? [],
    vibe_tags: e.vibe_tags ?? [],
    tags: [e.category?.toLowerCase() ?? 'other'],
    imageUrl: e.image_url ?? undefined,
    coords: dbEventCoords(e.id, idx, e.latitude, e.longitude),
    mapCoords,
    marker: pseudoMarker(idx),
  }
}

/**
 * Fetches personalised recommendations from GET /for-you.
 * Profile is loaded server-side from the JWT — no params needed.
 */
export async function fetchForYouEvents(): Promise<DbEvent[]> {
  const { data } = await api.get<{ events: HydratedEvent[] }>('/agent/for-you')
  return (data?.events ?? []).map((e, i) => hydratedToDbEvent(e, i))
}

/**
 * Fetches popular upcoming events from GET /agent/popular (most saved).
 */
export async function fetchPopularEvents(): Promise<DbEvent[]> {
  const { data } = await api.get<{ events: HydratedEvent[] }>('/agent/popular')
  return (data?.events ?? []).map((e, i) => hydratedToDbEvent(e, i))
}

/**
 * Fetches events scheduled for the current LA calendar date from GET
 * /agent/happening-today. Any hour today (past, current, future) qualifies.
 */
export async function fetchHappeningTodayEvents(): Promise<DbEvent[]> {
  const { data } = await api.get<{ events: HydratedEvent[] }>('/agent/happening-today')
  return (data?.events ?? []).map((e, i) => hydratedToDbEvent(e, i))
}

/**
 * Fetches the most recently added upcoming events from GET /agent/recently-posted,
 * newest-first by created_at.
 */
export async function fetchRecentlyPostedEvents(): Promise<DbEvent[]> {
  const { data } = await api.get<{ events: HydratedEvent[] }>('/agent/recently-posted')
  return (data?.events ?? []).map((e, i) => hydratedToDbEvent(e, i))
}

export async function fetchAllEvents(limit = 60): Promise<DbEvent[]> {
  const { data, error } = await supabase
    .from('events')
    .select(EVENT_FIELDS)
    .order('date', { ascending: true })
    .limit(limit)
  if (error) throw error
  return (data ?? []).map((e, i) => toDbEvent(e as RawEvent, i))
}

// fetching specific events by ID, e.g. for the "favorite events" tab
export async function fetchEventsByIds(ids: string[]): Promise<DbEvent[]> {
  if (ids.length === 0) return []

  const { data } = await api.get<HydratedEvent[]>('/events/by-ids', {
    params: { ids: ids.join(',') },
  })

  return (data ?? []).map((event, index) => {
    const priceLabel =
      event.price_min == null || event.price_min === 0
        ? 'Free'
        : `$${event.price_min}`

    const address = event.address ?? 'Los Angeles, CA'

    const mapCoords = hasValidCoords(event.latitude, event.longitude)
      ? { lat: event.latitude!, lng: event.longitude! }
      : undefined

    return {
      id: event.id,
      name: event.title,
      description: event.description ?? '',
      date: event.start_time ? formatDate(event.start_time) : '',
      time: event.start_time ? formatTime(event.start_time) : '',
      address,
      locationName: event.venue_name ?? address.split(',')[0]?.trim() ?? 'Los Angeles',
      category: event.category ?? 'Other',
      priceLabel,
      special_tags: event.tags ?? [],
      vibe_tags: event.vibe_tags ?? [],
      tags: event.category ? [event.category.toLowerCase()] : [],
      coords: dbEventCoords(event.id, index, event.latitude, event.longitude),
      mapCoords,
      marker: pseudoMarker(index),
      imageUrl: event.image_url ?? undefined,
    }
  })
}

export async function searchDbEvents(
  query: string,
  filters?: {
    category?: string
    priceMin?: number
    priceMax?: number
    location?: string
  },
): Promise<DbEvent[]> {
  const q = query.trim()
  if (!q) return []

  const { data, error } = await supabase
    .from('events')
    .select(EVENT_FIELDS)
    .or(
      `title.ilike.%${q}%,description.ilike.%${q}%,location.ilike.%${q}%,category.ilike.%${q}%,vibe_tags.ilike.%${q}%`,
    )
    .order('date', { ascending: true })
    .limit(30)

  if (error) throw error

  let results = (data ?? []).map((e, i) => toDbEvent(e as RawEvent, i))

  // Client-side filter passes that can't be cleanly chained after .or()
  if (filters?.category && filters.category !== 'All') {
    const cat = filters.category.toLowerCase()
    results = results.filter(
      (e) =>
        e.category.toLowerCase().includes(cat) ||
        e.tags.some((t) => t.includes(cat)),
    )
  }
  if (filters?.priceMax != null) {
    results = results.filter((e) => {
      const price =
        e.priceLabel.toLowerCase() === 'free'
          ? 0
          : Number(e.priceLabel.replace(/[^0-9.]/g, ''))
      return Number.isFinite(price) && price <= filters.priceMax!
    })
  }
  if (filters?.priceMin != null && filters.priceMin > 0) {
    results = results.filter((e) => {
      const price =
        e.priceLabel.toLowerCase() === 'free'
          ? 0
          : Number(e.priceLabel.replace(/[^0-9.]/g, ''))
      return Number.isFinite(price) && price >= filters.priceMin!
    })
  }
  if (filters?.location) {
    const loc = filters.location.toLowerCase()
    results = results.filter(
      (e) =>
        e.address.toLowerCase().includes(loc) ||
        e.locationName.toLowerCase().includes(loc),
    )
  }

  return results
}
