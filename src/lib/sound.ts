/** All sounds of the games, made by the browser while they play: no recordings, no files, nothing to license. */
type Ctx = BaseAudioContext
type Kit = { c: Ctx; out: AudioNode; t: number; v: number; k: number }
let hiss: AudioBuffer | null = null
/** Two seconds of noise, the raw material of wind, water, earth and crowds. */
function noise(c: Ctx) { if (hiss?.sampleRate === c.sampleRate) return hiss; const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return hiss = b }
/** A swell that rises and falls without a click. */
function swell(k: Kit, at: number, rise: number, hold: number, fall: number, v: number) { const g = k.c.createGain(), t = k.t + at; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(Math.max(.0002, v * k.v), t + rise); g.gain.setValueAtTime(Math.max(.0002, v * k.v), t + rise + hold); g.gain.exponentialRampToValueAtTime(.0001, t + rise + hold + fall); g.connect(k.out); return g }
/** A note that may slide from one pitch to another. */
function note(k: Kit, type: OscillatorType, f: number, to: number, length: number, v: number, at = 0, rise = .004) { const o = k.c.createOscillator(), t = k.t + at; o.type = type; o.frequency.setValueAtTime(f * k.k, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, to * k.k), t + length); o.connect(swell(k, at, rise, 0, length, v)); o.start(t); o.stop(t + rise + length + .03) }
/** A puff of noise through a filter that may move. */
function air(k: Kit, type: BiquadFilterType, f: number, to: number, q: number, length: number, v: number, at = 0, rise = .004, hold = 0) { const s = k.c.createBufferSource(), b = k.c.createBiquadFilter(), t = k.t + at; s.buffer = noise(k.c); s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f * k.k, t); if (to !== f) b.frequency.exponentialRampToValueAtTime(Math.max(30, to * k.k), t + rise + hold + length); s.connect(b).connect(swell(k, at, rise, hold, length, v)); s.start(t, Math.random() * 1.5); s.stop(t + rise + hold + length + .03) }
const bell = (k: Kit, f: number, v: number, at = 0, long = .5) => { note(k, 'sine', f, f, long, v, at); note(k, 'sine', f * 2.76, f * 2.76, long * .4, v * .3, at); note(k, 'triangle', f * 2, f * 2, long * .6, v * .16, at) }
/** Many voices at once: a broad band of noise, and a few that stand out. */
const crowd = (k: Kit, up: boolean) => { air(k, 'bandpass', up ? 700 : 620, up ? 1150 : 380, .9, up ? 1.3 : .8, up ? .5 : .32, 0, up ? .12 : .1, up ? .35 : .1); air(k, 'bandpass', up ? 1900 : 1100, up ? 2300 : 800, 1.6, 1, .16, .04, .15, .15); for (let i = 0; i < 4; i++) { const f = 210 + Math.random() * 190; note(k, 'triangle', f, up ? f * 1.45 : f * .68, .6 + Math.random() * .35, .05, Math.random() * .12, .09) } }
const SOUNDS = {
  // football
  kick: (k) => { note(k, 'sine', 190, 52, .13, .9); air(k, 'lowpass', 1500, 250, .7, .07, .5) }, save: (k) => { note(k, 'sine', 250, 95, .09, .6); air(k, 'bandpass', 950, 450, .8, .1, .55) }, caught: (k) => { note(k, 'sine', 170, 85, .09, .6); air(k, 'lowpass', 900, 300, .7, .12, .45, .01) }, post: (k) => { bell(k, 620, .4, 0, .55); bell(k, 937, .2, 0, .35); air(k, 'highpass', 2400, 2400, .7, .03, .25) }, cheer: (k) => crowd(k, true), ooh: (k) => crowd(k, false), net: (k) => { air(k, 'bandpass', 3400, 1500, .8, .22, .34, 0, .012) }, whistle: (k) => { for (const a of [0, .17]) { note(k, 'square', 2350, 2350, .11, .05, a); note(k, 'sine', 2420, 2420, .11, .12, a) } },
  // basketball
  bounce: (k) => { note(k, 'sine', 150, 78, .11, .75); air(k, 'lowpass', 700, 200, .8, .04, .35) }, rim: (k) => { bell(k, 455, .32, 0, .34); bell(k, 702, .22, 0, .26); note(k, 'square', 228, 222, .09, .06) }, board: (k) => { note(k, 'triangle', 210, 165, .1, .6); air(k, 'bandpass', 700, 480, 1.4, .07, .45) }, swish: (k) => { air(k, 'bandpass', 4200, 1700, .9, .26, .5, 0, .02) }, throw: (k) => { air(k, 'bandpass', 500, 1500, 1.1, .13, .22, 0, .05) },
  // paper planes
  plane: (k) => { air(k, 'bandpass', 1300, 3600, 2.2, .24, .24, 0, .05) }, paper: (k) => { note(k, 'triangle', 330, 205, .09, .6); air(k, 'highpass', 1900, 1900, .6, .05, .4) }, eye: (k) => { note(k, 'triangle', 330, 205, .09, .5); bell(k, 1175, .24, .04, .4); bell(k, 1568, .2, .11, .5) }, miss: (k) => { air(k, 'bandpass', 1500, 600, 1, .13, .2, 0, .02); note(k, 'triangle', 233, 175, .18, .18, .04) },
  // fishing
  cast: (k) => { air(k, 'bandpass', 700, 2600, 1.6, .24, .34, 0, .1); for (let i = 0; i < 9; i++) air(k, 'highpass', 3200, 3200, 1, .012, .12, .2 + i * .045) }, plop: (k) => { note(k, 'sine', 320, 820, .08, .36); note(k, 'sine', 240, 560, .1, .25, .07); air(k, 'bandpass', 1500, 750, .7, .16, .24) }, bite: (k) => { bell(k, 1320, .26, 0, .16); bell(k, 1320, .26, .11, .2); air(k, 'bandpass', 1100, 500, .7, .2, .4) }, reel: (k) => { air(k, 'bandpass', 2700, 2500, 5, .018, .4); note(k, 'square', 950, 700, .012, .05) }, snap: (k) => { air(k, 'highpass', 1800, 1800, .7, .05, .8); note(k, 'sawtooth', 900, 130, .16, .2) }, splash: (k) => { air(k, 'lowpass', 2600, 500, .7, .5, .6, 0, .012); for (let i = 0; i < 5; i++) { const f = 300 + Math.random() * 500; note(k, 'sine', f, f * 1.9, .07, .15, .06 + Math.random() * .25) } },
  // running
  step: (k) => { air(k, 'lowpass', 620, 220, .8, .05, .34); note(k, 'sine', 105, 62, .045, .22) }, jump: (k) => { air(k, 'bandpass', 500, 1300, 1.2, .12, .22, 0, .02); note(k, 'triangle', 240, 430, .12, .22) }, land: (k) => { note(k, 'sine', 125, 52, .11, .6); air(k, 'lowpass', 850, 220, .7, .1, .42) }, crash: (k) => { note(k, 'triangle', 190, 62, .2, .6); air(k, 'lowpass', 2200, 300, .7, .24, .7); note(k, 'square', 128, 78, .12, .12, .03) }, coin: (k) => { bell(k, 1318, .2, 0, .12); bell(k, 1760, .24, .055, .3) },
  roll: (k) => { air(k, 'bandpass', 420, 900, .9, .3, .42, 0, .05); note(k, 'sine', 95, 60, .09, .4, .12); air(k, 'lowpass', 500, 240, .8, .12, .3, .3, .02) }, creak: (k) => { for (let i = 0; i < 3; i++) note(k, 'sawtooth', 130 + i * 22, 105 + i * 26, .11, .07, i * .1, .02); air(k, 'bandpass', 620, 900, 5, .3, .3, 0, .05) },
  // digging
  dig: (k) => { air(k, 'bandpass', 1150, 420, .9, .15, .55, 0, .02); note(k, 'sine', 130, 70, .07, .34); air(k, 'lowpass', 900, 400, .7, .16, .2, .2, .03) }, near: (k) => { note(k, 'triangle', 392, 392, .13, .34); note(k, 'triangle', 392, 392, .18, .28, .15) }, chest: (k) => { note(k, 'triangle', 165, 120, .09, .5); [659, 784, 988, 1319].forEach((f, i) => bell(k, f, .22, .1 + i * .085, .6)) },
  // lights
  light: (k) => { bell(k, 880, .24, 0, .32); air(k, 'highpass', 5200, 5200, .8, .12, .05) }, gold: (k) => { [880, 1109, 1319].forEach((f, i) => bell(k, f, .22, i * .06, .5)) }, dark: (k) => { note(k, 'sawtooth', 190, 72, .3, .22); note(k, 'sine', 98, 48, .32, .5) },
  // race
  count: (k) => { note(k, 'square', 440, 440, .13, .11); note(k, 'sine', 440, 440, .16, .3) }, go: (k) => { note(k, 'square', 880, 880, .34, .11); note(k, 'sine', 880, 880, .4, .34) }, boost: (k) => { air(k, 'bandpass', 380, 2600, 1.1, .5, .5, 0, .06); note(k, 'sawtooth', 110, 330, .4, .12) }, bump: (k) => { note(k, 'triangle', 155, 66, .13, .8); air(k, 'bandpass', 900, 350, .8, .1, .5) }, finish: (k) => { [523, 659, 784].forEach((f, i) => note(k, 'triangle', f, f, .16, .3, i * .12)); note(k, 'triangle', 1047, 1047, .55, .34, .36) },
  // crates
  rope: (k) => { air(k, 'bandpass', 800, 1700, 3.4, .1, .36, 0, .02); note(k, 'triangle', 310, 520, .06, .16) }, thud: (k) => { note(k, 'sine', 140, 56, .15, .8); air(k, 'bandpass', 520, 250, 1.1, .08, .55); note(k, 'triangle', 245, 200, .05, .24) }, chip: (k) => { air(k, 'bandpass', 1400, 600, 1, .09, .5); note(k, 'triangle', 420, 260, .07, .3); note(k, 'triangle', 320, 180, .09, .26, .2) }, fall: (k) => { for (let i = 0; i < 4; i++) { note(k, 'triangle', 210 - i * 24, 72, .13, .55 - i * .1, i * .13 + Math.random() * .03); air(k, 'lowpass', 1500, 300, .7, .12, .5 - i * .1, i * .13) } },
  // hidden things
  find: (k) => { [784, 988, 1175].forEach((f, i) => bell(k, f, .22, i * .07, .4)) }, wrong: (k) => { note(k, 'triangle', 196, 185, .12, .34); note(k, 'triangle', 165, 155, .2, .34, .12); air(k, 'bandpass', 1900, 1200, .7, .24, .1, 0, .04) }, hint: (k) => { [1568, 2093, 1760].forEach((f, i) => bell(k, f, .09, i * .1, .35)) },
  // for every game
  row: (k) => { [659, 880, 1109, 1319].forEach((f, i) => bell(k, f, .2, i * .055, .35)) }, tick: (k) => { note(k, 'square', 1150, 1150, .025, .07); note(k, 'sine', 1150, 1150, .035, .16) }, press: (k) => { note(k, 'triangle', 520, 660, .05, .2) }, win: (k) => { [523, 659, 784, 1047].forEach((f, i) => { note(k, 'triangle', f, f, .22, .28, i * .11); bell(k, f * 2, .07, i * .11, .4) }); for (const f of [523, 659, 784]) note(k, 'triangle', f, f, .8, .13, .46, .02) }, lose: (k) => { [392, 349, 311].forEach((f, i) => note(k, 'triangle', f, f * .985, .3, .28, i * .2, .015)); note(k, 'sine', 196, 185, .55, .22, .6, .02) },
} satisfies Record<string, (k: Kit) => void>
export type SoundName = keyof typeof SOUNDS
/** The shortest time between two of the same kind, in seconds, so that they never pile up. */
const GAP: Partial<Record<SoundName, number>> = { step: .09, bounce: .07, rim: .09, board: .12, reel: .045, coin: .04, post: .2, cheer: .9, ooh: .9, bump: .3, thud: .08, tick: .5, splash: .2, crash: .25, net: .2, chip: .15 }
/** A phone that can, also lets these be felt, in milliseconds. */
const BUZZ: Partial<Record<SoundName, number | number[]>> = { kick: 18, save: 30, caught: 30, post: 25, board: 12, eye: 18, bite: [25, 40, 25], snap: [60, 30, 30], crash: [45, 30, 60], dark: [40, 30, 40], bump: 45, boost: 20, chest: [20, 40, 20, 40, 40], thud: 15, chip: 25, fall: [50, 40, 30], find: 18, wrong: [20, 50, 20], row: [15, 30, 15] }
const KEY = 'nawaraj-sound', subs = new Set<() => void>(); let on = true; try { on = localStorage.getItem(KEY) !== 'off' } catch { /* the choice lasts for this visit */ }

