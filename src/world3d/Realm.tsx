import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { PerspectiveCamera, WebGLRenderer } from 'three'
import { emit, on } from '../lib/bus'
import { Arcade } from './games/Arcade'
import { sound } from '../lib/sound'
import type { Files } from './kit'
import { World } from './World'

const DPR = [1.5, 1.2, 1, .75]
/** Where to begin, judged by the name of the graphics card. Built-in and phone chips start one or two steps down, so that nobody has to watch the picture being simplified. */
function startAt(gl: WebGLRenderer, small: boolean) { const ask = /[?&]q=([0-3])/.exec(location.search); if (ask) return +ask[1]; let name = ''; try { const c = gl.getContext(), e = c.getExtension('WEBGL_debug_renderer_info'); name = String(c.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : c.RENDERER)) } catch { /* the browser keeps it private */ } if (/swiftshader|llvmpipe|basic render|software/i.test(name)) return 2; if (/intel(?!.*\barc\b)|mali|adreno|powervr|radeon\(tm\) graphics|vega \d/i.test(name)) return Math.max(1, +small * 2); return small ? 1 : 0 }
type Props = { host: HTMLElement; files: Files; small: boolean; still: boolean; seen: boolean }
const PAGE = 'a, button, input, select, textarea, label, header, [role=group], .slab, .card, .quick, dialog'

