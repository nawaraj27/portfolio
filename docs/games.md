# The ten games: what was wrong, what was studied, what changed

2 January 2027. Designs, characters, places, cameras and controls are the same as before. Only the play was changed. No code, model, sound or picture was taken from any repository below; they were read for ideas, and their licence is given because several do not allow reuse.

## Result

| Game | Original problems | Improvements made | Testing result |
| --- | --- | --- | --- |
| Penalty kicks | The goalkeeper's answer was decided at the kick, strength did not matter, and posts and misses were not told apart. | He watches the real ball, reacts after a moment, steps or dives, and stops it with his hands and body. Strength, placement and bend decide. Posts, crossbar, catches, rebounds and overhit shots are real. | Passed. In simulated kicks (42 per kind) he stopped about 88% of soft random shots, 62% of medium ones, 33% of hard shots into the top corner. |
| School yard hoops | The strength jumped from full to empty, the player jumped between places, and a ball that touched the ring could count too early. | The strength goes up and down, the player runs, the ball flies back to him, a basket must pass the net from above, and a last ball in the air still counts. | Passed: good and bad throws, last-second throw, interrupted press. |
| Paper plane targets | Hits were checked only where the plane ended, a press during a throw was lost, and targets left the picture. | A plane hits what it crosses and sticks in it. A quick second press is kept. Targets turn at the edges and get faster. Five in a row give a bonus. | Passed: hit, miss, buffered throw, moving targets. |
| Lake fishing | It did not matter where you cast, and a fight could go on for ever without reeling. | Rings show where fish are. A tight line snaps, a slack line loses the fish, and the fish tires. A fight that is running when time ends may be finished. | Passed: landed, snapped, slack, too early. |
| Valley run | A jump pressed just before landing was lost, and water only counted at its middle. | Early jumps are kept, obstacles have their true depth, the runner flickers while safe after a stumble, and there are milestones and a bonus for five coins. | Passed: three stumbles, clearing a log, kept jump, restart. |
| Treasure hunt | Digging the same place again cost a hole, and flags could not be compared. | Dug places are refused at no cost, flags say whether you got nearer, and the whole search area is in view. | Passed: cold, hot, chest, repeated place, losing. |
| Catch the lights | The wizard started and stopped dead, and some lights could not be reached. | He gathers speed and brakes, good lights always fall within reach, ten in a row give a bonus, and dark ones knock him back. | Passed: good, dark, lowest score, edges. |
| Ring road race | No countdown, steering depended on the middle of the screen, and rivals were slow and drove through each other. | 3, 2, 1, Go. Steering follows the car and can be gentle. Rivals use the arrows, bends and free lanes, make mistakes, and cars push each other apart. | Passed: held start, lost without steering, placed when steered. In 21 simulated races the steered car came first to fourth. |
| Crate tower | Crates slid down instead of falling, and a missed crate changed its colour. | Crates fall with weight and settle, cut pieces bump against the tower, "perfect" depends on the size, and the speed has a limit. | Passed: perfect, cut, miss. |
| Hidden things | On a phone, looking around counted as a wrong press. | Drag to look, tap to pick. After a while without a find, one thing gives a sign. The end tells how many were found. | Passed on computer and phone size. |

Faults that touched several games: a village show that ended late could take a player out of a running game and freeze it; messages in the run and race restarted ten times a second; pointing above the horizon threw the marker back to the middle. All three are fixed.

## Camera

Measured at 60 pictures a second with `node dev/camera.mjs` (largest distance moved in one picture):

| Journey | Before | Now |
| --- | --- | --- |
| Penalty to hoops | 127.8 m (a cut) | 2.2 m |
| Hoops to run | 101.3 m (a cut) | 2.2 m |
| Run again | 48.8 m (a cut) | 1.3 m |
| A menu link with smooth scrolling | 43.7 m | 3.5 m |
| Mouse wheel, hardest change of speed | 2.7 m | 0.35 m |

On phones the text of the agents walkthrough no longer moves the page below it.

