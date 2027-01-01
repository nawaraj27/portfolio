// Writes the page content into dist/index.html so it is readable before any JavaScript runs.
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
const { render, about } = await import('../.ssr/entry-server.js')
const file = 'dist/index.html'
const html = readFileSync(file, 'utf8')
if (!html.includes('<!--app-->') || !html.includes('<!--seo-->')) throw new Error('Placeholder missing in dist/index.html')
// What search engines and link previews read. The address comes from src/content/site.json; change it there when the site gets its own domain.
const { url } = JSON.parse(readFileSync('src/content/site.json', 'utf8')), { person, title, description } = { person: about(), title: /<title>(.*?)<\/title>/.exec(html)[1], description: /name="description" content="(.*?)"/.exec(html)[1] }
const data = { '@context': 'https://schema.org', '@graph': [
  { '@type': 'WebSite', '@id': `${url}#site`, url, name: person.name, alternateName: [`${person.name} Portfolio`, 'Gautam Nawaraj'], description, inLanguage: 'en', publisher: { '@id': `${url}#me` } },
  { '@type': 'ProfilePage', '@id': `${url}#page`, url, name: title, isPartOf: { '@id': `${url}#site` }, mainEntity: { '@id': `${url}#me` }, primaryImageOfPage: `${url}og.jpg`, dateModified: new Date().toISOString() },
  { '@type': 'Person', '@id': `${url}#me`, url, image: `${url}og.jpg`, ...person },
] }
const seo = [`<link rel="canonical" href="${url}" />`, ...Object.entries({ 'og:type': 'profile', 'og:site_name': person.name, 'og:locale': 'en_US', 'og:url': url, 'og:title': title, 'og:description': description, 'og:image': `${url}og.jpg`, 'og:image:width': 1200, 'og:image:height': 630, 'og:image:alt': 'Nawaraj Gautam waving over a small 3D village under the Himalaya' }).map(([k, v]) => `<meta property="${k}" content="${v}" />`), '<meta name="twitter:card" content="summary_large_image" />', `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`].join('\n    ')
writeFileSync(file, html.replace('<!--seo-->', () => seo).replace('<!--app-->', () => render()))
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${url}sitemap.xml\n`)
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${url}</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url>\n</urlset>\n`)
rmSync('.ssr', { recursive: true, force: true })
console.log('Prerendered dist/index.html')
