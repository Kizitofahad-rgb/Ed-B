# Ed-Bridge

Ed-Bridge is a trusted student support and opportunity network starting at Makerere University in Uganda. It uses relational trust—colleges, courses, schools and student associations—to help students connect with support and opportunities.

## Status

**Prototype. Simulated data. No real accounts, backend or payments.** Actions and records are demo-only and stored in the browser. Do not submit real identity documents or rely on a demo payment or verification as real.

## Run locally

Requires Node.js and npm.

```sh
npm ci
npm run dev
```

Vite prints the local development URL. Optional environment variable names are listed in `.env.example`; the prototype does not connect those settings to a real backend or service.

## Scripts

- `npm run dev` — start the local Vite development server.
- `npm run build` — build the app for deployment.
- `npm run preview` — preview a production build locally.
- `npm run lint` — run ESLint.
- `npm run build:dev` — build using development mode.
- `npm run format` — format files with Prettier.

## Project map

- `src/routes/` — TanStack Start pages and route definitions.
- `src/components/` — Ed-Bridge screens/components and reusable UI primitives.
- `src/lib/edbridge/` — prototype data, entity types and browser-local demo state.
- `src/lib/services/` — demo payment adapter and connection matching.
- `src/lib/config/` — environment variable configuration.
- `src/styles.css` — global styles and Tailwind CSS.
- `public/assets/` — static images served by the app.
- `vite.config.ts` — Vite and TanStack Start configuration.
- `wrangler.jsonc` — Cloudflare Workers deployment configuration.
