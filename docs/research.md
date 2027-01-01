# Research for the 3D valley

Studied on 1 January 2027. The copies live outside this project, so no engine source and no unused model is in the site. Large repositories were fetched as partial clones: the history and only the folders named below, not every file.

## Code repositories

| Repository | Commit | Licence | How it was fetched | What was read, and what it changed here |
| --- | --- | --- | --- | --- |
| [godotengine/godot](https://github.com/godotengine/godot) | b729a56 | MIT | partial | Character body, two-bone IK and spring bones. Feet and hands reach their targets in `Someone.ts`; hair and sashes swing. |
| [o3de/o3de](https://github.com/o3de/o3de) | 4644770 | Apache-2.0 or MIT | partial | How a large engine separates physics, animation and the scene. Each place here has its own physics world that sleeps when nobody looks. |
| [bevyengine/bevy](https://github.com/bevyengine/bevy) | dcba428 | MIT or Apache-2.0 | all source text | Blending between animation clips. Every change of movement is a cross-fade. |
| [luanti-org/luanti](https://github.com/luanti-org/luanti) | 94e22d8 | LGPL-2.1+; textures CC BY-SA 3.0 | source text, no media | Clouds, particles, sky and simple collision. Ideas only. |
| [veloren/veloren](https://github.com/veloren/veloren) | 584be0c | GPL-3.0 | source text, no media | Villagers as long actions built from small ones, and leaning into turns. Ideas only; no code copied. |
| [blender/blender](https://github.com/blender/blender) | dfcb165 | GPL | partial | Blender (as a Python package) is the tool that built the people. It is not part of the site. |
| [pmndrs/react-three-fiber](https://github.com/pmndrs/react-three-fiber), [drei](https://github.com/pmndrs/drei), [cannon-es](https://github.com/pmndrs/cannon-es), [react-three-rapier](https://github.com/pmndrs/react-three-rapier) | d23a8b4, cde4f6a, dd971c4, ae5c3fe | MIT | full | Fiber and cannon-es are used. Rapier was left out because it is about ten times larger to download. Drei was not needed. |
| [Louis3797/r3f-world-with-character](https://github.com/Louis3797/r3f-world-with-character) | 55b2ea9 | MIT | full | An example of a character in a React scene. Nothing was taken. |

## Blender open films

| Site | Result |
| --- | --- |
| mango.blender.org (Tears of Steel) | Only its front page could be read. The footage is CC BY, and the actors keep the rights to their image. Nothing was used. |
| studio.blender.org, Spring | One production article could be read. The project page itself refused automated reading. No character, scene or file was downloaded. |
| studio.blender.org, Big Buck Bunny | The project page could not be read. Nothing was downloaded. |

The films guided the mood only: warm key light, hazy distance and small creatures in the foreground.

## Assets in the site

| Asset | Author | Licence | Commit or version | Used for |
| --- | --- | --- | --- | --- |
| [Medieval Hexagon Pack 1.0](https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0) | Kay Lousberg | CC0 | 84fa4e9 | Houses, windmill, market, well, boat, barrels, tools |
| [Furniture Bits 1.0](https://github.com/KayKit-Game-Assets/KayKit-Furniture-Bits-1.0) | Kay Lousberg | CC0 | 96d5930 | The room, the desks, hidden objects |
| [City Builder Bits 1.0](https://github.com/KayKit-Game-Assets/KayKit-City-Builder-Bits-1.0) | Kay Lousberg | CC0 | 6397691 | Cars, street lamp, bench |
| [Prototype Bits 1.0](https://github.com/KayKit-Game-Assets/KayKit-Prototype-Bits-1.0) | Kay Lousberg | CC0 | bb15959 | Targets and coins |
| KayKit Character Animations 1.1 | Kay Lousberg | CC0 | 1.1 | Base for walking, running, jumping, chopping, fishing, throwing and sitting |
| VRoid HairSample_Male | pixiv | CC0 | | Base body and skeleton of the people |

CC0 asks for no credit; it is given here with thanks. Everything else was made for this site: the faces, hair, clothes, hats and glasses of the ten people, the moves for kicking, dancing, typing, reading, photographing, clapping and driving, the land, trees, grass, water, sky, birds, butterflies and all project scenes.

No Git LFS files were needed.

## Decisions

- **No game engine in the browser.** Godot, O3DE or Bevy would add many megabytes before the first picture. Three.js draws the valley, and the page itself stays ordinary HTML.
- **The page leads, the camera follows.** Every section marks a box in the page, and the camera frames the matching place inside it. Scrolling is never taken over.
- **Time moves in steps of 1/60 second**, so a slow device drops pictures but does not play in slow motion, and tests give the same result everywhere.
- **Places are built when the visitor comes near** and rest when out of sight.
- **People were halved in detail** after measuring that they were the largest cost. Faces kept most of theirs, and joined scenery draws in a few calls.
- **No photograph was uploaded anywhere.** All work on the people was done with local tools.
