import * as C from 'cannon-es'
import * as THREE from 'three'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { Actor, MOVES, STEP, type MoveName } from '../src/world3d/Actor'
import { paint } from '../src/world3d/look'
import { Physics } from '../src/world3d/physics'
import { ball } from '../src/world3d/props'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rand = (a: number, b: number) => a + Math.random() * (b - a)
const mesh = (g: THREE.BufferGeometry, c: string, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(g, paint(c)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m }
const R = .13
/** One character on plain ground: throws at a board, chops a trunk, takes a throw-in. */
export class Proof {
  scene = new THREE.Group(); actor: Actor; physics = new Physics(); target = V(innerWidth < innerHeight ? .18 : .72, .95, 0); controls?: OrbitControls; clicks = 0
  hitbox: THREE.Mesh; log: string[] = []
  private left = 0; private t = 0; private queue: MoveName[] = []; private chosen: MoveName | 'all' = 'all'; private next = .8; private turn = 0
  private ball: THREE.Object3D | null = null; private held: 'hand' | 'both' | null = null; private axe = new THREE.Group(); private tree = new THREE.Group(); private board = new THREE.Group(); private notch: THREE.Mesh; private shake = 0; private knock = 0; private face = 1.0
  private treeBody: C.Body; private boardBody: C.Body
  constructor(gltf: GLTF) {
    const s = this.scene; this.actor = new Actor(gltf); s.add(this.actor.root); this.actor.root.rotation.y = this.face
    s.add(new THREE.HemisphereLight('#FFF8EE', '#C9A48C', 1.5)); const sun = new THREE.DirectionalLight('#FFF0DC', 2.3); sun.position.set(-2.6, 5, 4); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -4, right: 6, top: 4, bottom: -3, far: 16 }); sun.shadow.normalBias = .02; s.add(sun)
    const ground = new THREE.Mesh(new THREE.CircleGeometry(30, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#EADBBF' })); ground.receiveShadow = true; s.add(ground)
    // the board he throws at
    this.board.add(mesh(new THREE.BoxGeometry(.08, 1.25, 1.1), '#D9A566', 0, 1.05), mesh(new THREE.CylinderGeometry(.34, .34, .02, 32).rotateZ(Math.PI / 2), '#FBF3E2', -.05, 1.15), mesh(new THREE.CylinderGeometry(.17, .17, .03, 32).rotateZ(Math.PI / 2), '#D9662C', -.055, 1.15), mesh(new THREE.CylinderGeometry(.34, .34, .02, 32).rotateZ(Math.PI / 2), '#FBF3E2', .05, 1.15), mesh(new THREE.CylinderGeometry(.17, .17, .03, 32).rotateZ(Math.PI / 2), '#D9662C', .055, 1.15), mesh(new THREE.BoxGeometry(.08, .5, .08), '#8A5A36', 0, .25, .42), mesh(new THREE.BoxGeometry(.08, .5, .08), '#8A5A36', 0, .25, -.42)); s.add(this.board)
    // the trunk he chops
    this.tree.add(mesh(new THREE.CylinderGeometry(.17, .21, 2.6, 16), '#7B4F33', 0, 1.3)); this.notch = mesh(new THREE.ConeGeometry(.10, .2, 4).rotateZ(Math.PI / 2).scale(1, .7, 1.5), '#E8C48D'); this.tree.add(this.notch); this.notch.visible = false; s.add(this.tree)
    const f = this.forward(), d = f.clone().multiplyScalar(2.75); this.board.position.copy(d); this.board.rotation.y = this.face - Math.PI / 2
    this.boardBody = this.physics.wall(new C.Box(new C.Vec3(.04, .62, .55)), [d.x, 1.05, d.z], [0, this.face - Math.PI / 2, 0]); this.treeBody = this.physics.wall(new C.Cylinder(.2, .2, 2.6, 12), [0, -9, 0])
    // the axe: long enough for two hands
    const head = mesh(new THREE.CylinderGeometry(.11, .11, .04, 20, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), '#D5CDBF', 0, .60, 0); this.axe.add(mesh(new THREE.CylinderGeometry(.018, .022, .98, 8), '#9A6A40', 0, .17), mesh(new THREE.BoxGeometry(.06, .10, .11), '#5A5048', 0, .60, 0), head); head.position.z = .05
    const a = V(-Math.sin(.576), 0, Math.cos(.576)), c = V(-Math.cos(.576), 0, -Math.sin(.576)); this.axe.position.set(-.072, -.036, 0); this.axe.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(a.clone().cross(c), a, c)); // the handle crosses the palm at a slant
    this.axe.visible = false; this.actor.bones.handR.add(this.axe)
    this.hitbox = new THREE.Mesh(new THREE.CapsuleGeometry(.36, 1.05, 6, 16), new THREE.MeshBasicMaterial({ color: '#C0561A', wireframe: true, transparent: true, opacity: 0, depthWrite: false })); this.hitbox.name = 'click box'
    this.advance(0)
  }
  private forward() { return V(Math.sin(this.face), 0, Math.cos(this.face)) }
  boxShown(on: boolean) { (this.hitbox.material as THREE.MeshBasicMaterial).opacity = on ? .55 : 0 }
  choose(m: MoveName | 'all') { this.chosen = m; this.queue = []; this.next = this.actor.run ? this.next : this.t + .15 }
  greet() { this.clicks++; if (this.actor.run) { this.later = true; return } this.later = false; this.actor.joy = 1; this.next = this.t + this.actor.play('cheer') + .35; this.greeting = this.next - .35 }
  private greeting = 0; private later = false

  /** Any amount of time, in pieces of a sixtieth of a second: the story keeps its speed on a slow screen. */
  advance(dt: number) { this.left += dt; while (this.left >= STEP - 1e-9) { this.left -= STEP; this.step() } }
  private step() {
    this.t += STEP; if (this.greeting && this.t > this.greeting) { this.greeting = 0; this.actor.joy = 0; this.actor.play('idle', true, .25) }
    if (!this.actor.run && !this.greeting && this.t > this.next) this.begin(this.chosen === 'all' ? (['Throw', 'Chop', 'ThrowIn'] as const)[this.turn++ % 3] : this.chosen)
    this.actor.step(STEP); this.carry(); this.physics.step()
    this.shake *= .9; this.tree.rotation.z = Math.sin(this.t * 60) * this.shake; this.knock *= .93; this.board.rotation.z = -this.knock * Math.cos(this.t * 26)
    const h = this.actor.at('hips'); this.hitbox.position.set(h.x, .88, h.z)
  }
  private begin(name: MoveName) {
    const a = this.actor; this.tree.visible = this.axe.visible = name === 'Chop'; this.board.visible = name !== 'Chop'; a.joy = 0; this.log.push(name)
    this.treeBody.position.y = name === 'Chop' ? 1.3 : -9; this.boardBody.position.y = name === 'Chop' ? -9 : 1.05
    if (name === 'Chop') { this.physics.clear(this.loose); const f = this.forward(); this.tree.position.copy(f.clone().multiplyScalar(this.reach.z).addScaledVector(V(f.z, 0, -f.x), this.reach.x)); this.treeBody.position.x = this.tree.position.x; this.treeBody.position.z = this.tree.position.z; a.fistTo = { L: 1, R: 1 }; this.held = null }
    else { this.physics.clear(this.loose); this.ball?.removeFromParent(); this.ball = ball(); this.ball.scale.setScalar(R / .13); this.scene.add(this.ball); this.held = name === 'Throw' ? 'hand' : 'both'; a.fistTo = { L: name === 'Throw' ? 0 : .35, R: .45 } }
    a.act(name, () => (name === 'Chop' ? this.bite() : this.release(name)), () => this.end()) }
  private end() {
    const a = this.actor; a.play('idle', true, .22); a.fistTo = { L: 0, R: 0 }; this.axe.visible = false; this.next = this.t + .45; if (this.later) { this.clicks--; this.greet() }
  }
  /** Where the trunk stands, from the character: x to his left, z ahead. */
  reach = { x: .39, z: 1.17 }
  private carry() { const b = this.ball; if (!b || !this.held) return; if (this.held === 'both') this.actor.between(b.position); else b.position.copy(this.actor.bones.handR.localToWorld(V(-.085, -.03 - R, 0))) }
  private release(name: MoveName) {
    this.carry(); this.freed = this.t; this.struck = null; const b = this.ball!; this.loose = [b]; const from = b.position.clone(), to = this.board.position.clone().addScaledVector(this.forward(), -.12).setY(name === 'Throw' ? 1.15 : 1.05), t = name === 'Throw' ? .42 : .58
    const v = to.sub(from).divideScalar(t); v.y += .5 * 9.8 * t; this.held = null; this.actor.fistTo = { L: 0, R: 0 }; const side = V(this.forward().z, 0, -this.forward().x)
    const body = this.physics.add(b, new C.Sphere(R), .43, v, side.multiplyScalar(name === 'Throw' ? 14 : -9), 6, .02); body.addEventListener('collide', (e: { body: C.Body }) => { if (e.body === this.boardBody) { this.knock = .07; this.struck ??= this.t } }); this.ball = null
  }
  private bite() {
    const at = this.axe.localToWorld(V(0, .60, .13)); this.bitten = at.clone(); this.shake = .018; this.notch.visible = true; const l = this.tree.worldToLocal(at.clone()); const out = V(l.x, 0, l.z).normalize(); this.notch.position.set(out.x * .15, l.y, out.z * .15); this.notch.rotation.y = Math.atan2(-out.z, out.x) + Math.PI
    for (let i = 0; i < 14; i++) { const m = mesh(new THREE.BoxGeometry(rand(.03, .07), .014, rand(.02, .045)), ['#E8C48D', '#D2A265', '#8A5A36'][i % 3]); m.position.copy(at).add(V(rand(-.03, .03), rand(-.03, .05), rand(-.03, .03))); this.scene.add(m); const back = this.actor.root.position.clone().sub(at).setY(0).normalize(); this.physics.add(m, new C.Box(new C.Vec3(.025, .012, .018)), .02, back.multiplyScalar(rand(.5, 2.1)).add(V(rand(-1.2, 1.2), rand(1.4, 3.4), rand(-1.2, 1.2))), V(rand(-12, 12), rand(-12, 12), rand(-12, 12)), rand(1.6, 2.6)) }
  }
  bitten = V(); loose: THREE.Object3D[] = []; freed = 0; struck: number | null = null
  info() { return { t: this.t, clip: this.actor.clip, frame: this.actor.frame, log: this.log, moves: Object.keys(MOVES) } }
}
