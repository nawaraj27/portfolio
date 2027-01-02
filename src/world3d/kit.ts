import * as THREE from 'three'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { asset } from '../lib/asset'
import { toon } from './look'

/** The two model files: the people (one body, six hair styles and a tunic, 47 moves) and the props and buildings (KayKit, CC0). */
export type Files = { people: GLTF; kit: GLTF }
export async function fetchFiles(): Promise<Files> { const l = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), [people, kit] = await Promise.all([l.loadAsync(asset('world/people.glb')), l.loadAsync(asset('world/kit.glb'))]); return { people, kit } }

const shared = new Map<string, THREE.Material>(), flat = (from: THREE.MeshStandardMaterial) => { if (!shared.has(from.name)) shared.set(from.name, toon(from, { soft: true, rim: .16 })); return shared.get(from.name)! }
const plain = (g: THREE.BufferGeometry, m: THREE.Matrix4) => { const o = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) { const a = g.getAttribute(k), f = new Float32Array(a.count * a.itemSize), n = a.itemSize; for (let i = 0; i < a.count; i++) for (let c = 0; c < n; c++) f[i * n + c] = a.getComponent(i, c); o.setAttribute(k, new THREE.BufferAttribute(f, n)) } o.setIndex(Array.from(g.index!.array)); return o.applyMatrix4(m) }
/** Cuts single pieces out of the model file, each as few draw calls as possible. */
export class Kit {
  private cache = new Map<string, { g: THREE.BufferGeometry; m: THREE.Material; apart?: { g: THREE.BufferGeometry; at: THREE.Vector3; m: THREE.Material } }>()
  constructor(private gltf: GLTF) { gltf.scene.updateMatrixWorld(true) }
  private get(name: string, loose?: string) {
    const key = name + (loose ?? ''); const c = this.cache.get(key); if (c) return c
    const root = this.gltf.scene.getObjectByName(name); if (!root) throw new Error(`No piece ${name}`); const inv = root.matrixWorld.clone().invert(), all: THREE.BufferGeometry[] = [], off: THREE.BufferGeometry[] = [], at = new THREE.Vector3(); let m: THREE.Material | null = null
    root.traverse((o) => { const e = o as THREE.Mesh; if (!e.isMesh) return; m = flat(e.material as THREE.MeshStandardMaterial); let p: THREE.Object3D | null = e, out = false; while (p && p !== root) { if (loose && p.name.includes(loose)) { out = true; at.setFromMatrixPosition(inv.clone().multiply(p.matrixWorld)) } p = p.parent } (out ? off : all).push(plain(e.geometry, inv.clone().multiply(e.matrixWorld))) })
    const r = { g: mergeGeometries(all)!, m: m!, apart: off.length ? { g: mergeGeometries(off)!.translate(-at.x, -at.y, -at.z), at, m: m! } : undefined }; this.cache.set(key, r); return r
  }
  /** One piece. `loose` names a part that should turn by itself, such as the sails of a windmill; it is the returned group's `loose`. */
  piece(name: string, scale = 1, loose?: string) { const e = this.get(name, loose), o = new THREE.Group() as THREE.Group & { loose: THREE.Object3D }, mesh = (g: THREE.BufferGeometry, m: THREE.Material) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; return x }; o.add(mesh(e.g, e.m)); if (e.apart) { o.loose = mesh(e.apart.g, e.apart.m); o.loose.position.copy(e.apart.at); o.add(o.loose) } o.scale.setScalar(scale); o.name = name; return o }
  /** One part of a piece by itself, such as a front wheel, in the place where it belongs and turning round its own middle. */
  part(of: string, name: string) { const whole = this.gltf.scene.getObjectByName(of)!, e = this.get(name), at = whole.matrixWorld.clone().invert().multiply(this.gltf.scene.getObjectByName(name)!.matrixWorld), g = e.g.clone().applyMatrix4(at); g.computeBoundingBox(); const c = g.boundingBox!.getCenter(new THREE.Vector3()), m = new THREE.Mesh(g.translate(-c.x, -c.y, -c.z), e.m); m.castShadow = m.receiveShadow = true; m.position.copy(c); return m }
  /** Many copies of a piece in one draw call. */
  many(name: string, at: THREE.Matrix4[]) { const e = this.get(name), m = new THREE.InstancedMesh(e.g, e.m, at.length); at.forEach((x, i) => m.setMatrixAt(i, x)); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); return m }
}
