import { useEffect, useRef, useState } from 'react'
import { useMotion } from '../../hooks/useMotion'
import { asset } from '../../lib/asset'
import { on } from '../../lib/bus'
import { useWorld } from '../../lib/world'
import { Actor, nearby, pointer, type Pose } from './Actor'
import { boxOf, measureStages, watchLayout, type StageBox } from './layout'
import { greeted, nameBox, PRIO, roles } from './roles'
import { load } from './Puppet'

type Stages = Record<string, StageBox>
/** Poses each section needs, fetched just before it comes into view. */
const NEEDS: Record<string, Pose[]> = { hero: ['hello', 'walk', 'hero', 'wink', 'excited'], about: ['relax', 'hero', 'celebrate'], agents: ['magic', 'think', 'excited', 'wink', 'you'], skills: ['think', 'you', 'wink', 'excited'], projects: ['run', 'hero', 'celebrate', 'jump', 'you', 'wink', 'think'], websites: ['peek'], experience: ['code'], education: ['walk', 'hero', 'celebrate', 'jump'], contact: ['hello', 'you', 'wink', 'excited'] }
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
    let taps = 0; a.onTap = () => { const t = role.touch ?? []; a.boop(); if (t.length) void a.run(PRIO.touch, () => t[taps++ % t.length](c)) }
    if (role.scroll) a.follow = () => { const s = stage(); if (entered || id === 'hero') role.scroll!(c, (scrollY + innerHeight - s.y) / (innerHeight + s.h)) }
    const far = new IntersectionObserver((es) => { const e = es[es.length - 1]; a.near = e.isIntersecting; if (e.isIntersecting) { NEEDS[id].forEach(load); if (!motion) home(); else if (a.visible) a.show() } }, { rootMargin: '35% 0px' })
    const el = document.querySelector(`[data-stage="${id}"]`)!; far.observe(el); offs.push(() => far.disconnect())
    if (motion) {
      if (role.play) offs.push(role.play(c))
      const later = () => { clearTimeout(bored); if (role.idle) bored = setTimeout(() => { if (inside && !a.busy) void a.run(PRIO.idle, () => role.idle![turn++ % role.idle!.length](c)); later() }, id === 'hero' ? 14000 : 9000 + Math.random() * 8000) }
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

/** A spare copy that pops up from behind the smaller project cards on phones. The first card already has him standing on it. */
function Peeker({ motion }: { motion: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!motion) return
    const a = new Actor('peeker'), looks: Pose[] = ['wink', 'excited', 'you']; let turn = 0; host.current!.append(a.slot)
    const off = on('project', ({ el, open }) => { if (open && innerWidth < 1024 && el !== document.querySelector('[data-projectcard]')) void a.run(PRIO.click, async () => {
      const b = boxOf(el), x = b.x + b.w * .72; a.close = 40; a.near = true; a.rest = looks[turn++ % looks.length]; await load(a.rest).decode().catch(() => {}); a.pose(a.rest, 0); a.clip(b.y + 3); a.at(x, b.y + a.height + 10); a.show()
      await a.move(x, b.y + 3, 620, 'pop'); await a.wait(2000); await a.move(x, b.y + a.height + 10, 320, 'drop'); a.hide()
    }) })
    return () => { off(); a.destroy() }
  }, [motion])
  return <div ref={host} className="layer" />
}

export function World() {
  const [stages, setStages] = useState<Stages | null>(null)
  const motion = useMotion(), world = useWorld()
  useEffect(() => { document.documentElement.dataset.motion = motion ? 'on' : 'off' }, [motion])
  useEffect(() => {
    let raf = 0, stop = () => {}
    const measure = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => setStages((old) => { const now = measureStages(); return old && JSON.stringify(old) === JSON.stringify(now) ? old : now })) }
    void document.fonts.ready.then(() => { measure(); stop = watchLayout(measure) })
    // He notices the cursor: a smile when it comes close, a small start when it reaches him. Real links and buttons always come first.
    const control = (t: EventTarget | null) => !!(t as Element | null)?.closest?.('a, button, input, label, header, [role=group]')
    let over: Actor | undefined
    const find = (e: MouseEvent, reach = 0) => nearby().find((a) => a.touches(e.clientX + scrollX, e.clientY + scrollY, reach))
    const notice = (now?: Actor) => { if (now === over) return; over = now; document.documentElement.toggleAttribute('data-on-him', !!now); now?.boop(.35) }
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      pointer.x = e.clientX; pointer.y = e.clientY; pointer.on = true; pointer.moved = performance.now()
      const on = control(e.target) ? undefined : find(e), near = on ?? find(e, 90); nearby().forEach((a) => a.smileFor(a === on ? 1 : a === near ? .55 : 0)); notice(on)
    }
    const leave = () => { pointer.on = false; nearby().forEach((a) => a.smileFor(0)); notice() }
    const tap = (e: MouseEvent) => { if (!control(e.target) && !getSelection()?.toString()) find(e)?.onTap?.() }
    addEventListener('click', tap)
    addEventListener('pointermove', move, { passive: true }); document.documentElement.addEventListener('pointerleave', leave)
    return () => { stop(); cancelAnimationFrame(raf); removeEventListener('pointermove', move); removeEventListener('click', tap); document.documentElement.removeEventListener('pointerleave', leave) }
  }, [])
  return (
    <div id="world" aria-hidden="true" data-motion={motion ? 'on' : 'off'} data-ready={stages ? '' : undefined}>
      {stages && Object.entries(stages).filter(([id]) => !world || id === 'hero').map(([id, b]) => (
        <div key={id} className="layer">
          {SCENES[id] && <div className="frame" style={{ left: b.x, top: b.y, width: b.w, height: b.h }}><img src={asset(`landscape/${SCENES[id]}.webp`)} alt="" loading="lazy" decoding="async" /></div>}
          {roles[id] && <Performer id={id} stages={stages} motion={motion} />}
        </div>
      ))}
      {stages && !world && <Peeker motion={motion} />}
    </div>
  )
}
