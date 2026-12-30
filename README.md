# fozikio-dashboard

> **This repository is archived.** It was the web dashboard for [cortex-engine](https://github.com/Fozikio/cortex-engine), which stopped including it at 1.2.2. It predates later changes to the API and isn't maintained.


The web dashboard for [cortex-engine](https://github.com/Fozikio/cortex-engine). Ships bundled with cortex-engine — when you run `cortex-engine --rest`, the dashboard is served automatically at the same URL.

## What It Shows

- **Stats** — memory count, concepts, threads, coherence score, retention average
- **Threads** — active thought threads with status, priority, tags, and next steps (v2 API)
- **Ops Log** — operational breadcrumbs filtered by type (milestone, progress, decision, error)
- **Memories** — browsable memory list with category tabs, sorting, FSRS retention scores
- **Concepts** — knowledge graph nodes with category filtering and strength details
- **Recent Observations** — latest observations with salience indicators

## Stack

- React 19, TypeScript, Vite 7
- Tailwind CSS v4 (OKLCH color tokens)
- shadcn/ui v4 (base-ui primitives)
- TanStack React Query
- Zustand (state management)
- Framer Motion (animations)

## Development

```bash
npm install
npm run dev
```

For development against a local cortex-engine instance:

```bash
node bin/serve.js --cortex-url http://localhost:8080 --cortex-token <your-token> --port 5175
```

The dev server injects the cortex config into `window.__CORTEX_CONFIG__` so the dashboard connects to your local engine.

## Building

```bash
npm run build
```

The built files go to `dist/`. To update the bundled dashboard in cortex-engine:

```bash
# From cortex-engine repo root
rm -rf public/ && cp -r ../Dashboard-v2/dist/ public/
```

## How It Connects

When served from cortex-engine (same origin), no configuration is needed — the dashboard auto-detects its API URL from `window.location.origin`.

For standalone development, the dashboard reads config from (in priority order):
1. `localStorage` key `cortex-settings` (`{ url, token }`)
2. `window.__CORTEX_CONFIG__` (injected by `bin/serve.js`)
3. Vite env vars `VITE_CORTEX_URL` / `VITE_CORTEX_TOKEN`
4. Same origin fallback

Auth tokens are sent as `x-cortex-token` headers on API requests.

## Testing

```bash
npx playwright test
```

Playwright UX audit tests capture screenshots at multiple viewport sizes and test interactive elements (thread expand, concept filter, memory sort, ops expand).

## License

MIT
