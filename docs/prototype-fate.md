# Prototype route fate

| Current route | Fate | Reason |
|---|---|---|
| `/` | KEEP | Lead with the three pillars and clear doors into support, businesses, and scholarships. |
| `/about` | SIMPLIFY | Keep only a short explanation of privacy, verification, and the three pillars. |
| `/admin` | KEEP | Staff need a focused verification queue and fund totals; keep it role-restricted. |
| `/community/$id` | KEEP | This is the circle home for opt-in member activity, support, and business updates. |
| `/discover` | MERGE | Move people discovery and circle feed into the circle experience. |
| `/explore-communities` | SIMPLIFY | Keep an opt-in circle directory; remove rankings and public need listings. |
| `/explore-support` | KEEP | Make it the private, circle-scoped request directory with transparent gift terms. |
| `/impact` | SIMPLIFY | Keep private gift records and request outcomes; remove unsupported impact claims. |
| `/notifications` | SIMPLIFY | Keep deadline reminders, request milestones, and business updates. |
| `/onboarding` | KEEP | Add plain-language consent and shielded identity choices before collecting profile data. |
| `/opportunities` | MERGE | Retain as a compatibility redirect to Scholarships after Businesses and Scholarships split. |
| `/organization` | KEEP | Use for partner charters and aggregate-only partner reporting; conceal unauthorized branding. |
| `/student` | SIMPLIFY | Keep private profile, requests, circle activity, deadlines, and application tracking. |
| `/support/$id` | KEEP | Disclose goal, recipient, surplus policy, simulated payment, and funds record on each request. |
| `/supporter` | MERGE | Put circle giving and private gift history into the shared account and circle experience. |

## Heaviest routes for slow phones

- `/` loads the HeroVisual 3D scene, NetworkGraph, LandingStory, and large images; replace eager rendering with lazy loading and a static low-data/reduced-motion fallback.
- `/opportunities` combines business and scholarship lists, images, dialogs, and forms; splitting it reduces the initial work on each destination.
- `/organization` contains several large dashboard panels, charts, records, and partner content; simplify and defer secondary panels.
- `/support/$id` combines request details, verification, updates, and gift dialogs; keep the initial request summary light and defer secondary interactions.
- `/impact` includes the 3D passport visual and charts; use a static summary for reduced-motion and data-saving users.
