import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { type GameInfo, games, LEVELS, TURN } from '../../content/games'
import { emit, on, type GameState } from '../../lib/bus'
import { onSound, sound } from '../../lib/sound'
import { Icon } from '../ui/Icon'

const OFF: GameState = { phase: 'off', score: 0 }
const bests = (): Record<string, number> => { try { return JSON.parse(localStorage.getItem('nawaraj-best') ?? '{}') } catch { return {} } }

const END = ['-easy', '', '-hard'], MEDAL = ['', 'Bronze', 'Silver', 'Gold']
const fmt = (v: number, u?: string) => `${v} ${v === 1 && /s$/.test(u ?? '') && u !== 's' ? u!.slice(0, -1) : u}`
/** What the next medal asks for. */
function next(g: GameInfo, level: number, medal: number) { if (medal > 2) return ''; const m = g.medals?.[level]; return m ? `${MEDAL[medal + 1]} needs ${fmt(m[medal], g.unit)}.` : `${MEDAL[medal + 1]} is for ${['third', 'second', 'first'][medal]} place.` }
/** Sound on or off. It is remembered, and never starts by itself. */
function Sound({ text }: { text?: boolean }) { const on = useSyncExternalStore(onSound, () => sound.on); return <button type="button" className={text ? 'btn btn-line' : 'hud-btn'} aria-pressed={on} onClick={() => sound.set(!sound.on)}><Icon name={on ? 'sound' : 'mute'} size={20} /><span className={text ? '' : 'sr-only'}>{text ? `Sound ${on ? 'on' : 'off'}` : 'Sound'}</span></button> }

/** Buttons for a runner. They act when the finger comes down, and by keyboard as any other button. */
function RunPad() {
  const act = (to: 'left' | 'right' | 'up' | 'down', icon: Parameters<typeof Icon>[0]['name'], name: string, big = '') => <button type="button" className={`pad-btn ${big}`} onPointerDown={(e) => { e.preventDefault(); emit('turn', { to }) }} onClick={(e) => { if (!e.detail) emit('turn', { to }) }}><Icon name={icon} size={big ? 30 : 26} /><span className={big ? '' : 'sr-only'}>{name}</span></button>
  return <div className="pad" data-testid="pad"><div>{act('left', 'left', 'One lane left')}{act('right', 'right', 'One lane right')}</div><div>{act('down', 'roll', 'Roll', 'roll')}{act('up', 'up', 'Jump', 'jump')}</div></div>
}
/** A steering wheel that turns under the finger, round its own middle, and two pedals. Each finger is followed by itself, so all three work at once. */
function DrivePad() {
  const grip = useRef<{ id: number; last: number; turned: number } | null>(null)
  const angle = (e: React.PointerEvent) => { const r = e.currentTarget.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI }
  const free = () => { if (!grip.current) return; grip.current = null; emit('drive', { wheel: null }) }
  useEffect(() => () => emit('drive', { wheel: null, gas: false, brake: false }), [])
  const pedal = (k: 'gas' | 'brake', name: string) => { const up = () => emit('drive', { [k]: false }); return <button type="button" className={`pedal ${k}`} aria-label={name} onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); emit('drive', { [k]: true }) }} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); emit('drive', { [k]: true }) } }} onKeyUp={up} onBlur={up}><span>{name}</span></button> }
  return (
    <div className="pad drive" data-testid="pad">
      <div className="wheel" data-testid="wheel" role="img" aria-label="Steering wheel. On a keyboard, use the left and right arrows."
        onPointerDown={(e) => { if (grip.current) return; e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); const now = /-?[\d.]+/.exec(document.getElementById('wheel')?.style.transform ?? '')?.[0]; grip.current = { id: e.pointerId, last: angle(e), turned: Number(now ?? 0) }; emit('drive', { wheel: grip.current.turned / TURN }) }}
        onPointerMove={(e) => { const g = grip.current; if (!g || g.id !== e.pointerId) return; const a = angle(e), d = ((a - g.last + 540) % 360) - 180; g.last = a; g.turned = Math.max(-TURN * 1.25, Math.min(TURN * 1.25, g.turned + d)); emit('drive', { wheel: Math.max(-1, Math.min(1, g.turned / TURN)) }) }}
        onPointerUp={(e) => { if (grip.current?.id === e.pointerId) free() }} onPointerCancel={free} onLostPointerCapture={free}>
        <svg id="wheel" viewBox="-50 -50 100 100" aria-hidden="true"><circle r="41" fill="none" stroke="#282019" strokeWidth="13" /><circle r="41" fill="none" stroke="#7A4A2C" strokeWidth="9" /><path d="M-37 -4H37M0 4V37" stroke="#282019" strokeWidth="13" strokeLinecap="round" /><path d="M-36 -4H36M0 4V36" stroke="#C9A36B" strokeWidth="8" strokeLinecap="round" /><path d="M-7 -41H7" stroke="#FF8A3D" strokeWidth="9" /><circle r="12" fill="#C9502E" stroke="#282019" strokeWidth="3" /></svg>
      </div>
      <div>{pedal('brake', 'Brake')}{pedal('gas', 'Gas')}</div>
    </div>
  )
}

