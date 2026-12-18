# Prototype route fate

Every current route under `src/routes/` is classified below as **KEEP**, **SIMPLIFY**, **MERGE**, or **HIDE**.

| Current route | Fate | Reason |
|---|---|---|
| `/` | KEEP | Lead with the three pillars, visual storytelling, and clear doors into `/home`, support, businesses, and scholarships. |
| `/home` | KEEP | Primary one-screen mobile feed across Support, Businesses, and Scholarships with circle filters, stories strip, deadlines, and notifications bell. |
| `/onboarding` | KEEP | `<60s` 4-step plain-language onboarding (role, college/year, opt-in circles, informed consent + Shielded Alias default) routing straight to `/home`. |
| `/explore-support` | KEEP | Circle-scoped support request directory with Shielded Alias privacy and transparent goal/recipient terms. |
| `/support/$id` | KEEP | Disclose goal, planned recipient, `SURPLUS_POLICY`, simulated gift channels, funds record, verification status, and concern reporting on each request. |
| `/businesses` | KEEP | Dedicated Student Business Growth feed (stories-style spotlights, follows, updates, demo-only contact; no orders or payments). |
| `/scholarships` | KEEP | Dedicated Scholarships & Partner Opportunities feed with amber/green deadline rings, eligibility chips, and non-guarantee notice. |
| `/community/$id` | KEEP | Opt-in circle home for member activity, support requests, business spotlights, and deadline alerts. |
| `/explore-communities` | SIMPLIFY | Keep an opt-in circle directory; never rank students or auto-assign circles from sensitive attributes. |
| `/student` | SIMPLIFY | Keep private profile, shielded requests, circle activity, deadlines, and application tracking. |
| `/notifications` | SIMPLIFY | Keep deadline reminders, request milestones, and business updates inside one calm inbox. |
| `/about` | SIMPLIFY | Keep a concise explanation of privacy, verification, the three pillars, and simulated prototype scope. |
| `/impact` | SIMPLIFY | Keep private gift records and request outcomes; remove unsupported impact or audit claims. |
| `/admin` | KEEP | Role-restricted staff queue with the 3-checkbox payout verification gate (`Enrolment verified`, `Need documented`, `Recipient details verified`) and demo fund totals. |
| `/organization` | KEEP | Partner charter (`Draft for discussion: not a signed agreement`) and aggregate-only reporting; unauthorized partner branding concealed as `(demo)`. |
| `/opportunities` | MERGE | Compatibility redirect to `/scholarships` now that Businesses and Scholarships have separate routes. |
| `/discover` | MERGE | Fold circle member discovery into `/community/$id` and `/home`. |
| `/supporter` | MERGE | Fold circle giving and private gift history into `/home` and the shared account view. |

## Routes considered for HIDE before external pilot

No route is hidden in the internal prototype build, because staff, partner reviewers, and student testers still inspect all routes. Before a student-only closed beta, **`/admin`** and **`/organization`** should be **HIDE** / route-gated behind verified staff or partner credentials on the server.

## Heaviest routes for slow phones

- `/` loads the HeroVisual 3D scene, NetworkGraph, LandingStory, and large images; GSAP/ScrollTrigger and heavy animations are lazy-loaded with static reduced-motion and `saveData` fallbacks.
- `/opportunities` previously combined business and scholarship lists, images, dialogs, and forms; splitting into `/businesses` and `/scholarships` keeps each destination lighter.
- `/organization` contains dashboard panels, charts, records, and partner charters; aggregate-only panels and deferred interactions keep payload manageable.
- `/support/$id` combines request details, verification state, updates, funds ledger, concern report, and gift dialogs; initial view prioritizes the summary, goal, and surplus disclosure.
- `/impact` includes the 3D passport visual and charts; static summaries protect reduced-motion and data-saving users.
