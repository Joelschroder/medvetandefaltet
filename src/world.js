import * as THREE from 'three'
import { Shader } from './glsl.js'
import { Post } from './post.js'
import { Awareness } from './awareness.js'
import { makeSky, makeSea, Mirror, SEA_Y } from './sea.js'
import { Particles } from './particles.js'
import { makeEnv } from './matter.js'
import { makeSlit } from './slit.js'
import { makeLight } from './light.js'
import { BUILD } from './forms/index.js'
import { CHAPTERS } from './journey.js'
import { Stage } from './answers/stage.js'
import { Paths } from './thinkers/paths.js'
import { Flow } from './flow.js'

const lerp = (a, b, t) => a + (b - a) * t
const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt)
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x) }
const COLS = ['top', 'mid', 'hor', 'deep', 'line', 'a', 'b', 'acc', 'obj', 'key'], NUMS = ['glow', 'swell', 'lines', 'stars', 'expo', 'lift']
const parse = p => { const o = {}; for (const c of COLS) o[c] = new THREE.Color(p[c]); for (const n of NUMS) o[n] = p[n]; return o }

export class World {
  constructor(canvas, { base, mobile, still }) {
    this.base = base; this.mobile = mobile; this.still = still
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, depth: false, powerPreference: 'high-performance' })
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = false; r.info.autoReset = false
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(38, 1, .1, 200); this.cam.layers.enable(1)
    this.post = new Post(r, 4); this.mirror = new Mirror(); this.aw = new Awareness()
    const v = x => ({ value: x })
    this.pal = parse(CHAPTERS[0].pal); this.palT = parse(CHAPTERS[0].pal)
    const p = this.pal
    this.rips = Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, -99, 0)); this.ripI = 0
    const s = this.shared = {
      uTime: v(0), uAware: v(this.aw.tex), uRoot: v(new THREE.Matrix4()), uRootInv: v(new THREE.Matrix4()), uKey: v(new THREE.Vector3(.5, .72, .55).normalize()), uKeyCol: v(p.key),
      uSwell: v(.1), uRip: v(this.rips), uEdge: v(p.acc), uLevel: v(0), uStars: v(0),
      sky: { uSkyTop: v(p.top), uSkyMid: v(p.mid), uHorizon: v(p.hor), uSunDir: v(new THREE.Vector3(0, 0, -1)), uGlow: v(1) },
      lights: { uRimCol: v(p.b), uSeaCol: v(p.obj) }
    }
    s.lights.uKey = s.uKey
    this.N = mobile ? 120000 : 180000
    this.parts = new Particles(this.N, s)
    this.sky = makeSky(s); this.sea = makeSea(s); this.slit = makeSlit(s); this.light = makeLight(s)
    this.root = new THREE.Group()
    this.scene.environment = makeEnv(r); this.scene.environmentIntensity = .62
    this.key = new THREE.DirectionalLight('#fff', 2.6); this.key.position.copy(s.uKey.value)
    this.rim = new THREE.DirectionalLight('#fff', 1.5); this.rim.position.set(-.8, .15, -.7)
    this.hemi = new THREE.HemisphereLight('#223', '#fff', .55)
    this.scene.add(this.sky, this.sea, this.root, this.parts.mesh, this.slit.group, this.light.mesh, this.key, this.key.target, this.rim, this.rim.target, this.hemi)
    // the light of attention
    this.glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new Shader({
      transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { uC: v(p.acc), uA: v(0), uTime: s.uTime },
      vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 v; uniform vec3 uC; uniform float uA,uTime; void main(){ float r=length(v); float a=pow(max(1.-r,0.),2.6)*.30+exp(-sq((r-.62)*26.))*.05*(.6+.4*sin(uTime*2.)); gl_FragColor=vec4(uC*a*uA,0.); }'
    }))
    this.glow.renderOrder = 8; this.scene.add(this.glow)

    this.forms = {}; this.loadTex = async (u, srgb) => { const o = URL.createObjectURL(await (await fetch(base + u)).blob()), t = await new THREE.TextureLoader().loadAsync(o); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t }
    this.t = 0; this.ch = CHAPTERS[0]; this.i = 0; this.chT = 0
    this.c = { d: 9, p: .06, y: -.4, ty: -.75, fit: 0 }
    this.yaw = 0; this.yawV = 0; this.camYaw = -.4; this.roam = 0
    this.st = { pres: 0, sea: 1, observe: 0, slit: 0, field: 0, fscale: 1, att: 0, hold: 0, share: .7, stay: .1, solid: 1, tw: 0, ghost: .22, dual: 0, pulse: 0, awk: 0, tunnel: 0, near: 0, vel: 0, travel: 0, deep: 0 }
    this.ptr = { x: 0, y: 0, down: false, seen: false, px: 0, py: 0 }
    this.idle = 0; this.touched = false; this.fade = 0; this.fadeT = 0; this.shift = [0, .08]
    this.ray = new THREE.Raycaster(); this.gaze = new THREE.Vector3(); this.on = {}
    this.tmpC = new THREE.Color(); this.v1 = new THREE.Vector3(); this.v2 = new THREE.Vector3(); this.m1 = new THREE.Matrix4()
    this.dpr = 1; this.queue = Promise.resolve()
    this.flow = new Flow(this) // the field as lines through the room
    this.stage = new Stage(this) // the twelve answers
    this.paths = new Paths(this) // and the roads that lead on from them
    this.given = {}; this.lx = 0; this.ly = 0 // seconds of attention given to each step; how the phone is leaning
  }

  // ---- forms are built one at a time, in the background
  form(id) {
    return this.forms[id] ??= (this.queue = this.queue.then(async () => {
      await new Promise(r => setTimeout(r, 30))
      let f
      try { f = await BUILD[id]({ N: this.N, shared: this.shared, loadTex: this.loadTex, renderer: this.r, base: this.base }) }
      catch (e) { console.error('form', id, e); f = { points: this.parts.blank, solid: null } } // never let one form stop the journey
      f.id = id; this.forms[id].ready = f
      if (f.solid) try { await this.r.compileAsync(f.solid, this.cam, this.scene) } catch {} // no stutter at the first glance
      return f
    }))
  }
  preload() { this.form('figure'); for (const c of CHAPTERS) { if (c.form) this.form(c.form); c.montage?.forEach(f => this.form(f)) } this.form('dna') }

  setForm(f) {
    if (this.cur?.solid) this.root.remove(this.cur.solid)
    this.cur = f
    this.parts.setForm(f ? f.points : this.parts.blank)
    if (f?.solid) this.root.add(f.solid)
    this.yaw = f?.yaw ?? 0; this.yawV = 0
    const s = this.st
    s.tw = f?.twinkle ?? 0; s.ghost = f?.amp ?? .22; s.dual = f?.dual ?? 0; s.pulse = f?.pulse ?? 0; s.solid = f?.solidFade ?? 0; s.share = f?.share ?? .74; s.stay = f?.stay ?? .06
  }

  go(i) {
    this.i = i; this.ch = CHAPTERS[i]; this.chT = 0; this.idle = 0; this.touched = false
    this.deep = false; this.doubt = false; this.peak = 0; this.returned = false
    const scene = this.ch.answer ? this.ch.scene ?? this.ch.id : null; if (scene && scene === this.stage.id) this.stage.fresh(); this.stage.want(scene)
    this.flow.want = this.ch.flow ?? 0
    this.palT = parse(this.ch.pal); this.palO = this.ch.answer && this.ch.pal2 ? parse(this.ch.pal2) : null
    this.want(this.ch.form ?? this.ch.montage?.[0] ?? null)
    this.mon = this.ch.montage ? { k: 0, t: 0, done: false } : null
  }
  want(id) { // let the old form go, then let the new one arrive
    this.wanted = id; this.aw.clear(); this.st.hold = 0; this.next = { id, t: 0 }; this.idle = 0; this.touched = false
    if (id) this.form(id)
    if (this.cur) this.ripple(0, 0, .7)
  }
  choose(id) { // free exploration: every form brings its own light
    const c = CHAPTERS.find(c => c.form === id && !c.free), f = CHAPTERS[this.i]
    this.ch = c ? { ...f, pal: c.pal, cam: [c.cam[0], c.cam[1], f.cam[2], c.cam[3]], fit: c.fit, field: c.field, fieldScale: c.fieldScale } : f
    this.palT = parse(this.ch.pal); this.want(id)
  }
  // the deeper level: step back, let the words in, and let each card colour the light
  deepen(on, card, tint) {
    this.deep = on; this.doubt = !!(on && this.ch.answer && card?.k === 'kritik') // an answer shows its own objection
    if (this.mon) return
    const id = (on && card?.f) || this.ch.form || null
    if (id !== this.wanted) this.want(id)
    const p = this.palT = parse(this.ch.pal)
    if (on && tint && !this.ch.tunnel) { const c = new THREE.Color(tint); p.hor.lerp(c, .34); p.a.lerp(c, .12); p.line.lerp(c, .22) }
    if (on) p.glow *= .55
  }
  ripple(x, z, a = 1) { this.rips[this.ripI++ % 10].set(x, z, this.t, a) }

  pointer(x, y, down) {
    const p = this.ptr
    if (down && !p.down) { this.idle = 0; this.touched = true; p.moved = 0; p.x = x; p.y = y; this.lastRip = -1 }
    if (down && p.down) { const dx = x - p.x; this.yawV += dx * 2.6; p.moved += Math.abs(dx) }
    if (!down && p.down && this.ch.ask) { const id = this.stage.cur?.choose?.(x, y); if (id) this.on.pick?.(id) } // the question: lift your finger at a star, and go there
    p.x = x; p.y = y; p.down = down; p.seen = true; p.t = this.t
  }

  lean(x, y) { this.lx = x; this.ly = y } // a phone tilted in the hand: the view leans with it, like a window

  resize(w, h, dpr) {
    this.w = w; this.h = h; this.dpr = dpr
    this.r.setPixelRatio(1); const W = Math.round(w * dpr), H = Math.round(h * dpr)
    this.r.setSize(W, H, false); this.post.setSize(W, H); this.mirror.setSize(Math.round(W * .5), Math.round(H * .5))
    this.cam.aspect = w / h; this.H = H
  }

  update(dt) {
    const { st, ptr, c, ch, aw, shared: S, parts, stage } = this, P = parts.u
    this.t += dt; this.chT += dt; S.uTime.value = this.t
    if (!ptr.down) this.idle += dt; else this.given[ch.id] = (this.given[ch.id] ?? 0) + dt
    this.fade = damp(this.fade, this.fadeT, 1.1, dt)
    const formy = !!this.cur && !this.next

    // ---- swapping forms
    if (this.next) {
      const n = this.next; n.t += dt; st.pres = damp(st.pres, 0, 3.6, dt)
      const wait = this.cur ? (this.mon ? .85 : 1.15) : .5
      if (n.t > wait && (!n.id || this.forms[n.id]?.ready)) { this.setForm(n.id ? this.forms[n.id].ready : null); this.next = null; this.formT = 0 }
    } else { st.pres = damp(st.pres, this.cur ? 1 : 0, this.mon ? 2.6 : 1.15, dt); this.formT += dt }

    // ---- who is looking? the visitor, or (when nobody touches) a wandering gaze
    let looking = ptr.down ? 1 : 0, auto = false
    const canLook = formy && this.formT > .7
    if (this.mon) {
      const m = this.mon; m.t += dt
      looking = canLook && !m.done && this.formT < 2.1 ? 1 : 0; auto = true
      if (!m.done && this.formT > 2.0 && !this.next) { m.k++; if (m.k < ch.montage.length) this.want(ch.montage[m.k]); else { m.done = true; this.want(null); this.palT = parse(ch.pal2); this.on.montage?.() } }
    } else if (!ptr.down && canLook && this.idle > (this.touched ? 16 : ch.free ? 2.2 : this.deep ? 1.2 : this.learned ? 3.2 : 6.5)) { looking = 1; auto = true }
    if (ch.slit) { if (!ptr.down && this.idle > 6.5) { looking = (this.idle - 6.5) % 9 < 4.5 ? 1 : 0; auto = true } }
    if (ch.tunnel) { if (!ptr.down && this.idle > 5) { looking = (this.idle - 5) % 15 < 9 ? 1 : 0; auto = true } }
    if (ch.answer && !ch.ask && !this.doubt) { const w = this.deep ? 1.1 : this.learned ? 3.4 : 6; if (!ptr.down && this.idle > w && stage.pres > .8) { looking = (this.idle - w) % 16 < 8.5 ? 1 : 0; auto = true } }
    this.auto = auto && looking
    st.att = damp(st.att, looking, looking ? 5 : 2.6, dt)
    st.hold = looking ? st.hold + dt * (this.mon ? 3.2 : auto ? .62 : 1) : Math.max(0, st.hold - dt * 1.6)

    // ---- the passage: towards the light while you hold, drawn back when you let go
    st.tunnel = damp(st.tunnel, ch.tunnel ? 1 : 0, 1.3, dt)
    st.vel = damp(st.vel, ch.tunnel && looking ? .155 : st.near > 0 ? -.34 : 0, looking ? 1.4 : 2.4, dt)
    st.near = clamp(st.near + st.vel * dt); st.travel += dt * (.55 + 34 * st.vel * (st.near > 0 && st.near < 1 ? 1 : .15))
    if (ch.tunnel) {
      if (looking) { if (this.returned && st.near < .1) { this.returned = false; this.peak = 0 } this.peak = Math.max(this.peak, st.near); if (st.near > .93 && !this.arrived) { this.arrived = true; this.on.settled?.(!auto); if (!auto) this.learned = true } }
      else { this.arrived = false; if (this.peak > .5 && st.near < this.peak - .12) this.returned = true }
    }
    st.deep = damp(st.deep, this.deep ? 1 : 0, 1.7, dt)

    // ---- camera. In some places you walk around with your finger
    this.roam = damp(this.roam, ch.roam && looking && !this.doubt ? (auto ? Math.sin(this.chT * .55) : ptr.x) * ch.roam * (ch.home ? -stage.o : 1) : 0, looking ? 1.9 : .8, dt)
    const home = ch.home ? stage.o * (1 - smooth(stage.doubt)) : 0; this.nod = damp(this.nod ?? 0, home && looking && !auto ? ptr.y * .26 : 0, 1.6, dt) // at home you look out through your own eyes, and they see wider than a camera
    const fov = 38 + home * (this.cam.aspect < 1 ? 42 : 22); if (this.cam.fov !== fov) this.cam.fov = fov
    const asp = this.cam.aspect, [d0, p0, y1, ty] = (ch.cam2 ? ch.cam.map((v, i) => v + (ch.cam2[i] - v) * stage.o) : ch.cam).map((v, i) => ch.cam3 ? v + (ch.cam3[i] - v) * smooth(stage.doubt) : v), y0 = y1 + this.roam, tv = Math.tan(this.cam.fov * Math.PI / 360)
    const F = lerp(lerp(ch.fit ?? 0, ch.fit2 ?? ch.fit ?? 0, stage.o), ch.fit3 ?? ch.fit2 ?? ch.fit ?? 0, ch.cam3 ? smooth(stage.doubt) : 0), fit = ch.fit ? Math.max(d0, F / (tv * asp)) : d0 * (asp < 1 ? 1.15 : 1)
    const k = this.chT < .1 && this.t < .3 ? 1e3 : .95
    c.k = Math.min(1, (c.k ?? 1) + dt * .5)
    c.d = damp(c.d, fit, k, dt); c.p = damp(c.p, p0, k, dt); c.ty = damp(c.ty, ty, k, dt)
    if (stage.cur?.cut) { c.d = fit; c.p = p0; c.ty = ty; this.camYaw = y0 } // somebody has cut out a piece of the film
    const breathe = this.still ? 0 : 1
    let dy = y0 - this.camYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.camYaw += dy * (1 - Math.exp(-.85 * dt))
    this.par ??= { x: 0, y: 0 }; const pk = ptr.seen && !this.mobile ? 1 : 0
    this.par.x = damp(this.par.x, ptr.x * .10 * pk - this.lx * .11, 2, dt); this.par.y = damp(this.par.y, ptr.y * .05 * pk + this.ly * .05, 2, dt)
    const yaw = this.camYaw + this.par.x + breathe * .05 * Math.sin(this.t * .11), pit = clamp(c.p - this.par.y - this.nod * home + breathe * .018 * Math.sin(this.t * .17), ch.home ? -.7 : .012, 1.3)
    const D = c.d * (1 + breathe * .012 * Math.sin(this.t * .23)) * (1 - .035 * smooth(st.hold / 2.5) * (ch.form ? 1 : 0)) * (1 + .05 * st.deep)
    const tx = this.v1.set(0, c.ty, 0)
    this.cam.position.set(Math.sin(yaw) * Math.cos(pit) * D, c.ty + Math.sin(pit) * D, Math.cos(yaw) * Math.cos(pit) * D)
    this.cam.position.y = Math.max(this.cam.position.y, SEA_Y + .32)
    this.cam.lookAt(tx)
    const wide = clamp((asp - 1.05) / .5), dp = st.deep, sx = -wide * ((ch.sea && !ch.slit ? 0 : .13) * (1 - dp) + .17 * dp) * (1 - home), sy = ((.085 + .115 * dp) * (1 - wide) + .02 * wide * (1 - dp)) * (1 - home)
    this.shift[0] = damp(this.shift[0], sx, 1.4, dt); this.shift[1] = damp(this.shift[1], sy, 1.4, dt)
    this.cam.setViewOffset(1000 * asp, 1000, this.shift[0] * 1000 * asp, this.shift[1] * 1000, 1000 * asp, 1000)
    this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld()
    S.sky.uSunDir.value.set(-Math.sin(yaw), 0, -Math.cos(yaw))
    this.post.final.uniforms.focus.value.set(.5 - this.shift[0], .5 + this.shift[1])
    // key light rides along with the camera, always over the right shoulder
    S.uKey.value.set(.62, .62, .62).applyAxisAngle(this.v2.set(0, 1, 0), yaw + .1).normalize()
    this.key.position.copy(S.uKey.value); this.rim.position.set(-.85, .2, -.75).applyAxisAngle(this.v2, yaw)

    // ---- object pose
    const f = this.cur, R = this.root
    this.yawV *= Math.exp(-dt * 2.2); this.yaw += dt * ((f?.spin ?? 0) + this.yawV)
    let ry = this.yaw + this.camYaw * 0, rx = f?.tilt ?? 0
    if (f?.sway) ry += this.camYaw + f.sway * Math.sin(this.t * .16)
    if (f?.look) { const lx = ptr.down || (ptr.seen && !this.mobile) ? ptr.x * .42 - this.shift[0] : .22 * Math.sin(this.t * .31), ly = ptr.down || (ptr.seen && !this.mobile) ? ptr.y * .32 : .10 * Math.sin(this.t * .43); this.lk ??= { x: 0, y: 0 }; this.lk.x = damp(this.lk.x, lx, 5, dt); this.lk.y = damp(this.lk.y, ly, 5, dt); ry = yaw + this.lk.x; rx = -this.lk.y; this.yaw = 0 }
    R.rotation.set(rx, ry, 0, f?.look ? 'YXZ' : 'XYZ'); if (f?.tilt && !f.look) { R.rotation.set(0, 0, 0); R.quaternion.setFromAxisAngle(this.v2.set(1, 0, .25).normalize(), rx).multiply(new THREE.Quaternion().setFromAxisAngle(this.v1.set(0, 1, 0), ry)) }
    R.position.y = .035 * Math.sin(this.t * .55) * breathe
    R.updateMatrixWorld(); S.uRoot.value.copy(R.matrixWorld); S.uRootInv.value.copy(R.matrixWorld).invert()

    // ---- gaze
    let nx = ptr.x, ny = ptr.y
    if (auto && looking) { const w = this.v1.set(.34 * Math.sin(this.t * .9), .30 * Math.sin(this.t * 1.27 + 1), 0).applyQuaternion(this.cam.quaternion); if (ch.slit) w.set(0, SEA_Y + .4, 0); w.project(this.cam); nx = w.x; ny = w.y }
    this.ray.setFromCamera(this.v2.set(nx, ny, 0), this.cam); const ro = this.ray.ray.origin, rd = this.ray.ray.direction
    // where the gaze meets the object plane / the sea
    const nrm = this.cam.getWorldDirection(new THREE.Vector3()), tPlane = -ro.dot(nrm) / rd.dot(nrm), tSea = rd.y < -.01 ? (SEA_Y - ro.y) / rd.y : 1e9
    const seaFirst = tSea < tPlane || (!f && ch.sea) || ch.slit
    const hit = this.v1.copy(ro).addScaledVector(rd, Math.min(seaFirst ? tSea : tPlane, 40)); if (this.gaze.lengthSq() === 0 || st.att < .05) this.gaze.copy(hit); else this.gaze.lerp(hit, 1 - Math.exp(-dt * 14))
    if (ptr.down && seaFirst && !ch.slit && tSea < 30 && this.t - (this.lastRip ?? -1) > .34) { this.lastRip = this.t; this.ripple(hit.x, hit.z, .9) }
    const rad = .16 + 1.7 * smooth(st.hold / 4.2)
    if (f) {
      const inv = S.uRootInv.value, o = this.v1.copy(ro).applyMatrix4(inv), d = this.v2.copy(rd).transformDirection(inv)
      aw.update(dt, o, d, this.next ? 0 : st.att * (looking ? 1 : 0), this.mon ? 2.2 : rad)
      f.update?.(this.t, dt, aw.level)
    }
    if (aw.settled && !this.wasSettled) { this.on.settled?.(!auto); if (!auto) this.learned = true; this.ripple(0, 0, .8) }
    this.wasSettled = aw.settled
    stage.update(dt, { ch, looking, auto, field: st.sea < .06 && st.pres < .04 && st.tunnel < .05 && st.slit < .1 }); parts.mesh.visible = !stage.cur
    if (stage.settled && !this.wasOpen && !this.doubt) { this.on.settled?.(!auto); if (!auto) this.learned = true; if (ch.step !== 0) this.ripple(0, 0, .8) }
    this.wasOpen = stage.settled
    this.paths.update(dt); this.flow.update(dt)
    S.uLevel.value = aw.level
    if (f?.solid) f.solid.visible = aw.level > .004

    // the sea breathes on its own when nothing stands in it
    if (ch.sea && !ch.slit && this.t > (this.nextRip ?? 1)) { this.nextRip = this.t + 2.2 + Math.random() * 2; const a = this.camYaw + Math.PI + (Math.random() - .5) * 1.5, r = Math.random() * 4.5 - 1; this.ripple(Math.sin(a) * r, Math.cos(a) * r, .55) }

    // ---- states of the field
    st.sea = damp(st.sea, (ch.sea || (this.mon?.done)) && !stage.cur ? 1 : 0, ch.answer ? 2.4 : 1.0, dt)
    st.field = damp(st.field, ch.field ? 1 : .55, 1.2, dt); st.fscale = damp(st.fscale, ch.fieldScale ?? 1.12, 1.2, dt)
    st.slit = damp(st.slit, ch.slit ? 1 : 0, 1.6, dt); st.observe = damp(st.observe, ch.slit && looking ? 1 : 0, 3.2, dt); this.observing = ch.slit && looking
    if (ch.slit && ptr.down && st.observe > .8) this.learned = true // whoever has looked for themselves need not be told how
    const presNow = st.pres * (1 - st.sea), there = Math.max(presNow * (.5 + aw.level), stage.pres * (.4 + .5 * stage.o))
    P.uPresence.value = st.pres; P.uSea.value = st.sea * 1.02; P.uShare.value = st.share; P.uStay.value = st.stay; P.uSolid.value = st.solid; P.uGhost.value = st.ghost; P.uTwinkle.value = st.tw; P.uDual.value = st.dual; P.uPulse.value = st.pulse
    P.uFieldAmp.value = (st.field * (1 - .45 * presNow * (f?.fieldKeep ? .3 : 1))) * (1 - .82 * st.slit) * (1 - .55 * aw.level * (f?.fieldKeep ? .25 : 1)); P.uFieldScale.value = st.fscale
    P.uTunnel.value = st.tunnel; P.uTravel.value = st.travel; P.uNear.value = st.near
    const L = this.light.u; L.uOn.value = smooth((st.tunnel - .35) / .65); L.uNear.value = st.near; L.uC.value.set(-this.shift[0] * 2, this.shift[1] * 2); L.uAsp.value = asp; this.light.mesh.visible = st.tunnel > .02
    P.uScale.value = this.H / (2 * tv); P.uMax.value = this.H * .12; this.slit.u.uScale.value = P.uScale.value
    P.uGaze.value.set(this.gaze.x, this.gaze.y, this.gaze.z, st.att)
    P.uFormAmp.value = f?.solidFade ? .75 : .8
    P.uPin.value = f?.solidFade ? 1 : .85
    this.slit.u.uOn.value = st.slit; this.slit.u.uObserve.value = st.observe; this.slit.group.visible = st.slit > .01
    this.slit.group.position.y = -(1 - smooth(st.slit * 1.05)) * 2
    this.glow.position.copy(this.gaze); this.glow.quaternion.copy(this.cam.quaternion); this.glow.scale.setScalar(.7 + 1.1 * smooth(st.hold / 3)); this.glow.material.uniforms.uA.value = (stage.cur?.quiet ? 1 - stage.o : 1) * st.att * (1 - .8 * smooth((aw.level - .6) / .4)) * (seaFirst && !ch.slit ? .5 : 1) * (1 - st.tunnel) * (ch.answer ? .5 : 1); this.glow.visible = st.att > .01

    // ---- palette
    const p = this.pal, q = this.palT, kc = stage.cur?.cut ? 1 : 1 - Math.exp(-dt * (this.mon?.done ? .55 : 1.2)), O = this.palO, ok = O ? stage.cur?.mix ?? stage.o : 0 // some skies change as the answer opens
    for (const n of COLS) p[n].lerp(ok ? this.tmpC.copy(q[n]).lerp(O[n], ok) : q[n], kc); for (const n of NUMS) p[n] += (q[n] + (ok ? (O[n] - q[n]) * ok : 0) - p[n]) * kc
    const lit = 1 - (stage.cur?.dim ?? 0) * stage.pres // a scene may turn the evening down
    S.uSwell.value = p.swell; S.uStars.value = p.stars * lit; S.sky.uGlow.value = p.glow * lit * (1 + .06 * Math.sin(this.t * .5))
    const su = this.sea.material.uniforms; su.uDeep.value.copy(p.deep); su.uLine.value.copy(p.line); su.uLines.value = p.lines * lit; su.uObjCol.value.copy(p.obj)
    su.uObj.value.set(0, 0, 0, (.10 + .5 * there) * (1 - st.sea) * lit); su.uSlit.value = st.slit; su.uObserve.value = st.observe; su.uCam.value.set(this.cam.position.x * .6, this.cam.position.z * .6)
    P.uFieldA.value.copy(p.a); P.uFieldB.value.copy(p.b); P.uAccent.value.copy(p.acc)
    this.key.color.copy(p.key); this.rim.color.copy(p.b); this.hemi.groundColor.copy(p.obj); this.hemi.color.copy(p.mid)
    const fu = this.post.final.uniforms; fu.fade.value = this.fade * (stage.cur?.shade ?? 1); const hue = stage.cur?.hue; fu.hue.value.set(hue?.[0] ?? 0, hue?.[1] ?? 0, hue?.[2] ?? 9, hue ? stage.pres : 0); fu.expo.value = p.expo; fu.lift.value = p.lift; fu.blur.value = damp(fu.blur.value, ch.slit || ch.id === 'faltet' ? .55 : 1, 1, dt)
  }

  render() {
    const { r, scene, cam, sky, post, mirror, glow } = this, sea = this.stage.cur?.water ?? this.sea; this.sea.visible = false
    r.info.reset()
    mirror.y = SEA_Y - (this.stage.cur?.drop?.() ?? 0); mirror.update(cam, sea.material.uniforms.uReflM.value); sea.material.uniforms.uRefl.value = mirror.rt.texture
    const g = glow.visible, water = this.st.tunnel < .985; sea.visible = sky.visible = glow.visible = false
    const um = this.parts.u.uMirror; um.value = 1 // spray resting on the sea barely mirrors itself
    const lv = this.light.mesh.visible; this.light.mesh.visible = false
    r.setClearColor(0, 0); if (water && !this.stage.cur?.dry) { r.setRenderTarget(mirror.rt); r.clear(); r.render(scene, mirror.cam) } um.value = 0; this.light.mesh.visible = lv
    sea.visible = water; sky.visible = true; glow.visible = g
    r.setRenderTarget(post.main); r.clear(); r.render(scene, cam)
    post.render(this.t)
  }
}
