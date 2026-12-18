# Product scope

## Thesis

We rise by lifting others: a verified, private student network at Makerere turning real campus trust into tuition support, student business growth, and access to scholarships.

## Three pillars on one backbone

1. **Peer-to-peer student financial support through circles.** Requests are verified through a three-step staff check, identity is shielded by default (`Shielded Alias`), and gifts follow the disclosed goal and surplus policy below.
2. **Student business growth.** Students mutually promote one another inside their circles through stories-style spotlights, follows, updates, and demo contact (no external `wa.me` links or real phone numbers in the prototype). This is not an order, inventory, or payment system.
3. **Scholarships and partner organisations.** Students discover opportunities with clear providers, eligibility, deadlines, and application steps; partner organisations verify or refer only with student consent and see aggregate counts only.

The shared backbone is verified profiles, opt-in circles, privacy controls, and the unified `/home` feed for request milestones, business updates, and opportunity activity. Deadline reminders and request milestones support retention.

## Money model

Ed-Bridge collects simulated gifts for a verified request. The request goal is checked against supporting documentation. At most the goal amount is allocated toward the request's planned payout recipient (`student`, `institution`, or `vendor` — shown in the prototype as `"Planned: subject to agreement with the institution"`; no existing bursar or institutional settlement agreement is claimed). Any amount raised above the goal is the surplus.

A single config value, `SURPLUS_POLICY`, controls the surplus handling. It defaults to `platform` (retained by Ed-Bridge for running costs); other values are `next_semester` and `pool`. The policy must be disclosed in plain words on the request page and at gift confirmation, with no invented percentages:

> Up to UGX {goal} goes toward {recipient} for this need. If more than the goal is raised, the extra {policy text}.

All payments in this prototype are simulated and must be labelled **"Demo payment: no real money moved"**. Never show a bare "success".

## Users

- Student
- Circle member and supporter
- Community or partner admin (aggregate counts, draft partner charter review, and consented referrals only)
- Ed-Bridge admin (three-step request verification, opportunity verification, business spotlights, and demo ledger totals)

## 18 January 2027 prototype rule

Payments remain simulated. Accounts, circles, shielded aliases, the verification queue, opportunities, and business spotlights are real product flows in the prototype, not example-only screens. This describes the prototype's product behavior; it does not claim that the current code has a backend or production data storage.

## Boundaries

- Student identity stays shielded by default. Requests are visible only within circles and roles the student allows, never publicly to strangers.
- Circle membership is opt-in; sensitive attributes never auto-assign a student to a circle.
- Business discovery supports promotion, following, updates, and in-app demo contact; it does not process orders, hold inventory, take payments, or publish dialable phone numbers/`wa.me` links.
- Scholarship and partner information must identify eligibility, deadlines, and steps and must not promise aid.
- Consent screens state what is collected, why, who can see it, and that applying or registering never guarantees support.
- Partner branding remains off (`(demo)` generic label via `PARTNER_BRANDING_AUTHORIZED`) until written authorization is recorded.

## Open risks

- Confirm institutional payout arrangements with Makerere finance offices before removing `"Planned: subject to agreement with the institution"`.
- Verify who reviews request enrolment, need evidence, and recipient details, how often, and how verification evidence is retained.
- Any real payment service needs qualified Ugandan legal advice and a licensed payment partner under the National Payment Systems Act, 2020; see `docs/decisions.md` and `docs/legal-flags.md`.
- Data protection obligations under Uganda's Data Protection and Privacy Act, 2019 need qualified legal review; see `docs/legal-flags.md`.
