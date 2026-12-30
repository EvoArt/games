# Probability games

Two short adventure games where you get through by working out the odds. Play them at
https://evoart.github.io/games/

- **The House Always Wins**: a comic about conditional probability, from Bayes' rule to gambler's ruin.
- **The Miscount**: an overhead adventure about counting, with levers, lamps, a hedge maze and a boss.

To keep one on your phone, open it and choose *Install app* or *Add to Home screen* in the browser's menu.
It then works offline.

There is nothing to build. After changing a game, run `node stamp.cjs` so that phones fetch the new version.
`node --test` in either folder checks the sums. `node play.cjs` plays the whole game and needs `playwright-core`.

## Credits

Sprites in The Miscount are Tiny Dungeon and Tiny Town by [Kenney](https://kenney.nl), CC0.
Fonts are Alfa Slab One, Nunito and Jersey 10, all under the SIL Open Font License 1.1.
