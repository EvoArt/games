# Games

Four probability games, two stealth games, a maths game for Year 5, a logic puzzle and a physics game. Play them at
https://evoart.github.io/games/

- **The House Always Wins**: a comic about conditional probability, from Bayes' rule to gambler's ruin.
- **The Miscount**: an overhead adventure about counting, with levers, lamps, a hedge maze and a boss.
- **The Undercurrent**: the sequel, about hidden Markov models. Likelihoods, Viterbi, backward sampling and Gibbs, done with water and pipes.
- **Weigh Anchor**: importance sampling in sixteen ports, from the algebra up to mixtures, tilting and control variates. It follows chapter 9 of Art Owen's [Monte Carlo book](https://artowen.su.domains/mc/), and several puzzles teach the same results as his examples.
- **Silent Killers**: isometric ninja stealth, made in Godot. This folder holds only the exported game.
- **Hide and Seek**: sneak round the house in real time while your parents look for you. Made in Godot, and only the exported game is here.
- **MathMon**: train and evolve monsters by answering Year 5 maths, with long division done step by step. Also made in Godot, and also only the exported game.
- **MarBooles**: a marble run where the levers work logic gates, from NOT to XOR. Plain JavaScript, copied here from its own project, which has the tests and the level finder.
- **Physics War**: build a robot, try it out in the lab and fight seven rivals. Force, mass, grip, energy, levers and electric circuits, with real formulas. Made in Godot, and only the exported game is here.

To keep one on your phone, open it and choose *Install app* or *Add to Home screen* in the browser's menu.
It then works offline.

There is nothing to build, except that Silent Killers, Hide and Seek, MathMon and Physics War are exported from their own Godot projects. After changing a game, run `node stamp.cjs` so that phones fetch the new version.
`node --test` in either folder checks the sums. `node play.cjs` plays the whole game and needs `playwright-core`.

## Credits

Sprites in The Miscount and The Undercurrent are Tiny Dungeon and Tiny Town by [Kenney](https://kenney.nl), CC0.
The badgers and title picture in The Undercurrent, and all the pictures in Weigh Anchor, were made with an image generator.
The ground, houses and people in MathMon are by Kenney too, and also CC0.
The crates, smoke and explosions in Physics War are by Kenney, and its sounds by rubberduck, all CC0.
Silent Killers, Hide and Seek, MathMon and Physics War are made with [Godot](https://godotengine.org/license), under the MIT licence.
Fonts are Alfa Slab One, Nunito, Jersey 10, Gelasio, Caprasimo, Atkinson Hyperlegible, Saira Stencil One and Fira Sans Condensed, all under the SIL Open Font License 1.1.
