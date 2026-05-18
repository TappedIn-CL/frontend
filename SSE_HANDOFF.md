# SSE Integration Handoff — Frontend Side

You are picking up mid-task. The backend SSE pipeline is **confirmed working end-to-end via curl**. The remaining work is connecting it to the frontend UI. There is one known mismatch (field names) that will silently drop all results unless fixed.

---

## What's already done (backend)

- `POST /agent/query` streams real Server-Sent Events from a LangGraph pipeline: `parse_intent → retrieve_events → hydrate_events → compute_taste → score_and_rank`.
- Verified with curl — returns 5 ranked events in ~6.8s for query `"chill outdoor music this weekend under $20"` + chip `["Chill"]`.
- CORS allows `http://localhost:5173` and `:3000`.
- Auth is optional. The route uses `get_optional_jwt_payload` — runs without a JWT, just skips taste-vector personalization.
- Backend env is configured. Backend repo is at `../backend`. Start it with `uvicorn app.main:app --reload --port 8000`.

---

## Exact SSE wire format the backend emits

The frontend will receive these events in order:

```
event: phase
data: {"phase": "parsing"}

event: phase
data: {"phase": "retrieving"}

event: phase
data: {"phase": "hydrating"}

event: phase
data: {"phase": "scoring"}

event: results
data: {"events": [...], "count": 5, "latency_ms": 6834}

event: done
data: {}
```

Note: `compute_taste` does NOT get its own SSE phase — Charlton's router has no branch for it. That's a small future fix, not a blocker.

### One event inside `events[]`, exactly as the backend emits it:

```json
{
  "id": "fc9b2b88-a577-4c64-81a5-c56336fe1afe",
  "title": "Sounds of Santa Monica",
  "venue_name": "Center Plaza, 395 Santa Monica Pl., Santa Monica, 90401",
  "city": "Los Angeles",
  "category": "Music",
  "tags": ["outdoor"],
  "price_min": 0.0,
  "price_max": 0.0,
  "latitude": 0.0,
  "longitude": 0.0,
  "description": "Soak up spring vibes with live acoustic sets...",
  "vibe_tags": ["energetic", "social"],
  "address": "Center Plaza, 395 Santa Monica Pl., Santa Monica, 90401",
  "start_time": "2026-04-10T12:00:00",
  "end_time": null,
  "image_url": null,
  "source_url": null,
  "score": 0.4644518229902329
}
```

`latitude`/`longitude` are `0.0` for every event right now. That's expected — the geocoding backfill is a separate week-5 task that hasn't run yet. The map markers will be wrong (or empty) until it does.

---

## The known mismatch — and why your UI will probably be empty

`src/features/search/agentSearch.ts` is already wired up and `USE_AGENT_API` is set to `true`. The SSE parser reads the byte stream correctly. **But the filter at line ~107 silently drops every event**:

```typescript
const validEvents = (parsed.events ?? []).filter(
  (e) => typeof e.id === 'string'
      && typeof e.name === 'string'              // ❌ backend emits `title`
      && typeof e.recommendationScore === 'number', // ❌ backend emits `score`
)
```

