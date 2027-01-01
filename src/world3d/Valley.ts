import * as THREE from 'three'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { Person } from './Person'
import { axe, ball, Bits, bobber, fish, lantern, log, rod, rune } from './props'
import { buildScenery, POND } from './scenery'

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), rand = (a: number, b: number) => a + Math.random() * (b - a)
const out = (t: number) => 1 - (1 - t) ** 3, back = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2
export type Show = 'chop' | 'fish' | 'football' | 'magic' | 'lantern'
const WOOD = ['#E0B780', '#C9935A', '#8A5A36'], DUST = ['#E6D2A6', '#D9BE8C', '#F1E3C4'], WATER = ['#DCEBE4', '#A9CBC6', '#FFFFFF'], LIGHT = ['#FFD58A', '#FFF1CF', '#F4B477']

/** The valley and its director. Only one big event plays at a time; everybody else keeps to small things. */
export class Valley {
  scene = new THREE.Group(); camera: THREE.PerspectiveCamera; people: Person[]; show: Show | null = null; shown: Show[] = []
  private a: Person; private b: Person; private c: Person | null
  private world = buildScenery(); private bits = new Bits(); private axe = axe(); private rod = rod(); private log = log(); private fish = fish(); private ball = ball(); private bob = bobber(); private rune = rune(); private lamp = lantern(); private line: THREE.Line; private stones: THREE.Mesh[] = []
  private t = 0; private waits: { at: number; go: () => void }[] = []; private tweens: { t: number; d: number; f: (k: number) => void; done: () => void }[] = []; private next = 1.2; private last: Record<string, number> = {}; private smalls = 0
  private focus = V(0, 0, 0); private camX = 0; private wide = true; private ballV: THREE.Vector3 | null = null; private lineOn = false; private key: THREE.DirectionalLight; private wish: Show | null = null; private pointer: THREE.Vector3 | null = null; private quiet = 0