function Living({ host, files, small, still }: Props) {
  const { camera, gl, scene, size, setDpr, invalidate } = useThree(), cam = camera as PerspectiveCamera, first = useMemo(() => startAt(gl, small), []), level = useRef(first), slow = useRef({ sum: 0, n: 0 }), frames = useRef(0), beat = useRef(0), weak = useRef(0), full = useMemo(() => /[?&]world=full/.test(location.search), [])
  const world = useMemo(() => { const t = performance.now(), w = new World(files, cam, first); w.renderer = gl; w.stage = scene; host.dataset.built = String(Math.round(performance.now() - t)); return w }, [files]), games = useMemo(() => new Arcade(world), [world])
  // Materials are prepared in the background before the first picture. Until then the painted poster stands there and the page stays quick.
  const [up, setUp] = useState(false)
  useEffect(() => { let gone = false; scene.fog = world.sky.fog; world.dir.size(size.width, size.height); world.update(.02); world.cold = false; const go = () => { if (!gone) setUp(true) }; gl.compileAsync(world.scene, cam, scene).then(go, go); return () => { gone = true } }, [world])
  useEffect(() => { if (up) invalidate() }, [up])
  const grade = (l: number) => { level.current = l; world.quality(l); setDpr(Math.min(devicePixelRatio, DPR[l])); host.dataset.quality = String(l) }
  useEffect(() => { scene.fog = world.sky.fog; world.dir.size(size.width, size.height); world.px = size.height * gl.getPixelRatio(); world.dir.mark(); invalidate() }, [size, world])
  useEffect(() => { world.dir.still = still; if (!still) return; let raf = 0; const draw = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { world.update(.05); host.dataset.place = world.here; invalidate() }) }; draw(); const t = setTimeout(draw, 300); addEventListener('scroll', draw, { passive: true }); return () => { clearTimeout(t); cancelAnimationFrame(raf); removeEventListener('scroll', draw) } }, [still, world])
  useEffect(() => { const away = () => { if (document.hidden) { games.pause(true); sound.rest() } }; document.addEventListener('visibilitychange', away); return () => document.removeEventListener('visibilitychange', away) }, [games])
  useEffect(() => {
    grade(level.current); Object.assign(window, { realm: world, games }); const root = document.documentElement, tip = document.getElementById('tip')
    const at = (e: { clientX: number; clientY: number }) => [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2] as const, free = (t: EventTarget | null) => !(t as Element | null)?.closest?.(PAGE) && !games.now
    const move = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; const [x, y] = at(e), ok = free(e.target); Object.assign(world.pointer, { x, y, on: ok }); const h = ok && !still ? world.pick(x, y, innerWidth, innerHeight) : null; root.toggleAttribute('data-hot', !!h); if (tip) { tip.dataset.on = String(!!h?.hint); if (h?.hint) { tip.textContent = h.hint; tip.style.transform = `translate(${e.clientX + 16}px, ${e.clientY + 18}px)` } } }
    const tap = (e: MouseEvent) => { if (!free(e.target) || still || getSelection()?.toString()) return; const [x, y] = at(e), h = world.pick(x, y, innerWidth, innerHeight); if (h) { h.f(); return } const g = world.ground(x, y); if (g) { world.push(g.x, g.z, 1, 1); world.fauna.startle(g.x, g.z, 4) } }
    // Chrome drops its own smooth scrolling by keys when pictures come slowly. Then the page is moved at once instead.
    const keys = (e: KeyboardEvent) => { if (beat.current < .07 || games.now || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || (e.target as Element).closest?.('input, textarea, select, button, a, summary, [tabindex], [role="dialog"]') && !/^(Page|Home|End)/.test(e.key)) return; const H = innerHeight * .87, by = { ArrowDown: 60, ArrowUp: -60, PageDown: H, PageUp: -H, ' ': e.shiftKey ? -H : H, Home: -1e6, End: 1e6 }[e.key]; if (by) { e.preventDefault(); scrollBy({ top: by, behavior: 'instant' }) } }
    const leave = () => { world.pointer.on = false }; addEventListener('pointermove', move, { passive: true }); addEventListener('click', tap); addEventListener('keydown', keys); root.addEventListener('pointerleave', leave)
    const off = [on('play', ({ id }) => games.open(id)), on('begin', () => games.play()), on('again', () => games.again()), on('level', ({ level }) => games.grade(level)), on('pause', () => games.pause()), on('hint', () => games.now?.hint()), on('leave', () => games.close()), on('open', ({ skip }) => { if (skip) world.dir.skip(); else world.dir.open() })]; const fit = new ResizeObserver(() => world.dir.mark()); fit.observe(document.getElementById('page')!)
    return () => { removeEventListener('pointermove', move); removeEventListener('click', tap); removeEventListener('keydown', keys); root.removeEventListener('pointerleave', leave); off.forEach((f) => f()); fit.disconnect(); games.close() }
  }, [world, still])
  useEffect(() => () => world.dispose(), [world])
  useFrame((_, d) => {
    if (!up) return
    beat.current += (Math.min(d, .5) - beat.current) * .3
    if (still) { if (++frames.current > 1) host.dataset.ready = ''; else invalidate(); return }
    games.update(Math.min(d, .25)); world.update(d); host.dataset.place = world.here; const s = world.spots.get(world.here); host.dataset.show = s?.show ?? ''; host.dataset.done = s?.done.join(' ') ?? ''
    if (++frames.current === 3) { host.dataset.ready = ''; emit('realm'); if (scrollY < 40 && !games.now) world.dir.open() }
    // About a second of slow pictures steps the finish down one level. It never steps back up, so it cannot flicker.
    // A machine that cannot manage six pictures a second even then goes back to the painted page, which is light and keeps moving.
    const q = slow.current; if (frames.current > 12 && d < 2) { q.sum += d; q.n++ }
    if (q.n >= 40 || (q.n >= 8 && q.sum / q.n > .09)) { const avg = q.sum / q.n; q.sum = q.n = 0; if (avg > (small ? 1 / 30 : 1 / 48) && level.current < 3) grade(level.current + 1); else if (level.current === 3 && avg > 1 / 6 && !full && ++weak.current > 2) host.dispatchEvent(new Event('lost')) }
  })
  return up && <primitive object={world.scene} dispose={null} />
}

export function Realm(p: Props) {
  return (
    <Canvas aria-hidden="true" shadows="percentage" flat onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', () => p.host.dispatchEvent(new Event('lost')))} frameloop={p.still ? 'demand' : p.seen ? 'always' : 'never'} camera={{ fov: 30, near: .4, far: 700, position: [0, 3, 30] }} gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }} style={{ pointerEvents: 'none' }} tabIndex={-1}>
      <Living {...p} />
    </Canvas>
  )
}
