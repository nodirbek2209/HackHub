# The ranking change, explained simply

This is the short version of [the full write-up](09-engineering-decision-ranking.md). It says what the problem was,
what we looked at, what we picked and how it turned out.

## What was wrong

In HackHub the organizer publishes the results at the end, and publishing can't be undone.

The ranking works out each team's score from what the judges entered. If a judge skipped a criterion, or hadn't
finished, that missing score counted as **0**. So a team could end up lower in the ranking just because a judge
hadn't got to it yet, and the organizer could still press "Publish". Nothing stopped it. The only help was a short
reminder to "check with your judges".

## How we decided

The lab asks for a method, so we followed it.

1. **Criteria.** How we judge the options: does it fix the unfairness (30%), how long it takes (25%), how likely it
   is to cause new bugs (25%), and is it easy to maintain (20%).
2. **Options.** Seven, from "do nothing" to "rewrite the scoring":

   | | Option | In one line |
   |---|---|---|
   | A | Do nothing | Write down that a missing score is 0 |
   | B | Block publishing | Don't allow "Publish" until all scores are in |
   | C | Change the maths | Ignore missing criteria and rescale the rest |
   | D | Warning only | Mark unfinished teams, but still allow publishing |
   | E | Block publishing and mark teams | B and D together, with one shared rule |
   | F | New scoring method | For example the median instead of the average |
   | G | Use a library | Find a ready-made package |

3. **Predictions.** Before writing code we estimated the hours, the lines changed and the tests that would break for
   each option. Then we committed that file, so nobody could change the predictions later.
4. **Choice.** Option E scored highest (3.75). B was very close (3.60), so the choice was not obvious.

## Why the predictions are ranges

For example, "3–5 tests will break". Before doing the work nobody can know the exact number, so a range is the honest
answer. It shows how unsure we were. The actual result can be compared with the range, and with its middle point: for
option E that is 7 hours, about 450 lines and 4 broken tests.

## Is there a library for option G?

We searched npm and found nothing that fits. HackHub needs several judges, weighted criteria, an average per criterion
and a tie-break on the most important criterion. The closest packages are `glicko2` (rates players from match results)
and `tods-competition-factory` (tournament brackets), and neither is about judges scoring projects. Even if one
fitted, we would still write the tie-break ourselves, for a 100-line function. So G is on the list, and we rejected it.
A keyword search can miss things, so the exact claim is "we found none", not "none exists".

## What we built (option E)

- **Publishing is blocked** until every judge has scored every submitted team on every criterion. The server checks
  this, not only the button.
- **One shared rule** (`scoring-completeness.ts`) answers "is judging finished?". The publish action, the event
  overview and the ranking preview all use it, so they can't give different answers.
- **A "Partial" mark** appears in the organizer's ranking preview next to a team some judge hasn't finished, for
  example "Partial: 1 of 2 judges done".
- **The ranking maths is untouched**, so the existing ranking tests still pass as they were.

## How it turned out

| | We predicted | What happened |
|---|---|---|
| Hours | 6–8 | 5 minutes between the two commits, about 20 minutes in the whole session. This was done with an AI assistant, so it isn't comparable with one developer working alone |
| Lines changed | about 450 | 732 |
| Tests that broke | 3–5 | 6, all fixed |
| Tests passing at the end | n/a | 499 (480 before), none failing |

The 732 counts only the code change (`git diff --shortstat 70a0343 10755c9`). A pull request into `master` shows more,
because it also counts the docs and the release work already on the branch.

We were off on lines and slightly on broken tests. The tests took far more lines than we expected, and we named the
wrong second test file: we did not think of the ranking query tests, which broke because the query now also reads the
judges.

## Would we choose the same again?

Yes. The real problem was that publishing can't be undone and three screens each had their own idea of "scored". One
shared rule fixes that. Option B would have been quicker, but the overview and the preview would have kept saying
something different from the server.

## Things to know

- A "judge" is any user with the Judge role. There is no per-event judge list. If a judge never scores, publishing
  stays blocked, and the only way around it today is to change that user's role.
- It has unit tests and one manual check on the demo data. A second person still needs to test publishing a fully
  scored event in the browser.
