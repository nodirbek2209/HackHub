# Engineering decision: incomplete scores in the ranking

Lab: apply the Engineering Decision-Making Process to a known weakness in the midterm project. This document
holds steps 1–4 (written **before** any code, in its own commit, so the predictions can't be adjusted afterwards)
and step 6 (filled in after the implementation). Step 5 is the branch `feature/complete-scores-guard`.

## 1. The feature and its weakness

**Feature:** the ranking and "Publish results" (`src/lib/domain/ranking.ts`, `publishResults` in
`src/app/organizer/events/[eventId]/actions.ts`, scope Decision 10).

**Weakness:** the ranking counts a criterion nobody scored as **0**, and the server lets the organizer publish
whenever submissions are closed and the criteria total 100%. Publishing can't be undone. So if one judge hasn't
finished, or has skipped a criterion, a team can lose places for a reason that has nothing to do with its project, and
the organizer can publish that ranking permanently. Today the only protection is a sentence under the publish button
("Check with your judges first") and a "Scored" count that is satisfied as soon as **one** judge has scored a team
on every criterion, although scope Decision 10 says every judge scores every submitted team.

Evidence in the code:

- `publishBlocker()` (`event-switches.ts`): "Unscored teams are a warning on the page, not a block here."
- `scoredTeams` on the overview page counts a team as scored when any single judge finished it.
- The ranking preview only says "A criterion nobody scored counts as 0 for that team."

## 2. Selection criteria

| Criterion | Weight | What a 5 means |
|---|---|---|
| Fairness: does it stop an unfair ranking from going out? | 30% | Incomplete scoring can't be published, and the organizer sees where it is incomplete |
| Cost (hours) | 25% | Under about 3 hours |
| Risk of new bugs | 25% | Touches no scoring math and few code paths |
| Maintainability | 20% | One rule in one place; the card, the preview and the server can't disagree (the rule `event-readiness.ts` already states) |

Each alternative is scored 1–5 per criterion, and the weighted total is out of 5.

## 3. Alternatives

| | Alternative | Type | What it means |
|---|---|---|---|
| A | Leave the rule as it is | Do nothing | Document that a missing score counts as 0 and rely on the organizer checking by hand |
| B | Publish guard only | Patch | `publishResults` refuses until every judge has scored every submitted team on every criterion. No UI change besides the refusal message |
| C | Renormalize | Patch | Average only over the criteria that were scored and rescale the weights to 100 inside `rankTeams` |
| D | Badge only | Patch | Keep the math and publishing as they are; mark partially scored teams in the ranking preview |
| E | Guard plus badge, one shared rule | Refactor | A pure `scoring-completeness` function that the server guard, the overview card, the readiness list and the preview badge all use; the guard blocks publishing, the badge shows where scoring is incomplete |
| F | New scoring model | Rewrite | Per-judge normalization or the median instead of the mean, which changes what a ranking means |
| G | Library or service | Replace | Use a ready-made ranking or scoring package |

G was considered and is not realistic. On 7 Dec I searched the npm registry (`npm search`) for weighted scoring,
ranking, judging and competition packages. Nothing does what HackHub needs: several judges, weighted criteria, an
average per criterion and a tie-break on the highest-weight criterion. The closest hits solve other problems:
`glicko2` rates players from match results, and `tods-competition-factory` runs tournament draws and brackets. The
rest were search or fuzzy-matching tools. A keyword search can miss a package, so this is "none found", not "none
exists". Adopting one of these would mean converting our data to their model and still writing the tie-break
ourselves, for a 100-line function. G stays on the list so the choice is explicit, and it is rejected.

## 4. Evaluation and predictions

Predictions, written before implementing. They are ranges on purpose, because an estimate made before the work is
uncertain and a range says how uncertain. For comparing with the result, the middle of each range is the single
number: for E that is **7 hours, about 450 lines and 4 broken tests** (ranges 6–8, one figure of ~450, and 3–5). These
point values come from the committed ranges, not from new guesses. "Lines" is `git diff --shortstat` added plus deleted, including tests and
docs. Hours are for one developer without AI help.

| | Hours | Lines changed | Tests likely to break | Fairness (30%) | Cost (25%) | Risk (25%) | Maintain. (20%) | **Total** |
|---|---|---|---|---|---|---|---|---|
| A Do nothing | 0.5 | ~10 (docs) | 0 | 1 | 5 | 5 | 3 | **3.40** |
| B Guard only | 3–4 | ~150 | 3 (`publish-actions.test.ts`) | 4 | 4 | 4 | 2 | **3.60** |
| C Renormalize | 4–6 | ~150 | 6–8 (`ranking.test.ts`) | 3 | 3 | 2 | 3 | **2.75** |
| D Badge only | 2–3 | ~100 | 0–1 | 2 | 4 | 4 | 3 | **3.20** |
| **E Guard + badge** | **6–8** | **~450** | **3–5** (`publish-actions.test.ts`, `event-readiness.test.ts`) | **5** | **2** | **3** | **5** | **3.75** |
| F New model | 10–14 | ~350 | 15–25 (`ranking.test.ts`, query tests) | 4 | 1 | 1 | 3 | **2.30** |
| G Library | 6–10 | ~200 | 10+ | 2 | 2 | 2 | 2 | **2.00** |

Reasoning behind the scores:

- **B** is a close second. It fixes the unfairness but leaves the overview card, the readiness list and the preview
  saying "scored" under the old definition, so the organizer sees a different answer from the server. That is why its
  maintainability is a 2.
- **E** is the most expensive of the realistic options, but it is the only one that both stops an unfair publish and
  tells the organizer which team and how many judges are missing. It doesn't touch `rankTeams`, so the 283 lines of
  ranking tests stay valid.
- **C** and **F** change what a published number means after the fact and break the ranking tests on purpose.
- **A** is cheap, and it leaves the harm in place.

**Preferred alternative: E**, by 0.15 over B. The margin is small, so the decision rests on the maintainability
criterion: a rule that three screens and the server share must exist once.

Predictions for E:

- 1 new domain file and its test, 1 query helper, changes in about 9 existing files, 5 docs and the changelog.
- Judges are every user with the Judge role, because the product has no per-event judge assignment (scope: "Every
  judge scores every submitted team"). An event with no judges can't be published.
- `publishBlocker` gets an optional fourth parameter, so its own tests don't break. The tests that break are the ones
  that mock the database inside `publishResults` and the ones asserting the old "scored" count.

## 5. Implementation

Alternative E, on the branch `feature/complete-scores-guard`, in two commits: the decision write-up (`70a0343`, steps
1–4) and the implementation (`10755c9`).

- `lib/domain/scoring-completeness.ts`: the one rule (pure, tested).
- `lib/queries/scoring-completeness.ts`: loads judges, submitted teams and scorecards; takes the database client so the
  publish action reads it inside its transaction, under the event row lock.
- `publishBlocker` takes the result as an optional fourth argument, and the publish action, the overview card and
  readiness list and the ranking preview all pass the same value.
- Ranking preview: a "Partial: 1 of 2 judges done" mark on each team a judge hasn't finished (text, not colour only).

Checked by hand against the demo seed, "Demo Hack · judging" (two judges, one of them with three scores on one team):
the preview marks both submitted teams as Partial, and the ranking page and the overview both say "Scoring isn't
finished: 3 of 4 scorecards are missing." The first check showed no badge because the dev server had kept a stale copy
of `lib/queries/ranking.ts`; restarting `next dev` fixed it, and nothing in the code changed.

## 6. Results

Measured with `git diff 70a0343 HEAD` (the commit with the predictions against the implementation) and
`npx vitest run`. Baseline before any change: 480 passed, 1 skipped, typecheck and lint clean.

| | Predicted | Actual |
|---|---|---|
| Time | 6–8 hours | Commit to commit: 5 minutes (16:13 to 16:18 on 7 Dec). The whole session, with the baseline run, reading the code, the manual check and the docs, was about 20 minutes. This was done with an AI assistant, so it is not comparable with the one-developer estimate |
| Lines changed | ~450 | **732** (674 added, 58 deleted) in 22 files: 392 in source, 306 in tests, 34 in docs and the changelog |
| New files | 1 domain file and its test, 1 query helper | Same: 3 files |
| Tests broken | 3–5 (`publish-actions.test.ts`, `event-readiness.test.ts`) | **6 broke, 0 left failing**: 3 in `publish-actions.test.ts` (their database mock had no judges, teams or scorecards) and 3 in `queries/ranking.test.ts` (no `user` model in the mock). `event-readiness.test.ts` did not break, because `scoring` is optional there |
| Tests after | n/a | 499 passed, 1 skipped (a database test that needs a live database), 0 failed; 19 new tests. Typecheck and lint clean |

**Which line count to use.** The 732 above is the code change only: `git diff 70a0343 10755c9`, the implementation
commit against the commit with the predictions. A pull request into `master` shows a bigger number (for example
+1,064 −64, 34 files), because it counts all the commits on the branch since `master`: the two docs files, the merge,
and the release and changelog work that was already on `feature/new-version` (such as `.github/workflows/release.yml`).
None of that is part of this task. To check the 732, run `git diff --shortstat 70a0343 10755c9`.

What the prediction got wrong:

- **Lines:** about 60% more than predicted. The tests came to 306 lines, much more than I allowed for: three test files
  needed new cases, plus the two mocks that had to learn about judges and scorecards.
- **Tests broken:** I named the wrong second file. I expected the readiness tests to break and overlooked that
  `getEventRanking` now also reads judges, which broke its mocked-database tests. The count (6) was just above my range.
- **Hours:** not comparable, see the table. The prediction was for a developer working alone.

What the prediction got right: no change to `rankTeams`, so the ranking tests (`ranking.test.ts`, 283 lines) were
untouched, and the optional parameter kept `event-switches.test.ts` and `event-readiness.test.ts` passing as they were.

### Would I make the same choice again?

Yes, with one change to the plan. E was the right choice: the problem was never the math, it was that publishing is
irreversible and three screens each had their own idea of "scored". Having one function that both the server and the
screens read meant the overview, the preview and the publish action gave the same answer in the manual check. B (guard
only) would have been faster, and the margin between B and E was small (3.60 against 3.75), but it would have left the
card saying one thing and the server another.

What I'd do differently: list every place that mocks the database for a changed query before estimating. That would
have given a better prediction of the broken tests.

Open risks, not fixed here:

- **Judges are every user with the Judge role.** The product has no per-event judge assignment, so a judge who never
  opens the event blocks publishing for good, and the organizer has no override. The way out today is to change that
  user's role. A per-event judge list or an organizer override would be a separate decision.
- The new rule is tested by unit tests and one manual check against the seed. Nobody has yet published a fully scored
  event end to end in the browser (TC-129 still needs a second tester, as the team's process requires).
