import { motionOn } from '../../hooks/useMotion'
import { emit, on } from '../../lib/bus'
import type { Actor, Pose } from './Actor'
import { boxOf, type StageBox } from './layout'

/** What each copy of the character does in its section. Positions are page pixels; he stands on (x, y) with y at his feet. */
export type Ctx = { a: Actor; stage: () => StageBox }
export type Role = {
  rest: Pose
  home: (s: StageBox) => { x: number; y: number }
  /** Standing height, and face height in close-ups, in pixels. */
  tall?: (s: StageBox) => number
  close?: (s: StageBox) => number
  play?: (c: Ctx) => () => void
  enter?: (c: Ctx) => Promise<void>
  idle?: ((c: Ctx) => Promise<void>)[]
  /** What he does when he is clicked, one after another, so no two clicks in a row feel the same. */
  touch?: ((c: Ctx) => Promise<void>)[]
  /** Ties him to the page: p runs from 0, when his place enters the screen, to 1, when it has left. */
  scroll?: (c: Ctx, p: number) => void
}
export const PRIO = { idle: 1, enter: 2, hover: 3, touch: 4, click: 5, hello: 9 }
const all = (...f: (() => void)[]) => () => f.forEach((x) => x())
const mid = (s: StageBox) => s.x + s.w / 2, floor = (s: StageBox) => s.y + s.h
const desktop = () => innerWidth >= 1024
const show = (p: Pose, ms: number) => async ({ a }: Ctx) => { a.pose(p, 260); await a.wait(ms) }
const box = (q: string) => boxOf(document.querySelector(q)!)
/** Faces he makes when somebody clicks him in a close-up. */
const FACES = [show('excited', 1700), show('wink', 1900), show('you', 2100)]
/** Slides up from behind the edge he stands at. */
const rise = async (a: Actor, x: number, y: number) => { a.clip(y); a.at(x, y + a.height + 12); a.show(); await a.move(x, y, 720, 'pop') }
const duck = (a: Actor, y: number) => { a.clip(y); return a.move(a.x, y + a.height + 12, 340, 'drop') }

export const nameBox = () => {
  const el = document.querySelector('[data-anchor="name"]')!, b = boxOf(el), fs = parseFloat(getComputedStyle(el).fontSize), wide = innerWidth >= 1024
  return { x: b.x + b.w * (wide ? .30 : .66), hide: b.y + fs * .70, top: b.y + fs * .12 }
}
/** The same, measured once per layout, for use on every frame. */
let named: { s: StageBox; n: ReturnType<typeof nameBox> } | null = null
const nameOf = (s: StageBox) => (named?.s === s ? named : (named = { s, n: nameBox() })).n
/** Largest face that fits between the header and the name. */
export const peekSize = () => { const n = nameBox(); return Math.max(44, Math.min(150, (n.hide - 78) / 2.62)) }
const pathSpot = (s: StageBox) => ({ x: desktop() ? s.x + s.w * .655 : mid(s), y: floor(s) })

/** How far along the path he walks, as parts of the picture's width, and how far he has come. */
const PATH = [.12, .60] as const
let walked: number = PATH[0]