/** What is drawn over a game: the list, the explanation, the score, and the result. The games themselves run in the valley. */
export function Arcade() {
  const [s, set] = useState(OFF), card = useRef<HTMLDivElement>(null), back = useRef<Element | null>(null), open = s.phase !== 'off', info = games.find((g) => g.id === s.id)
  useEffect(() => on('game', set), [])
  // The page rests while a game is open, and gets the focus back afterwards.
  useEffect(() => { if (!open) return; back.current = document.activeElement; const rest = document.querySelectorAll<HTMLElement>('#page, header, .quick'); document.documentElement.dataset.playing = ''; rest.forEach((e) => { e.inert = true }); const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') emit('leave') }; addEventListener('keydown', esc); return () => { removeEventListener('keydown', esc); delete document.documentElement.dataset.playing; rest.forEach((e) => { e.inert = false }); const to = back.current as HTMLElement | null; let tries = 0; const give = () => { if (document.activeElement !== document.body || document.documentElement.dataset.playing !== undefined) return; to?.focus?.({ preventScroll: true }); if (document.activeElement !== to && ++tries < 150) setTimeout(give, 200) }; give() } }, [open]) // again once the page has faded back in, because hidden things cannot take the focus
  useEffect(() => { if (/menu|ready|over|pause/.test(s.phase)) card.current?.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); else if (s.phase === 'play') (document.activeElement as HTMLElement | null)?.blur?.() }, [s.phase, s.id, s.level])
  if (!open) return null
  const best = bests(), leave = <button type="button" className="btn btn-line" onClick={() => emit('leave')}>Back to the page</button>, level = s.level ?? 1, medal = s.medal ?? 0, levels = (<fieldset className="levels"><legend className="sr-only">Difficulty</legend>{LEVELS.map((l, i) => <label key={l}><input type="radio" name="level" value={i} checked={i === level} onChange={() => emit('level', { level: i })} /><span>{l}</span></label>)}</fieldset>)
  return (
    <div className="arena" data-phase={s.phase} data-testid="arena">
      <div id="aim" aria-hidden="true" /><div id="meter" aria-hidden="true"><i /><b /></div>
      {s.phase === 'menu' && (
        <div ref={card} className="game-card list" role="dialog" aria-modal="true" aria-labelledby="games-h">
          <div className="flex items-start justify-between gap-4"><h2 id="games-h" className="text-4xl">Ten games in the valley</h2><button type="button" className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-sand" onClick={() => emit('leave')}><Icon name="close" size={24} /><span className="sr-only">Close</span></button></div>
          <div className="mt-4 flex flex-wrap items-center gap-3">{levels}<Sound text /></div>
          <ul>{games.map((g, i) => <li key={g.id}><button type="button" data-first={i ? undefined : ''} data-play={g.id} onClick={() => emit('play', { id: g.id })}><strong>{g.name}</strong><span>{g.where}</span>{best[g.id + END[level]] !== undefined && <em>Best: {fmt(best[g.id + END[level]], g.unit)}</em>}</button></li>)}</ul>
        </div>)}
      {s.phase === 'ready' && info && (
        <div ref={card} className="game-card" role="dialog" aria-modal="true" aria-labelledby="game-h">
          <h2 id="game-h" className="text-4xl">{info.name}</h2><p className="mt-3 text-xl leading-snug text-dark">{info.goal}</p><p className="mt-3">{info.how}</p><p className="keys mt-1 max-sm:hidden">Keyboard: {info.keys}. P stops the game for a while.</p>
          <div className="mt-5 flex flex-wrap items-center gap-3">{levels}<Sound text /></div>
          <p className="medals"><span>To win:</span> {info.medals ? info.medals[level].map((m, i) => <span key={i} data-medal={i + 1}><Icon name="medal" size={18} /><span className="sr-only">{MEDAL[i + 1]}</span> {i ? m : fmt(m, info.unit)}</span>) : ['Third', 'Second', 'First'].map((m, i) => <span key={m} data-medal={i + 1}><Icon name="medal" size={18} /> {m}</span>)}</p>{s.best !== undefined && <p>Your best on this level: {fmt(s.best, info.unit)}</p>}
          <div className="mt-6 flex flex-wrap gap-3"><button type="button" data-first="" className="btn btn-main" onClick={() => emit('begin')}><Icon name="play" size={18} />Start</button><button type="button" className="btn btn-line" onClick={() => emit('play', {})}>Other games</button>{leave}</div>
        </div>)}
      {/play|pause/.test(s.phase) && info && (<>
        <div className="hud"><p><span>Score</span><strong data-testid="game-score">{s.score}</strong></p>{s.left !== undefined && <p data-low={s.left <= 10}><span>Time</span><strong>{s.left}</strong></p>}{s.pics ? <ul className="finds" aria-label={s.tries}>{s.pics.map((q) => <li key={q.name} data-found={q.found || undefined} title={q.name}><img src={q.src} alt={`${q.name}${q.found ? ', found' : ''}`} width={40} height={40} /></li>)}</ul> : s.tries && <p className="tries">{s.tries}</p>}<div className="tools" inert={s.phase === 'pause'}>{s.hints !== undefined && <button type="button" className="hud-btn" disabled={!s.hints} onClick={() => emit('hint')}><Icon name="hint" size={20} /><span className="sr-only">Hint, </span><b>{s.hints}</b><span className="sr-only"> left</span></button>}<Sound /><button type="button" className="hud-btn" onClick={() => emit('pause')}><Icon name="pause" size={20} /><span className="sr-only">Pause</span></button><button type="button" className="hud-btn" onClick={() => emit('leave')}><Icon name="close" size={20} /><span className="sr-only">Leave</span></button></div></div>
        {s.phase === 'play' && s.pad === 'run' && <RunPad />}{s.phase === 'play' && s.pad === 'drive' && <DrivePad />}
        <p key={s.said} className="cheer" role="status">{s.phase === 'play' && s.note}</p></>)}
      {s.phase === 'pause' && info && (
        <div ref={card} className="game-card" role="dialog" aria-modal="true" aria-labelledby="game-h">
          <h2 id="game-h" className="text-4xl">A short break</h2><p className="mt-2 text-xl text-dark">{info.name}, {LEVELS[level].toLowerCase()}. The time stands still.</p>
          <div className="mt-6 flex flex-wrap gap-3"><button type="button" data-first="" className="btn btn-main" onClick={() => emit('pause')}><Icon name="play" size={18} />Continue</button><button type="button" className="btn btn-line" onClick={() => emit('again')}><Icon name="replay" size={18} />Start again</button><Sound text />{leave}</div>
        </div>)}
      {s.phase === 'over' && info && (
        <div ref={card} className="game-card" role="dialog" aria-modal="true" aria-labelledby="game-h">
          <h2 id="game-h" className="text-4xl" data-testid="result" data-medal={medal || undefined}>{medal ? <><Icon name="medal" size={34} /> {MEDAL[medal]}! You win</> : 'Not this time'}</h2><p className="mt-2 text-xl text-dark"><strong>{fmt(s.score, info.unit)}</strong>{s.record ? ', your best so far' : s.best !== undefined ? `. Your best is ${fmt(s.best, info.unit)}` : ''}</p>{s.note && <p className="mt-1">{s.note}.</p>}{medal < 3 && <p className="mt-1">{next(info, level, medal)}</p>}<div className="mt-4">{levels}</div>
          <div className="mt-6 flex flex-wrap gap-3"><button type="button" data-first="" className="btn btn-main" onClick={() => emit('again')}><Icon name="replay" size={18} />Play again</button><button type="button" className="btn btn-line" onClick={() => emit('play', {})}>Other games</button>{leave}</div>
        </div>)}
    </div>
  )
}
