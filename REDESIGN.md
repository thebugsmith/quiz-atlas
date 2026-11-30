# Quiz Atlas — Field Notes redesign

A complete visual direction applied to the existing Next.js app, with focused interaction fixes. The Supabase schema, immutable question versions, scoring functions, ranking rules and answer-key boundaries are preserved. No new runtime dependencies or database migrations are required.

## Design

The app now feels like a club for curious people: an illustrated atlas, a daily-edition ticket, tactile controls, generous question typography, and four visually distinct game formats. The palette combines cool off-white, ink blue, cobalt, citron and small peach/lilac accents. Dark mode uses the same hierarchy. Manrope headings pair with the existing Geist body and mono fonts. Artwork is a small original inline SVG with no image requests.

Desktop has a persistent navigation rail. Phones have a five-item bottom dock and an account shortcut; Account links to saved questions and Daily. Quiz and exam screens remain separate from browsing navigation, so the question stays in focus. Existing reduced-motion and sound preferences remain available.

Redesigned areas: Discover, shared navigation/footer, topic catalog, quiz setup, question/answer presentation, results/review, exam catalog, exam workspace surfaces, Daily, and shared typography/cards used by account, progress, bookmarks and administration. Admin data-entry workflows and exam grading logic were not rewritten.

## Interaction changes

- Classic, Practice, Survival and Daily: select an answer, then choose **Check answer**. Keys 1–4 select; Enter confirms. This prevents accidental taps from scoring an answer immediately.
- Time Rush: retains immediate submission and quick automatic advance.
- Untimed feedback stays visible until **Next question**, including the final explanation and last Survival life. The final action says **See results**.
- Results: filter All / Mistakes / Correct / Skipped & revealed. Failed replay does not hide the existing result.
- Replay preserves mode, topics, difficulty, requested count, practice source and Time Rush duration. Daily returns to its dedicated route.
- Setup links now preserve Survival, changed topic selections and Time Rush duration. Topics can be changed in place. Invalid durations are reported.
- Setup waits for a usable identity and rejects invalid Practice counts before submission. A changed setup creates a new idempotency intent; retrying the same setup retains its key.
- Resume now works: the old UI called GET /api/attempts, but that route only implemented POST. The new GET verifies the user, filters by owner, returns explicit summary fields, excludes old ready attempts and expired active deadlines, and excludes Daily, which has its own resume flow. Discover surfaces the newest resumable quiz.
- Topic loading, empty results and failed requests now have distinct states, with retry controls.
- Progress, saved questions, Daily and resume wait for guest identity before fetching private data.
- Guest-session failures render an honest error rather than promising unsupported unsaved play.
- The quiz exit confirmation uses a native modal dialog for focus trapping and Escape handling.
- Fixed nested paragraph markup in progress cards and changed the Time Rush elapsed display clock to performance.now(). Server deadlines remain authoritative.

## Run and review

Use your existing real Supabase environment, following the repository README:

```bash
corepack pnpm install --frozen-lockfile
# Restore your own .env.local; no credentials are included in this delivery.
corepack pnpm dev
```

Inspect `/`, `/topics`, `/play`, `/play?mode=survival`, `/play?mode=time-rush&duration=30`, `/daily`, `/exams`, `/progress`, `/bookmarks`, and `/account`. Complete a quiz to inspect `/quiz/:id` and `/results/:id`; open an imported exam paper to inspect the exam workspace.

Regression tests that do not need a database:

```bash
node --import tsx --test tests/quiz-ux.test.ts
corepack pnpm typecheck
```

The existing `e2e/journeys.spec.ts` was updated for explicit answer confirmation and manual progression. Run `corepack pnpm test:e2e` against your seeded Supabase development stack before merging. In particular, check the new open-attempt endpoint with two separate user sessions, all quiz modes, reload/resume, and saved-question Practice.

## Validation and limits

- Production build compiled, passed TypeScript and generated pages with explicitly nonfunctional placeholder environment values. These values were process-local and are not committed. This verifies packaging, not connectivity or scoring.
- Five Node regression tests passed: setup round trips, Time Rush duration, replay request validity for all four replayable modes, legacy mixed-topic replay, and resume expiry/status policy.
- Desktop and narrow-screen light/dark layouts were visually inspected using the generated homepage HTML and CSS. The preview service could not launch Next.js directly because it appended Vite-only CLI flags; a separate static snapshot was used without changing the app launch configuration.
- Live gameplay, authentication, database ownership enforcement, offline exam synchronization and exam submission were not exercised against Supabase. No real credentials or database were available.
- No GitHub branch was pushed and no production deployment was changed. The code is ready for review, not represented as fully integration-tested.