export const roles: Record<string, Role> = {
  hero: {
    // He greets from behind the name. If nobody clicks for a while he takes a stroll along the mountain path and comes back.
    touch: [show('wink', 1900), show('excited', 1700), async ({ a }) => { await a.greet() }],
    // He sinks behind his name as the page moves on, and comes back up with it.
    scroll: ({ a, stage }) => { if (a.rest !== 'hello') return; const n = nameOf(stage()), y = n.hide + Math.max(0, Math.min(1, (scrollY - 40) / (n.hide * .62))) * a.height * .9, d = y - a.y; if (d) a.at(a.x, Math.abs(d) < .5 ? y : a.y + d * .22) },
    rest: 'hello', tall: (s) => s.h * .425, close: peekSize, home: () => { const n = nameBox(); return { x: n.x, y: n.hide } },
    idle: [async ({ a, stage }) => {
      const n = nameBox(), s = stage(), p = pathSpot(s); await duck(a, n.hide); await a.wait(500)
      a.rest = 'hero'; a.clip(null); a.pose('walk', 0); a.at(s.x - a.full * .4, p.y); await a.go(p.x); a.pose('hero', 240); await a.wait(5200); await a.go(s.x + s.w + a.full * .4)
      a.rest = 'hello'; a.pose('hello', 0); await rise(a, n.x, n.hide)
    }],
    play: ({ a }) => on('hello', () => void a.run(PRIO.hello, async () => {
      const n = nameBox(); if (a.rest !== 'hello' || Math.abs(a.y - n.hide) > 4 || Math.abs(a.x - n.x) > 4) { a.rest = 'hello'; a.pose('hello', 0); await rise(a, n.x, n.hide) }
      await a.greet()
    })),
  },
  about: {
    // He rests in the grass. When the page moves on he gets up, ready for the next section.
    touch: [async ({ a }) => { await a.cheer(); await a.wait(500) }, async ({ a }) => { a.pose('hero', 200); await a.wait(1800) }],
    scroll: ({ a }, p) => { const up = p > .74 || (a.rest === 'hero' && p > .68), rest = up ? 'hero' : 'relax'; if (a.rest !== rest) { a.rest = rest; a.pose(rest, 260) } },
    rest: 'relax', tall: (s) => s.h * .60, home: (s) => ({ x: s.x + s.w * .60, y: floor(s) - s.h * .055 }),
    play: ({ a }) => on('poke', ({ id }) => { if (id === 'about') void a.run(PRIO.click, async () => { await a.cheer(); await a.wait(700) }) }),
  },
  agents: {
    touch: FACES, rest: 'magic', close: (s) => s.h / 2.72, home: (s) => ({ x: mid(s) - s.w * .06, y: box('[data-anchor="flow"]').y + 3 }),
    enter: async ({ a, stage }) => { const h = roles.agents.home(stage()); await rise(a, h.x, h.y) }, idle: [show('wink', 2600), show('think', 3200)],
    play: ({ a }) => on('agent', ({ state }) => void a.run(state === 'done' ? PRIO.click : PRIO.hover, async () => { a.pose(state === 'think' ? 'think' : state === 'done' ? 'excited' : 'magic', 260); await a.wait(state === 'done' ? 2200 : 1500) })),
  },
  skills: {
    touch: FACES, rest: 'think', close: (s) => s.h / 2.72, home: (s) => ({ x: mid(s), y: box('[data-anchor="skills"]').y + 3 }),
    enter: async ({ a, stage }) => { const h = roles.skills.home(stage()); await rise(a, h.x, h.y) }, idle: [show('wink', 2400), show('you', 2200)],
    // He follows a demonstration: a nod at each step, delight when it works, a doubtful look when it does not.
    play: ({ a }) => on('demo', ({ mood }) => { a.boop(mood === 'busy' ? .45 : .8); if (mood !== 'busy') void a.run(PRIO.click, async () => { a.pose(mood === 'ok' ? 'excited' : 'think', 220); await a.wait(1900) }) }),
  },
  projects: {
    touch: [async ({ a }) => { await a.leap(a.x, a.y, .12, 'celebrate') }, async ({ a }) => { await a.leap(a.x, a.y, .2) }],
    rest: 'hero', tall: (s) => s.h * .92, close: (s) => s.h / 2.95, home: (s) => ({ x: s.x + s.w * (desktop() ? .62 : .5), y: box('[data-projectcard]').y + 3 }),
    idle: [async ({ a }) => { await a.leap(a.x, a.y, .07, 'celebrate') }],
    enter: async ({ a, stage }) => { const s = stage(), h = roles.projects.home(s); a.clip(null); a.pose('run', 0); a.at(s.x - a.full * .3, h.y); a.show(); await a.go(h.x, 'run'); await a.leap(h.x + a.full * .12, h.y, .12, 'celebrate'); a.pose('hero', 200); await a.wait(200) },
    play: ({ a, stage }) => {
      const back = async () => { const h = roles.projects.home(stage()); await duck(a, a.y); a.pose('hero', 0); await rise(a, h.x + a.full * .12, h.y); a.clip(null) }
      return all(
        // He goes to the card that was opened, points it out and comes back.
        on('project', ({ el, open }) => { if (open && (desktop() || el === document.querySelector('[data-projectcard]'))) void a.run(PRIO.click, async () => { const c = boxOf(el); await duck(a, a.y); a.pose('you', 0); await rise(a, c.x + c.w * (c.w > 800 ? .78 : .5), c.y + 3); await a.wait(2100); a.pose('wink', 260); await a.wait(1500); await back() }) }),
        // While somebody studies the code skyline, he leans in and studies it too.
        on('inspect', () => { if (desktop()) void a.run(PRIO.hover, async () => { const { x, y } = a; await duck(a, y); a.pose('think', 0); await rise(a, x, y); await a.wait(3600); await back() }, 'inspect', 14) }),
      )
    },
  },
  websites: {
    // His hand holds the edge of the list; on phones he looks up from behind the picture's lower edge.
    touch: [async ({ a, stage }) => { const h = roles.websites.home(stage()); await a.move(h.x - a.width * .8, h.y, 300, 'drop'); await a.wait(700); await a.move(h.x, h.y, 700, 'pop') }, async ({ a }) => { await a.wait(600) }],
    rest: 'peek', close: (s) => Math.min(150, s.h / 3.1), home: (s) => { const b = box('[data-anchor="sites"]'), wide = innerWidth >= 768; return { x: wide ? b.x + b.w + roles.websites.close!(s) * .74 : mid(s), y: floor(s) } },
    enter: async ({ a, stage }) => { const s = stage(), h = roles.websites.home(s), wide = innerWidth >= 768; a.clip(h.y); a.at(wide ? h.x - a.width * .9 : h.x, wide ? h.y : h.y + a.height); a.show(); await a.move(h.x, h.y, 820, 'pop') },
    play: ({ a, stage }) => on('hoverCard', (e) => { if (e && e.el.closest('#websites')) void a.run(PRIO.hover, async () => { const h = roles.websites.home(stage()); await a.move(h.x - a.width * .10, h.y, 260); await a.move(h.x, h.y, 520, 'pop') }, 'lean', 1.2) }),
  },
  // Busy at his laptop: a click makes the screen flare up, and he carries on.
  experience: { touch: [async ({ a }) => { a.spark(); await a.wait(900) }], rest: 'code', close: (s) => Math.min(170, (s.h * .9) / 5.05), home: (s) => ({ x: mid(s), y: floor(s) }) },
  education: {
    // He walks up to the temple as the visitor scrolls, at his own pace, and celebrates when he gets there. He never walks back.
    rest: 'hero', tall: (s) => s.h * .56, home: (s) => ({ x: s.x + s.w * (motionOn() ? walked : PATH[1]), y: floor(s) - s.h * .045 }),
    touch: [async ({ a }) => { await a.cheer() }, async ({ a }) => { await a.leap(a.x, a.y, .2) }],
    enter: async ({ a, stage }) => { const h = roles.education.home(stage()); a.pose('hero', 0); a.at(h.x, h.y); a.show() },
    scroll: ({ a, stage }, p) => {
      const s = stage(), to = PATH[0] + (PATH[1] - PATH[0]) * Math.max(0, Math.min(1, (p - .2) / .3)), step = to - walked; if (step < .07 && !(to === PATH[1] && step > 0)) return
      void a.run(PRIO.enter, async () => { const end = to === PATH[1]; await a.go(s.x + s.w * to); walked = to; a.pose('hero', 240); await a.wait(250); if (end) { await a.cheer() } })
    },
  },
  contact: {
    touch: [async ({ a }) => { await a.greet() }, ...FACES], rest: 'hello', close: (s) => Math.min(130, s.h / 2.65), home: (s) => ({ x: mid(s), y: box('[data-anchor="card"]').y + 3 }), idle: [async ({ a }) => { await a.greet() }, show('you', 2600), show('wink', 2200)],
    enter: async ({ a, stage }) => { const h = roles.contact.home(stage()); await rise(a, h.x, h.y); await a.greet() },
    play: ({ a }) => all(on('goto', ({ id }) => { if (id === 'contact') void a.run(PRIO.enter, async () => { await a.greet() }) }), on('reach', () => void a.run(PRIO.hover, async () => { a.pose('wink', 240); await a.wait(1500) }, 'reach', 3))),
  },
}
export const greeted = () => emit('helloReady')
