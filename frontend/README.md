# Ryder Frontend

Independent React + Vite + TypeScript client for Ryder.

## Tech Stack

- React 19 + TypeScript + Vite
- Tailwind CSS v4 with centralized design tokens in `src/index.css`
- React Router (`react-router-dom`)
- React Hook Form + Zod
- `i18next` + `react-i18next` (`en`, `rw`, `ar` with automatic `dir="rtl"` for Arabic)
- Leaflet + `react-leaflet` for the interactive Rwanda map
- Lucide React icons
- Vitest + React Testing Library

## Brand & Centralized Styling

- Official logo assets live in `public/assets/brand/logo.png` (transparent white wordmark) and `public/assets/brand/logo_bg.png` (`#16284D` navy background with white wordmark).
- All brand colors, surface tokens, spacing, radii, and `--font-family-sans` are defined centrally in `src/index.css` and inherited globally.

## Map Provider & Usage Notes

- Configured via `VITE_MAP_TILE_URL` and `VITE_MAP_ATTRIBUTION` in `.env` (defaults to OpenStreetMap standard tiles: `https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`).
- Public OpenStreetMap tile servers are intended for light/moderate development and standard map browsing; heavy production traffic should use a dedicated OSM tile provider (such as MapTiler, Stadia Maps, or self-hosted tiles) in `VITE_MAP_TILE_URL`.

## Commands

```bash
npm install
npm run dev        # Starts Vite on http://localhost:5173
npm run typecheck  # tsc --noEmit
npm run lint       # ESLint
npm test           # Vitest unit & component tests
npm run build      # Production bundle in dist/
```
