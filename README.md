# TappedIn Frontend

React + TypeScript frontend powered by Vite.

## Prerequisites

- Node.js 18+ (Node 20 recommended)
- npm (comes with Node)

## Install

From the `frontend` directory:

```bash
npm install
```

## Run in Development

```bash
npm run dev
```

By default, Vite starts on `http://localhost:5173`.

## Build for Production

```bash
npm run build
```

The production build output is generated in `dist/`.

## Preview Production Build

```bash
npm run preview
```

## Lint

```bash
npm run lint
```

## Backend Integration

The frontend calls the backend API at `http://localhost:8000` (configured in `src/api.ts`).

Because this is a cross-origin setup (`5173` -> `8000`), backend CORS must allow the frontend origin.

## Current App Behavior

The current UI is a simple signup form:

- collects `username` and `password`
- signs up via **Supabase Auth** (the database trigger creates the profile in `public.users`)
- displays success or error message from Supabase

## Local Full-Stack Run

Start backend first (from `backend`):

```bash
source venv/bin/activate
uvicorn app.main:app --reload
```

Then start frontend (from `frontend`):

```bash
npm run dev
```
