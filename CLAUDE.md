# Dashboard

Fozikio cortex dashboard — v2 rebuild with React 19, Vite, shadcn/ui, and Tailwind CSS 4.

## Commands

```bash
npm run dev          # Vite dev server
npm run build        # tsc -b && vite build
npm run lint         # ESLint
npm run preview      # Preview production build
```

## Architecture

```
src/
├── App.tsx          # Root component with routing
├── main.tsx         # Entry point
├── components/      # React components (shadcn/ui based)
├── lib/             # Utilities, cortex API client
└── assets/          # Static assets
```

## Key Patterns

- State management: Zustand
- Data fetching: TanStack React Query
- Animations: Framer Motion
- Path aliases: `@/*` maps to `src/*`
- Connects to idapixl-cortex Cloud Run service for API data
