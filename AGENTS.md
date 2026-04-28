# TappedIn — Frontend

## Stack
- React 19 + TypeScript
- Vite
- Tailwind v4 (imported via `@import "tailwindcss"` in `src/index.css`)
- react-router-dom v7
- axios for HTTP

## Structure
- `src/pages/` — route-level screens (one file per route in `App.tsx`)
- `src/components/` — shared components
- `src/components/ui/` — design-system primitives (Button, Input, Card, etc.). Create this folder when the first primitive lands.
- `src/styles/tokens.ts` — design tokens (colors, spacing, typography, radii). Create when the first token is extracted from Figma.
- `src/assets/` — static assets
- `src/api.ts` — axios client

## Conventions
- PascalCase for components and files that export a component; camelCase for props and variables.
- Prefer Tailwind utility classes over inline styles. Use `clsx` (add it when needed) for conditional classes, not template strings.
- Route screens live in `src/pages/` and are wired in `src/App.tsx` under the shared `<Layout />` route.

## Reuse before creating (read this first)
Before adding any new feature, page, or UI element, scan `src/components/` and `src/components/ui/` for an existing component that already covers the use case. The default is to reuse and extend, not duplicate.

- A page that renders event cards must use `EventCard` from `src/components/EventCard.tsx`. Do not inline a new card layout.
- The shared header/nav lives in `src/components/Layout.tsx`. Add nav-level links there, not per-page.
- Auth UI uses `AuthModal` from `src/components/AuthModal.tsx`.
- Event detail overlays use `EventOverlay` from `src/components/EventOverlay.tsx`.
- Token values (colors, type, radii, spacing intent) come from `src/styles/tokens.ts`. Add a token there before hardcoding a value pulled from Figma.

If an existing component is *close but not quite right*, extend it (add a prop, a variant) rather than forking a copy. If a Figma frame implies a brand-new primitive, create it once in `src/components/ui/` and reuse from there — never inline it in a page file.

## Figma MCP rules
- Always check `src/components/ui/` for an existing primitive before creating a new one inline.
- Always reference tokens from `src/styles/tokens.ts` once it exists — never hardcode hex colors, px spacing, or font sizes pulled from Figma.
- When implementing a screen from a Figma frame, place the file at `src/pages/<Name>.tsx` and register it in `src/App.tsx`.
- If a Figma frame uses a component or token that does not yet exist in the repo, surface that as a question before duplicating it inline.

## Out of scope for lofi frames
Figma lofis typically don't specify responsive breakpoints, hover/focus/loading/error states, a11y details, or motion. Flag these in PRs rather than inventing them silently.

## Git and PR workflow
- Do not push directly to `main`; all changes must go through a pull request.
- Use descriptive commit messages in the format `area: what changed` (example: `frontend: update landing split-screen AI chat flow`).
- Every PR description should include `Summary`, `Changes`, and `Test Plan`.
- Open one PR per deliverable per subteam, not one PR per day.
