# Prototype route and feature fate

| Current route or feature | Fate | Reason |
| --- | --- | --- |
| `/` | REPURPOSE | Make the first page lead into private opportunity discovery and the application checklist. |
| `/about` | KEEP | Explain the service, privacy and non-guarantee clearly in plain language. |
| `/admin` | REPURPOSE | Replace the demo verification queue with the scoped Ed-Bridge opportunity curation tool. |
| `/community/$id` | REPURPOSE | Keep only an opt-in community page for consented referrals and membership verification. |
| `/discover` | REMOVE | A social connection graph is outside the MVP and risks exposing relationships. |
| `/explore-communities` | REPURPOSE | Limit to student-initiated community opt-in and consented membership verification. |
| `/explore-support` | REMOVE | Public support requests conflict with the dignity rule and create public lists of students in need. |
| `/impact` | REPURPOSE | Track applications and outcomes privately rather than public impact claims or contribution ledgers. |
| `/notifications` | KEEP | Use for deadline reminders and application checklist updates. |
| `/onboarding` | REPURPOSE | Collect only the minimal private profile data needed to match opportunities. |
| `/opportunities` | KEEP | It is the core verified opportunity directory and matching flow. |
| `/organization` | REPURPOSE | Support scoped opportunity curation and consented community referrals only. |
| `/student` | REPURPOSE | Center the student dashboard on matches, deadlines, checklist and application outcomes. |
| `/support/$id` | REMOVE | Public aid appeal pages conflict with the dignity rule and expose student need. |
| `src/lib/services/paymentAdapter.ts` | REMOVE | The payment adapter enables simulated giving against visible student need, conflicting with the dignity rule; payments are outside scope. |
| `/supporter` | REMOVE | Donor-facing flows are explicitly outside the MVP. |
