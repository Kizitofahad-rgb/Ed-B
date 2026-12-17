# Decisions

1. **2026-12-05 — Web app chosen over Android; Android code removed.**
2. **2026-12-05 — MUMSA safeguards adopted as product rules (see `AGENTS.md`).**
3. **2026-12-05 — Product narrowed to private opportunity discovery and application support; real money and public appeals out of the first release.**
4. **2026-12-07 — Coach's money model recorded.** Gifts are collected against a request goal verified against an invoice; up to the goal goes directly to the bursar or vendor, and any surplus follows one disclosed `SURPLUS_POLICY` value. Prototype payments remain simulated and labelled "Demo payment: no real money moved".
5. **2026-12-07 — Legal gate for real payments.** Section 6(1) of Uganda's [National Payment Systems Act, 2020](https://media.ulii.org/media/legislation/18297/source_file/d1fd12f2a2195d1e/2020-15.pdf) prohibits offering a payment service, operating a payment system, or issuing a payment instrument without a Bank of Uganda licence. Real payment handling therefore requires a licensed payment partner and qualified legal advice before launch. This is a product decision, not a legal opinion.
6. **2026-12-07 — Earlier narrow opportunity-only direction reversed.** The product returns to three pillars—peer support through circles, student business growth, and scholarships/partner organisations—on a shared verified-profile, circle, privacy, and feed backbone.
7. **2026-12-07 — `feat/design-system` abandoned unmerged.** The design-system branch is not part of the chosen product direction.
4. **2026-12-07 — Design system uses a dark forest, warm ivory, gold and mint token palette.** The high-contrast palette gives deadline, completion and privacy states distinct visual cues; card and pill radii keep the mobile interface calm and touch friendly.
5. **2026-12-07 — Self-host Inter and Fraunces variable fonts using latin-only WOFF2 files with `font-display: swap`.** Inter handles compact interface labels, while Fraunces gives headings a distinct editorial voice. This avoids third-party font requests on slow connections; only the regular variable latin files are referenced.
