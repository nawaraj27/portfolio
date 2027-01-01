import * as C from 'cannon-es'
import * as THREE from 'three'
import { STEP } from './Someone'

/** Real collisions for the loose things. Fixed steps, so a throw lands in the same place on a fast and on a slow screen. */
export class Physics {
  /** Set when something else, such as a ball, already moves the world forward in this step. */
  moved = false;
  world = new C.World({ gravity: new C.Vec3(0, -9.8, 0), allowSleep: true }); private pairs: { body: C.Body; mesh: THREE.Object3D; life: number }[] = []
  constructor() { this.world.defaultContactMaterial.restitution = .45; this.world.defaultContactMaterial.friction = .5; this.wall(new C.Plane(), [0, 0, 0], [-Math.PI / 2, 0, 0]) }
  wall(shape: C.Shape, at: [number, number, number], turn: [number, number, number] = [0, 0, 0]) { const b = new C.Body({ mass: 0, shape }); b.position.set(...at); b.quaternion.setFromEuler(...turn); this.world.addBody(b); return b }
  add(mesh: THREE.Object3D, shape: C.Shape, mass: number, v: THREE.Vector3, spin = new THREE.Vector3(), life = Infinity, damping = .05) {
    const b = new C.Body({ mass, shape, linearDamping: damping, angularDamping: .25, allowSleep: true, sleepSpeedLimit: .15 }); b.position.set(mesh.position.x, mesh.position.y, mesh.position.z); b.quaternion.set(mesh.quaternion.x, mesh.quaternion.y, mesh.quaternion.z, mesh.quaternion.w); b.velocity.set(v.x, v.y, v.z); b.angularVelocity.set(spin.x, spin.y, spin.z); this.world.addBody(b); this.pairs.push({ body: b, mesh, life }); return b
  }
  step() {
    if (!this.moved) this.world.step(STEP); this.moved = false // not fixedStep(): that one reads the wall clock and runs ahead on a slow screen
    this.pairs = this.pairs.filter((p) => { p.life -= STEP; p.mesh.position.copy(p.body.position as unknown as THREE.Vector3); p.mesh.quaternion.copy(p.body.quaternion as unknown as THREE.Quaternion); if (p.life < .3) p.mesh.scale.setScalar(Math.max(.001, p.life / .3)); if (p.life > 0) return true; this.world.removeBody(p.body); p.mesh.removeFromParent(); return false })
  }
  clear(meshes: THREE.Object3D[]) { this.pairs = this.pairs.filter((p) => { if (!meshes.includes(p.mesh)) return true; this.world.removeBody(p.body); p.mesh.removeFromParent(); return false }) }
  get count() { return this.pairs.length }
}
