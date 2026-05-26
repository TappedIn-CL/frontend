# TappedIn Frontend

React 19 + TypeScript SPA for discovering LA events: map, feed, personalized For You, profiles, and favorites.

**Stack:** Vite, React Router, Tailwind CSS v4, Supabase Auth, Axios → FastAPI backend.

---

## Prerequisites

- **Node.js 18+** (20+ recommended)
- **npm**
- **Supabase project** (same as backend)
- **Backend API** running at http://127.0.0.1:8000 — see [backend/README.md](../backend/README.md)

---

## Quick start

```bash
cd frontend

# 1. Install dependencies
npm install

# 2. Environment (create .env — see below)
# VITE_SUPABASE_URL=...
# VITE_SUPABASE_ANON_KEY=...

# 3. Dev server
npm run dev
```

App: http://localhost:5173

Start the **backend first** so favorites, For You, and search work against real data.

---

## Environment variables

Create `frontend/.env` (not committed):

```env
VITE_SUPABASE_URL=https://[PROJECT].supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_SUPABASE_URL` | Yes | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Yes | Supabase anon (public) key |
| `VITE_GOOGLE_MAPS_API_KEY` | For map on Landing | Google Maps JavaScript API key |
| `VITE_GOOGLE_MAPS_ID` | Optional | Map ID (default `tappedin_map`) |
| `VITE_PUBLIC_BUILDER_KEY` | Optional | Builder.io (if used) |
| `VITE_API_URL` | Optional | Not wired yet — `src/api.ts` uses `http://localhost:8000` |

Get Supabase values from **Project Settings → API**. See **[.env.example](.env.example)** for the full template.

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Vite dev server (port 5173) |
| `npm run build` | Typecheck + production build → `dist/` |
| `npm run preview` | Serve production build locally |
| `npm run lint` | ESLint |

---

## Backend integration

- HTTP client: `src/api.ts` — base URL `http://localhost:8000`
- Supabase session token is attached automatically:

```http
Authorization: Bearer <access_token>
```

Routes that need auth (favorites, `/agent/for-you`, `/users/me`) rely on this interceptor.

**CORS:** Backend must allow `http://localhost:5173` (configured in `backend/app/main.py`).

To point at another API host, change `baseURL` in `src/api.ts` (or add `VITE_API_URL` and read it from `import.meta.env` if you add that later).

---

## Routes

| Path | Page | Notes |
|------|------|--------|
| `/` | Landing | Main entry / discovery |
| `/feed` | Feed | Event list |
| `/for-you` | For You | Personalized recommendations (JWT) |
| `/map` | Map | Google Maps view |
| `/profile` | Profile | User settings + favorited events |
| `/saved` | Saved | Saved / going (stub — WIP) |
| `/events/:id` | Event detail | Single event |
| `/onboarding` | Onboarding | New user setup |
| `/auth/callback` | Auth callback | OAuth return handler |

---

## Project layout

```text
frontend/src/
├── api.ts                 # Axios instance + JWT interceptor
├── App.tsx                # Routes
├── components/            # EventCard, EventOverlay, Layout, AuthModal, …
├── context/               # Auth, Favorites, AuthPrompt
├── pages/                 # Landing, ForYou, Profile, Map, …
├── services/              # supabaseClient, userApi, eventsApi
├── features/              # auth helpers, agent search
└── styles/tokens.ts       # Design tokens
```

### Key behaviors

- **Auth:** Supabase (`AuthContext`) — email/password and Google OAuth.
- **Favorites:** `FavoritesContext` syncs with `GET/POST/DELETE /users/me/favorites` on the backend (optimistic UI).
- **For You:** `pages/ForYou.tsx` → `GET /agent/for-you` (requires sign-in).
- **Search / agent:** `features/search/agentSearch.ts` → `POST /agent/query` (SSE).

---

## Full-stack local development

**Terminal 1 — backend:**

```bash
cd backend
source venv/bin/activate
pip install -r requirements.txt   # first time only
alembic upgrade head              # first time / after migrations
uvicorn app.main:app --reload
```

**Terminal 2 — frontend:**

```bash
cd frontend
npm install                       # first time only
npm run dev
```

1. Open http://localhost:5173  
2. Sign in (Supabase)  
3. Confirm http://127.0.0.1:8000/docs loads and favorites / For You don’t return 401/503  

---

## Production build

```bash
npm run build
npm run preview
```

Deploy the `dist/` folder to your static host. Set production env vars (`VITE_SUPABASE_*`) and point `api.ts` (or `VITE_API_URL`) at your deployed API URL.

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `Missing Supabase env vars` on start | Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to `frontend/.env` |
| Favorites / For You fail with 503 | Backend JWT config: `SUPABASE_URL` + `SUPABASE_ANON_KEY` in `backend/.env` |
| CORS errors | Backend running; origin `http://localhost:5173` allowed |
| Empty profile favorites | Hearts must use real event UUIDs from API, not mock numeric IDs |
| API unreachable | Start backend; check `src/api.ts` base URL |

---

## Related docs

- [Backend README](../backend/README.md)
- [Project checklist](../docs/PROJECT_CHECKLIST.md)
