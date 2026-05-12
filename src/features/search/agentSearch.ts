import { supabase } from '../../services/supabaseClient'

// Feature flag — flip to true when POST /agent/query backend is ready
const USE_AGENT_API = true

const API_BASE = 'http://localhost:8000'

export type AgentQueryRequest = {
  query: string
  chips: string[]
}

// Freeform phase label streamed from the agent (e.g. "Searching events...")
export type AgentPhase = string

// Shape the backend /agent/query will return per result; mirrors SearchEvent in Landing for now
export type AgentEventResult = {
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
      body: JSON.stringify({ query: request.query, chips: request.chips }),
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
              const parsed = JSON.parse(raw) as { events: AgentEventResult[]; count: number; latency_ms: number }
              // Guard against placeholder {} objects from the backend while the API is still
              // returning incomplete event shapes — filters to renderable events or empty array.
              const validEvents = (parsed.events ?? []).filter(
                (e) => typeof e.id === 'string' && typeof e.name === 'string' && typeof e.recommendationScore === 'number',
              )
              handlers.onResults(validEvents)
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
