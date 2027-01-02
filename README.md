# Nawaraj Gautam: developer portfolio

A one-page portfolio with a character who lives in it. He peeks from behind the name, notices the cursor, answers clicks, follows the skill demonstrations, studies the code skyline and walks to the temple as the page scrolls. The character is Nawaraj's own character sheet, cut into 14 poses, sharpened, and moved on joints (shoulders, elbows, wrists, hips, knees, neck, eyelids). He was not redesigned; only small hidden areas, such as cloth behind a moving arm or leg, were filled in.

Behind the page lies a 3D valley: a village under the Himalaya, a football ground, a forest, a lake, and one scene for each project, website, skill area, job and school. Ten people live there with their own routines, and the camera travels through it as the page scrolls. Ten small games can be played in it. Where 3D cannot run, a painted landscape takes its place and everything else stays the same.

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
| Where places are, and how the camera frames them | `src/world3d/map.ts` and `Director.ts` |
| What happens in each place | `src/world3d/spots/` |
| The games, and their texts | `src/world3d/games/` and `src/content/games.ts` (notes in `docs/games.md`) |
| Who the people are, and how they move | `src/world3d/crew.ts`, `Someone.ts`, `body.ts` and `moves.ts` |
| Sounds | `src/lib/sound.ts` |
| Levels and medals of the games | `src/content/games.ts` |
| Land, trees, grass, water, sky, animals | `src/world3d/land.ts`, `sky.ts`, `fauna.ts` |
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

## Search engines

The title and description are in `index.html`. The address, sharing picture, facts about the person, `robots.txt` and `sitemap.xml` are written by `scripts/prerender.mjs`. When the site gets its own domain, change the address in `src/content/site.json`. `node dev/og.mjs` renews the sharing picture.

For Google Search Console, add the site as a URL prefix, choose the HTML tag, and put the code from that tag in `google` in `src/content/site.json`. After the next deploy, press Verify and submit `sitemap.xml`. While the site lives in the folder `/portfolio/`, search engines do not read its `robots.txt`, so submitting the sitemap there matters.

## Accessibility

- **Pause character** stops all movement, and the choice is remembered.
- Visitors whose device asks for reduced motion see still poses.
- `?world=off` at the end of the address shows the painted page, `?world=full` keeps the valley moving on a slow machine, and `?q=0` to `?q=3` set the quality by hand. Devices that ask to save data get the painted page.
- With reduced motion, or after Pause, the valley is a still picture that follows the scroll, and the games are hidden.
- A machine too slow for the valley first gets simpler pictures, then still ones.
- Without WebGL he still appears and changes pose, but his joints do not bend.
- Movement tied to scrolling uses the browser's own scroll timelines. Browsers without them show the finished state, and nothing takes over the scroll wheel.
- All text is in the page before any script runs, and he always stays behind text and buttons.

## Known limits

- He is drawn artwork on joints, not a 3D model, so he cannot turn around or be seen from behind.
- He waves in close-up only, because his full-body drawing has crossed arms.
- On the painted page, the mountains are pictures in layers that move at different speeds.
- He always walks to the right, because mirroring the pictures would reverse the logo on his hoodie.
- The coding pose keeps the "Coding..." label from the sheet, because it overlaps his shoes.
- Automated tests use Chrome only. Safari, Firefox and real phones still need a manual look.

## 3D sources

`docs/research.md` lists every repository studied, every model used and its licence. All models in the site are CC0. `art/world/` holds the scripts that built them. After changing the village, run `node dev/poster.mjs` to renew the picture shown while the 3D loads.
