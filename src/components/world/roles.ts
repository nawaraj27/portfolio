import { on } from '../../lib/bus'
import type { Actor, Pose } from './Actor'
import { boxOf, type StageBox } from './layout'

/** What each copy of the character does in its section. Positions are page pixels; he stands on (x, y) with y at his feet. */
export type Ctx = { a: Actor; stage: () => StageBox }
export type Role = {
  rest: Pose
  home: (s: StageBox) => { x: number; y: number }
  /** Standing height in stage units, and the size of close-up poses. */
  tall?: number
  close?: (s: StageBox) => number
  play?: (c: Ctx) => () => void
  enter?: (c: Ctx) => Promise<void>
  idle?: ((c: Ctx) => Promise<void>)[]
}
export const PRIO = { idle: 1, enter: 2, hover: 3, click: 5, hello: 9 }
const all = (...f: (() => void)[]) => () => f.forEach((x) => x())
const mid = (s: StageBox) => s.x + s.w / 2, floor = (s: StageBox) => s.y + s.h
const desktop = () => innerWidth >= 1024
const show = (p: Pose, ms: number) => async ({ a }: Ctx) => { a.pose(p); await a.wait(ms) }

export const nameBox = () => { const el = document.querySelector('[data-anchor="name"]')!, b = boxOf(el), fs = parseFloat(getComputedStyle(el).fontSize); return { x: b.x + b.w * (innerWidth < 640 ? .76 : .42), top: b.y + fs * .115, hide: b.y + fs * .715 } }
/** Largest size at which he fits between the header and the name. */
export const peekSize = () => Math.min(1.2, Math.max(.42, (nameBox().hide - 84) / 262))
/** Top edge of the cards that he stands on or behind. */
const cardTop = (sel: string) => boxOf(document.querySelector(sel)!).y
const siteList = () => boxOf(document.querySelector('[data-anchor="sites"]')!)

