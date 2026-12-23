# Ask me evaluation

The engine runs locally. It can return a relevant fact, decline, or show a labelled near match after declining. Matching keywords does not establish that every premise in a question is true.

## Measurements on 23 December 2026

| Set | Correct answer | Appropriate refusal | Unnecessary refusal | Unsupported answer or wrong response |
| --- | ---: | ---: | ---: | ---: |
| First independent set, before feedback (48) | 19 | 21 | 4 | 4 |
| Same set after feedback (48) | 24 | 24 | 0 | 0 |
| Fresh independent set, after refinement (32) | 13 | 15 | 3 | 1 |

Each set has equal numbers of expected answers and expected refusals. A separate reviewer wrote the questions and labels without giving them to the engine implementer. Each row scores the first card only. A correct answer must match every required expression. A refusal is appropriate when the expected list is empty. A near match after a refusal never counts as an answer. These are small authored examples, not sampled visitor queries or an estimate of general accuracy.

The first set exposed a user count answered with team size, a database question answered with a policy, and other mismatches. The second row is a regression replay after those results informed changes. The fresh set missed three answerable phrasings about certification count, study location and project role. Its one wrong response was a factual correction about the four-person SEO-Sensei team when the rubric required a refusal of the solo premise. The original label and penalty stand.

## Reproduce

At the current revision, run `npm run evaluate` with Node 24. It prints each query, classification, answer and both totals. The last row is now a public benchmark. Future runs are replays. Add new unseen questions before making another generalization claim.

For the pre-feedback measurement, run `node tests/holdout.mjs` in a separate checkout of [6dc1c9b](https://github.com/Rakshak-D/portfolio/commit/6dc1c9b). The script needs only Node. The historical score in `tests/questions.mjs` (17/24 answers, 23/24 refusals) predates these sets. It is a recorded summary from the original design. Its questions have since become regression cases and cannot measure unseen performance today.
