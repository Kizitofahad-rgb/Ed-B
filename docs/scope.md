# Product scope

## Thesis

We rise by lifting others: a verified, private student network at Makerere turning real campus trust into tuition support, student business growth, and access to scholarships.

## Three pillars on one backbone

1. **Peer-to-peer student financial support through circles.** Requests are verified, identity is shielded by default, and gifts follow the disclosed goal and surplus policy below.
2. **Student business growth.** Students mutually promote one another inside their circles through spotlights, follows, updates, and WhatsApp contact. This is not an order, inventory, or payment system.
3. **Scholarships and partner organisations.** Students discover opportunities with clear providers, eligibility, deadlines, and application steps; partner organisations verify or refer only with student consent.

The shared backbone is verified profiles, opt-in circles, privacy controls, and a circle feed for request milestones, business updates, and opportunity activity. Deadline reminders and request milestones support retention.

## Money model

Ed-Bridge collects simulated gifts for a verified request. The request goal is checked against an invoice. At most the goal is paid directly to the bursar or vendor. Any amount raised above the goal is the surplus.

A single config value, `SURPLUS_POLICY`, controls the surplus handling. It defaults to `platform` (retained by Ed-Bridge for running costs); other values are `next_semester` and `pool`. The policy must be disclosed in plain words on the request page and at gift confirmation, with no invented percentages:

> Up to UGX {goal} goes straight to {recipient} for this need. If more than the goal is raised, the extra {policy text}.

All payments in this prototype are simulated and must be labelled **"Demo payment: no real money moved"**. Never show a bare "success".

## Users

- Student
- Circle member and supporter
- Community or partner admin (membership verification and referrals only with student consent)
- Ed-Bridge admin (request and opportunity verification, business spotlights, and partner coordination)

## 18 January 2027 prototype rule

Payments remain simulated. Accounts, circles, shielded aliases, the verification queue, opportunities, and business spotlights are real product flows in the prototype, not example-only screens. This describes the prototype's product behavior; it does not claim that the current code has a backend or production data storage.

## Boundaries

- Student identity stays shielded by default. Requests are visible only within circles and roles the student allows, never publicly to strangers.
- Circle membership is opt-in; sensitive attributes never auto-assign a student to a circle.
- Business discovery supports promotion, following, updates, and WhatsApp contact; it does not process orders, hold inventory, or take payments.
- Scholarship and partner information must identify eligibility, deadlines, and steps and must not promise aid.
- Consent screens state what is collected, why, and who can see it.
- Partner branding remains off until written authorization is recorded.

## Open risks

- Verify who reviews request invoices and opportunity listings, how often, and how verification evidence is retained.
- Any real payment service needs qualified Ugandan legal advice and a licensed payment partner; see `docs/decisions.md`.
- Data protection obligations under Uganda's Data Protection and Privacy Act 2019 need qualified review.
