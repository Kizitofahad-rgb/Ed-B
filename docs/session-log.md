# Session log

## 2026-12-05

Removed tracked Android/Gradle files, updated ignore rules, replaced the Android README with web-app setup and prototype status, added an empty environment example, declared Node 22.12.0 from the locked dependency engines, and wrote agent instructions plus product-scope and prototype-fate documentation. No files under `src/` were changed. The baseline was skipped as requested; npm was not run. Assumed the committed package-lock engine metadata accurately reflects the dependency versions selected for this project.

## 2026-12-17

Fixed failing lint and TypeScript checks from commit `51d4b4a` on branch `feat/three-pillars`: formatted `src/routes/businesses.tsx`, `src/routes/scholarships.tsx`, and `src/routes/opportunities.tsx` with `eslint --fix`; added optional `whatsappContact?: string` to `Opportunity` in `src/lib/edbridge/types.ts`; added placeholder demo WhatsApp values to the four seed `Student Business` entries in `src/lib/edbridge/data.ts`; and regenerated `src/routeTree.gen.ts` via `npm.cmd run build`. Verified `npm.cmd run lint` (0 errors, 8 existing warnings), `npx.cmd tsc --noEmit`, and `npm.cmd run build` all pass. Assumed placeholder contact values are appropriate as clearly demo-only strings in seed data.

## 2026-12-17 (Demo safety)

Removed all `wa.me` links and dialable phone numbers across the repository, replaced seed `whatsappContact` values with `"demo"`, and updated `src/routes/businesses.tsx` so clicking WhatsApp opens a non-navigating demo notice dialog. Added `PARTNER_BRANDING_AUTHORIZED` (all `false` by default), `displayPartnerName(id, realName)`, and `displayMatchingSponsor` in `src/lib/edbridge/data.ts`, initialized all seed partner branding flags to `false`, and routed partner/community-org display names across routes, components, and store notifications through `displayPartnerName`. Verified `npm.cmd run lint` (0 errors, 8 warnings), `npx.cmd tsc --noEmit`, and `npm.cmd run build` all pass. Assumed `mak-alumni` community displays normalize to `org-mak-alumni` authorization and custom runtime partner IDs default to `"Partner Organisation (demo)"` unless added to `PARTNER_BRANDING_AUTHORIZED`.
