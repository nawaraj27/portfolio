import { useEffect, useRef, useState } from 'react'
import { useMotion } from '../../hooks/useMotion'
import { emit, on } from '../../lib/bus'
import { Actor, src, type Pose } from './Actor'
import { boxOf, measureStages, watchLayout, type StageBox } from './layout'
import { nameBox, PRIO, roles } from './roles'
import { sets } from './Sets'

type Stages = Record<string, StageBox>
const POSES: Pose[] = ['think', 'hello', 'hero', 'excited', 'run', 'jump', 'celebrate', 'relax', 'magic', 'wink', 'you', 'peek', 'code', 'walk']

/** Puts one copy of him in a section and lets him react to the page. */
function Performer({ id, stages, motion }: { id: string; stages: Stages; motion: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  const live = useRef(stages); live.current = stages
  const [actor] = useState(() => new Actor(id))
  const role = roles[id]
  const size = () => { const s = live.current[id]; actor.full = s.scale * (role.tall ?? 3); actor.close = role.close?.(s) ?? 1 }

  useEffect(() => {
    host.current!.append(actor.slot)
    const stage = () => live.current[id], c = { a: actor, stage }, offs: (() => void)[] = []
    let inside = false, turn = 0, bored: ReturnType<typeof setTimeout>
    const home = () => { const h = role.home(stage()); actor.pose(role.rest, false); actor.at(h.x, h.y); actor.show() }
    size(); actor.frozen = !motion; actor.rest = role.rest; actor.clip(null)
    if (!motion) { home(); return () => actor.cancel() }
    if (role.play) offs.push(role.play(c))
    const later = () => { clearTimeout(bored); if (role.idle) bored = setTimeout(() => { if (inside && !actor.busy && actor.rest === role.rest) void actor.run(PRIO.idle, () => role.idle![turn++ % role.idle!.length](c)); later() }, 6000 + Math.random() * 6000) }
    if (id === 'hero') {
      // Arrival: hide behind the name, look over it, wave, and offer a hello.
      const n = nameBox(); actor.rest = 'hello'; actor.clip(n.hide); actor.pose('think', false); actor.at(n.x, n.hide + actor.size.h); actor.show(); inside = true; later()
      void actor.run(PRIO.hello, async () => {
        await actor.wait(500); await actor.move(n.x, n.hide + actor.size.h * .48, 480); await actor.wait(900)
        await actor.move(n.x, n.hide, 420, 'cubic-bezier(.2,1.4,.4,1)'); actor.pose('hello'); emit('helloReady'); await actor.wait(400)
      }).then((ok) => { if (!ok) emit('helloReady') })
    } else {
      let first = true
      const eye = new IntersectionObserver(([e]) => {
        const was = inside; inside = e.isIntersecting
        if (!inside || was) return
        later()
        if (first || !actor.busy) { const again = !first; first = false; if (!role.enter) home(); else if (!again) { actor.pose(role.rest, false); void actor.run(PRIO.enter, async () => { const p = role.enter!(c); actor.show(); await p }) } }
      }, { threshold: .25 })
      eye.observe(document.querySelector(`[data-stage="${id}"]`)!); offs.push(() => eye.disconnect())
    }
    return () => { clearTimeout(bored); offs.forEach((f) => f()); actor.cancel() }
  }, [actor, id, motion, role])

  // Keep him on his spot when the page reflows.
  useEffect(() => {
    size(); if (actor.busy || !actor.visible) return
    if (id === 'hero' && actor.rest === 'hello') { const n = nameBox(); actor.clip(n.hide); actor.pose('hello', false); actor.at(n.x, n.hide) } else { const h = role.home(stages[id]); actor.pose(actor.rest, false); actor.at(h.x, h.y) }
  }, [stages])
  return <div ref={host} className="layer" />
}

/** A spare copy that pops up from behind whatever card the visitor clicks. */
function Peeker({ motion }: { motion: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!motion) return
    const a = new Actor('peeker'), looks: Pose[] = ['wink', 'excited', 'hello', 'think']; let turn = 0; host.current!.append(a.slot)
    const pop = (el: HTMLElement, k: number) => void a.run(PRIO.click, async () => {
      const b = boxOf(el), x = b.x + b.w * k; a.close = .62; a.rest = looks[turn++ % looks.length]; a.pose(a.rest, false); const h = a.size.h; a.clip(b.y + 30); a.at(x, b.y + h + 10); a.show()
      await a.move(x, b.y + h * .40, 420, 'cubic-bezier(.2,1.4,.4,1)'); await a.wait(1700); await a.move(x, b.y + h + 10, 320, 'ease-in'); a.hide()
    })
    const offs = [on('peek', ({ el }) => pop(el, .8)), on('project', ({ el, open }) => { if (open && innerWidth < 1024) pop(el, .72) })]
    return () => { offs.forEach((f) => f()); a.cancel(); a.slot.remove() }
  }, [motion])
  return <div ref={host} className="layer" />
}

export function World() {
  const [stages, setStages] = useState<Stages | null>(null)
  const motion = useMotion()
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let raf = 0
    const measure = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => setStages((old) => { const now = measureStages(); return old && JSON.stringify(old) === JSON.stringify(now) ? old : now })) }
    let stop = () => {}
    void document.fonts.ready.then(() => { measure(); stop = watchLayout(measure) })
    // Fetch the poses in the order they are needed, so changes are instant.
    const t = setTimeout(() => POSES.forEach((p) => { new Image().src = src(p) }), 400)
    // He leans a little towards the cursor.
    const lean = (e: PointerEvent) => { if (e.pointerType === 'mouse') root.current?.querySelectorAll<HTMLElement>('.actor').forEach((el) => { const b = el.getBoundingClientRect(); if (b.bottom > -300 && b.top < innerHeight + 300) el.style.setProperty('--lean', `${Math.max(-1, Math.min(1, (e.clientX - b.left) / 500)) * 2.2}deg`) }) }
    addEventListener('pointermove', lean, { passive: true })
    return () => { stop(); clearTimeout(t); cancelAnimationFrame(raf); removeEventListener('pointermove', lean) }
  }, [])
  return (
    <div id="world" ref={root} aria-hidden="true" data-motion={motion ? 'on' : 'off'} data-ready={stages ? '' : undefined}>
      {stages && Object.entries(stages).map(([id, b]) => {
        const half = b.w / b.scale / 2, set = sets[id], style = { left: b.x, top: b.y, width: b.w, height: b.h, '--u': `${b.scale}px` } as React.CSSProperties
        return <div key={id} className="layer">
          {set && <div className="set" style={style}>{set.back(half)}</div>}
          {roles[id] && <Performer id={id} stages={stages} motion={motion} />}
          {set?.front && <div className="set" style={style}>{set.front(half)}</div>}
        </div>
      })}
      {stages && <Peeker motion={motion} />}
    </div>
  )
}
