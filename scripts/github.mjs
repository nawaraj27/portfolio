// Refreshes src/content/github.json from the public repositories behind the project showcase.
// Runs before each deploy. Needs no secret: a token only raises GitHub's rate limit. If GitHub cannot be reached,
// the last saved facts are kept, so a build never fails because of it. Private repositories are always skipped.
//   node scripts/github.mjs                  ask GitHub
//   node scripts/github.mjs --clones <dir>   read file lists from local clones in <dir> (for working offline)
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'

const OWNER = 'nawaraj27', REPOS = ['job-to-you-', 'job-recommendation-system', 'paddleocr-']
const FILE = process.env.GITHUB_FACTS ?? new URL('../src/content/github.json', import.meta.url), API = process.env.GITHUB_API ?? 'https://api.github.com'
const clones = process.argv[2] === '--clones' ? process.argv[3] : null
const saved = JSON.parse(readFileSync(FILE, 'utf8'))

/** Installed packages, generated files and editor settings are not his work, so they are not counted. */
const SKIP = /(^|\/)(node_modules|vendor|dist|build|migrations|media|__pycache__|\.?venv|\.claude|\.vscode)\/|(^|\/)(\.gitkeep|\.env|package-lock\.json)$|\.(sqlite3|tgz)$/
const LANG = { py: 'Python', html: 'HTML', css: 'CSS', js: 'JavaScript', jsx: 'JavaScript', ts: 'TypeScript', tsx: 'TypeScript', go: 'Go', sql: 'SQL', sh: 'Shell' }
const KIND = (p, lang) => (/(^|\/)tests?\/|(^|\/)test_[^/]+\.py$/.test(p) && lang === 'Python' ? 'tests' : lang === 'HTML' || lang === 'CSS' || /\.jsx$/.test(p) ? 'pages' : lang ? 'code' : 'other')
const WORDS = { ai: 'AI', cms: 'CMS', api: 'API', ai_engine: 'AI engine', src: 'App', static: 'Assets' }
const title = (s) => WORDS[s] ?? s[0].toUpperCase() + s.slice(1).replaceAll('_', ' ')

/** Folder a file belongs to: a Django app, a portal, a React folder, or the top-level folder. */
function folder(p) {
  const m = p.match(/^((?:backend\/)?apps|portals|frontend\/src)\/([^/]+)\//); if (m) return [`${m[1]}/${m[2]}`, m[1] === 'portals' ? `${m[2]} portal` : m[2]]
  const parts = p.split('/'), deep = ['backend', 'frontend'].includes(parts[0])
  return parts.length > (deep ? 2 : 1) ? [parts.slice(0, deep ? 2 : 1).join('/'), parts[deep ? 1 : 0]] : ['', '']
}
function summarise(paths, max) {
  const files = paths.filter((p) => !SKIP.test(p)), langs = {}, groups = new Map()
  for (const p of files) {
    const lang = LANG[p.split('.').pop()]; if (lang) langs[lang] = (langs[lang] ?? 0) + 1
    const [path, name] = folder(p), g = groups.get(path) ?? { name: path ? title(name) : 'Other files', path, code: 0, tests: 0, pages: 0, other: 0 }; g[KIND(p, lang)]++; groups.set(path, g)
  }
  const size = (g) => g.code + g.tests + g.pages + g.other, list = [...groups.values()].filter((g) => g.path).sort((a, b) => size(b) - size(a)), keep = list.slice(0, max), rest = groups.get('') ?? { name: 'Other files', path: '', code: 0, tests: 0, pages: 0, other: 0 }
  for (const g of list.slice(max)) for (const k of ['code', 'tests', 'pages', 'other']) rest[k] += g[k]
  return { files: files.length, languages: Object.entries(langs).sort((a, b) => b[1] - a[1]).map(([name, n]) => ({ name, files: n })), groups: size(rest) ? [...keep, rest] : keep }
}

const get = async (path) => {
  const token = process.env.GITHUB_TOKEN, r = await fetch(`${API}/${path}`, { headers: { accept: 'application/vnd.github+json', 'user-agent': 'portfolio-build', ...(token ? { authorization: `Bearer ${token}` } : {}) }, signal: AbortSignal.timeout(20_000) })
  if (!r.ok) throw new Error(`${r.status} for ${path}`); return r.json()
}
const out = { ...saved, repos: { ...saved.repos } }
for (const name of REPOS) {
  const max = name === 'job-to-you-' ? 15 : 6
  try {
    if (clones) {
      const git = (...a) => execFileSync('git', ['-C', `${clones}/${name}`, ...a], { maxBuffer: 1e8 }).toString()
      out.repos[name] = { ...saved.repos[name], updated: git('log', '-1', '--format=%cs').trim(), branch: git('branch', '--show-current').trim(), ...summarise(git('ls-tree', '-r', '--name-only', 'HEAD').trim().split('\n'), max) }; continue
    }
    const repo = await get(`repos/${OWNER}/${name}`); if (repo.private) throw new Error('it is private')
    const tree = await get(`repos/${OWNER}/${name}/git/trees/${repo.default_branch}?recursive=1`); if (tree.truncated) throw new Error('its file list is incomplete')
    out.repos[name] = { stars: repo.stargazers_count, forks: repo.forks_count, updated: repo.pushed_at.slice(0, 10), branch: repo.default_branch, ...summarise(tree.tree.filter((t) => t.type === 'blob').map((t) => t.path), max) }
  } catch (e) { console.warn(`Kept the saved facts for ${name}: ${e.message}`) }
}
writeFileSync(FILE, JSON.stringify(out, null, 1) + '\n')
for (const [n, r] of Object.entries(out.repos)) console.log(`${n}: ${r.files} files, ${r.groups.length} groups, updated ${r.updated}`)
