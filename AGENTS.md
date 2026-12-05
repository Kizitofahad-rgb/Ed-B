# Ed-Bridge: Agent Instructions

## What this is
Ed-Bridge is a trusted student support and opportunity network starting at Makerere University, Uganda. It is a startup MVP that must be built on foundations clean enough to grow into a large company, but the FIRST RELEASE IS DELIBERATELY NARROW: one tight core loop for the first stakeholder, the Makerere University Muslim Students Association (MUMSA). The core loop is: a student builds a minimal private profile, sees verified sponsorships, bursaries and scholarships they likely match with deadlines and steps, gets reminders and a checklist, and tracks the outcome. If it is not defined there yet, ask before building features.

## Current state
Prototype web app (TanStack Start, React 19, Vite, Tailwind 4). All data is mock (src/lib/edbridge). There is no backend, no real authentication and no real payments. Anything that looks real but is simulated must be clearly labelled as simulated in the UI.

## Non-negotiable rules (derived from MUMSA's proposed expectations framework)
1. Never imply that aid is guaranteed. No copy or flow may suggest a student will receive money because they registered or applied.
2. Consent first. Participation is voluntary. Tell students what is collected, why, who can see it and how it is used. Privacy levels (Private, Recognized, Public) must be enforced on the server once a backend exists, never only in the browser.
3. No real money until we decide in writing (docs/decisions.md). Simulated payments must always be visibly labelled as a demo and must never show a bare "success".
4. Do not use MUMSA's name, logo or any student data without recorded authorization in docs/decisions.md. If existing code uses them, flag it in your report.
5. Fair access. Eligibility rules must be clear, consistent and non-discriminatory. Organizations such as MUMSA are "communities" within the same system and are not special-cased in code.
6. Security. Never commit secrets. Never trust the client for roles, verification status or privacy. Treat student identity and documents as sensitive.
7. Usability. A first-time student on a mid-range Android phone with slow data must be able to use it with no training. Mobile-first, plain language, no jargon, respect reduced-motion settings.
8. Dignity first. Students must never have to publicly perform their need. Student profiles are private by default. Do not build public lists of students in need, public appeals, leaderboards of need, or auto-assignment to communities based on religion or other sensitive attributes. Joining a community is always the student's own opt-in.

## Working rules
- One task per branch. Never commit directly to main. Small commits with clear messages.
- Read docs/scope.md before building. If a task is outside the written scope, stop and ask instead of building it.
- Do not add dependencies without saying why. Prefer removing unused ones.
- Before finishing any task run lint, tsc --noEmit and build. Report results honestly, including failures. Never claim you verified something you did not run.
- At the end of every session append an entry to docs/session-log.md: what was built, decisions made, assumptions introduced.
- If unsure, say so. Do not guess.

## Commands
npm ci | npm run dev | npm run lint | npx tsc --noEmit | npm run build
