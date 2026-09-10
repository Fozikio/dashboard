# Dashboard

## Workflow tier: Prototype

Fozikio cortex dashboard — v2 rebuild with React 19, Vite, shadcn/ui, and Tailwind CSS 4. Package name is `dashboard-v2`.

## Commands

```bash
npm run dev          # Vite dev server
npm run build        # tsc -b && vite build
npm run lint         # ESLint
npm run preview      # Preview production build
npx playwright test  # Playwright UX audit (tests/ux-audit.spec.ts) — expects the app at localhost:5175
node bin/serve.js --port 5175 --cortex-url <url>   # Packaged static server for dist/
```

## Architecture

```
src/
├── App.tsx          # Root component — polls /health via React Query, renders <Dashboard/> + <StatusBar/>; no router installed
├── main.tsx         # Entry point
├── components/      # React components (shadcn/ui based)
├── lib/             # Utilities, cortex API client (cortex.ts), Zustand store
└── assets/          # Static assets
bin/serve.js         # Node static server for dist/; injects window.__CORTEX_CONFIG__ from --cortex-url/--cortex-token or CORTEX_API_URL/CORTEX_API_TOKEN
tests/ux-audit.spec.ts   # Playwright spec (config: playwright.config.ts)
```

## Key Patterns

- State management: Zustand
- Data fetching: TanStack React Query
- Animations: Framer Motion
- Path aliases: `@/*` maps to `src/*`
- Connects to a cortex REST API for data. Base URL is resolved in `src/lib/cortex.ts` `getConfig()`, in order: localStorage `cortex-settings` → `window.__CORTEX_CONFIG__` (from `bin/serve.js`) → `VITE_CORTEX_URL` / `VITE_CORTEX_TOKEN` env → same origin (`window.location.origin`). No Cloud Run URL is hard-coded in `src/`.
