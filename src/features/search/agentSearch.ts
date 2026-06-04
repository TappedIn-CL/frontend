import { supabase } from '../../services/supabaseClient'
import { formatDate, formatTime, pseudoCoords, pseudoMarker } from '../../services/eventsApi'

type BackendEvent = {
  id: string
  title: string
  venue_name: string | null
  city: string | null
  category: string | null
  tags: string[] | null
  vibe_tags: string[] | null
  price_min: number | null
  price_max: number | null
  latitude: number | null
  longitude: number | null
  description: string | null
  address: string | null
  start_time: string | null
  end_time: string | null
  image_url: string | null
  source_url: string | null
  score: number
}

function formatPriceRange(min: number | null, max: number | null): string {
  const lo = min ?? 0
  const hi = max ?? 0
  if (lo === 0 && hi === 0) return 'Free'
  if (lo === hi) return `$${lo}`
  if (lo === 0) return `Up to $${hi}`
  return `$${lo}–$${hi}`
}

function adaptEvent(e: BackendEvent, idx: number): AgentEventResult {
  const hasRealCoords =
    typeof e.latitude === 'number' && typeof e.longitude === 'number' &&
    !(e.latitude === 0 && e.longitude === 0)

  return {
    id: e.id,
    imageUrl: e.image_url ?? undefined,
    name: e.title,
    time: formatTime(e.start_time),
    date: formatDate(e.start_time),
    address: e.address ?? '',
    category: e.category ?? '',
    description: e.description ?? '',
    tags: e.tags ?? [],
    locationName: e.venue_name?.split(',')[0]?.trim() ?? e.city ?? '',
    priceLabel: formatPriceRange(e.price_min, e.price_max),
    marker: pseudoMarker(idx),
    coords: hasRealCoords
      ? { lat: e.latitude!, lng: e.longitude! }
      : pseudoCoords(e.id, idx),
  }
}

// Feature flag — flip to true when POST /agent/query backend is ready
const USE_AGENT_API = true

const API_BASE = 'http://localhost:8000'

// Structured filter selections from FilterModal. Omitted fields mean "no
// constraint" — the caller only sets a price bound when the user narrowed that
// side of the slider, so an untouched slider sends nothing.
export type UIFilters = {
  category?: string
  price_min?: number
  price_max?: number
  show_free_only?: boolean
  date_from?: string // "YYYY-MM-DD"
  date_to?: string   // "YYYY-MM-DD", inclusive of the whole day
}

export type AgentQueryRequest = {
  query: string
  chips: string[]
  user_lat: number
  user_lng: number
  // When true, backend swaps the Pinecone filter for a "currently in
  // progress" window and hydrate enforces start <= now <= effective_end_time.
  happeningNow?: boolean
  ui_filters?: UIFilters
}

// Freeform phase label streamed from the agent (e.g. "Searching events...")
export type AgentPhase = string

// Shape the backend /agent/query will return per result; mirrors SearchEvent in Landing for now
export type AgentEventResult = {
  id: string
  imageUrl?: string
  name: string
  time: string
  date: string
  address: string
  category: string
  description: string
  tags: string[]
  locationName: string
  priceLabel: string
  marker: { top: string; left: string }
  coords: { lat: number; lng: number }
}

export type AgentSearchHandlers = {
  onPhase?: (phase: AgentPhase) => void
  onResults: (results: AgentEventResult[]) => void
  onError: (message: string) => void
}

async function streamAgentQuery(
  request: AgentQueryRequest,
  handlers: AgentSearchHandlers,
): Promise<void> {
  let token: string | undefined
  try {
    const { data: { session } } = await supabase.auth.getSession()
    token = session?.access_token
  } catch {
    // proceed without auth
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'text/event-stream',
  }
  if (token) headers['Authorization'] = `Bearer ${token}`

  let res: Response
  try {
    res = await fetch(`${API_BASE}/agent/query`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        query: request.query,
        chips: request.chips,
        user_lat: request.user_lat,
        user_lng: request.user_lng,
        happening_now: request.happeningNow ?? false,
        ui_filters: request.ui_filters,
      }),
    })
  } catch (err) {
    handlers.onError(err instanceof Error ? err.message : 'Network error.')
    return
  }

  if (!res.ok) {
    handlers.onError(`Request failed: ${res.status} ${res.statusText}`)
    return
  }

  if (!res.body) {
    handlers.onError('No response body.')
    return
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buf = ''
  let currentEvent = ''

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buf += decoder.decode(value, { stream: true })
      const lines = buf.split('\n')
      buf = lines.pop() ?? ''

      for (const line of lines) {
        if (line.startsWith('event:')) {
          currentEvent = line.slice(6).trim()
        } else if (line.startsWith('data:')) {
          const raw = line.slice(5).trim()
          try {
            if (currentEvent === 'phase') {
              const parsed = JSON.parse(raw) as { phase: string }
              handlers.onPhase?.(parsed.phase)
            } else if (currentEvent === 'results') {
              const parsed = JSON.parse(raw) as { events: BackendEvent[]; count: number; latency_ms: number }
              const adapted = (parsed.events ?? []).map((e, i) => adaptEvent(e, i))
              handlers.onResults(adapted)
              reader.cancel()
              return
            }
          } catch {
            handlers.onError('Unexpected response format.')
            reader.cancel()
            return
          }
          currentEvent = ''
        } else if (line === '') {
          currentEvent = ''
        }
      }
    }
  } catch (err) {
    handlers.onError(err instanceof Error ? err.message : 'Stream read error.')
    return
  }

  handlers.onError('Stream ended without results.')
}

/**
 * Entry point for agent-powered event search.
 *
 * While USE_AGENT_API is false, delegates to mockFn so Landing behavior is unchanged.
 * Flip USE_AGENT_API to true to switch to real streaming.
 */
export async function runAgentSearch(
  request: AgentQueryRequest,
  handlers: AgentSearchHandlers,
  mockFn: (query: string) => Promise<AgentEventResult[]>,
): Promise<void> {
  if (!USE_AGENT_API) {
    try {
      const results = await mockFn(request.query)
      handlers.onResults(results)
    } catch (err) {
      handlers.onError(err instanceof Error ? err.message : 'Something went wrong.')
    }
    return
  }

  await streamAgentQuery(request, handlers)
}
