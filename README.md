# Nawaraj Gautam: developer portfolio

A one-page portfolio where a character peeks from behind the name, waves, runs in, thinks about skills, codes and points at visitors. The character is Nawaraj's own character sheet, cut into 14 poses and moved in 2D. Nothing about him is redrawn.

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
| Text, skills, projects, links | `src/content/portfolio.ts` |
| Colours, spacing, small character movements | `src/styles/index.css` |
| What he does in each section | `src/components/world/roles.ts` |
| Buildings, trees and other scenery | `src/components/world/Sets.tsx` |
| How he walks, jumps and changes pose | `src/components/world/Actor.ts` |

### Use larger pictures of the character

The poses come from one 1380 x 1140 sheet, so walking, running, jumping, celebrating and relaxing are only about 200 pixels tall and look slightly soft on high-density screens. To sharpen one, replace the file of the same name in `public/character/` with a larger transparent WebP that has the same framing and proportions. No code change is needed.

`art/sprites/` holds the scripts that cut the sheet. `art/blender/` holds the scripts that made the scenery. Neither is needed to run the site.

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
- All text is in the page before any script runs, and he always stays behind text and buttons.

## Known limits

- He always walks to the right, because mirroring the pictures would reverse the logo on his hoodie.
- The coding pose keeps the "Coding..." label from the sheet, because it overlaps his shoes.
- Automated tests use Chrome only. Safari, Firefox and real phones still need a manual look.