class Sound {
  private c: AudioContext | null = null; private out: GainNode | null = null; private last = new Map<string, number>(); private playing = 0; private motor: { a: OscillatorNode; b: OscillatorNode; f: BiquadFilterNode; g: GainNode; skid: GainNode; stop: () => void } | null = null
  /** What was asked for, newest last. The tests compare it with what happened in the game. */
  log: string[] = []; names = Object.keys(SOUNDS) as SoundName[]
  get on() { return on }
  set(v: boolean) { on = v; try { localStorage.setItem(KEY, v ? 'on' : 'off') } catch { /* see above */ } if (!v) this.rest(); else { this.wake(); this.play('press') } subs.forEach((f) => f()) }
  /** Browsers allow sound only after a touch or a key, so this is called from one. */
  wake() { if (!on) return; try { if (!this.c) { const A = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!A) return; const c = this.c = new A(), lid = c.createDynamicsCompressor(); lid.threshold.value = -14; lid.ratio.value = 6; this.out = c.createGain(); this.out.gain.value = .55; this.out.connect(lid).connect(c.destination) } if (this.c.state !== 'running') void this.c.resume().catch(() => {}) } catch { this.c = null } }
  /** `v`: how loud, 0 to 1. `k`: how high, 1 as made. `x`: from the left (-1) or the right (1). */
  play(n: SoundName, { v = 1, k = 1, x = 0 }: { v?: number; k?: number; x?: number } = {}) {
    if (!on) return; this.log.push(n); if (this.log.length > 2000) this.log.shift(); const c = this.c; if (!on || !c || !this.out || c.state !== 'running' || this.playing > 14) return; const t = c.currentTime; if (t - (this.last.get(n) ?? -9) < (GAP[n] ?? .05)) return; this.last.set(n, t); this.playing++; const g = c.createGain(), p = c.createStereoPanner?.(); if (p) { p.pan.value = Math.max(-1, Math.min(1, x)) * .6; g.connect(p).connect(this.out) } else g.connect(this.out)
    SOUNDS[n]({ c, out: g, t: t + .002, v, k: k * (1 + (Math.random() - .5) * .04) }); setTimeout(() => { this.playing--; g.disconnect(); p?.disconnect() }, 2300)
  }
  /** Follows the sound switch: who wants quiet also wants stillness. Phones that cannot do it simply don't. */
  buzz(n: SoundName) { const b = BUZZ[n]; if (on && b !== undefined) try { navigator.vibrate?.(b) } catch { /* not allowed here */ } }
  /** The sound of the engine follows the speed (0 to 1); `slip` is how much the tyres slide. */
  engine(speed: number, push = 0, slip = 0) {
    const c = this.c; if (!on || !c || !this.out || c.state !== 'running') return; if (!this.motor) { const a = c.createOscillator(), b = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), s = c.createBufferSource(), sf = c.createBiquadFilter(), skid = c.createGain(); a.type = 'sawtooth'; b.type = 'square'; f.type = 'lowpass'; f.Q.value = 2; g.gain.value = 0; a.connect(f); b.connect(f); f.connect(g).connect(this.out); s.buffer = noise(c); s.loop = true; sf.type = 'bandpass'; sf.frequency.value = 1500; sf.Q.value = 2.5; skid.gain.value = 0; s.connect(sf).connect(skid).connect(this.out); a.start(); b.start(); s.start(); this.motor = { a, b, f, g, skid, stop: () => { const t = c.currentTime; g.gain.setTargetAtTime(0, t, .06); skid.gain.setTargetAtTime(0, t, .04); for (const o of [a, b, s]) o.stop(t + .4); setTimeout(() => { g.disconnect(); skid.disconnect() }, 600) } } }
    const m = this.motor, t = c.currentTime, gear = Math.min(2, Math.floor(speed * 3)), rev = speed * 3 - gear, hz = 48 + gear * 9 + rev * 52 + push * 26; m.a.frequency.setTargetAtTime(hz, t, .06); m.b.frequency.setTargetAtTime(hz * .502, t, .06); m.f.frequency.setTargetAtTime(260 + speed * 900 + push * 600, t, .08); m.g.gain.setTargetAtTime(.10 + speed * .05 + push * .03, t, .1); m.skid.gain.setTargetAtTime(Math.min(1, slip) * .12, t, .05)
  }
  /** Ends what goes on for longer, and lets the sound hardware sleep. */
  quiet() { this.motor?.stop(); this.motor = null }
  rest() { this.quiet(); const c = this.c; if (c?.state === 'running') setTimeout(() => { if (!this.motor && !this.live) void c.suspend().catch(() => {}) }, 2400) }
  live = false
  /** Draws one sound into a buffer instead of playing it, for the tests. */
  async sample(n: SoundName) { const c = new OfflineAudioContext(1, 44100 * 2.2, 44100), g = c.createGain(); g.gain.value = .55; g.connect(c.destination); SOUNDS[n]({ c, out: g, t: .01, v: 1, k: 1 }); return (await c.startRendering()).getChannelData(0) }
}
export const sound = new Sound()
export const onSound = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
