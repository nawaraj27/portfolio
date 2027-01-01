import { useEffect, useRef, useState } from 'react'
import { games } from '../../content/games'
import { emit, on, type GameState } from '../../lib/bus'
import { Icon } from '../ui/Icon'

const OFF: GameState = { phase: 'off', score: 0 }
const bests = (): Record<string, number> => { try { return JSON.parse(localStorage.getItem('nawaraj-best') ?? '{}') } catch { return {} } }

/** What is drawn over a game: the list, the explanation, the score, and the result. The games themselves run in the valley. */
export function Arcade() {
  const [s, set] = useState(OFF), card = useRef<HTMLDivElement>(null), back = useRef<Element | null>(null), open = s.phase !== 'off', info = games.find((g) => g.id === s.id)
  useEffect(() => on('game', set), [])
  // The page rests while a game is open, and gets the focus back afterwards.
  useEffect(() => { if (!open) return; back.current = document.activeElement; const rest = document.querySelectorAll<HTMLElement>('#page, header, .quick'); document.documentElement.dataset.playing = ''; rest.forEach((e) => { e.inert = true }); const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') emit('leave') }; addEventListener('keydown', esc); return () => { removeEventListener('keydown', esc); delete document.documentElement.dataset.playing; rest.forEach((e) => { e.inert = false }); const to = back.current as HTMLElement | null; let tries = 0; const give = () => { if (document.activeElement !== document.body || document.documentElement.dataset.playing !== undefined) return; to?.focus?.({ preventScroll: true }); if (document.activeElement !== to && ++tries < 25) setTimeout(give, 200) }; give() } }, [open]) // again once the page has faded back in, because hidden things cannot take the focus
  useEffect(() => { if (/menu|ready|over/.test(s.phase)) card.current?.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); else if (s.phase === 'play') (document.activeElement as HTMLElement | null)?.blur?.() }, [s.phase, s.id])
  if (!open) return null
  const best = bests(), leave = <button type="button" className="btn btn-line" onClick={() => emit('leave')}>Back to the page</button>, fmt = (v: number, u?: string) => `${v} ${v === 1 && u === 'points' ? 'point' : u}`
  return (
    <div className="arena" data-phase={s.phase} data-testid="arena">
      <div id="aim" aria-hidden="true" /><div id="meter" aria-hidden="true"><i /><b /></div>
      {s.phase === 'menu' && (
        <div ref={card} className="game-card list" role="dialog" aria-modal="true" aria-labelledby="games-h">
          <div className="flex items-start justify-between gap-4"><h2 id="games-h" className="text-4xl">Ten games in the valley</h2><button type="button" className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-sand" onClick={() => emit('leave')}><Icon name="close" size={24} /><span className="sr-only">Close</span></button></div>
          <ul>{games.map((g, i) => <li key={g.id}><button type="button" data-first={i ? undefined : ''} data-play={g.id} onClick={() => emit('play', { id: g.id })}><strong>{g.name}</strong><span>{g.where}</span>{best[g.id] !== undefined && <em>Best: {fmt(best[g.id], g.unit)}</em>}</button></li>)}</ul>
        </div>)}
      {s.phase === 'ready' && info && (
        <div ref={card} className="game-card" role="dialog" aria-modal="true" aria-labelledby="game-h">
          <h2 id="game-h" className="text-4xl">{info.name}</h2><p className="mt-3 text-xl leading-snug text-dark">{info.goal}</p><p className="mt-3">{info.how}</p><p className="mt-1 max-sm:hidden">Keyboard: {info.keys}.</p>
          <div className="mt-6 flex flex-wrap gap-3"><button type="button" data-first="" className="btn btn-main" onClick={() => emit('begin')}><Icon name="play" size={18} />Start</button><button type="button" className="btn btn-line" onClick={() => emit('play', {})}>Other games</button>{leave}</div>
        </div>)}
      {s.phase === 'play' && info && (<>
        <div className="hud"><p><span>Score</span><strong data-testid="game-score">{s.score}</strong></p>{s.left !== undefined && <p data-low={s.left <= 10}><span>Time</span><strong>{s.left}</strong></p>}{s.tries && <p className="tries">{s.tries}</p>}<button type="button" className="btn btn-light" onClick={() => emit('leave')}><Icon name="close" size={18} />Leave</button></div>
        <p key={`${s.note}${s.score}`} className="cheer" role="status">{s.note}</p></>)}
      {s.phase === 'over' && info && (
        <div ref={card} className="game-card" role="dialog" aria-modal="true" aria-labelledby="game-h">
          <h2 id="game-h" className="text-4xl">{fmt(s.score, info.unit)}</h2><p className="mt-2 text-xl text-dark">{s.record ? 'Your best so far' : s.best !== undefined ? `Your best is ${fmt(s.best, info.unit)}` : 'Have another go'}</p>{s.note && <p className="mt-1">{s.note}</p>}
          <div className="mt-6 flex flex-wrap gap-3"><button type="button" data-first="" className="btn btn-main" onClick={() => emit('again')}><Icon name="replay" size={18} />Play again</button><button type="button" className="btn btn-line" onClick={() => emit('play', {})}>Other games</button>{leave}</div>
        </div>)}
    </div>
  )
}
