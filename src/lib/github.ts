import data from '../content/github.json'

/** Facts about the public repositories, saved by scripts/github.mjs. Nothing is fetched in the visitor's browser. */
export type Group = { name: string; path: string; code: number; tests: number; pages: number; other: number }
export type Repo = { stars: number; forks: number; updated: string; branch: string; files: number; languages: { name: string; files: number }[]; groups: Group[] }
const repos = data.repos as Record<string, Repo | undefined>
const OWNER = 'https://github.com/nawaraj27'

export const repoOf = (name: string) => { const r = repos[name]; return r?.groups?.length ? r : null }
export const repoUrl = (name: string) => `${OWNER}/${name}`
export const folderUrl = (name: string, r: Repo, path: string) => `${OWNER}/${name}/tree/${r.branch}/${path}`
export const fileUrl = (name: string, branch: string, path: string) => `${OWNER}/${name}/blob/${branch}/${path}`
export const allRepos = `${OWNER}?tab=repositories`
export const total = (g: Group) => g.code + g.tests + g.pages + g.other
export const month = (iso: string) => { const [y, m] = iso.split('-').map(Number); return `${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1]} ${y}` }