  constructor(gltf: GLTF, camera: THREE.PerspectiveCamera, small: boolean) {
    this.camera = camera; const s = this.scene; s.add(this.world.root, this.bits.mesh)
    s.add(new THREE.HemisphereLight('#FFF8EE', '#B99A78', 1.45)); const sun = this.key = new THREE.DirectionalLight('#FFF0DC', 2.35); sun.position.set(-5, 8, 6.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 6, bottom: -5, near: 1, far: 26 }); sun.shadow.normalBias = .025; sun.shadow.radius = 3; s.add(sun, sun.target)
    const cool = new THREE.DirectionalLight('#DCE6EE', .35); cool.position.set(6, 3, 4); s.add(cool)
    this.a = new Person('Builder', gltf, 1); this.a.place(-1.4, .9, .25)
    this.b = new Person('Friend', gltf, .97, { tops: '#E3A95C', trim: '#B98A62', hair: '#C9A27E' }); this.b.place(2.0, .7, -.35)
    this.c = small ? null : new Person('Apprentice', gltf, .84, { tops: '#A9826A', hair: '#8C7468', bottoms: '#E7CDA8' }); this.c?.place(.3, -1.5, .1)
    this.people = [this.a, this.b, ...(this.c ? [this.c] : [])]; this.people.forEach((p) => s.add(p.root))
    for (const o of [this.axe, this.log, this.fish, this.ball, this.bob, this.lamp]) { o.visible = false; s.add(o) } s.add(this.rune); this.ball.visible = true; this.ball.position.set(-.2, .13, 1.2)
    this.line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 12 }, () => V(0, 0, 0))), new THREE.LineBasicMaterial({ color: '#5A4636' })); this.line.visible = false; this.line.frustumCulled = false; s.add(this.line)
    const stone = new THREE.MeshToonMaterial({ color: '#B9A88E', emissive: '#D99A43', emissiveIntensity: 0 }); for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.1 + (i % 3) * .035, 0), stone), a = i / 6 * 6.283; m.position.set(.3 + Math.cos(a) * 1.25, .06, -.3 + Math.sin(a) * .95); m.castShadow = true; this.stones.push(m); s.add(m) }
  }

  // ---- time: everything waits on the valley's own clock, so pausing it pauses the story too
  private wait(s: number) { return new Promise<void>((go) => this.waits.push({ at: this.t + s, go })) }
  private tween(d: number, f: (k: number) => void) { return new Promise<void>((done) => this.tweens.push({ t: 0, d, f, done })) }
  private async until(p: Person, beat: number) { while (p.beat < beat) await this.wait(0) }
  private reach = (p: Person, clip: string, beat: number, o = {}) => { p.play(clip, { loop: false, ...o }); return this.until(p, beat) }

  // ---- the five events
  private async chop() {
    const { a } = this, T = this.world.chop, foot = T.group.position, side = foot.x + .78
    this.focus.set(foot.x + .9, 0, 0); this.axe.visible = true; a.hold(this.axe); this.grip(this.axe)
    await a.go(side, foot.z + .55, 'run'); await a.go(side, foot.z - .42, 'run'); a.faceTo(foot.x, foot.z + .05); await this.wait(.28)
    for (let i = 0; i < 4; i++) {
      a.play('chop', { speed: 1.35, fade: i ? .05 : .12, from: 0 }); await this.until(a, .42); this.bits.burst(V(foot.x + .16, .62, foot.z + .12), 13, WOOD, { speed: 1.7, up: 2.4, size: .035, dir: V(.9, 0, .4) })
      void this.tween(.34, (k) => { T.top.rotation.z = Math.sin(k * 15) * .035 * (1 + i * .5) * (1 - k) }); await this.until(a, .93)
    }
    a.play('idle'); a.feel('browUp', 1); a.look = V(foot.x, 2, foot.z); await this.tween(1.05, (k) => { T.top.rotation.z = 1.50 * k ** 3.1 })
    this.bits.burst(V(foot.x - 1.9, .1, foot.z + .1), 46, DUST, { speed: 2.3, up: .8, size: .075, life: 1.1, g: -.3, grow: 1.6, spread: 1.6 }); this.shake = .07
    await this.tween(.32, (k) => { T.top.rotation.z = 1.50 - Math.sin(k * Math.PI) * .07 }); a.feel('joy', 1); a.feel('browUp', 0); a.look = null; await this.wait(.1 + a.play('cheer', { loop: false, speed: 1.3 }) * .8)
    await this.tween(.4, (k) => T.top.scale.setScalar(Math.max(.001, 1 - k))); this.bits.burst(V(foot.x - 1.2, .3, foot.z), 18, DUST, { speed: 1.2, up: .7, size: .06, g: -.2, grow: 1, spread: 1.2 }); T.top.visible = false
    this.axe.visible = false; a.release(); this.log.visible = true; this.scene.add(this.log); this.log.position.set(foot.x - .55, .09, foot.z + .5); this.log.rotation.set(Math.PI / 2, 0, 1.1)
    await a.go(foot.x - .25, foot.z + .78, 'walk'); a.faceTo(foot.x - .6, foot.z + .5); await this.reach(a, 'pickup', .5, { speed: 1.5 }); a.bones.chest.add(this.log); this.log.position.set(-.16, .20, .02); this.log.rotation.set(1.35, 0, .2); await this.until(a, .95)
    a.feel('joy', 0); await a.go(.2, 1.15, 'run'); this.log.visible = false; this.scene.add(this.log)
    T.top.rotation.z = 0; T.top.visible = true; void this.tween(1.3, (k) => T.top.scale.setScalar(Math.max(.001, back(k))))
  }
  private async fishing() {
    const { b: p } = this, stand = POND.x - POND.rx - .42, spot = V(POND.x - .05, -.04, POND.z + .15); this.focus.set(POND.x - 1.1, 0, 0)
    await p.go(stand, POND.z + .25, 'walk'); p.faceTo(POND.x, POND.z + .2); const R = this.rod; R.group.visible = true; p.hold(R.group); this.grip(R.group, true); await this.wait(.3)
    for (let round = 0; round < 2; round++) {
      p.play('cast', { loop: false, speed: 1.25 }); await this.until(p, .5); const tip = R.tip.getWorldPosition(V(0, 0, 0)); this.bob.visible = this.line.visible = this.lineOn = true
      await this.tween(.55, (k) => this.bob.position.lerpVectors(tip, spot, k).setY(THREE.MathUtils.lerp(tip.y, spot.y, k) + Math.sin(k * Math.PI) * .7)); this.bits.burst(spot, 9, WATER, { speed: .8, up: 1.6, size: .025 }); p.play('fish', { fade: .25 }); p.look = this.bob.position
      await this.wait(rand(1.3, 2.3)); p.feel('browUp', 1); p.play('bite', { speed: 1.2 }); for (let i = 0; i < 4; i++) { this.bits.burst(spot, 5, WATER, { speed: .7, up: 1.1, size: .022 }); await this.tween(.2, (k) => { this.bob.position.y = spot.y - Math.sin(k * Math.PI) * .09 }) }
      p.play('reel', { speed: 1.6 }); await this.tween(.9, (k) => { this.bob.position.set(spot.x - k * .5 + Math.sin(k * 30) * .05, spot.y - .03, spot.z + Math.sin(k * 22) * .07); if (Math.random() < .12) this.bits.burst(this.bob.position, 3, WATER, { speed: .9, up: 1.3, size: .024 }) })
      p.play('catch', { loop: false, speed: 1.5 }); const from = this.bob.position.clone(), to = V(stand + .30, .95, POND.z + .42); this.bob.visible = this.line.visible = this.lineOn = false; this.fish.visible = true; this.bits.burst(from, 26, WATER, { speed: 1.5, up: 3.3, size: .035, life: 1 })
      await this.tween(.8, (k) => { this.fish.position.lerpVectors(from, to, k).setY(THREE.MathUtils.lerp(from.y, to.y, k) + Math.sin(k * Math.PI) * 1.25); this.fish.rotation.set(0, .3, 2.4 - k * 5 + Math.sin(k * 40) * .25) }); p.feel('joy', 1); p.feel('browUp', 0); p.look = this.fish.position
      const e = this.tween(1.1, (k) => { this.fish.rotation.z = -1.5 + Math.sin(k * 44) * .28; this.fish.position.y = to.y + Math.abs(Math.sin(k * 9)) * .07 }); await e; const drop = this.fish.position.clone(), pool = V(POND.x - .8, -.1, POND.z + .2)
      // He only ever borrows the fish.
      await this.tween(.62, (k) => { this.fish.position.lerpVectors(drop, pool, k).setY(THREE.MathUtils.lerp(drop.y, pool.y, k) + Math.sin(k * Math.PI) * .6); this.fish.rotation.z = -.5 - k * 1.2 }); this.fish.visible = false; this.bits.burst(pool, 14, WATER, { speed: 1.1, up: 2.2, size: .03 }); p.feel('joy', 0); await this.wait(.3)
    }
    R.group.visible = false; p.release(); p.look = null; p.feel('joy', 1); await this.wait(p.play('cheer', { loop: false, speed: 1.25 }) * .9); p.feel('joy', 0); await p.go(2.0, .7, 'walk'); p.face(-.35)
  }
  private async football() {
    const { a, b, c } = this, g = -9.5; this.focus.set(.4, 0, 0); await Promise.all([a.go(-2.5, 1.15, 'run'), b.go(2.3, 1.0, 'walk')]); a.faceTo(3, 1.1); b.face(.55)
    this.ball.position.set(-1.72, .13, 1.15); a.feel('joy', 1); void (async () => { b.look = null; b.play('idle2') })(); await this.wait(.35); await a.go(-2.14, 1.13, 'run'); a.faceTo(3, 1.13)
    await this.reach(a, 'kick', .40, { speed: 1.25, fade: .07 }); const t = .78, from = this.ball.position.clone(), to = V(b.x - .12, 1.42 * b.size, b.z + .05), v = to.clone().sub(from).divideScalar(t); v.y = (to.y - from.y - .5 * g * t * t) / t; this.bits.burst(from, 10, DUST, { speed: 1, up: .8, size: .07, g: -.2, grow: 1 })
    await this.tween(t, (k) => { const s = k * t; this.ball.position.set(from.x + v.x * s, from.y + v.y * s + .5 * g * s * s, from.z + v.z * s); this.ball.rotation.z = -s * 13 })
    // Bonk.
    this.bits.burst(to, 12, LIGHT, { speed: 2.2, up: 1.4, size: .05, life: .45, g: 0 }); this.shake = .06; this.ballV = V(-2.0, 3.0, .7); b.turn(-1.35); b.feel('browUp', 1); a.feel('joy', 0); a.feel('browUp', 1); a.play('idle'); if (c) { c.look = b.at('head', V(0, 0, 0)).clone(); c.faceTo(b.x, b.z); c.feel('browUp', 1) }
    await this.reach(b, 'hit', .34, { speed: 1.25, fade: .05 }); b.play('fallA', { loop: false, speed: 1.15, fade: .08 }); await this.until(b, .78); this.bits.burst(V(b.x + .3, .08, b.z), 22, DUST, { speed: 1.5, up: .6, size: .065, g: -.2, grow: 1.4, spread: .7 }); await this.until(b, .97)
    await this.stars(b, 1.3); b.play('getup', { loop: false, speed: 1.7, fade: .22 }); await this.until(b, .95); b.feel('browUp', 0); b.faceTo(a.x, a.z); b.look = a.at('head', V(0, 0, 0)).clone(); b.play('idle'); await this.wait(.4)
    // An angry fist, then an apology.
    b.play('interact', { loop: false, speed: 1.5 }); await this.wait(.75); b.play('hammer', { speed: 1.9 }); await this.wait(1.25); b.play('idle'); a.feel('browUp', 0); a.faceTo(b.x, b.z); a.play('wave', { loop: false, speed: 1.15 }); await this.wait(1.5); if (c) { c.feel('joy', 1); c.play('cheer', { loop: false, speed: 1.2 }) } b.feel('joy', 1); await this.wait(1.1)
    for (const p of this.people) { p.feel('joy', 0); p.feel('browUp', 0); p.look = null; p.play('idle') } b.face(-.35)
  }
  /** Little stars circle a dizzy head. */
  private async stars(p: Person, s: number) { const set = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(.045, 0), new THREE.MeshBasicMaterial({ color: '#FFC957' })); this.scene.add(m); return m }), h = p.at('head', V(0, 0, 0)).clone(); await this.tween(s, (k) => set.forEach((m, i) => { const a = k * 9 + i * 1.571; m.position.set(h.x + Math.cos(a) * .30, h.y + .28, h.z + Math.sin(a) * .16); m.rotation.y = a; m.scale.setScalar(Math.min(1, k * 8, (1 - k) * 8)) })); set.forEach((m) => { this.scene.remove(m); m.geometry.dispose(); (m.material as THREE.Material).dispose() }) }
  private async magic() {
    const { a, b, c } = this, mid = V(.3, 0, -.3), M = this.rune.material as THREE.MeshBasicMaterial, S = this.stones, rest = S.map((s) => s.position.clone()), glow = S[0].material as THREE.MeshToonMaterial; this.focus.copy(mid)
    await Promise.all([a.go(mid.x, mid.z, 'run'), b.go(2.2, -.1, 'walk'), c && Math.hypot(c.x - mid.x, c.z - mid.z) < 1.7 && c.go(-1.6, -1.5, 'walk')]); a.face(.1); for (const p of [b, c]) { p?.faceTo(mid.x, mid.z); if (p) p.look = V(mid.x, 1.2, mid.z) }
    a.play('spell', { speed: 1.15 }); this.rune.position.set(mid.x, .06, mid.z); this.rune.visible = true; this.rune.scale.setScalar(.2); void this.tween(.9, (k) => { M.opacity = k; this.rune.scale.setScalar(.2 + .8 * back(k)) }); await this.wait(.7)
    for (const p of [b, c]) p?.feel('browUp', 1); let sparks = 0
    await this.tween(2.5, (k) => { glow.emissiveIntensity = Math.sin(k * Math.PI) * 1.1 + .2; S.forEach((s, i) => { const u = out(Math.min(1, k * 1.7)), w = rest[i], ang = k * 4.2 + i * 1.047; s.position.set(THREE.MathUtils.lerp(w.x, mid.x + Math.cos(ang) * .98, u), w.y + u * (1.0 + Math.sin(ang * 2 + i) * .28), THREE.MathUtils.lerp(w.z, mid.z + Math.sin(ang) * .78, u)); s.rotation.set(ang, ang * .7, 0) }); sparks += 1; if (sparks % 4 === 0) this.bits.burst(V(mid.x + rand(-1, 1), .1, mid.z + rand(-.8, .8)), 1, LIGHT, { speed: .2, up: 1.5, size: .03, life: 1, g: -.5 }) })
    a.play('raise', { loop: false, speed: 1.5, fade: .12 }); a.feel('joy', 1); await this.wait(.42); this.bits.burst(V(mid.x, 1.75, mid.z + .2), 46, LIGHT, { speed: 2.6, up: 2.6, size: .05, life: 1.3, g: 2.2 }); this.shake = .05; if (b) { b.play('jump', { loop: false, speed: 1.3 }); b.feel('joy', 1) } const held = S.map((s) => s.position.clone())
    void this.tween(.6, (k) => { M.opacity = .95 * (1 - k); this.rune.scale.setScalar(1 + k * .5) }).then(() => { this.rune.visible = false }); await this.tween(.75, (k) => S.forEach((s, i) => { const u = k * k; s.position.lerpVectors(held[i], rest[i], u) })); glow.emissiveIntensity = 0; rest.forEach((r) => this.bits.burst(r, 2, DUST, { speed: .6, up: .5, size: .06, g: -.2, grow: 1 }))
    b.play('cheer', { loop: false, speed: 1.2 }); if (c) { c.feel('joy', 1); c.play('cheer', { loop: false, speed: 1.35 }) } await this.wait(1.4); for (const p of this.people) { p.feel('joy', 0); p.feel('browUp', 0); p.look = null; p.play('idle') } b.face(-.35)
  }
  private async sky() {
    const p = this.c ?? this.b; this.focus.set(.2, 0, 0); await p.go(.9, .5, 'walk'); p.face(.15); this.lamp.visible = true; this.lamp.scale.setScalar(.01); p.play('hold'); const h = V(.94, .98 * p.size, .92); this.lamp.position.copy(h); await this.tween(.5, (k) => this.lamp.scale.setScalar(Math.max(.01, back(k)) * 1.15)); await this.wait(.5)
    p.play('raise', { loop: false, speed: 1.3 }); p.feel('joy', 1); const up = this.tween(7.5, (k) => { this.lamp.position.set(h.x + Math.sin(k * 7) * .28 * k + k * 1.6, h.y + 6.2 * k ** 1.35, h.z - k * 2.4); this.lamp.rotation.z = Math.sin(k * 9) * .08; for (const q of this.people) q.look = this.lamp.position })
    await this.wait(1.6); for (const q of this.people) { q.feel('joy', 1); if (q !== p) q.faceTo(this.lamp.position.x, this.lamp.position.z + 4) } p.play('wave', { speed: 1 }); await this.wait(2.6); p.play('idle'); await up; this.lamp.visible = false; for (const q of this.people) { q.look = null; q.feel('joy', 0) }
  }

  // ---- the director
  done: Show[] = []
  request(s: Show) { this.wish = s; this.next = Math.min(this.next, this.t) }
  private direct() {
    if (this.show || this.t < this.next || this.t < this.quiet) return
    // The lantern is the longest and highest thing to watch, so it rises once per visit, and only after three other events.
    const pool = ([['chop', 3], ['football', 3], ['fish', 2.4], ['magic', 2.4], ['lantern', 1.3]] as [Show, number][]).filter(([s]) => s !== 'lantern' || (this.shown.length >= 3 && !this.shown.includes(s))), ready = pool.filter(([s]) => this.t - (this.last[s] ?? -99) > 45 && s !== this.shown.at(-1)), from = ready.length ? ready : pool.filter(([s]) => s !== this.shown.at(-1)); let r = Math.random() * from.reduce((n, q) => n + q[1], 0), pick = from[0][0]
    for (const [s, w] of from) { r -= w; if (r <= 0) { pick = s; break } } if (!this.shown.length) pick = 'chop'
    pick = this.wish ?? pick; this.wish = null; this.show = pick; this.shown.push(pick); this.last[pick] = this.t; this.people.forEach((p) => { p.stop(); p.busy = true })
    const play = { chop: () => this.chop(), fish: () => this.fishing(), football: () => this.football(), magic: () => this.magic(), lantern: () => this.sky() }[pick]
    void play().catch((e) => console.warn('The valley skipped an event:', e)).then(() => { this.done.push(pick); this.show = null; this.next = this.t + rand(2.2, 4.5); this.people.forEach((p) => { p.busy = false }); this.focus.set(0, 0, 0) })
  }
  /** Between events people wander, stretch and look about. During one, only those who are not in it do. */
  private small() {
    if (this.t < this.smalls) return; this.smalls = this.t + rand(1.6, 3.4); const extra: Person[] = this.show === 'chop' ? [this.b, this.c!] : this.show === 'fish' ? [this.a, this.c!] : this.show ? [] : this.people, free = extra.filter((p) => p && p.still > 1.2 && /idle/.test(p.clip)); if (!free.length) return; const p = free[Math.floor(Math.random() * free.length)]
    const r = Math.random(); if (r < .45) { const home = p === this.a ? -1.4 : p === this.b ? 2 : .3, x = home + rand(-.9, .9), z = p === this.c ? rand(-1.9, -1.2) : rand(.5, 1.1); if (this.people.every((q) => q === p || Math.hypot(q.x - x, q.z - z) > .8)) void p.go(x, z, 'walk').then(() => p.face(rand(-.5, .5))) } else if (r < .75) p.play('idle2', { fade: .3 }); else p.face(rand(-.7, .7))
  }
  /** A visitor clicked somebody. */
  poke(i: number) {
    const p = this.people[i]; if (!p || this.show) return; this.quiet = this.t + 3.2; p.stop(); p.face(0); p.feel('joy', 1); const k = this.pokes++ % 3; this.bits.burst(p.at('head', V(0, 0, 0)).clone().add(V(0, .3, .1)), 14, LIGHT, { speed: 1.4, up: 2, size: .04, life: .9, g: 3 })
    const d = p.play(['wave', 'jump', 'cheer'][k], { loop: false, speed: 1.15 }); void this.wait(d).then(() => { p.feel('joy', 0); if (!p.busy) p.play('idle', { fade: .25 }) })
  }
  private pokes = 0
  /** The visitor is looking at something on the page above or below: someone walks over and points at it. */
  async point(x: number) {
    if (this.show || this.t < this.quiet) return; this.quiet = this.t + 4; const at = this.camX + x * this.half(), p = [...this.people].sort((q, r) => Math.abs(q.x - at) - Math.abs(r.x - at))[0]; p.stop(); await p.go(THREE.MathUtils.clamp(at, -6, 2.6), 1.15, Math.abs(p.x - at) > 2 ? 'run' : 'walk'); p.face(0); p.look = V(p.x, 4, 6); p.play('interact', { loop: false }); await this.wait(1.2); p.look = null; if (!p.busy) p.play('idle')
  }
  notice(x: number, y: number) { const d = 6; this.pointer = V(this.camX + x * this.half(), 1.6 + y * 1.6, d) }
  forget() { this.pointer = null }

  // ---- per frame
  private shake = 0
  private half() { return Math.tan(this.camera.fov * Math.PI / 360) * this.camera.aspect * this.camera.position.z }
  private grip(o: THREE.Object3D, isRod = false) { if (isRod) { o.position.set(0, .07, .03); o.rotation.set(1.15, 0, 0) } else { o.position.set(0, .07, .03); o.rotation.set(1.57, 0, 0) } }
  private frame(dt: number) {
    const c = this.camera; this.wide = c.aspect > 2; const room = Math.max(0, 7 - this.half()); const want = this.wide ? THREE.MathUtils.clamp(this.focus.x * .34, -1.5, 1.5) : THREE.MathUtils.clamp(this.show ? this.focus.x : this.a.x * .5 + this.b.x * .5, -room, room)
    this.camX += (want - this.camX) * (1 - Math.exp(-dt * 1.9)); this.shake *= Math.exp(-dt * 7); const s = this.shake * Math.sin(this.t * 55)
    c.position.set(this.camX, (this.wide ? 2.35 : 1.95) + s, this.wide ? 12.2 : 9.8); c.lookAt(this.camX, (this.wide ? 1.42 : .98) + s * .5, 0); this.world.cam(this.camX)
    this.key.position.x = this.camX - 5; this.key.target.position.x = this.camX
  }
  update(dt: number) {
    this.t += dt; this.direct(); this.small()
    const due = this.waits.filter((w) => w.at <= this.t); this.waits = this.waits.filter((w) => w.at > this.t); due.forEach((w) => w.go())
    this.tweens = this.tweens.filter((w) => { w.t += dt; const k = Math.min(1, w.t / w.d); w.f(k); if (k >= 1) w.done(); return k < 1 })
    for (const p of this.people) { const mine = p.look; if (!mine && this.pointer && !this.show) p.look = this.pointer; p.update(dt); p.look = mine }
    if (this.ballV) { const b = this.ball.position, v = this.ballV; v.y -= 9.5 * dt; b.addScaledVector(v, dt); this.ball.rotation.z -= v.x * dt * 7; if (b.y < .13) { b.y = .13; v.y = Math.abs(v.y) > .6 ? -v.y * .55 : 0; v.x *= .72; v.z *= .6 } if (Math.abs(v.x) < .05 && v.y === 0) this.ballV = null }
    if (this.lineOn) { const a = this.rod.tip.getWorldPosition(V(0, 0, 0)), b = this.bob.position, p = this.line.geometry.attributes.position; for (let i = 0; i < 12; i++) { const k = i / 11; p.setXYZ(i, a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k - Math.sin(k * Math.PI) * .12, a.z + (b.z - a.z) * k) } p.needsUpdate = true }
    this.bits.update(dt); this.world.update(this.t, dt); this.frame(dt)
  }
  /** Where each person is on screen, 0 to 1, for the click areas. */
  spots() { return this.people.map((p) => { const f = V(p.x, 0, p.z).project(this.camera), h = V(p.x, 1.72 * p.size, p.z).project(this.camera); return { x: (f.x + 1) / 2, y: (1 - h.y) / 2, h: (f.y - h.y) / 2 } }) }
  /** 0 is everything. Higher levels drop detail so weaker machines stay smooth. */
  quality(level: number) { this.key.castShadow = level < 2; this.bits.amount = level > 1 ? .4 : level ? .7 : 1; this.world.grass.count = [1500, 1000, 500, 250][level]; this.world.motes.visible = level < 3; this.people.forEach((p) => p.lines.forEach((l) => { l.visible = level < 3 })) }
}
