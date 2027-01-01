import './style.css'
import { advance, Canvas, useLoader, useThree, type ThreeEvent } from '@react-three/fiber'
import { Suspense, useEffect, useMemo } from 'react'
import { createRoot } from 'react-dom/client'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { MOVES, type MoveName } from '../src/world3d/Actor'
import { Proof } from './Proof'

const $ = (id: string) => document.getElementById(id)!, TINT = ['#f6d7a8', '#e8823a', '#f4b477', '#e3cfae']
let proof: Proof | null = null, cap = 0, rate = 1, real = 0
function Scene() {
  const gltf = useLoader(GLTFLoader, './builder.glb'), three = useThree(), p = useMemo(() => new Proof(gltf), [gltf])
  useEffect(() => {
    proof = p; const o = new OrbitControls(three.camera, three.gl.domElement); o.enablePan = false; o.minDistance = 3; o.maxDistance = 12; o.maxPolarAngle = 1.55; o.target.copy(p.target); o.update(); p.controls = o
    Object.assign(window, { proof: p, three: three.get }); document.body.dataset.ready = ''; return () => o.dispose()
  }, [p])
  // The browser's pointer position becomes a ray from the camera, tested against this solid capsule.
  const click = (e: ThreeEvent<MouseEvent>) => { if (e.delta > 6) return; e.stopPropagation(); p.greet(); $('clicks').textContent = `Clicked ${p.clicks} time${p.clicks === 1 ? '' : 's'}, ${e.distance.toFixed(1)} m from the camera` }
  return <><primitive object={p.scene} /><primitive object={p.hitbox} onClick={click} onPointerOver={() => { document.body.style.cursor = 'pointer' }} onPointerOut={() => { document.body.style.cursor = '' }} /></>
}
createRoot($('stage')).render(<Canvas shadows="percentage" flat frameloop="never" dpr={[1, 2]} camera={{ fov: 26, near: .1, far: 60, position: innerWidth < innerHeight ? [.35, 1.3, 6.9] : [1.0, 1.35, 6.2] }}><Suspense><Scene /></Suspense></Canvas>)

// ---- the panel
let shown = ''
function panel() {
  const p = proof!, a = p.actor, m = a.run?.move
  if (shown !== (m?.clip ?? a.clip)) { shown = m?.clip ?? a.clip; $('clip').textContent = shown; $('from').textContent = m?.from ?? ''; $('bar').querySelectorAll('span').forEach((s) => s.remove()); m?.phases.forEach(([n, s], i) => { const e = document.createElement('span'); e.title = n; e.style.cssText = `width:${((m.phases[i + 1]?.[1] ?? m.length) - s) / m.length * 100}%;background:${TINT[i]}`; $('bar').append(e) }) }
  $('mark').style.left = m ? `${a.frame / m.length * 100}%` : '0'; $('phase').textContent = a.phase || 'ready'; $('frame').textContent = `frame ${Math.round(a.frame)} / ${a.length}`
  $('hips').textContent = `${Math.round(a.yaw('hips'))}°`; $('chest').textContent = `${Math.round(a.yaw('upperChest'))}°`
}
// ---- the clock: pictures may be rare, but each one catches up with real time
let last = 0, drawn = 0, n = 0, since = 0, started: { at: number; name: string } | null = null
function tick(t: number) {
  requestAnimationFrame(tick); if (!proof || document.hidden || (window as { film?: boolean }).film) { last = t; return }
  if (cap && t - drawn < 1000 / cap - 4) return
  const dt = Math.min((t - last) / 1000, .5); last = t; drawn = t; proof.advance(dt * rate); advance(t); panel()
  n++; if (t - since > 500) { real = n / (t - since) * 1000; n = 0; since = t; $('fps').textContent = `${real.toFixed(0)} frames/s` }
  const run = proof.actor.run; if (run && started?.name !== run.move.clip) started = { at: t, name: run.move.clip }; if (!run && started) { const s = MOVES[started.name as MoveName]; $('took').textContent = `${((t - started.at) / 1000).toFixed(2)} s (clip ${(s.length / 30 / rate).toFixed(2)} s)`; started = null }
}
requestAnimationFrame(tick)
const press = (sel: string, on: Element) => document.querySelectorAll(sel).forEach((b) => b.setAttribute('aria-pressed', String(b === on)))
document.querySelectorAll<HTMLButtonElement>('[data-move]').forEach((b) => { b.onclick = () => { press('[data-move]', b); proof?.choose(b.dataset.move as MoveName | 'all') }; b.setAttribute('aria-pressed', String(b.dataset.move === 'all')) })
document.querySelectorAll<HTMLButtonElement>('[data-fps]').forEach((b) => { b.onclick = () => { cap = +b.dataset.fps!; press('[data-fps]', b) }; b.setAttribute('aria-pressed', String(b.dataset.fps === '0')) })
const toggle = (id: string, f: (on: boolean) => void) => { const b = $(id); b.setAttribute('aria-pressed', 'false'); b.onclick = () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on)); f(on) } }
toggle('slow', (on) => { rate = on ? .25 : 1 }); toggle('box', (on) => { if (proof) proof.boxShown(on) })
Object.assign(window, { rate: (n: number) => { rate = n }, panel, draw: () => advance(performance.now()) })
