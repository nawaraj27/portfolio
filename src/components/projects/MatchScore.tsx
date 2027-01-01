import { useState } from 'react'
import { matchWeights as W } from '../../content/portfolio'
import { fileUrl } from '../../lib/github'
import { Icon } from '../ui/Icon'

/** CareerAI's scoring rules, with a made-up job to try them on. The rest of the sample candidate matches the job. */
const WANTED = [{ name: 'Python', must: true }, { name: 'Django', must: true }, { name: 'PostgreSQL', must: false }, { name: 'Docker', must: false }]
const ASKED = 24
const BANDS: [number, string][] = [[85, 'Strong match'], [70, 'Good match'], [50, 'Partial match'], [0, 'A stretch']]

export function score(has: string[], months: number) {
  const worth = (w: (typeof WANTED)[number]) => (w.must ? 2 : 1), all = WANTED.reduce((a, w) => a + worth(w), 0)
  const skills = (W.skills * WANTED.filter((w) => has.includes(w.name)).reduce((a, w) => a + worth(w), 0)) / all
  const ratio = months / ASKED, experience = W.experience * (ratio >= 1 ? 1 - .25 * Math.min((ratio - 1) / 3, 1) : ratio)
  const sum = Math.round(skills + experience + W.domain + W.location + W.salary + W.recency), must = WANTED.filter((w) => w.must), missing = must.filter((w) => !has.includes(w.name)).length
  const best = missing * 2 >= must.length ? 2 : 1, band = BANDS.findIndex(([min]) => sum >= min)
  return { skills, experience, sum, label: BANDS[missing ? Math.max(band, best) : band][1], missing }
}

export function MatchScore({ branch }: { branch: string }) {
  const [has, setHas] = useState(['Python', 'Django', 'PostgreSQL'])
  const [months, setMonths] = useState(24)
  const s = score(has, months), rest = W.domain + W.location + W.salary + W.recency
  const parts = [{ id: 'skills', name: 'Skills', got: s.skills, of: W.skills }, { id: 'experience', name: 'Experience', got: s.experience, of: W.experience }, { id: 'rest', name: 'Industry, place, pay and date', got: rest, of: rest }]
  return (
    <div className="grid gap-x-12 gap-y-8 md:grid-cols-2" data-testid="match">
      <div>
        <h4 className="font-display text-2xl text-dark">Try the match score</h4>
        <p className="mt-2">A sample job asks for four skills and two years of work. Change the candidate and see what the score does.</p>
        <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Skills the candidate has">
          {WANTED.map((w) => { const on = has.includes(w.name); return <button key={w.name} type="button" className="pick" aria-pressed={on} onClick={() => setHas(on ? has.filter((h) => h !== w.name) : [...has, w.name])}>{w.name}{w.must && <small> required</small>}</button> })}
        </div>
        <label className="mt-5 block font-semibold text-dark">Experience: {months < 12 ? `${months} months` : `${months / 12} ${months === 12 ? 'year' : 'years'}`}
          <input type="range" min={0} max={72} step={6} value={months} onChange={(e) => setMonths(Number(e.target.value))} className="mt-2 block w-full max-w-sm accent-rust" /></label>
      </div>
      <div>
        <p className="flex items-baseline gap-4" aria-live="polite"><span className="font-display text-6xl leading-none text-dark tabular-nums" data-testid="score">{s.sum}</span><span className="text-xl font-bold text-rust">{s.label}</span></p>
        <ul className="mt-5 list-none p-0">{parts.map((p) => <li key={p.id} className="mb-3"><span className="flex justify-between gap-3 text-base"><span>{p.name}</span><span className="tabular-nums">{Math.round(p.got)} of {p.of}</span></span><span className="bar" style={{ width: `${p.of * 2}%` }}><i style={{ transform: `scaleX(${p.got / p.of})` }} /></span></li>)}</ul>
        <p className="mt-3 text-base">{s.missing ? 'A required skill is missing, so the label is held back however high the number is.' : 'The bars are the explanation. Nothing else decides the score.'}</p>
        <a className="mt-3 inline-flex min-h-11 items-center gap-1 font-bold text-rust" href={fileUrl('job-to-you-', branch, 'apps/matching/scoring.py')} target="_blank" rel="noreferrer">Read the scoring code<Icon name="arrow" size={18} /><span className="sr-only"> (opens in a new tab)</span></a>
      </div>
    </div>
  )
}
