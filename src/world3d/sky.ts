import * as THREE from 'three'
import { toon } from './look'

/** Colours through the day. The page moves from early morning at the top to night at the end. */
type Hour = { at: number; top: string; mid: string; low: string; sun: string; power: number; fill: string; earth: string; fillPower: number; fog: string; high: number; side: number; stars: number }
const HOURS: Hour[] = [
  { at: 0, top: '#8FB9D6', mid: '#F3DDBB', low: '#FFD9A0', sun: '#FFDCA8', power: 2.5, fill: '#FFF1DC', earth: '#B79A6E', fillPower: 1.35, fog: '#F6DDB6', high: .42, side: -.75, stars: 0 },
  { at: .30, top: '#5FA3D0', mid: '#C9E0E2', low: '#FBECCB', sun: '#FFF0D2', power: 2.7, fill: '#F4F6F0', earth: '#B9A272', fillPower: 1.45, fog: '#E6E6D2', high: .85, side: -.45, stars: 0 },
  { at: .58, top: '#6E9CC0', mid: '#F0D9B0', low: '#FFC983', sun: '#FFD69A', power: 2.7, fill: '#FBEBD3', earth: '#B58C5E', fillPower: 1.3, fog: '#F3D2A2', high: .5, side: .5, stars: 0 },
  { at: .80, top: '#4E5F92', mid: '#E59A6C', low: '#FFB25E', sun: '#FFBF90', power: 2.35, fill: '#EBD0C2', earth: '#8C6C58', fillPower: 1.4, fog: '#DB9A74', high: .22, side: .85, stars: .15 },
  { at: .90, top: '#26305E', mid: '#8B5A7C', low: '#EE8D5C', sun: '#F9B592', power: 1.6, fill: '#A49CC4', earth: '#5C4A56', fillPower: 1.45, fog: '#7C5872', high: .3, side: .7, stars: .6 },
  { at: 1, top: '#0D1430', mid: '#1F2C58', low: '#3E4A78', sun: '#AFC3F5', power: 2.0, fill: '#7F8FC8', earth: '#4A4660', fillPower: 1.6, fog: '#26335C', high: .75, side: -.5, stars: 1 },
]
const a = new THREE.Color(), b = new THREE.Color()
export class Sky {
  root = new THREE.Group(); sun = new THREE.DirectionalLight('#fff', 2.5); fill = new THREE.HemisphereLight('#fff', '#aa8', 1.3); fog = new THREE.Fog('#F6DDB6', 34, 190); day = -1; night = 0
  private dome: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; private dir = new THREE.Vector3()
  constructor(soft: number) {
    const u = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(0, 1, 0) }, t: { value: 0 }, stars: { value: 0 } }
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(330, 40, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: `varying vec3 d; uniform vec3 top,mid,low,sunC,sun; uniform float t,stars;
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*n(p); p=p*2.03+7.1; a*=.5; } return s; }
        void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 c=mix(low,mid,smoothstep(0.,.17,y)); c=mix(c,top,smoothstep(.10,.62,y));
          float s=max(dot(v,sun),0.); c+=sunC*(pow(s,6.)*.16+pow(s,60.)*.30)*(1.-stars*.6); c=mix(c,mix(sunC,vec3(1.),.6),smoothstep(.9988,.9993,s));
          vec2 q=v.xz/(v.y+.16)*1.5; float k=fbm(q+vec2(t*.012,0.)+fbm(q*1.7-t*.006)); float e=smoothstep(.50,.78,k)*smoothstep(.02,.16,v.y); float lit=fbm(q+sun.xz*.35+vec2(t*.012,0.)); c=mix(c,mix(mix(mid,top,.25),mix(vec3(1.),sunC,.35),smoothstep(.75,.35,lit))*(1.-stars*.62),e*.78);
          if(stars>.01){ vec2 g=vec2(atan(v.x,v.z)*58.,v.y*95.); vec2 id=floor(g); float r=h(id); vec2 o=fract(g)-.5-.35*vec2(h(id+3.)-.5,h(id+9.)-.5); c+=vec3(1.,.95,.85)*smoothstep(.13,.0,length(o))*step(.955,r)*stars*(.55+.45*sin(t*2.+r*900.))*(1.-e)*smoothstep(.04,.2,v.y); }
          gl_FragColor=vec4(c,1.); #include <colorspace_fragment>
        }`.replace('; #include <colorspace_fragment>', ';\n#include <colorspace_fragment>\n') }))
    this.dome.renderOrder = -10; this.dome.frustumCulled = false; this.root.add(this.dome, peaks(), this.fill, this.sun, this.sun.target)
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(soft, soft); Object.assign(this.sun.shadow.camera, { left: -15, right: 15, top: 13, bottom: -11, near: 1, far: 70 }); this.sun.shadow.normalBias = .03; this.sun.shadow.bias = -.0004; this.sun.shadow.radius = 2.5; this.set(.1)
  }
  /** Sets the hour and returns whether anything changed. */
  set(day: number) {
    if (Math.abs(day - this.day) < .0015) return; this.day = day; const i = Math.max(1, HOURS.findIndex((h) => h.at >= day)), p = HOURS[i - 1], q = HOURS[i] ?? HOURS[HOURS.length - 1], k = THREE.MathUtils.clamp((day - p.at) / (q.at - p.at), 0, 1), u = this.dome.material.uniforms, mix = (x: string, y: string, out: THREE.Color) => out.copy(a.set(x)).lerp(b.set(y), k), L = THREE.MathUtils.lerp
    mix(p.top, q.top, u.top.value); mix(p.mid, q.mid, u.mid.value); mix(p.low, q.low, u.low.value); mix(p.sun, q.sun, u.sunC.value); mix(p.sun, q.sun, this.sun.color); this.sun.intensity = L(p.power, q.power, k); mix(p.fill, q.fill, this.fill.color); mix(p.earth, q.earth, this.fill.groundColor); this.fill.intensity = L(p.fillPower, q.fillPower, k); mix(p.fog, q.fog, this.fog.color)
    this.night = u.stars.value = L(p.stars, q.stars, k); const hi = L(p.high, q.high, k), si = L(p.side, q.side, k); this.dir.set(si, hi, .55).normalize(); u.sun.value.set(si * 1.3, hi * .55, -.9).normalize()
  }
  /** Keeps the light and its shadows around what the camera looks at. `turn` is the direction of view, so faces stay lit. */
  follow(at: THREE.Vector3, cam: THREE.Vector3, turn: number, t: number) {
    this.dome.material.uniforms.t.value = t; this.dome.position.copy(cam); const c = Math.cos(turn), s = Math.sin(turn), d = this.dir, x = Math.round(at.x * 2) / 2, z = Math.round(at.z * 2) / 2
    this.sun.target.position.set(x, 0, z); this.sun.position.set(x + (d.x * c + d.z * s) * 34, d.y * 34 + 6, z + (-d.x * s + d.z * c) * 34)
    const u = this.dome.material.uniforms.sun.value as THREE.Vector3; const hi = u.y, flat = Math.hypot(u.x, u.z), ang = Math.atan2(d.x * 1.3, -.9) + turn; u.set(Math.sin(ang) * flat, hi, Math.cos(ang) * flat)
  }
}
/** The Himalaya: a real ring of ridged mountains with snow, far behind everything. */
function peaks() {
  const R = 72, N = 260, pos: number[] = [], col: number[] = [], idx: number[] = [], rock = new THREE.Color('#8C7F86'), low = new THREE.Color('#6F7F5A'), snow = new THREE.Color('#FFFBF2'), c = new THREE.Color()
  const nz = (a: number, b: number) => Math.sin(a * 1.9 + b * 2.3) * .5 + Math.sin(a * 4.3 - b * 3.1 + 1.3) * .3 + Math.sin(a * 9.7 + b * 6.7 + 4) * .2, ridge = (a: number, b: number) => 1 - Math.abs(nz(a, b))
  for (let j = 0; j <= 22; j++) for (let i = 0; i <= N; i++) {
    const q = i / N * Math.PI * 2, v = j / 22, r = 165 + v * R + Math.sin(q * 5) * 9, x = Math.cos(q) * r, z = Math.sin(q) * r, a = Math.cos(q) * 7, b = Math.sin(q) * 7
    const env = Math.sin(Math.min(1, v * 1.25) * Math.PI * .5) ** 1.5 * (v > .8 ? 1 - (v - .8) * 1.6 : 1), big = .55 + .45 * Math.sin(q * 3 + .6) * Math.sin(q * 7 + 2), y = env * (ridge(a, b + v) ** 2 * 44 * big + ridge(a * 2.3 + 3, b * 2.3 + v * 3) ** 2 * 20 + ridge(a * 5, b * 5 + v * 7) * 7) - 4
    pos.push(x, y, z - 55); const w = y + nz(a * 6, b * 6 + v * 9) * 5; c.copy(low).lerp(rock, THREE.MathUtils.smoothstep(w, 8, 20)).lerp(snow, THREE.MathUtils.smoothstep(w, 27, 34)); col.push(c.r, c.g, c.b)
  }
  for (let j = 0; j < 22; j++) for (let i = 0; i < N; i++) { const k = j * (N + 1) + i; idx.push(k, k + 1, k + N + 1, k + 1, k + N + 2, k + N + 1) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals()
  const mat = toon({ color: new THREE.Color('#fff'), vertexColors: true }, { soft: true, rim: 0, shade: '#6b6a8c', double: true }), base = mat.onBeforeCompile; mat.customProgramCacheKey = () => 'peaks'
  // distance haze of its own: thick at the foot, thin at the snow line
  mat.onBeforeCompile = (s, r) => { base.call(mat, s, r); s.vertexShader = s.vertexShader.replace('void main() {', 'varying float vUp;\nvoid main() { vUp = position.y;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vUp;\nvoid main() {').replace('#include <fog_fragment>', 'gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, mix(.97, .40, smoothstep(2., 34., vUp)));') }
  const m = new THREE.Mesh(f, mat); m.frustumCulled = false; return m
}
