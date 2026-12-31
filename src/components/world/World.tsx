import { useEffect, useRef, useState } from 'react'
import { useMotion } from '../../hooks/useMotion'
import { asset } from '../../lib/asset'
import { on } from '../../lib/bus'
import { Actor, pointer, type Pose } from './Actor'
import { boxOf, measureStages, watchLayout, type StageBox } from './layout'
import { greeted, nameBox, PRIO, roles } from './roles'
import { load } from './Puppet'

type Stages = Record<string, StageBox>
/** Poses each section needs, fetched just before it comes into view. */
const NEEDS: Record<string, Pose[]> = { hero: ['hello', 'walk', 'hero'], about: ['relax', 'hero', 'celebrate'], agents: ['magic', 'think', 'excited', 'wink'], skills: ['think', 'you', 'wink'], projects: ['run', 'hero', 'celebrate', 'you', 'wink'], websites: ['peek'], experience: ['code'], education: ['walk', 'hero', 'celebrate'], contact: ['hello', 'you', 'wink'] }
const SCENES: Record<string, string> = { about: 'meadow', websites: 'temple', education: 'temple-wide' }

function Performer({ id, stages, motion }: { id: string; stages: Stages; motion: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  const live = useRef(stages); live.current = stages
  const actor = useRef<Actor>(null)
  const role = roles[id]
  const size = (a: Actor) => { const s = live.current[id]; a.full = role.tall?.(s) ?? 200; a.close = role.close?.(s) ?? 60 }

  useEffect(() => {
    const a = new Actor(id); actor.current = a; host.current!.append(a.slot)
    const stage = () => live.current[id], c = { a, stage }, offs: (() => void)[] = []
    let inside = false, entered = false, turn = 0, bored: ReturnType<typeof setTimeout>
    const home = () => { const h = role.home(stage()); a.clip(role.close && role.rest !== 'code' ? h.y : null); a.at(h.x, h.y); a.pose(role.rest, 0); a.show() }
    size(a); a.soft = id === 'hero'; a.rest = role.rest; a.frozen = !motion
    const far = new IntersectionObserver((es) => { const e = es[es.length - 1]; a.near = e.isIntersecting; if (e.isIntersecting) { NEEDS[id].forEach(load); if (!motion) home(); else if (a.visible) a.show() } }, { rootMargin: '35% 0px' })
    const el = document.querySelector(`[data-stage="${id}"]`)!; far.observe(el); offs.push(() => far.disconnect())
    if (motion) {
      if (role.play) offs.push(role.play(c))
      const later = () => { clearTimeout(bored); if (role.idle) bored = setTimeout(() => { if (inside && !a.busy) void a.run(PRIO.idle, () => role.idle![turn++ % role.idle!.length](c)); later() }, id === 'hero' ? 14000 : 7000 + Math.random() * 6000) }
      const arrive = () => { inside = true; later(); if (entered) return; entered = true; const p = load(role.rest); void Promise.race([p.decode().catch(() => {}), new Promise((ok) => setTimeout(ok, 2500))]).then(() => { if (actor.current !== a || a.busy) return; if (role.enter) { a.pose(role.rest, 0); void a.run(PRIO.enter, () => role.enter!(c)) } else home() }) }
      if (id === 'hero') {
        inside = true; later(); a.pose('hello', 0)
        void load('hello').decode().catch(() => {}).then(() => { if (actor.current === a) void a.run(PRIO.hello, async () => {
          const n = nameBox(); a.clip(n.hide); a.at(n.x, n.hide + a.height + 12); a.show(); await a.wait(350)
          await a.move(n.x, n.hide + a.height * .60, 520); await a.wait(650); greeted(); await a.move(n.x, n.hide, 640, 'pop'); await a.greet()
        }).then(greeted) })
        const eye = new IntersectionObserver((es) => { const e = es[es.length - 1]; inside = e.isIntersecting }, { threshold: .3 }); eye.observe(el); offs.push(() => eye.disconnect())
      } else { const eye = new IntersectionObserver((es) => { const e = es[es.length - 1]; if (e.isIntersecting && !inside) arrive(); else inside = e.isIntersecting }, { threshold: .35 }); eye.observe(el); offs.push(() => eye.disconnect()) }
    }
    return () => { clearTimeout(bored); offs.forEach((f) => f()); actor.current = null; a.destroy() }
  }, [id, motion, role])

  // Keep him on his spot when the page reflows. If he is busy, he returns home when he is done.
  useEffect(() => {
    const a = actor.current; if (!a) return
    size(a); if (a.busy || !a.visible) return
    if (id === 'hero' && a.rest !== 'hello') return
    const h = role.home(stages[id]); if (role.close && role.rest !== 'code' && a.rest === role.rest && role.rest !== 'hero') a.clip(h.y); a.at(h.x, h.y); if (a.frozen) a.show()
  }, [stages])
  return <div ref={host} className="layer" />
}

/** A spare copy that pops up from behind the project card a phone visitor opens. */
function Peeker({ motion }: { motion: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!motion) return
    const a = new Actor('peeker'), looks: Pose[] = ['wink', 'excited', 'you']; let turn = 0; host.current!.append(a.slot)
    const off = on('project', ({ el, open }) => { if (open && innerWidth < 1024) void a.run(PRIO.click, async () => {
      const b = boxOf(el), x = b.x + b.w * .72; a.close = 40; a.near = true; a.rest = looks[turn++ % looks.length]; await load(a.rest).decode().catch(() => {}); a.pose(a.rest, 0); a.clip(b.y + 3); a.at(x, b.y + a.height + 10); a.show()
      await a.move(x, b.y + 3, 620, 'pop'); await a.wait(2000); await a.move(x, b.y + a.height + 10, 320, 'drop'); a.hide()
    }) })
    return () => { off(); a.destroy() }
  }, [motion])
  return <div ref={host} className="layer" />
}

export function World() {
  const [stages, setStages] = useState<Stages | null>(null)
  const motion = useMotion()
  useEffect(() => {
    let raf = 0, stop = () => {}
    const measure = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => setStages((old) => { const now = measureStages(); return old && JSON.stringify(old) === JSON.stringify(now) ? old : now })) }
    void document.fonts.ready.then(() => { measure(); stop = watchLayout(measure) })
    const move = (e: PointerEvent) => { if (e.pointerType === 'mouse') { pointer.x = e.clientX; pointer.y = e.clientY; pointer.on = true } }, leave = () => { pointer.on = false }
    addEventListener('pointermove', move, { passive: true }); document.documentElement.addEventListener('pointerleave', leave)
    return () => { stop(); cancelAnimationFrame(raf); removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave) }
  }, [])
  return (
    <div id="world" aria-hidden="true" data-motion={motion ? 'on' : 'off'} data-ready={stages ? '' : undefined}>
      {stages && Object.entries(stages).map(([id, b]) => (
        <div key={id} className="layer">
          {SCENES[id] && <div className="frame" style={{ left: b.x, top: b.y, width: b.w, height: b.h }}><img src={asset(`landscape/${SCENES[id]}.webp`)} alt="" loading="lazy" decoding="async" /></div>}
          {roles[id] && <Performer id={id} stages={stages} motion={motion} />}
        </div>
      ))}
      {stages && <Peeker motion={motion} />}
    </div>
  )
}
