# Games

Two short probability adventures and a turn-based stealth game. Play them at
https://evoart.github.io/games/

- **The House Always Wins**: a comic about conditional probability, from Bayes' rule to gambler's ruin.
- **The Miscount**: an overhead adventure about counting, with levers, lamps, a hedge maze and a boss.
- **Silent Killers**: isometric ninja stealth, made in Godot. This folder holds only the exported game.

To keep one on your phone, open it and choose *Install app* or *Add to Home screen* in the browser's menu.
It then works offline.

There is nothing to build, except that Silent Killers is exported from its own Godot project. After changing a game, run `node stamp.cjs` so that phones fetch the new version.
`node --test` in either folder checks the sums. `node play.cjs` plays the whole game and needs `playwright-core`.

## Credits

Sprites in The Miscount are Tiny Dungeon and Tiny Town by [Kenney](https://kenney.nl), CC0.
Silent Killers is made with [Godot](https://godotengine.org/license), under the MIT licence.
Fonts are Alfa Slab One, Nunito, Jersey 10 and Gelasio, all under the SIL Open Font License 1.1.
