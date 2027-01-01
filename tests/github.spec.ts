import { expect, test } from '@playwright/test'
import { execFile } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/** Runs scripts/github.mjs against a stand-in for GitHub and returns the facts it saved. */
type Facts = { repos: Record<string, { stars: number; files: number; updated: string; branch: string; languages: { name: string; files: number }[]; groups: Record<string, string | number>[] }> }
const old = { files: 1, stars: 0, forks: 0, updated: '2026-01-01', branch: 'main', languages: [], groups: [] }
async function run(answer: (path: string) => [number, unknown]) {
  const server: Server = createServer((q, r) => { const [code, body] = answer(q.url!); r.writeHead(code, { 'content-type': 'application/json' }).end(JSON.stringify(body)) })
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok)); const file = join(mkdtempSync(join(tmpdir(), 'facts-')), 'github.json')
  writeFileSync(file, JSON.stringify({ repos: { 'job-to-you-': old, 'job-recommendation-system': old, 'paddleocr-': old } }))
  const env = { ...process.env, GITHUB_API: `http://127.0.0.1:${(server.address() as { port: number }).port}`, GITHUB_FACTS: file, GITHUB_TOKEN: '' }
  await new Promise<void>((ok, no) => execFile(process.execPath, ['scripts/github.mjs'], { env }, (e) => (e ? no(e) : ok()))); server.close(); return JSON.parse(readFileSync(file, 'utf8')) as Facts
}
const repo = (more = {}) => ({ private: false, stargazers_count: 3, forks_count: 1, pushed_at: '2026-10-03T06:27:44Z', default_branch: 'main', ...more })
const tree = ['README.md', 'apps/resumes/models.py', 'apps/resumes/tests/test_models.py', 'templates/home.html', 'node_modules/x/index.js', 'apps/resumes/migrations/0001_initial.py', '.env'].map((path) => ({ path, type: 'blob' }))

test('repository facts come from GitHub and leave out installed packages', async () => {
  const { repos } = await run((p) => [200, p.includes('/git/trees/') ? { tree: [...tree, { path: 'apps', type: 'tree' }] } : repo()]), r = repos['job-to-you-']
  expect(r).toMatchObject({ files: 4, stars: 3, updated: '2026-10-03', languages: [{ name: 'Python', files: 2 }, { name: 'HTML', files: 1 }] })
  expect(r.groups.find((g) => g.name === 'Resumes')).toMatchObject({ path: 'apps/resumes', code: 1, tests: 1, pages: 0 })
})
test('the saved facts stay when GitHub refuses, a list is incomplete or a repository turns private', async () => {
  expect((await run(() => [403, { message: 'rate limit' }])).repos['paddleocr-']).toEqual(old)
  const { repos } = await run((p) => (p.includes('/git/trees/') ? [200, { tree, truncated: p.includes('paddleocr-') }] : [200, repo({ private: p.includes('job-to-you-') })]))
  expect(repos['paddleocr-']).toEqual(old); expect(repos['job-to-you-']).toEqual(old); expect(repos['job-recommendation-system'].files).toBe(4)
})
