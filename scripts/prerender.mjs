// Writes the page content into dist/index.html so it is readable before any JavaScript runs.
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
const { render } = await import('../.ssr/entry-server.js')
const file = 'dist/index.html'
const html = readFileSync(file, 'utf8')
if (!html.includes('<!--app-->')) throw new Error('Placeholder missing in dist/index.html')
writeFileSync(file, html.replace('<!--app-->', () => render()))
rmSync('.ssr', { recursive: true, force: true })
console.log('Prerendered dist/index.html')
