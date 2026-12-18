# Ed-Bridge: Agent Instructions

## What this is
Ed-Bridge is a verified, private student network at Makerere. Its thesis is: We rise by lifting others: a verified, private student network at Makerere turning real campus trust into tuition support, student business growth, and access to scholarships.

## Current state
Prototype web app (TanStack Start, React 19, Vite, Tailwind 4). All application data is currently mock data in `src/lib/edbridge`; there is no backend, no real authentication, and no real payments. Anything that looks real but is simulated must be clearly labelled as simulated in the UI.

## Non-negotiable rules
1. Never imply that aid is guaranteed. No copy or flow may suggest a student will receive money because they registered or applied.
2. Consent first. Participation is voluntary. Tell students what is collected, why, who can see it, and how it is used. Privacy levels must be enforced on the server once a backend exists, never only in the browser.
3. No real money in the prototype. Simulated payments must always be visibly labelled as a demo and must never show a bare "success".
4. Do not use a partner's name, logo, or student data without recorded authorization in `docs/decisions.md`. If existing code uses them, flag it in your report.
5. Fair access. Eligibility rules must be clear, consistent, and non-discriminatory. Organizations and student circles use the same system.
6. Security. Never commit secrets. Never trust the client for roles, verification status, or privacy. Treat student identity and documents as sensitive.
7. Usability. A first-time student on a mid-range Android phone with slow data must be able to use it with no training. Mobile-first, plain language, no jargon, respect reduced-motion settings.
8. Dignity first: student identity shielded by default; requests visible only within circles and roles the student allows, never public to strangers; no auto-assigning communities from religion or other sensitive data; simulated payments always labelled; surplus policy always disclosed.

## Working rules
- One task per branch. Never commit directly to main. Small commits with clear messages.
- Read `docs/scope.md`, `docs/decisions.md`, `docs/architecture.md`, and `docs/legal-flags.md` before building. If a task is outside the written scope, stop and ask instead of building it.
- Do not add dependencies without saying why. Prefer removing unused ones.
- Before finishing any task run `npm run lint`, `npx tsc --noEmit`, and `npm run build`. Report results honestly, including failures. Never claim you verified something you did not run.
- At the end of every session append an entry to `docs/session-log.md`: what was built, decisions made, assumptions introduced.

## Commands
`npm ci` | `npm run dev` | `npm run lint` | `npx tsc --noEmit` | `npm run build`
