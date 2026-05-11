// Feature flag — flip to true when POST /agent/query backend is ready
const USE_AGENT_API = false

export type AgentQueryRequest = {
  query: string
  chips?: string[]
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

/**
 * Entry point for agent-powered event search.
 *
 * While USE_AGENT_API is false, delegates to mockFn so Landing behavior is unchanged.
 * Flip USE_AGENT_API to true and implement the TODO below to switch to real streaming.
 */
export async function runAgentSearch(
  request: AgentQueryRequest,
  handlers: AgentSearchHandlers,
  mockFn: (query: string) => Promise<AgentEventResult[]>,
): Promise<void> {
  // TEMP debug — remove once USE_AGENT_API is on and Network tab shows the payload
  console.log('[runAgentSearch] request payload:', request)

  if (!USE_AGENT_API) {
    try {
      const results = await mockFn(request.query)
      handlers.onResults(results)
    } catch (err) {
      handlers.onError(err instanceof Error ? err.message : 'Something went wrong.')
    }
    return
  }

  // TODO: replace mock path with real streaming when USE_AGENT_API = true
  // POST /agent/query with { query, chips }, then consume SSE events:
  //   phase events  → handlers.onPhase(phase)
  //   result events → handlers.onResults(results)
  //   error events  → handlers.onError(message)
  handlers.onError('Agent API not yet wired.')
}
