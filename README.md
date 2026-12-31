# Nawaraj Gautam: developer portfolio

A one-page portfolio where a character peeks from behind the name, waves, runs in, thinks about skills, codes and points at visitors. The character is Nawaraj's own character sheet, cut into 14 poses, sharpened, and moved on joints (shoulders, elbows, wrists, hips, knees, neck, eyelids). He was not redesigned; only small hidden areas, such as cloth behind a moving arm or leg, were filled in.

Built with React, TypeScript, Vite and Tailwind CSS. There is no server, database or secret key.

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
| What he does in each section | `src/components/world/roles.ts` |
| AI agents walkthrough (its text) | `agentNodes` and `agentDemos` in `src/content/portfolio.ts` |
| Mountain layers and how they move | `src/components/world/Landscape.tsx` |
| How he waves, walks, runs and breathes | `src/components/world/motion.ts` |
| How he changes pose, jumps and moves about | `src/components/world/Actor.ts` |
| How the picture is bent (WebGL) | `src/components/world/Puppet.ts` |

### The artwork

`art/sprites/` cuts the character sheet, sharpens each pose and writes `public/character/` and `src/components/world/rig.json`. The two belong together: joint positions in `rig.json` match the exact framing of each picture, so do not swap a picture without running `build_rig.py` again.

`art/blender/` makes the landscape in `public/landscape/`: `landscape.py` renders it with Blender's Python package, and `finish_landscape.py` adds haze, sky colour and smaller copies for phones. Neither folder is needed to run the site.

The AI agents walkthrough is a scripted example with sample data. It does not call an AI model, so it needs no key and costs nothing.

## Put it on GitHub

Create an empty private repository on GitHub, then:

```
git remote add origin https://github.com/YOUR-NAME/nawaraj-portfolio.git
git push -u origin main
```

`.github/workflows/check.yml` then builds and tests every push. It does not publish anything.

## Publish for free with Cloudflare Pages

1. Put the project on GitHub.
2. In the [Cloudflare dashboard](https://dash.cloudflare.com), open **Workers & Pages** and choose **Create application**.
3. Continue to **Pages** and import the GitHub repository.
4. Set the build command to `npm run build` and the output directory to `dist`.
5. Choose **Save and Deploy**. The site appears at a `pages.dev` address.

After that, every push to `main` updates the site, and other branches get preview addresses. On 31 December 2026 the free plan allowed 500 builds a month, 20,000 files and 25 MiB per file ([limits](https://developers.cloudflare.com/pages/platform/limits)). Cloudflare now suggests Workers for new projects, but Pages still works and is simpler for this site.

To use your own domain later, open the project in Cloudflare, choose **Custom domains** and follow the steps ([guide](https://developers.cloudflare.com/pages/configuration/custom-domains/)). A domain costs money; the `pages.dev` address does not.

## Accessibility

- **Pause character** stops all movement, and the choice is remembered.
- Visitors whose device asks for reduced motion see still poses.
- Without WebGL he still appears and changes pose, but his joints do not bend.
- All text is in the page before any script runs, and he always stays behind text and buttons.

## Known limits

- He is drawn artwork on joints, not a 3D model, so he cannot turn around or be seen from behind.
- He waves in close-up only, because his full-body drawing has crossed arms.
- The mountains are pictures rendered from a 3D scene, in layers that move at different speeds. The camera cannot fly through them.
- He always walks to the right, because mirroring the pictures would reverse the logo on his hoodie.
- The coding pose keeps the "Coding..." label from the sheet, because it overlaps his shoes.
- Automated tests use Chrome only. Safari, Firefox and real phones still need a manual look.
