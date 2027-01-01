import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { asset } from '../lib/asset'
import { on } from '../lib/bus'
import { Valley, type Show } from './Valley'

const DPR = [1.75, 1.35, 1, .8]
type Props = { host: HTMLElement; small: boolean; still: boolean; seen: boolean }

function Living({ host, small, still, rest }: Props & { rest: () => void }) {
  const gltf = useLoader(GLTFLoader, asset('world/builder.glb')), camera = useThree((s) => s.camera) as THREE.PerspectiveCamera, setDpr = useThree((s) => s.setDpr), invalidate = useThree((s) => s.invalidate), get = useThree((s) => s.get)
  const valley = useMemo(() => new Valley(gltf, camera, small), [gltf, camera, small]), level = useRef(-1), slow = useRef({ sum: 0, n: 0 }), hits = useRef<HTMLElement[]>([]), asked = useRef(false), weak = useRef(0), first = useRef(0)
  const grade = (l: number) => { level.current = l; valley.quality(l); setDpr(Math.min(devicePixelRatio, DPR[l])); host.dataset.quality = String(l) }
  useEffect(() => {
    grade(small ? 1 : 0); host.dataset.ready = ''; if (import.meta.env.DEV) Object.assign(window, { valley, three: get })
    hits.current = valley.people.map((_, i) => { const b = document.createElement('div'); b.className = 'valley-hit'; b.onclick = () => valley.poke(i); host.append(b); return b })
    const look = (e: PointerEvent) => { const r = host.getBoundingClientRect(); if (e.pointerType !== 'mouse' || e.clientY < r.top - 120 || e.clientY > r.bottom + 120) { valley.forget(); return } valley.notice((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2) }
    const ask = (e: Event) => { asked.current = true; valley.request((e as CustomEvent<Show>).detail) }; addEventListener('pointermove', look, { passive: true }); host.addEventListener('valley:show', ask)
    const off = on('hoverCard', (e) => { if (!e) return; const r = e.el.getBoundingClientRect(); void valley.point((r.left + r.width / 2) / innerWidth * 2 - 1) })
    return () => { off(); removeEventListener('pointermove', look); host.removeEventListener('valley:show', ask); hits.current.forEach((b) => b.remove()) }
  }, [valley])
  useEffect(() => { if (still) { valley.update(.016); invalidate() } }, [still, valley])
  useFrame((_, d) => {
    if (still) return
    valley.update(Math.min(d, .05)); host.dataset.show = valley.show ?? ''; host.dataset.done = [...new Set(valley.done)].join(' ')
    valley.spots().forEach((s, i) => { const b = hits.current[i]; if (!b) return; const H = host.clientHeight, h = s.h * H; b.style.transform = `translate3d(${(s.x * host.clientWidth - h * .22).toFixed(1)}px, ${(s.y * H).toFixed(1)}px, 0)`; b.style.width = `${(h * .44).toFixed(0)}px`; b.style.height = `${h.toFixed(0)}px` })
    // Frames that take too long, for about a second, step the detail down. It never steps back up, so it cannot flicker.
    // A machine that cannot manage six frames a second at the lowest detail gets a still picture instead.
    const q = slow.current; if (++first.current > 3 && d < 3) { q.sum += d; q.n++ }
    if (q.n >= 50 || (q.n >= 8 && q.sum / q.n > .07)) { const avg = q.sum / q.n; q.sum = q.n = 0; if (avg > (small ? 1 / 29 : 1 / 42) && level.current < 3) grade(level.current + 1); else if (level.current === 3 && avg > 1 / 6 && !asked.current && ++weak.current > 2) { host.dataset.resting = ''; rest() } }
  })
  return <primitive object={valley.scene} />
}

export function Stage(p: Props) {
  const [resting, setResting] = useState(false), rest = () => setResting(true)
  return (
    <Canvas aria-hidden="true" shadows="percentage" flat onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', () => { p.host.dataset.lost = ''; p.host.remove() })} frameloop={p.still || resting ? 'demand' : p.seen ? 'always' : 'never'} dpr={[1, 1.75]} camera={{ fov: 24, near: .5, far: 90, position: [0, 2.35, 12.2] }} gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }} style={{ pointerEvents: 'none' }} tabIndex={-1}>
      <Suspense><Living {...p} still={p.still || resting} rest={rest} /></Suspense>
    </Canvas>
  )
}
