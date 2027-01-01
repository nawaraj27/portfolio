// One place by itself: dev/walk.html?place=about&t=6&frame=... Used to look at a scene while building it.
import * as THREE from 'three'
import { fetchFiles } from '../src/world3d/kit'
import { World } from '../src/world3d/World'
import type { PlaceId } from '../src/world3d/map'
const q = new URLSearchParams(location.search), id = (q.get('place') ?? 'top') as PlaceId; document.getElementById('s')!.dataset.place = id
await document.fonts.ready; const f = await fetchFiles(), r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; document.body.append(r.domElement)
const cam = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, .3, 700), s = new THREE.Scene(), w = new World(f, cam, Number(q.get('level') ?? 0)); s.add(w.scene); s.fog = w.sky.fog; w.dir.size(innerWidth, innerHeight); w.px = innerHeight; w.renderer = r; Object.assign(window, { w, THREE, r, s, cam })
w.update(.02); const sp = w.spot(id); if (q.has('run')) await (new Function('sp', 'w', `return (async()=>{${q.get('run')}})()`))(sp, w)
const until = Number(q.get('t') ?? 3); for (let t = 0; t < until; t += 1 / 30) w.update(1 / 30); const t0 = performance.now(); r.render(s, cam); r.getContext().finish(); console.log(id, 'calls', r.info.render.calls, 'tris', r.info.render.triangles, 'ms', Math.round(performance.now() - t0)); document.title = 'done'
