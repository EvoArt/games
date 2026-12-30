# The House Always Wins

A comic-book adventure about conditional probability. Open `index.html` in a browser to play.

| File | What it holds |
|---|---|
| `engine.js` | the maths and the randomness for each room, with nothing about the page |
| `art.js` | the pictures, drawn as SVG |
| `game.js` | the story, the rooms and the scoring |
| `engine.test.js` | `node --test` checks every formula against a simulation |
| `play.cjs` | `node play.cjs 9` plays nine whole games in Edge, using playwright-core |

To add a room, write one async function in `game.js` and add it to `ROOMS` with its notebook card. Each choice goes through `settle()`, which is given the average value of what was chosen and of the best choice, so that the call is marked separately from the luck.
