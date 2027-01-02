# Weigh Anchor

A game about importance sampling. You fish where you like, then weigh the catch to make up for where you chose to go. There are 16 ports and an enormous fish called The Tail.

Play it at https://evoart.github.io/games/weigh-anchor/, or open `index.html`.

The first 4 ports cover the maths that everything else needs. The other 12 follow chapter 9 of Art Owen's [Monte Carlo book](https://artowen.su.domains/mc/), section by section, and bring in the rest of the maths just before it's used. Puzzles marked "From the primer" are that maths. The numbers are new every time.

| Port | Covers | Owen | Primer entries |
| --- | --- | --- | --- |
| 1 Swap Quay | multiplying by q/q, normalising, long products | | 1 to 18 |
| 2 Slab Sound | integrals, densities, tails | | 19 to 34 |
| 3 Balance Point | expectation, the error of an average | | 41 to 58 |
| 4 Plain Net | inverse transform, simple Monte Carlo, rare events | | 60 to 76 |
| 5 The Weigh House | weights, and where q has to reach | 9.1 | 4, 86, 90 |
| 6 Best Net | the variance, the best q, light tails | 9.1 | 59, 87 to 89 |
| 7 No Labels | self-normalised estimates | 9.2 | 18, 73, 92 |
| 8 Committee Rock | effective sample size and what it misses | 9.3 | 54, 55, 68, 93 |
| 9 The Shipyard | a project that runs late | 9.4 | 60, 80 |
| 10 Throwback Bay | acceptance-rejection | 9.5 | 77 |
| 11 The Tilting Deck | exponential tilting | 9.6 | 8, 16, 65, 66 |
| 12 Peak Island | modes, curvature and t tails | 9.7 | 21 to 23, 39, 63, 82 to 84 |
| 13 The Walk Home | stopping times and exit probabilities | 9.8, 9.9 | 14, 66, 85 |
| 14 Two Shoals | mixtures, multiple and defensive sampling | 9.11, 9.12 | 64, 78, 94 |
| 15 Credit and Debt | control variates, positive and negative parts | 9.10, 9.13 | 9, 40, 81 |
| 16 What If | reweighting, dimension | 9.14 | 91, 95 |

Primer entries are the numbered ones in `static learning materials/Maths for importance sampling`. The puzzles have their own stories, numbers and wording, but several teach the same results as his examples, set up in much the same way: narrow nets (his 9.1), half the casts at the rocks (9.4), the refit (section 9.4), stretching a sample (section 9.14) and sliding the net out to a rare event (Exercise 9.11). The log book names the exercises in Owen's chapter to try next.

## Files

- `sums.js`: the maths, and the numbers for each puzzle with its answer. `sums.test.js` checks the answers another way.
- `ports.js`: the puzzles, the hints and the log-book pages.
- `ui.js`: the charts, controls, sound and the cat.
- `main.js`: the sea chart, the log book and saving.
- `play.cjs`: robots that play every port and give wrong answers first.

```sh
node --test sums.test.js
PLAYWRIGHT=/path/to/playwright-core node play.cjs pictures   # SIZE=1280x800 for another screen, ONLY=3,7 for some of the ports
```

## Credits

Pictures were made for the game with OpenAI Codex. The fonts are Caprasimo and Atkinson Hyperlegible, both under the SIL Open Font License.
