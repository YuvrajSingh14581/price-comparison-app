# Bill — Price Comparison App (Frontend)

A React + Vite + TypeScript frontend for a tool that finds the cheapest way to pay
for something. Search, authentication, and saved comparisons use the FastAPI
backend in `../backend`; search results come from prices stored in its database.

## Running it

```bash
npm install
npm run dev
```

Start the backend separately on `http://127.0.0.1:8000`, then open the printed
frontend URL (usually `http://localhost:5173`). Vite proxies `/api` requests to
the backend during development. Create an account in the app or sign in with an
existing backend account.

```bash
npm run build     # type-checks and builds to dist/
npm run preview   # serves the production build locally
```

## What's implemented

- **Backend authentication** — registration and login use the FastAPI auth
  endpoints. The access token is persisted locally and restored against `/auth/me`.
- **Backend deal search** — queries use `/deals/search`; the frontend maps the
  backend's normalized deal and payment recommendation response into its views.
- **"Best way to pay" line** — `computeBestWayToPay()` in `src/data/compare.ts`
  picks the cheapest source, then checks whether paying with one of the user's
  seeded cards (`USER_CARDS`) would earn back enough to beat it. Whichever wins
  is shown as the single recommended way to pay.
- **Save a comparison** — saved comparisons load from and persist to the
  authenticated `/comparisons/` endpoints; ownership is enforced by the backend.
- **Validation, loading, error, empty states** — the chat input rejects empty
  or too-short queries; the analyzing/finding/comparing steps show while the
  request is in flight; API failures can be retried and empty results show an
  empty state.
- **Debounced, cancellable search** — new searches debounce briefly before
  "starting", and every step of the simulated request checks a request id
  against the latest one before touching state, so an older, superseded
  search can never overwrite a newer result (`requestIdRef` in `App.tsx`).
- **Price-drop indicator** — `src/data/priceHistory.ts` remembers the best
  price found for each query (per device) and shows a ↑/↓ delta the next time
  you check the same query.
- **Voice input** — the mic button in `ChatInput.tsx` uses the browser's
  `SpeechRecognition` API where available and falls back gracefully (with a
  message) where it isn't.
- **Skeleton loaders** for the deal list while a search is running.

## Screens

- **Home** — greeting, your tracked bills strip, quick actions, chat input.
- **Conversation** — your query, the analyzing steps, then results: deal
  cards with the cheapest one badged, the best-way-to-pay summary, and a save
  button. A follow-up input stays at the bottom.
- **Saved** — reachable from "Your cards" or the menu button; lists only the
  signed-in user's saved comparisons, with a real empty state.

## Project structure

```
src/
  components/     UI components (presentational, mostly stateless)
  state/          AuthContext, SavedContext (React context + localStorage)
  data/           mock dataset, comparison/reward logic, price history
  styles/         tokens.css (design tokens) + global.css
  types.ts        shared TypeScript types
```

## Current scope

- Search prices are database-backed, but the app does not fetch or verify live
  retailer prices. Demo catalog listings are labeled as sample prices.
- Card rewards remain seeded assumptions; there are no live retailer or card
  issuer integrations.
