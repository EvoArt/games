# The Undercurrent

An overhead adventure about hidden Markov models, and chapter 2 of The Miscount. Probability is water in pipes. You build the model, then push water through it to get likelihoods, routes and rates.

Open index.html in a browser. There is nothing to build.

| Room | What it teaches |
|---|---|
| The pump house | A valid model: rows that add to 1, zeros where there is no move, states you cannot leave |
| The mixing room | Marginalising over routes, one season at a time |
| The sieve room | Emissions, missing tests, the likelihood and the filtered probability |
| The long pipe | Underflow, scaling and logs |
| The burrows | Viterbi |
| The lamp gallery | Forward-backward, and why the best state each night may not be a possible route |
| The duck pond | Forward filtering, backward sampling |
| The sett | Coupled chains, one individual at a time (iFFBS) |
| The mill | Gibbs sampling: routes given the rate, then the rate given the routes |
| The roots | Felsenstein's pruning on a tree, with imperfect detection at the tips |
| The waiting room | Several states in a row, for waits that are not geometric |
| The undercurrent | Predict and weigh, against the clock |

| File | What it holds |
|---|---|
| puzzles.js | The sums behind every puzzle, checked against listing every route or simulating in puzzles.test.js |
| engine.js | The Miscount's engine with Brock, music and a mallet added. A fix to one may be needed in the other |
| rooms.js | The rooms, their puzzles, the notebook pages and the story |
| main.js | Title, notebook and ending |
| play.cjs | A robot that plays by tapping, with wrong answers and hints as well |

    node --test              checks the sums
    node play.cjs pictures   plays every room and the whole story in parallel, and saves pictures
    ONLY=whole node play.cjs plays it from start to finish in one go

Tiles and people are Tiny Dungeon and Tiny Town by Kenney (kenney.nl), CC0. The badgers, icon and title picture were made with Codex's image generator. The music is itself a hidden Markov model, and is written as it plays.
