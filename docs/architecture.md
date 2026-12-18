# Architecture

> Status: Interactive frontend prototype (`src/lib/edbridge`). **Backend, database, and production authentication are `decision pending`** — nothing in this file claims a live server, database, or real payment integration exists today.

## Principles

- **Dignity and privacy by default:** Student support requests default to `Shielded Alias` (`disclosure: "shielded-alias"`). Profiles, circle memberships, and requests must never expose sensitive personal data to strangers or auto-assign circles from religion or background.
- **No false assurances:** Every payment in the prototype is simulated (`"Demo payment: no real money moved"`), `SURPLUS_POLICY` is always disclosed in plain language, and no flow may imply aid is guaranteed.
- **Mobile-first on slow campus connections:** Interactive targets enforce `min-h-11` (`>= 44px`), heavy 3D/GSAP modules are lazy-loaded with reduced-motion and `saveData` static fallbacks, and variable fonts (`Inter`, `Plus Jakarta Sans`) are self-hosted via `@fontsource-variable/*`.
- **Single backbone, three pillars:** Verified profiles, opt-in circles, privacy visibility rules, and the unified `/home` feed serve peer support (`/explore-support`, `/support/$id`), student business spotlights (`/businesses`), and scholarships/partner charters (`/scholarships`, `/organization`) without special-casing any single association.

## Stack

- **Framework:** TanStack Start (`@tanstack/react-start`) + TanStack Router (`@tanstack/react-router`) with file-based routes under `src/routes/`.
- **UI & Styling:** React 19, Tailwind CSS v4 (`@tailwindcss/vite`), Radix UI primitives, `lucide-react`, Recharts (`src/components/TransparencyCharts.tsx`), and optional progressive visuals (`three` / `@react-three/fiber` / `gsap` lazy-loaded).
- **Build & Tooling:** Vite 8, Nitro (`vercel` preset), TypeScript (`tsc --noEmit`), ESLint (`eslint .`) with `eslint-plugin-prettier`, and `zod` for client schema utilities.
- **Database / Backend / Auth:** **Decision pending.** Currently simulated in-memory + `localStorage` (`EdBridgeProvider` in `src/lib/edbridge/store.tsx`).

## Data model

All domain types live in `src/lib/edbridge/types.ts` and seed fixtures in `src/lib/edbridge/data.ts`:

- **People & Circles:** `Person` (`role`, `college`, `course`, `year`, `communities`, `verified`, `trustScore`), `Community` (`college`, `course`, `school-alumni`, `organization`, `club`).
- **Pillar 1 — Support Requests & Ledger:** `SupportRequest` (`goalUGX`, `raisedUGX`, `payoutRecipient: "student" | "institution" | "vendor"`, `fundingStatus: "open" | "goal_reached" | "settled"`, `disclosure`, `audienceScope`, `verification`, `verificationGate: { enrolmentVerified, needDocumented, recipientVerified }`, `ledger: LedgerEntry[]`, `updates: RequestUpdate[]`). `LedgerEntry` unions `GiftLedgerEntry` (with `GiftChannel`), `PayoutLedgerEntry` (`simulated: true`), and `SurplusLedgerEntry` (`policy: SurplusPolicy`).
- **Pillar 2 & 3 — Opportunities:** `Opportunity` split between `"Student Business"` (`whatsappContact: "demo"`, story updates, follows) and `"Scholarship"` / `"Internship"` / `"Bursary"` / `"Workshop"` / `"Mentorship"` (`deadline`, `eligibility`, `requirements`, `applySteps`, `partnerId`).
- **Partner Governance:** `StakeholderPartner` and `PartnerCharter` (`headerNotice: "Draft for discussion: not a signed agreement"`, `commitments: PartnerCommitment[]` across 7 shared areas).
- **Config:** `src/lib/config/env.ts` (`VITE_FEEDBACK_FORM_URL`) and `src/lib/edbridge/data.ts` (`SURPLUS_POLICY`, `PARTNER_BRANDING_AUTHORIZED`).

## Auth and roles

