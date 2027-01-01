# The Miscount

An overhead adventure about counting, in the style of an old handheld game. Chapter 1 follows the counting
chapter of an introductory probability course: a village, a castle, four seals and a boss.

Open index.html in a browser. There is nothing to build.

| File | What it holds |
|---|---|
| puzzles.js | The sums behind every puzzle, checked against listing or simulating in puzzles.test.js |
| engine.js | Rooms, walking, the sword, talking, touch and keyboard controls |
| rooms.js | The rooms, their puzzles, the gaming room and the story |
| main.js | Title, notebook and ending |
| play.cjs | A robot that plays the whole thing with key presses |

    node --test              checks the sums
    node play.cjs 2 pictures plays two games, the second one badly, and saves pictures

With TAP=1 set, the robot plays by tapping the picture instead of pressing keys.

A new chapter is a new set of rooms in the same form as rooms.js.

Sprites are Tiny Dungeon and Tiny Town by Kenney (kenney.nl), CC0.
