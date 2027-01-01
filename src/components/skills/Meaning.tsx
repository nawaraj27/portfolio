import { useState } from 'react'
import { Demo, demo, Picks } from './demo'

/** Search by meaning in miniature: three numbers per sentence instead of the hundreds a real model gives. */
type V = [number, number, number]                              // how much it is about: building software, visual design, working with data
const JOBS: { says: string; v: V }[] = [{ says: 'Django backend developer', v: [.95, .1, .3] }, { says: 'Brand and print artist', v: [.05, .98, .08] }, { says: 'Pandas analyst for sales records', v: [.3, .08, .95] }, { says: 'Engineer for web services', v: [.9, .15, .2] }]
const ASK: { says: string; v: V }[] = [{ says: 'someone to build our API', v: [.97, .05, .18] }, { says: 'a person to draw a logo', v: [.04, .97, .05] }, { says: 'help cleaning spreadsheets', v: [.22, .05, .96] }]
const dot = (a: V, b: V) => a.reduce((s, x, i) => s + x * b[i], 0)
export const closeness = (a: V, b: V) => dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b))
const words = (s: string) => new Set(s.toLowerCase().split(' ').filter((w) => w.length > 3))

export function Meaning() {
  const [q, setQ] = useState(0)
  const same = JOBS.filter((j) => [...words(j.says)].some((w) => words(ASK[q].says).has(w))).length
  const found = JOBS.map((j, i) => ({ ...j, i, near: closeness(ASK[q].v, j.v) })), order = [...found].sort((a, b) => b.near - a.near).map((f) => f.i)
  return (
    <Demo title="Search by meaning, not by words" note="A small model of the idea: each sentence is three numbers here, where a real embedding has hundreds. For AI at work, see the agents above.">
      <Picks label="Search for" items={ASK.map((a, i) => [i, `“${a.says}”`] as const)} value={q} onPick={(i) => { setQ(i); demo('ok') }} />
      <p className="mt-5" aria-live="polite">Jobs that share a word with this search: <strong className="text-dark">{same}</strong>. Jobs that are close in meaning: <strong className="text-dark">{found.filter((f) => f.near > .9).length}</strong>.</p>
      <ul className="near">{found.map((f) => <li key={f.i} data-close={f.near > .9} style={{ transform: `translateY(${(order.indexOf(f.i) - f.i) * 100}%)` }}><span>{f.says}</span><span className="bar"><i style={{ transform: `scaleX(${f.near})` }} /></span><span className="tabular-nums">{f.near.toFixed(2)}</span></li>)}</ul>
    </Demo>
  )
}
