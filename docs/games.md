# The ten games: audit, causes, changes, tests

2 January 2027, complete revision. The games, places, characters, colours and controls are the same as before. What changed is how everybody moves, how each game decides what happened, and the sound, levels and endings around it. No code, model, sound or picture was taken from any repository below. They were read for ideas, and the licence is given because several do not allow reuse.

## Audit

Every game was played again from the start and every joint measured 60 times a second, without relying on the earlier report. "Snap" is how far a joint turned within one sixtieth of a second. A hard human throw stays below about 40°.

| Area | Existing behaviour | Actual problem | Expected behaviour | Required implementation |
| --- | --- | --- | --- | --- |
| Joints | Heads and arms jumped: hoops 178°, goalkeeper 177°, fishing 164°, tower 161°, penalty 154°, targets 145°, run 133°, treasure 120° | Recorded clips contained 90° flips, a cross-fade restarted from the wrong pose, and the look was added on top of itself each picture | One pose flows into the next | Blending that keeps the speed of every joint (`body.ts`) |
| Eyes | Looked up to 47° past the float and 66° past the crate | The head followed the clip, not the thing | Eyes and head on the ball, float or crate | Gaze on springs, limited to what a neck can do |
| Feet | Slid while walking and turning | Nothing held a foot in place, and steps did not match speed | A planted foot stays | Foot locking, two-bone leg solving, steps from distance travelled |
| Hands | Objects floated near the hand | Hands were never aimed at objects | The hand holds the ball, rod, wheel and plane | Arm solving with a speed limit |
| Penalty | Keeper save rate hardly changed with skill | Reaction and error did not scale | Easy, medium and hard differ | Reaction, error and speed by level |
| Hoops | The ball flew back by itself | No cause for its return | Somebody throws it back | A friend fetches it, passes it, and he catches it |
| Fishing | The rod pointed behind him in a fight, and a fisherman nearby kept a line without a rod | Rod followed the arm clip, and hidden people kept their routine | The rod points to the line and bends | Rod aimed in code, routines stop for hidden people |
| Run | The jump was one clip | No preparation or landing | Prepare, leave, rise, fall, land, run on | States driven by the real height |
| Race | No brake | Steering was the only choice | Brake for a bend | Down key, or a finger at the bottom edge |
| Sound, levels, pause | None | Never built | All ten games | `sound.ts`, levels, medals, pause card |
| Scrolling | End, Home, Page Down and Space did nothing on a slow computer, and the camera jerked on long jumps | Chrome gives up its smooth key scrolling at about 3 pictures a second, and the camera followed each jump of the page | Every way of scrolling reaches both ends | Own key scrolling when pictures come slowly, smoothed camera target |
| Memory | Four rounds of all games left 375 shapes and 42 pictures on the graphics card | Removed things were not given back | Nothing heaps up | Games free what they made |

## What changed in each game

| Game | Changes | Levels | Win and loss |
| --- | --- | --- | --- |
| Penalty kicks | Planted foot, hip and follow-through; keeper with a ready step, dive, fall and getting up, answering the real ball | Keeper's reaction, error and speed | Medals by goals, no medal is a loss |
| School yard hoops | Knees and arms throw together, a friend passes the ball back, near and far posts; a basket counts only through the ring from above | Distance, and width and pace of the good strength | Medals by points |
| Paper plane targets | Throw with the whole arm, the plane hits what it crosses | Number, size and speed of targets | Medals by points |
| Lake fishing | Left hand on the rod, rod bends with the pull, the shadow of the fish; line tension decides | Pull of the fish, time to answer a bite, patience of a slack line | Medals by weight |
| Valley run | Real jump states, landing crouch, stumble and recovery | Speed, and 4, 3 or 2 stumbles | Medals by distance |
| Treasure hunt | Kneels and digs where you press, flags by real distance | 12, 10 or 8 holes | Chest found or holes used up |
| Catch the lights | Gathers speed, brakes, reaches for a light, staggers after a dark one | Speed and share of dark lights | Medals by points |
| Ring road race | Hands on the wheel, brake, engine sound | Speed and boldness of the drivers | Place one to three, or none |
| Crate tower | Crate on a hook and rope, pulled by him; cut pieces fall | Speed of the swing, and how exact "perfect" must be | Medals by height |
| Hidden things | Drag looks around, tap picks, a hint button that turns to one thing | 100, 75 or 60 seconds, size of the things, 3, 2 or 1 hints | All found, or time up |

