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
}
export const PRIO = { idle: 1, enter: 2, hover: 3, click: 5, hello: 9 }
const all = (...f: (() => void)[]) => () => f.forEach((x) => x())
const mid = (s: StageBox) => s.x + s.w / 2, floor = (s: StageBox) => s.y + s.h
const desktop = () => innerWidth >= 1024
const show = (p: Pose, ms: number) => async ({ a }: Ctx) => { a.pose(p, 260); await a.wait(ms) }
const box = (q: string) => boxOf(document.querySelector(q)!)
/** Slides up from behind the edge he stands at. */
const rise = async (a: Actor, x: number, y: number) => { a.clip(y); a.at(x, y + a.height + 12); a.show(); await a.move(x, y, 720, 'pop') }
const duck = (a: Actor, y: number) => { a.clip(y); return a.move(a.x, y + a.height + 12, 340, 'drop') }

export const nameBox = () => {
  const el = document.querySelector('[data-anchor="name"]')!, b = boxOf(el), fs = parseFloat(getComputedStyle(el).fontSize), wide = innerWidth >= 1024
  return { x: b.x + b.w * (wide ? .30 : .66), hide: b.y + fs * .70, top: b.y + fs * .12 }
}
/** Largest face that fits between the header and the name. */
export const peekSize = () => { const n = nameBox(); return Math.max(44, Math.min(150, (n.hide - 78) / 2.62)) }
const pathSpot = (s: StageBox) => ({ x: desktop() ? s.x + s.w * .655 : mid(s), y: floor(s) })

export const roles: Record<string, Role> = {
  hero: {
    // He greets from behind the name. If nobody clicks for a while he takes a stroll along the mountain path and comes back.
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
    rest: 'relax', tall: (s) => s.h * .60, home: (s) => ({ x: s.x + s.w * .60, y: floor(s) - s.h * .055 }),
    play: ({ a }) => on('poke', ({ id }) => { if (id === 'about') void a.run(PRIO.click, async () => { await a.cheer(); await a.wait(700) }) }),
  },
  agents: {
    rest: 'magic', close: (s) => s.h / 2.72, home: (s) => ({ x: mid(s) - s.w * .06, y: box('[data-anchor="flow"]').y + 3 }),
    enter: async ({ a, stage }) => { const h = roles.agents.home(stage()); await rise(a, h.x, h.y) }, idle: [show('wink', 2600)],
    play: ({ a }) => on('agent', ({ state }) => void a.run(state === 'done' ? PRIO.click : PRIO.hover, async () => { a.pose(state === 'think' ? 'think' : state === 'done' ? 'excited' : 'magic', 260); await a.wait(state === 'done' ? 2200 : 1500) })),
  },
  skills: {
    rest: 'think', close: (s) => s.h / 2.72, home: (s) => ({ x: mid(s), y: box('[data-anchor="skills"]').y + 3 }),
    enter: async ({ a, stage }) => { const h = roles.skills.home(stage()); await rise(a, h.x, h.y) }, idle: [show('wink', 2400)],
    play: ({ a }) => on('peek', () => void a.run(PRIO.click, async () => { a.pose('you', 240); await a.wait(1900) })),
  },
  projects: {
    rest: 'hero', tall: (s) => s.h * .92, close: (s) => s.h / 2.95, home: (s) => ({ x: s.x + s.w * (desktop() ? .62 : .5), y: box('[data-projectcard]').y + 3 }),
    enter: async ({ a, stage }) => { const s = stage(), h = roles.projects.home(s); a.clip(null); a.pose('run', 0); a.at(s.x - a.full * .3, h.y); a.show(); await a.go(h.x, 'run'); await a.leap(h.x + a.full * .12, h.y, .12, 'celebrate'); a.pose('hero', 200); await a.wait(200) },
    play: ({ a, stage }) => on('project', ({ el, open }) => {
      if (!open || !desktop()) return
      void a.run(PRIO.click, async () => {
        const c = boxOf(el), x = c.x + c.w / 2, h = roles.projects.home(stage()), y = h.y
        await duck(a, y); a.pose('you', 0); await rise(a, x, y); await a.wait(2100); a.pose('wink', 260); await a.wait(1500); await duck(a, y); a.pose('hero', 0); await rise(a, h.x + a.full * .12, y); a.clip(null)
      })
    }),
  },
  websites: {
    // His hand holds the edge of the list; on phones he looks up from behind the picture's lower edge.
    rest: 'peek', close: (s) => Math.min(150, s.h / 3.1), home: (s) => { const b = box('[data-anchor="sites"]'), wide = innerWidth >= 768; return { x: wide ? b.x + b.w + roles.websites.close!(s) * .74 : mid(s), y: floor(s) } },
    enter: async ({ a, stage }) => { const s = stage(), h = roles.websites.home(s), wide = innerWidth >= 768; a.clip(h.y); a.at(wide ? h.x - a.width * .9 : h.x, wide ? h.y : h.y + a.height); a.show(); await a.move(h.x, h.y, 820, 'pop') },
    play: ({ a, stage }) => on('hoverCard', (e) => { if (e && e.el.closest('#websites')) void a.run(PRIO.hover, async () => { const h = roles.websites.home(stage()); await a.move(h.x - a.width * .10, h.y, 260); await a.move(h.x, h.y, 520, 'pop') }, 'lean', 1.2) }),
  },
  experience: { rest: 'code', close: (s) => Math.min(170, (s.h * .9) / 5.05), home: (s) => ({ x: mid(s), y: floor(s) }) },
  education: {
    rest: 'hero', tall: (s) => s.h * .56, home: (s) => ({ x: s.x + s.w * .42, y: floor(s) - s.h * .045 }), idle: [async ({ a }) => { await a.cheer() }],
    enter: async ({ a, stage }) => { const s = stage(), h = roles.education.home(s); a.pose('walk', 0); a.at(s.x - a.full * .3, h.y); a.show(); await a.go(h.x); a.pose('hero', 240); await a.wait(500) },
  },
  contact: {
    rest: 'hello', close: (s) => Math.min(130, s.h / 2.65), home: (s) => ({ x: mid(s), y: box('[data-anchor="card"]').y + 3 }), idle: [async ({ a }) => { await a.greet() }, show('you', 2600), show('wink', 2200)],
    enter: async ({ a, stage }) => { const h = roles.contact.home(stage()); await rise(a, h.x, h.y); await a.greet() },
    play: ({ a }) => all(on('goto', ({ id }) => { if (id === 'contact') void a.run(PRIO.enter, async () => { await a.greet() }) }), on('reach', () => void a.run(PRIO.hover, async () => { a.pose('wink', 240); await a.wait(1500) }, 'reach', 3))),
  },
}
export const greeted = () => emit('helloReady')