| Frontend `AgentEventResult` field | Backend field |
|---|---|
| `name` | `title` |
| `recommendationScore` | `score` |
| `locationName` | `venue_name` |
| `priceLabel` (formatted string) | `price_min`, `price_max` (numbers) |
| `coords.lat` / `coords.lng` | `latitude` / `longitude` (top-level, both `0.0` for now) |
| `time` + `date` (separate strings) | `start_time` (single ISO `"2026-04-10T12:00:00"`) |
| `marker.top` / `marker.left` | (doesn't exist — pure UI concept) |
| `imageUrl` | `image_url` (always `null` right now) |

So: **plumbing works, contract doesn't.** The SSE bytes arrive, the parser invokes `handlers.onResults`, but the array is empty because every event fails the type guard.

---

## Test procedure (do this first, before writing any code)

This proves the SSE bytes are reaching the browser, so you know exactly what is and isn't broken.

1. **Backend running.** In the other repo: `cd ../backend && source .venv/bin/activate && uvicorn app.main:app --reload --port 8000`. Wait for `Application startup complete.`
2. **Frontend env.** Confirm `frontend/.env` exists with at least:
   ```
   VITE_SUPABASE_URL=...
   VITE_SUPABASE_ANON_KEY=...
   VITE_GOOGLE_MAPS_API_KEY=
   ```
   Missing these crashes the app at module load (`supabaseClient.ts` throws).
3. **Frontend dev server.** `npm run dev`. Must be on port `5173` (in the backend's CORS list). If Vite picks another port, kill whatever's holding 5173 and restart.
4. **Open `http://localhost:5173`** in the browser.
5. **DevTools first.** Cmd+Opt+I (Chrome). Open the **Network** tab and filter for `query`. Also keep the **Console** tab visible.
6. **Trigger a search** in the UI — type something like `chill outdoor music this weekend under $20`, add chips if available, submit.
7. **Inspect the `/agent/query` request** that appears in Network:
   - **Headers tab:** Method `POST`, Response `content-type: text/event-stream`, Status 200
   - **EventStream tab** (Chrome) or **Response** (Firefox): rows appear over ~5–8s: `phase: parsing`, `phase: retrieving`, `phase: hydrating`, `phase: scoring`, then a big `results: {events: [...], count: 5, ...}`, then `done: {}`
   - **Timing tab:** TTFB should be tiny (<200ms); total ~5–8s
8. **Check the UI.** Probably shows "no results" or empty grid — that's the expected outcome of the field-name mismatch.

### How to read the test result

| What you see | What it means |
|---|---|
| EventStream populates AND UI shows results | Best case (unexpected — filter should drop them). Take screenshots, you're done. |
| EventStream populates BUT UI empty | Expected. SSE plumbing works; field-name mismatch dropped everything. Proceed to "Fix path" below. |
| EventStream empty / one row only | Bytes aren't streaming. Check buffering, response header `content-type`, look for CORS error in Console. |
| Network shows CORS error in red | Frontend port not in backend CORS list — confirm Vite is on `:5173`. |
| Request never appears in Network | `agentSearch.ts` errored before fetch, OR `USE_AGENT_API` got flipped off. Check Console for thrown errors. |
| 401/403 | Shouldn't happen (auth is optional). If it does, backend's `get_optional_jwt_payload` is misbehaving. |
| 500 in response | Backend exception. Switch to backend terminal, read the traceback. |

---

## Fix path (after the test confirms what's broken)

Two options. **Decide with the AI/integration team before coding** — there should be one canonical event shape that agent/, backend/, and frontend/ all agree on. This is exactly the topic for the joint integration sync.

### Option A — Backend reshapes to match `AgentEventResult`

Edit `app/routers/agent.py` in the backend. Before yielding the `results` event, map each ranked event to the frontend shape:

```python
def _to_frontend(e: dict) -> dict:
    return {
        "id": e["id"],
        "name": e.get("title", ""),
        "recommendationScore": e.get("score", 0.0),
        "locationName": e.get("venue_name", ""),
        "address": e.get("address", ""),
        "category": e.get("category", ""),
        "description": e.get("description", ""),
        "tags": e.get("tags", []),
        "imageUrl": e.get("image_url"),
        "priceLabel": _format_price(e.get("price_min"), e.get("price_max")),
        "time": _extract_time(e.get("start_time")),
        "date": _extract_date(e.get("start_time")),
        "coords": {"lat": e.get("latitude", 0.0), "lng": e.get("longitude", 0.0)},
        "marker": {"top": "50%", "left": "50%"},  # frontend will compute real position
    }
```

Pros: frontend untouched; demo-ready fastest.
Cons: backend now carries UI-shaped field names (`marker.top/left` is pure UI).

### Option B — Frontend adapts at parse time

Edit `src/features/search/agentSearch.ts`. Replace the filter block with a transform that maps the backend payload to `AgentEventResult`:

```typescript
type BackendEvent = {
  id: string
  title: string
  venue_name: string
  address: string
  category: string
  description: string
  tags: string[]
  image_url: string | null
  price_min: number
  price_max: number
  latitude: number
  longitude: number
  start_time: string | null
  score: number
}

function adaptEvent(e: BackendEvent): AgentEventResult {
  const start = e.start_time ? new Date(e.start_time) : null
  return {
    id: e.id,
    imageUrl: e.image_url ?? undefined,
    name: e.title,
    recommendationScore: e.score,
    time: start ? start.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '',
    date: start ? start.toLocaleDateString() : '',
    address: e.address,
    category: e.category,
    description: e.description,
    tags: e.tags,
    locationName: e.venue_name,
    priceLabel: formatPrice(e.price_min, e.price_max),
    marker: { top: '50%', left: '50%' },  // map page will recompute
    coords: { lat: e.latitude, lng: e.longitude },
  }
}

// inside the `results` branch:
const parsed = JSON.parse(raw) as { events: BackendEvent[]; count: number; latency_ms: number }
handlers.onResults((parsed.events ?? []).map(adaptEvent))
```

Pros: backend stays clean and domain-typed.
Cons: frontend owns a transform that has to track backend schema changes.

---

## Caveats that affect what you'll see during the test

- **All events have `coords: {lat: 0, lng: 0}`** until the geocoding backfill runs. Map markers will all stack on the prime meridian / equator. Not a frontend bug.
- **`end_time`, `image_url`, `source_url` are `null` for every event right now.** The scraper doesn't populate them. UI needs to tolerate this.
- **Filter `price_max: 20`** is applied at the Pinecone query level (when present in the LLM's parsed filter). If you query `"free outdoor"` it'll set `price_max: 0` and only return free events.
- **`max_distance` and `age_restrictions`** are extracted by `parse_intent` but currently dropped (not pushed into Pinecone filter). Tracked as a follow-up.

---

## Backend repo state when handing off

- Branch: `allen/hydration`
- Status: a 14-conflict merge of `origin/main` into `allen/hydration` is **resolved but uncommitted** (working tree is clean conceptually but `git status` will show staged changes from the merge). Backend is fully functional in this state.
- Key changes made during merge that affect this work:
  - `app/routers/agent.py` — kept OUR real SSE implementation (`agent.astream()` + manual `event: ... \n data: ... \n\n` formatting). Not `EventSourceResponse` from `sse-starlette` even though that dep is installed.
  - `agent/nodes.py` — was syntactically broken at HEAD (from a bad merge in `aa15e61`). Reconstructed using Charlton's intended direction: `AsyncOpenAI`, httpx-based hydration via `/events/by-ids`, dedup-by-title in retrieve, all sync calls wrapped in `asyncio.to_thread`. Now imports `CATEGORIES`/`SPECIAL_TAGS`/`VIBE_TAGS` from `agent/taxonomy.py` so the LLM prompt vocabulary can't drift.

---

## What to do right now

1. Open this folder in VSCode.
2. Confirm `frontend/.env` has the Supabase vars (see step 2 above).
3. Run the **test procedure** section. Don't edit any code until you've observed what actually arrives in the browser.
4. Once you've seen the EventStream populate with backend's field names, decide A vs B with the team, then implement.
