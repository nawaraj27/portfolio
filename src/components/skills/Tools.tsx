import { useState } from 'react'
import { Demo, demo } from './demo'

/** A small Git history the visitor grows. Merging sends it live, the way this site is published. */
type Dot = { lane: 0 | 1; merge?: boolean }
const START: Dot[] = [{ lane: 0 }, { lane: 0 }], MAX = 9
const SAYS = { start: 'Main is the version everyone sees.', branch: 'A branch: room to change things while main stays safe.', commit: 'Each commit is a step I can go back to.', merge: 'Merged. The tests run, the image is built and the new version goes live.', main: 'A commit straight to main. Fine for a typo, risky for the rest.' }

export function Tools() {
  const [dots, setDots] = useState(START), [open, setOpen] = useState(false), [says, setSays] = useState<keyof typeof SAYS>('start')
  const full = dots.length >= MAX, add = (d: Dot, s: keyof typeof SAYS) => { setDots([...dots, d]); setSays(s); demo(s === 'merge' ? 'ok' : 'busy') }
  const at = (i: number): [number, number] => [26 + i * 46, dots[i].lane ? 34 : 96]
  const lines = dots.map((d, i) => {
    if (!i) return null; const [x, y] = at(i), before = dots.slice(0, i).findLastIndex((b) => b.lane === d.lane), other = dots.slice(0, i).findLastIndex((b) => b.lane !== d.lane)
    const fresh = d.lane === 1 && (before < 0 || dots.slice(before, i).some((b) => b.merge)), from = (j: number) => { const [a, b] = at(j); return b === y ? `M${a} ${b}H${x}` : `M${a} ${b}C${a + 30} ${b} ${x - 34} ${y} ${x} ${y}` }
    return <g key={i}>{<path data-lane={d.lane} d={from(fresh ? other : before)} pathLength={1} />}{d.merge && <path data-lane={1} d={from(other)} pathLength={1} />}</g>
  })
  return (
    <Demo title="Change things without breaking them">
      <p className="min-h-[3.3em]" aria-live="polite" data-testid="git-says">{SAYS[says]}</p>
      <svg className="git" viewBox="0 0 420 130" role="img" aria-label={`Git history with ${dots.length} commits${open ? ' and an open branch' : ''}`}>{lines}{dots.map((d, i) => <circle key={i} cx={at(i)[0]} cy={at(i)[1]} r={d.merge ? 11 : 8} data-lane={d.lane} data-merge={d.merge} />)}<text x="26" y="124">main</text></svg>
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" className="btn btn-main" disabled={full || (open && dots.length >= MAX - 1)} onClick={() => add({ lane: open ? 1 : 0 }, open ? 'commit' : 'main')}>Commit</button>
        {open ? <button type="button" className="btn btn-solid" disabled={full} onClick={() => { setOpen(false); add({ lane: 0, merge: true }, 'merge') }}>Merge</button>
          : <button type="button" className="btn btn-line" disabled={dots.length >= MAX - 1} onClick={() => { setOpen(true); add({ lane: 1 }, 'branch') }}>New branch</button>}
        {dots.length > START.length && <button type="button" className="btn btn-line" onClick={() => { setDots(START); setOpen(false); setSays('start') }}>Start over</button>}
      </div>
    </Demo>
  )
}
