# Session log

## 2026-12-05

Removed tracked Android/Gradle files, updated ignore rules, replaced the Android README with web-app setup and prototype status, added an empty environment example, declared Node 22.12.0 from the locked dependency engines, and wrote agent instructions plus product-scope and prototype-fate documentation. No files under `src/` were changed. The baseline was skipped as requested; npm was not run. Assumed the committed package-lock engine metadata accurately reflects the dependency versions selected for this project.

## 2026-12-07

Created the isolated `/design` preview and typed design components for deadlines, opportunities, checklist chips, reminders, primary action, privacy rings, progress, and navigation. Added dark palette and layout tokens, plus locally hosted latin variable fonts. Kept the existing product routes and components intact. Assumed the preview's sample opportunity data is illustrative only and kept interaction limited to the reminder switch.

Expanded the `/design` preview to show the opportunity closing-soon/default cards, both switch values, both primary-button variants, all community/sponsor ring combinations, all three progress and step states, and each navigation active item. Targeted ESLint and TypeScript checks passed; production Vercel build passed with elevated file access. Full lint had passed before this expansion; its rerun did not finish in this environment.