- **Current prototype:** Simulated role switcher (`student`, `supporter`, `mentor`, `alumni`, `organization`, plus `admin` demo view) persisted in `localStorage`. There is **no real login, session token, or server enforcement**.
- **Target production (`decision pending`):** Auth provider and server persistence remain **decision pending**. Before pilot launch, identity, role claims (`student`, `circle_admin`, `partner_focal`, `edbridge_admin`), privacy scopes (`shielded-alias` vs `circle-trusted` vs `public-verified`), and `admin`/`organization` route access must be authenticated and enforced server-side so client tampering cannot reveal shielded student identities or approve payouts.

## Verification workflow

- **3-Step Staff Verification Gate (`/admin`):** Ed-Bridge reviewers must inspect and tick all three explicit checks on a request before `Verify` becomes enabled:
  1. `Enrolment verified` (Makerere student status confirmed)
  2. `Need documented` (supporting invoice/fee statement checked against `goalUGX`)
  3. `Recipient details verified` (planned payout target `student`, `institution`, or `vendor` confirmed)
- Until all three boxes are checked, the request displays `"Payout: Pending verification"`; once checked and verified, it shows `"Ready (simulated)"` / `"Verified (simulated)"`.
- **Partner Referrals:** Partner focal persons may submit consented referrals only after student consent is recorded, and partner dashboards expose aggregate counts only.

## Payments

- **Current prototype (100% simulated):** Gifts on `/support/$id` select a simulated `GiftChannel` (`MTN MoMo`, `Airtel Money`, `Bank`, `Card`), append a `GiftLedgerEntry` with a sequential demo reference, increment `raisedUGX`, and display `"Demo payment: no real money moved"`. No payment processor SDK, webhook, or real funds movement exists.
- **Surplus model:** Up to `goalUGX` is allocated toward the planned recipient (`"Planned: subject to agreement with the institution"` where institutional). Any excess above `goalUGX` follows `SURPLUS_POLICY` (`"platform"` by default; `"next_semester"` or `"pool"` alternatives), disclosed on every request page and inside gift confirmation.
- **Production gate (`decision pending`):** Under Section 6(1) of Uganda's National Payment Systems Act, 2020, real money collection requires a Bank of Uganda-licensed payment partner and qualified legal review (`docs/legal-flags.md`).

## Hosting

- **Build & Target:** Vite + Nitro configured with the `vercel` preset (`vite.config.ts` / `.vercel/output/nitro.json`), targeting Node `>=22.12.0` (`.nvmrc`).
- **Assets & Feedback:** Variable fonts bundled locally; feedback link configurable via `VITE_FEEDBACK_FORM_URL` in `.env` (`.env.example`). Hosting region, CDN, and production database colocation remain **decision pending**.

## Security

- **Prototype state:** No secrets are stored in client code; `wa.me` links and dialable phone numbers are banned; unapproved partner branding is masked behind `PARTNER_BRANDING_AUTHORIZED` defaulting to `false`.
- **Pending server controls (`decision pending`):** Before external users enter personal data or upload fee/ID documents, the system needs server-side RBAC, encrypted object storage with strict retention/deletion rules, audit logging of admin verification actions, and rate-limited/authenticated API endpoints aligned with Uganda's Data Protection and Privacy Act, 2019.

## Trade-offs we accept

- **Client-only `localStorage` state for speed of iteration:** Allows rapid UX validation with stakeholders (`onboarding`, `/home`, `/support/$id`, `/admin`) with zero infrastructure cost, at the cost of no cross-device sync or real security boundary until a backend is chosen.
- **Compatibility redirects & progressive heavy visuals:** Keeping `/opportunities` as a redirect and keeping `/about`, `/impact`, `/discover`, and `/supporter` preserves existing stakeholder demo links while `/home` becomes the primary daily surface; heavy 3D/GSAP modules are lazy-loaded rather than deleted so slow-phone users get fast fallback cards without losing visual polish on capable devices.
- **Single global `SURPLUS_POLICY` constant:** Keeps surplus rules auditable and consistent across every request in the prototype rather than introducing per-campaign fee negotiation.
