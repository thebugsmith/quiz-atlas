# Inner workings: the changes worth making next

The app does not need a framework or database rewrite. Immutable question versions, server-selected attempts, server-side scoring and delayed Daily answer disclosure are good foundations. The existing exam IndexedDB outbox also means offline support should be completed, not rebuilt from scratch.

## Recommended priorities

| Priority | Change                                              | Current evidence                                                                                                                                                              | Better experience                                                                                                                                                                                                                                                                                                                        |
| -------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P0       | Make exam submission a save barrier                 | `src/features/exam/workspace.tsx` submits directly after warning about pending edits. The timeout path also submits directly and navigates without checking response success. | No unexpected loss of the last answer. Wait for in-flight writes, flush the outbox when allowed, and then submit. If changes cannot sync, explicitly distinguish “Keep working” and “Submit saved answers only.” Respect the server's deadline; never accept an offline answer late just because a client timestamp says it was on time. |
| P1       | Finish the question-content renderer                | The exam workspace displays stimulus text and says “This item refers to a figure” when `media_path` exists, rather than rendering the referenced figure.                      | Reliable JEE/NEET and other paper practice: accessible diagrams, formulas, tables and bilingual content inside a consistent question renderer. Validate the asset paths on import, provide alt text, size images before loading and sanitize rendered content.                                                                           |
| P1       | Return exact setup availability                     | `SetupShell` estimates availability from `/api/topics`, which reports per-topic totals. Difficulty and bookmark/missed-question filters can still fail at creation.           | Show how many questions actually match the chosen setup and offer a valid shorter round before the user presses Start. Add a small debounced availability endpoint using the same selection predicates as attempt creation; keep final validation on the server.                                                                         |
| P1       | Make recovery consistent across quiz and exam flows | Exams have an owner-scoped IndexedDB outbox with revision conflict handling. Ordinary quiz answers use a retry and idempotency key but no durable pending-intent queue.       | For untimed sessions, safely recover a submitted answer whose acknowledgement was lost, preserve pending intent across a reload, and show “Saved / Sending / Reconnect to continue.” For timed/ranked modes, the server must still decide timeliness.                                                                                    |
| P2       | Turn missed questions into a review schedule        | Practice already accepts `source: missed`; progress aggregates accepted answers. There is no review schedule in these flows.                                                  | A small daily review queue based on mistakes, confidence and time since the last correct answer, instead of repeatedly sampling the same broad pool. Track a learner-question record with next review date and recent outcomes; keep it separate from competitive scoring.                                                               |
| P2       | Unify progress without mixing incompatible scores   | `ProgressPayload` reports quiz attempts, while exam attempts use their own scoring and results.                                                                               | One Progress page with Quiz and Exam tabs. Show exam completion, section accuracy, negative marks and time use separately; don't compare a JEE raw mark to a Classic point total.                                                                                                                                                        |

## Exam submission details

The existing outbox is a useful start. `sendEdit`, `flushOutbox`, pending counts and conflict UI should become one consistent submission contract:

1. Disable further answer edits while preparing final submission.
2. Await every in-flight save and flush eligible queued responses.
3. Refuse an ordinary “everything saved” submission if conflicts or unsynced changes remain.
4. Offer an explicit saved-only submission only where the product permits it, with the unsaved count visible.
5. Check the submit response before navigating; retain the workspace and recoverable state on failure.
6. For time expiry, let the server finalize eligible persisted answers. Distinguish a failed network request from a completed paper when the tab reconnects.

Acceptance tests should include a slow final save, loss of connectivity during submission, two-tab revision conflict, and timer expiry during an in-flight request.

## Question rendering details

Use one renderer for quiz, paper, review and admin preview so authors see exactly what players will see. A structured content model should distinguish paragraphs, math, images, tables, passages and matching lists. Serve only the public question content before scoring; never place answer keys in diagram metadata or client preload payloads. Render bilingual alternatives through an explicit language preference and retain the attempt's content version.

## What was already fixed in this redesign

Replay dropping modes; missing GET /api/attempts; setup URLs losing Survival, changed topics and duration; feedback advancing too early; accidental single-tap answers outside Time Rush; guest-session startup races on several private screens; indistinguishable topic loading/empty/error states; a misleading “playing without saved progress” failure message; invalid nested paragraphs; and quiz dialog focus behavior.

## Small follow-ups

- Let users bookmark a question during its feedback state as well as before answering. The current quiz bookmark handler only accepts the question phase.
- Give the exam confirmation the same native dialog/focus treatment as quiz exit.
- Queue exam notes and review markers with the same durability guarantees as answers; inspect their separate network paths before promising they are saved offline.
- Use a monotonic elapsed clock for exam countdown display too; its current display subtracts Date.now() despite the comment calling it monotonic.
- Clarify local-time streak expectations. Daily competition resets at midnight UTC; personal habit streaks can follow the user's chosen timezone without changing the shared Daily window.
- Consider allowing one-question Practice from a saved item. The API accepts counts down to one, but setup currently offers 5–50; decide the intended Practice contract before changing that constraint.
- Measure setup abandonment, insufficient-inventory errors, answer latency and recovery failures with minimal, consent-appropriate telemetry before adding more game mechanics.

## Scope and confidence

These recommendations come from the checked-out repository, not production observation. The code paths above were reviewed, but no live Supabase stack or real question bank was available. They are prioritized implementation proposals; the broader backend changes have not been silently implemented in the visual redesign.
