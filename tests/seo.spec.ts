import { expect, test } from '@playwright/test'

const home = JSON.parse(await (await import('node:fs/promises')).readFile('src/content/site.json', 'utf8')).url as string
test('search engines find one clear title, description, address, picture and person', async ({ page, request, baseURL }) => {
  const html = await (await request.get(baseURL!)).text(), one = (r: RegExp) => { const m = [...html.matchAll(r)]; expect(m, String(r)).toHaveLength(1); return m[0][1] }
  const title = one(/<title>(.*?)<\/title>/g), text = one(/name="description" content="(.*?)"/g); expect(title).toContain('Nawaraj Gautam'); expect(title.length).toBeLessThan(61); expect(text.length).toBeGreaterThan(110); expect(text.length).toBeLessThan(165)
  expect(one(/rel="canonical" href="(.*?)"/g)).toBe(home); expect(one(/property="og:image" content="(.*?)"/g)).toBe(`${home}og.jpg`); expect(html).not.toMatch(/noindex/); expect(html).toContain('<html lang="en">')
  const graph = JSON.parse(one(/<script type="application\/ld\+json">(.*?)<\/script>/g))['@graph'] as { '@type': string; name: string; sameAs?: string[] }[]; expect(graph.map((g) => g['@type'])).toEqual(['WebSite', 'ProfilePage', 'Person']); expect(graph[2].name).toBe('Nawaraj Gautam'); expect(graph[2].sameAs).toEqual(['https://github.com/nawaraj27'])
  for (const f of ['og.jpg', 'apple-touch-icon.png', 'favicon.webp']) expect((await request.get(new URL(f, baseURL).href)).ok(), f).toBe(true)
  expect(await (await request.get(new URL('robots.txt', baseURL).href)).text()).toContain(`Sitemap: ${home}sitemap.xml`); expect(await (await request.get(new URL('sitemap.xml', baseURL).href)).text()).toContain(`<loc>${home}</loc>`)
  await page.goto('./'); await expect(page.locator('h1')).toHaveCount(1); await expect(page.locator('h1')).toHaveText(/Nawaraj\s*Gautam/); expect(await page.locator('img:not([alt])').count()).toBe(0)
})