## Measured now

| What | Before | Now |
| --- | --- | --- |
| Worst joint snap, penalty | 177° | 28° |
| Worst joint snap, tower | 161° | 28° |
| Worst joint snap, villagers at all 18 places | not measured | 37°, in one quick axe swing |
| Eyes away from the float | 47° | 3° |
| Keeper stops a hard straight shot into the corner (48 each) | not by level | easy 19%, medium 33%, hard 56% |
| Shapes on the graphics card after one and four rounds | 524 and 899 | 419 and 447 |
| Pictures on the graphics card after one and four rounds | 234 and 276 | 223 and 232 |
| Camera, hardest change on a menu link | 1.8 m | 0.5 m |
| Game calculation per picture | | 0.13 to 0.47 ms |

Camera between games, largest distance in one picture, from the work before this one:

| Journey | Before | Now |
| --- | --- | --- |
| Penalty to hoops | 127.8 m (a cut) | 2.2 m |
| Hoops to run | 101.3 m (a cut) | 2.2 m |
| Run again | 48.8 m (a cut) | 1.3 m |
| A menu link with smooth scrolling | 43.7 m | 3.5 m |
| Mouse wheel, hardest change of speed | 2.7 m | 0.35 m |

## Where things are

`src/world3d/body.ts` holds the body system, `moves.ts` the authored moves, `Someone.ts` one person, `src/lib/sound.ts` every sound (made in the browser, no files). `src/world3d/games/`: `Game.ts` (what all games share), `Arcade.ts` (input, phases, best scores), `penalty.ts` and `keeper.ts`, `ball.ts` (hoops), `calm.ts` (targets, fishing, treasure, lights, tower, hidden), `road.ts` (run, race). Texts, levels and medals: `src/content/games.ts`.

Tests: `tests/quality.spec.ts` (bodies, sounds, levels, pause, endings, keys), `tests/games.spec.ts` (rules), `tests/valley.spec.ts`, robots in `tests/bots.mjs`. By hand: `node dev/sim.mjs <game> <rounds>`, `node dev/body.mjs <game>` (joints), `node dev/film.mjs <game> <out.png>` (pictures of play), `node dev/scroll.mjs`, `node dev/village.mjs`, `node dev/camera.mjs`.

## Which idea went where

| Technique | Studied in | Used for |
| --- | --- | --- |
| Blending that keeps speed (inertialisation), foot locking | [orangeduck/Motion-Matching](https://github.com/orangeduck/Motion-Matching) 57b7250, MIT | Everybody, in every game |
| Character states, jump and fall, turning with speed | [pmndrs/ecctrl](https://github.com/pmndrs/ecctrl) e2cab80, MIT | Run, lights, walking |
| Sounds from a few numbers | [KilledByAPixel/ZzFX](https://github.com/KilledByAPixel/ZzFX) 7e0cd48, MIT | All ten games |
| Unlocking sound after a touch, limits on sounds at once | [goldfire/howler.js](https://github.com/goldfire/howler.js) 1d30535, MIT | All ten games |
| Smooth camera targets | [yomotsu/camera-controls](https://github.com/yomotsu/camera-controls) c516011, MIT | Scrolling, hidden things |

Downloaded but not read: donmccurdy/three-pathfinding.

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

- Tested in Chrome at computer and phone size. All ten games were also played to the end in Firefox 162 and in WebKitGTK 2.52, which has Safari's engine but is not Safari.
- Not tested: a real phone, Safari itself, a real graphics card, and so the frame rate. Sound in Firefox could not be checked, because the test computer has no sound device.
- With reduced motion, or without WebGL, the games are hidden and the page stays complete.
- Best scores and the sound choice are kept in the visitor's own browser.
