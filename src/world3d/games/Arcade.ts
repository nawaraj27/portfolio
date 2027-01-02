import { games } from '../../content/games'
import { emit, type GameState } from '../../lib/bus'
import type { World } from '../World'
import { Hoops } from './ball'
import { Fishing, Hidden, Orbs, Targets, Tower, Treasure } from './calm'
import type { Game } from './Game'
import { Penalty } from './penalty'
import { Race, Run } from './road'

const MAKE: Record<string, new (w: World) => Game> = { penalty: Penalty, hoops: Hoops, target: Targets, fishing: Fishing, run: Run, treasure: Treasure, orbs: Orbs, race: Race, tower: Tower, hidden: Hidden }
const KEY = 'nawaraj-best'
export const bests = (): Record<string, number> => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') } catch { return {} } }

/** Opens, runs and closes the games: the camera, the controls, the score and the best score. The page underneath rests meanwhile. */
export class Arcade {
  now: Game | null = null; id = ''; private phase: GameState['phase'] = 'off'; private last = ''; private off: (() => void)[] = []; private start = { x: 0, y: 0, moved: false }; private ended = 0
  constructor(public w: World) {}
  /** Shows the list, or sets the scene of one game. */
  open(id?: string) { if (!id) { this.close(); this.phase = 'menu'; this.say(); return } const G = MAKE[id]; if (!G) return; this.drop(); this.w.dir.cut(); this.id = id; const g = this.now = new G(this.w); g.setup(); this.w.dir.frame = g.frame; this.phase = 'ready'; this.listen(); this.say() }
  play() { const g = this.now; if (!g || this.phase !== 'ready') return; g.waiting = false; g.note = ''; g.begin(); this.phase = 'play'; this.say() }
  again() { if (this.id) { this.open(this.id); this.play() } }
  private drop() { this.ended = 0; this.now?.end(); this.now = null; this.off.forEach((f) => f()); this.off = []; this.w.dir.frame = null; const a = document.getElementById('aim'); if (a) a.style.opacity = '0' }
  close() { if (this.phase === 'off') return; this.drop(); this.phase = 'off'; this.say() }
  private say(more: Partial<GameState> = {}) { const g = this.now, s: GameState = { phase: this.phase, id: this.id || undefined, score: g?.score ?? 0, left: g && Number.isFinite(g.left) ? Math.ceil(g.left) : undefined, note: g?.note, said: g?.said, tries: g?.tries, best: bests()[this.id], ...more }, k = JSON.stringify(s); if (k === this.last) return; this.last = k; emit('game', s) }
  private listen() {
    const g = this.now!, on = <K extends keyof WindowEventMap>(n: K, f: (e: WindowEventMap[K]) => void, o?: AddEventListenerOptions) => { addEventListener(n, f, o); this.off.push(() => removeEventListener(n, f, o)) }, ui = (t: EventTarget | null) => !!(t as Element | null)?.closest?.('button, a, .game-card'), at = (e: PointerEvent) => { g.aim.x = e.clientX / innerWidth * 2 - 1; g.aim.y = 1 - e.clientY / innerHeight * 2; g.aim.moved = true }
    on('pointermove', (e) => { at(e); if (g.down && !this.start.moved) { const dx = e.clientX - this.start.x, dy = e.clientY - this.start.y; if (Math.hypot(dx, dy) > 36) { this.start.moved = true; if (Math.abs(dx) > Math.abs(dy)) g.turn(dx < 0 ? 'left' : 'right'); else if (dy < 0) g.turn('up') } } })
    on('pointerdown', (e) => { if (ui(e.target) || this.phase !== 'play') return; if (!e.isPrimary) return; at(e); g.touch = e.pointerType !== 'mouse'; g.down = true; this.start = { x: e.clientX, y: e.clientY, moved: !g.touch }; g.press(); if (!g.touch) tap(e) }) // a mouse acts at once, a finger might become a swipe
    const tap = (e: PointerEvent) => { const x = e.clientX / innerWidth; g.turn(x < .36 ? 'left' : x > .64 ? 'right' : 'up') }, stop = () => { g.keys.clear(); if (g.down) g.cancel(); g.down = false }
    on('pointerup', (e) => { if (!g.down || !e.isPrimary) return; if (!this.start.moved && this.phase === 'play') tap(e); g.release(); g.down = false }); on('pointercancel', stop)
    on('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); this.close(); return } if (this.phase !== 'play') return; const a = (e.target as Element | null)?.closest?.('button'); if (/^(Arrow|PageUp|PageDown|Home|End| $)/.test(e.key) && !(a && e.key === ' ')) e.preventDefault(); if (e.repeat) return; if (e.key === ' ' && !a) { g.down = true; g.press(); g.turn('up') } else if (e.key.startsWith('Arrow')) { g.keys.add(e.key); if (e.key === 'ArrowLeft') g.turn('left'); if (e.key === 'ArrowRight') g.turn('right'); if (e.key === 'ArrowUp') g.turn('up') } })
    on('keyup', (e) => { g.keys.delete(e.key); if (e.key === ' ' && g.down) { g.release(); g.down = false } }); on('blur', stop); for (const n of ['wheel', 'touchmove'] as const) on(n, (e) => { if (!(e.target as Element | null)?.closest?.('.game-card')) e.preventDefault() }, { passive: false })
  }
  update(dt: number) {
    const g = this.now; if (!g) return; const a = document.getElementById('aim'), m = document.getElementById('meter'); if (a) { a.style.opacity = g.cross && this.phase === 'play' ? '1' : '0'; a.style.transform = `translate(${(g.aim.x + 1) * innerWidth / 2}px, ${(1 - g.aim.y) * innerHeight / 2}px)` } if (m) { m.style.opacity = g.bar && this.phase === 'play' ? '1' : '0'; if (g.bar) { m.style.setProperty('--v', String(Math.min(1, g.bar.v))); m.style.setProperty('--a', String(g.bar.a ?? 0)); m.style.setProperty('--b', String(g.bar.b ?? 1)); m.toggleAttribute('data-bad', !!g.bar.bad) } }
    if (this.phase === 'play' && g.over) { if (!this.ended) this.ended = .001; if ((this.ended += dt) > 1.1) { this.ended = 0; this.phase = 'over'; const low = games.find((q) => q.id === this.id)?.low, b = bests(), old = b[this.id], good = g.score > 0 && (old === undefined || (low ? g.score < old : g.score > old)); if (good) { b[this.id] = g.score; try { localStorage.setItem(KEY, JSON.stringify(b)) } catch { /* kept for this visit only */ } } this.say({ record: good, best: b[this.id] }); return } } if (this.phase !== 'over') this.say()
  }
}