## Where things are

`src/world3d/games/`: `Game.ts` (what all games share), `Arcade.ts` (input, phases, best scores), `penalty.ts` and `keeper.ts`, `ball.ts` (hoops), `calm.ts` (targets, fishing, treasure, lights, tower, hidden), `road.ts` (run, race). Texts: `src/content/games.ts`. Tests: `tests/games.spec.ts`, `tests/valley.spec.ts`, robots in `tests/bots.mjs`. `node dev/sim.mjs <game> <rounds>` plays a game many times without drawing it.

## Repositories studied

| Repository | Commit | Licence | Idea that helped |
| --- | --- | --- | --- |
| [YiTaChen/penalty-kick-3d](https://github.com/YiTaChen/penalty-kick-3d) | b5d0424 | none found | Penalty: target, power and curve; reaction and reach by skill; the result decided from what really happened |
| [SapienzaInteractiveGraphicsCourse/final-project-soccer-dribble](https://github.com/SapienzaInteractiveGraphicsCourse/final-project-soccer-dribble) | d00e7cc | none found | Penalty: predicting where the ball crosses the line. Its random saves were not followed. |
| [cheapsnack/basicfootball](https://github.com/cheapsnack/basicfootball) | cddad4f | all rights reserved | Penalty: tracking, diving and recovering as states; catch or parry by speed |
| [DeniSpasovski/mini-games](https://github.com/DeniSpasovski/mini-games) | 60254ab | PolyForm Noncommercial | No football game in it; looked through only |
| [karoldziadkowiec/PenaltyChallenge](https://github.com/karoldziadkowiec/PenaltyChallenge) | fd17896 | none found | An X3D demonstration without a thinking goalkeeper; nothing used |
| [mike007jd/vibebasketball](https://github.com/mike007jd/vibebasketball) | 184a5b2 | MIT | Hoops: a basket counts after a complete downward pass |
| [codenameyau/swish](https://github.com/codenameyau/swish) | 373bf7f | Apache-2.0 | Hoops: nothing used |
| [MattSurabian/DuckHunt-JS](https://github.com/MattSurabian/DuckHunt-JS) | 5a28db7 | MIT | Targets: distance between targets, growing speed |
| [littensy/fishing-minigame](https://github.com/littensy/fishing-minigame) | c0423a6 | MIT | Fishing: a fish with changing will, progress that can be lost |
| [omsingh02/bunny](https://github.com/omsingh02/bunny) | 19f31f4 | MIT | Run: forgiving edges of obstacles, damped lanes |
| [jakesgordon/javascript-racer](https://github.com/jakesgordon/javascript-racer) | 3e8a060 | MIT | Race: outward pull in bends, drivers that look ahead to overtake |
| [pmndrs/racing-game](https://github.com/pmndrs/racing-game) | 7816a5d | MIT | Race: boost settings (one file read) |
| [KonradLinkowski/Stack](https://github.com/KonradLinkowski/Stack) | 4842925 | MIT | Tower: "perfect" relative to the size |
| [iamkun/tower_game](https://github.com/iamkun/tower_game) | c6fa84a | MIT | Tower: falling under gravity |
| [jmlascano/flp-game](https://github.com/jmlascano/flp-game) | 2501d7f | MIT | Lights: speed that grows up to a limit |
| [gamelab/HiddenObject-Blueprint](https://github.com/gamelab/HiddenObject-Blueprint) | c6655bb | none found | Hidden things: a hint that points at one object |

Downloaded but not read: juwalbose/ThreeJSEndlessRunner3D and nixsolutions/demo-threejs-hiddenobject. For the treasure hunt no suitable repository was found; its changes come from playing it.

## Limits

- Tested in Chrome at computer and phone size, without a graphics card. A real phone, Safari, Firefox and the frame rate on real hardware were not tested.
- With reduced motion, or without WebGL, the games are hidden and the page stays complete.
- Best scores are kept in the visitor's own browser.
- There is no sound, as before.
