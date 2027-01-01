# Nawaraj Gautam: developer portfolio

A one-page portfolio with a character who lives in it. He peeks from behind the name, notices the cursor, answers clicks, follows the skill demonstrations, studies the code skyline and walks to the temple as the page scrolls. The character is Nawaraj's own character sheet, cut into 14 poses, sharpened, and moved on joints (shoulders, elbows, wrists, hips, knees, neck, eyelids). He was not redesigned; only small hidden areas, such as cloth behind a moving arm or leg, were filled in.

Between the sections, three openings show a living 3D valley: three small builders with real skeletons walk, chop a tree, fish, play football, cast a spell and launch a sky lantern. A director picks one event at a time. It is separate from the drawn character above and loads only after the page has finished and a valley is near.

Built with React, TypeScript, Vite, Tailwind CSS, Three.js and React Three Fiber. There is no server, database or secret key.

## Run it

You need [Node.js](https://nodejs.org) 22 or newer.

```
npm install
npm run dev
```

Open the address it prints, usually http://localhost:5173.

## Test and build

```
npm run build
npx playwright install chromium
npm test
```

`npm run build` writes the finished site to `dist/`. The tests run against that build, so build first. To test with an installed Chrome, set `CHROME_PATH` to its program file.

## Change things

| To change | Edit |
| --- | --- |
| Text, skills, projects, phone, email, links | `src/content/portfolio.ts` |
| Colours, spacing, type | `src/styles/index.css` |
| Skill demonstrations | `src/components/skills/` |
| Project cards, code skyline, match score | `src/components/projects/` |
| What he does in each section, on click and on scroll | `src/components/world/roles.ts` |
| The valley's events, director and camera | `src/world3d/Valley.ts` |
| Valley ground, trees, pond, pagoda | `src/world3d/scenery.ts` |
| How a 3D builder moves, looks and blinks | `src/world3d/Person.ts` |
| AI agents walkthrough (its text) | `agentNodes` and `agentDemos` in `src/content/portfolio.ts` |
| Mountain layers and how they move | `src/components/world/Landscape.tsx` |
| How he waves, walks, runs and breathes | `src/components/world/motion.ts` |
| How he changes pose, jumps and moves about | `src/components/world/Actor.ts` |
| How the picture is bent (WebGL) | `src/components/world/Puppet.ts` |

### The artwork

`art/sprites/` cuts the character sheet, sharpens each pose and writes `public/character/` and `src/components/world/rig.json`. The two belong together: joint positions in `rig.json` match the exact framing of each picture, so do not swap a picture without running `build_rig.py` again.

`art/blender/` makes the landscape in `public/landscape/`: `landscape.py` renders it with Blender's Python package, and `finish_landscape.py` adds haze, sky colour and smaller copies for phones. Neither folder is needed to run the site.

The AI agents walkthrough is a scripted example with sample data. It does not call an AI model, so it needs no key and costs nothing.

## Facts from GitHub

`npm run github` reads the public repositories behind the three projects and saves file counts, languages, dates, stars and forks in `src/content/github.json`. It runs before every deploy. Visitors' browsers never contact GitHub, so there is no key and no rate limit to hit. If GitHub cannot be reached, a file list is incomplete or a repository turns private, the last saved facts stay. Stars and forks appear only when there are any.

In the code skyline each square is one file. Installed packages, database migrations and editor settings are not counted. The list of repositories is at the top of `scripts/github.mjs`.

The match score in the CareerAI card follows the rules in that repository's `apps/matching/scoring.py`. If the rules change there, update `matchWeights` in `src/content/portfolio.ts`.

## Publishing

Every push to `main` runs `.github/workflows/deploy.yml`, which builds the site, tests it and publishes it to GitHub Pages at https://nawaraj27.github.io/portfolio/. If a test fails, the live site stays as it was. Pull requests are built and tested by `check.yml` but not published.

GitHub Pages is free for public repositories. In the repository, **Settings > Pages > Source** must be set to **GitHub Actions**.

The build uses relative paths, so it works in a folder such as `/portfolio/` and at the root of a custom domain without changes. Use `asset()` from `src/lib/asset.ts` for any file in `public/`. To test a published copy, run `SITE_URL=https://nawaraj27.github.io/portfolio/ npm test`.

## Accessibility

- **Pause character** stops all movement, and the choice is remembered.
- Visitors whose device asks for reduced motion see still poses.
- Without WebGL he still appears and changes pose, but his joints do not bend.
- Movement tied to scrolling uses the browser's own scroll timelines. Browsers without them show the finished state, and nothing takes over the scroll wheel.
- All text is in the page before any script runs, and he always stays behind text and buttons.

## Known limits

- He is drawn artwork on joints, not a 3D model, so he cannot turn around or be seen from behind.
- He waves in close-up only, because his full-body drawing has crossed arms.
- The mountains are pictures rendered from a 3D scene, in layers that move at different speeds. The camera cannot fly through them.
- He always walks to the right, because mirroring the pictures would reverse the logo on his hoodie.
- The coding pose keeps the "Coding..." label from the sheet, because it overlaps his shoes.
- Automated tests use Chrome only. Safari, Firefox and real phones still need a manual look.

## 3D sources

`public/world/builder.glb` is built in Blender. Its body started from the VRoid `HairSample_Male` model and its moves come from KayKit Character Animations 1.1; both are released under CC0. The head, hair, outfit, tools and scenery were made for this site.