export const roles: Record<string, Role> = {
  hero: {
    rest: 'hero', tall: 3.15, close: peekSize, home: (s) => ({ x: desktop() ? mid(s) + Math.max(s.w * .265, 350) : mid(s) + s.w * .12, y: floor(s) + 6 }),
    idle: [show('celebrate', 1300)],
    play: ({ a, stage }) => all(
      on('hello', () => void a.run(PRIO.hello, async () => {
        const n = nameBox(), s = stage(), h = roles.hero.home(s)
        a.pose('excited'); await a.wait(1100); await a.move(a.x, n.top + a.size.h + 30, 380, 'ease-in')
        a.clip(null); a.rest = 'hero'; a.at(s.x - a.full * .4, h.y); await a.go(h.x - a.full * .8, 'run'); await a.leap(h.x, h.y); a.pose('celebrate'); await a.wait(1000)
      })),
      on('goto', ({ id }) => { if (id !== 'top' && a.rest === 'hero') void a.run(PRIO.click, async () => { a.pose('celebrate'); await a.wait(1200) }) }),
    ),
  },
  about: {
    rest: 'relax', tall: 3, home: (s) => ({ x: mid(s) + .1 * s.scale, y: floor(s) - .33 * s.scale }),
    play: ({ a, stage }) => on('poke', ({ id }) => {
      if (id === 'about') void a.run(PRIO.click, async () => { const h = roles.about.home(stage()); await a.leap(h.x, h.y); a.pose('celebrate'); await a.wait(1400); await a.leap(h.x, h.y, .15) })
    }),
  },
  skills: {
    // He stands behind the first row of skill cards, which hides the lower edge of the picture.
    rest: 'magic', close: (s) => (s.h - 6) / 275, home: (s) => ({ x: mid(s), y: cardTop('[data-skillcard]') + 6 }),
    enter: async ({ a, stage }) => { const h = roles.skills.home(stage()); a.at(h.x, h.y + a.size.h); await a.move(h.x, h.y, 650, 'cubic-bezier(.2,1.3,.4,1)') },
    idle: [show('think', 2400), show('wink', 1800)],
    play: ({ a }) => all(
      on('skill', (e) => { if (e) void a.run(PRIO.hover, async () => { if (a.el.dataset.pose !== 'think') a.pose('think'); await a.wait(1600) }) }),
    ),
  },
  projects: {
    // He stands on top of the cards.
    rest: 'hero', tall: 3.1, close: (s) => s.h / 285, home: (s) => ({ x: s.x + s.w * (desktop() ? .62 : .5), y: cardTop('[data-projectcard]') + 5 }),
    enter: async ({ a, stage }) => { const s = stage(), h = roles.projects.home(s); a.at(s.x - a.full * .5, h.y); await a.go(h.x, 'run'); a.pose('celebrate'); await a.wait(1300) },
    idle: [show('celebrate', 1300)],
    play: ({ a, stage }) => on('project', ({ el, open }) => {
      if (!open || !desktop()) return
      void a.run(PRIO.click, async () => {
        // Ducks behind the cards, comes up over the one that was opened, then goes home the same way.
        const s = stage(), c = boxOf(el), x = c.x + c.w / 2, h = roles.projects.home(s), y = h.y
        a.clip(y); await a.move(a.x, y + a.size.h + 20, 320, 'ease-in'); a.pose('you', false); a.clip(y); a.at(x, y + a.size.h + 20); await a.move(x, y, 480, 'cubic-bezier(.2,1.3,.4,1)')
        await a.wait(1900); a.pose('excited'); await a.wait(1500); await a.move(x, y + a.size.h + 20, 320, 'ease-in'); a.pose('hero', false); a.at(h.x, y + a.size.h + 20); await a.move(h.x, y, 420); a.clip(null)
      })
    }),
  },
  websites: {
    // On wide screens his hand holds the edge of the list; on phones he looks up from behind the flower bed.
    rest: 'peek', close: (s) => (innerWidth >= 768 ? Math.min(1.35, (s.w * .62) / 145) : s.h * .86 / 235),
    home: (s) => { const k = roles.websites.close!(s); if (innerWidth >= 768) { const b = siteList(); return { x: b.x + b.w + (145 * k) / 2 - 7 * k, y: floor(s) + 4 } } return { x: mid(s), y: floor(s) + 4 } },
    enter: async ({ a, stage }) => { const h = roles.websites.home(stage()); a.at(h.x - (innerWidth >= 768 ? a.size.w : 0), h.y + (innerWidth >= 768 ? 0 : a.size.h)); await a.move(h.x, h.y, 700, 'cubic-bezier(.2,1.2,.4,1)') },
    play: ({ a, stage }) => on('hoverCard', (e) => { if (e && !e.el.hasAttribute('data-projectcard')) void a.run(PRIO.hover, async () => { const h = roles.websites.home(stage()); await a.move(h.x - a.size.w * .16, h.y, 220); await a.move(h.x, h.y, 420, 'cubic-bezier(.2,1.4,.4,1)') }) }),
  },
  experience: { rest: 'code', close: (s) => Math.min(1.15, (s.h * .86) / 312), home: (s) => ({ x: mid(s), y: floor(s) + 4 }) },
  education: {
    rest: 'hero', tall: 3.3, home: (s) => ({ x: mid(s), y: floor(s) + 6 }), idle: [show('celebrate', 1500)],
    enter: async ({ a, stage }) => { const s = stage(), h = roles.education.home(s); a.at(h.x - s.scale * 1.7, h.y); await a.go(h.x - s.scale * .7); await a.leap(h.x, h.y); a.pose('celebrate'); await a.wait(1100) },
  },
  contact: {
    // Stands behind the low wall.
    rest: 'you', close: (s) => Math.min(1.1, (s.h * .80) / 274), home: (s) => ({ x: mid(s), y: floor(s) - .22 * s.scale }), idle: [show('hello', 2600), show('wink', 2000), show('excited', 1800)],
    enter: async ({ a, stage }) => { const h = roles.contact.home(stage()); a.clip(h.y); a.at(h.x, h.y + a.size.h); a.pose('hello', false); await a.move(h.x, h.y, 700, 'cubic-bezier(.2,1.3,.4,1)'); a.clip(null); await a.wait(2200) },
    play: ({ a }) => on('goto', ({ id }) => { if (id === 'contact') void a.run(PRIO.click, async () => { a.pose('hello'); await a.wait(2600) }) }),
  },
}
