import * as THREE from 'three'
import { NOISE, FIELD, Shader } from '../glsl.js'
import { lighter } from './you.js'

// The stage for the twelve answers. It borrows everything it can from the journey: renderer, sea, sky, palette and light.
// The particles are the same in number and start from the same field, so an answer condenses out of it just as matter does.
//
// A scene is { build(ctx) } and build returns
//   A, B     four numbers each per particle, read as aA and aB
//   glsl     a function scene() that sets P (place), C (light), and if it likes S (size), O (how much it covers), K (hardness)
//   uniforms, group (extra meshes), water (a variant of the sea), update(t, dt, state)
const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt)
const smooth = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }

const SCENES = {
  svaren: () => import('./question.js'), hjarnan: () => import('./brain.js'), kvanterna: () => import('./quanta.js'), illusionen: () => import('./illusion.js'),
  gnistan: () => import('./spark.js'), helheten: () => import('./whole.js'), sjalen: () => import('./soul.js'), mottagaren: () => import('./receiver.js'),
  oarna: () => import('./isles.js'), virveln: () => import('./whirl.js'), lyktan: () => import('./lantern.js'), skarmen: () => import('./screen.js'), cirkeln: () => import('./circle.js'), samtalet: () => import('../thinkers/meeting.js'), lab: () => import('../lab/scene.js')
}
const ORDER = Object.keys(SCENES)
// the thinkers and the places by the way: one file each, named after them
for (const [p, load] of Object.entries(import.meta.glob(['../thinkers/scenes/*.js', '../dimensions/scenes/*.js']))) SCENES[p.match(/(\w+)\.js$/)[1]] = load

export class Stage {
  constructor(world) {
    this.w = world; const v = x => ({ value: x })
    this.u = { uPres: v(0), uOpen: v(0), uDoubt: v(0), uAtt: v(0), uRot: v(new THREE.Matrix3()), uEye: v(new THREE.Vector3()), uFade: v(.15) }
    this.group = new THREE.Group(); world.scene.add(this.group)
    this.cur = null; this.next = undefined; this.pres = 0; this.open = 0; this.o = 0; this.doubt = 0; this.linger = 0; this.told = false; this.yaw = 0; this.m4 = new THREE.Matrix4()
    this.made = {}; this.used = []
    const g = this.geo = new THREE.BufferGeometry()
    for (const n of ['aSeed', 'position']) g.setAttribute(n, world.parts.geo.getAttribute('aSeed')) // three will not draw without a position
    this.zero = new THREE.BufferAttribute(new Float32Array(world.N * 4), 4)
    this.mesh = new THREE.Points(g, undefined); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.mesh.visible = false
    this.group.add(this.mesh)
  }
  get id() { return this.next !== undefined ? this.next : this.cur?.id ?? null }
  get ready() { return this.next === undefined || this.next === null || !!this.made[this.next]?.ready }

  // ---- scenes are built when they are asked for, one at a time, and only the latest few are kept
  make(id) {
    return this.made[id] ??= (this.queue = (this.queue ?? Promise.resolve()).then(async () => {
      const w = this.w; let s
      try {
        const [mod, fig] = await Promise.all([SCENES[id](), w.form('figure')])
        const geo = fig.solid.children[0].geometry; if (!this.crowd) { this.crowd = lighter(geo); this.crowd.userData.shared = geo.userData.shared = true }
        s = await mod.build({ N: w.N, S: w.shared, u: this.u, world: w, stage: this, fig: { pos: fig.points.pos, nrm: fig.points.nrm, geo, crowd: this.crowd }, base: w.base })
      } catch (e) { console.error('answer', id, e); s = {} } // never let one answer stop the rest
      s.id = id; s.mat = this.material(s)
      s.a = s.A ? new THREE.BufferAttribute(s.A, 4) : this.zero; s.b = s.B ? new THREE.BufferAttribute(s.B, 4) : this.zero
      if (this.made[id]) this.made[id].ready = s
      try { await w.r.compileAsync(new THREE.Points(this.geo, s.mat), w.cam, w.scene); if (s.group) await w.r.compileAsync(s.group, w.cam, w.scene); if (s.water) await w.r.compileAsync(s.water, w.cam, w.scene) } catch {}
      return s
    }))
  }
  keep(id) {
    this.used = [id, ...this.used.filter(x => x !== id)]
    for (const x of this.used.splice(4)) {
      const s = this.made[x]?.ready; if (!s || s === this.cur) continue
      delete this.made[x]; s.mat.dispose()
      for (const g of [s.group, s.water]) g?.traverse(m => { if (m.geometry && !m.geometry.userData.shared) m.geometry.dispose(); m.material?.dispose?.() })
      s.dispose?.()
    }
  }
  material(s) {
    const P = this.w.parts.u, S = this.w.shared
    return new Shader({
      uniforms: { uTime: S.uTime, uKey: S.uKey, uKeyCol: S.uKeyCol, uFieldA: P.uFieldA, uFieldB: P.uFieldB, uAccent: P.uAccent, uFieldScale: P.uFieldScale, uFieldAmp: P.uFieldAmp, uGaze: P.uGaze, uScale: P.uScale, uMax: P.uMax, uMirror: P.uMirror, ...this.u, ...s.uniforms },
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: NOISE + /* glsl */`
        attribute vec4 aSeed,aA,aB;
        uniform vec3 uKey,uKeyCol,uEye; uniform vec4 uGaze; uniform mat3 uRot; uniform float uTime,uPres,uOpen,uDoubt,uAtt,uFieldAmp,uScale,uMax,uMirror,uFade;
        varying vec4 vC; varying float vHard;
        ${FIELD}
        vec3 P,C; float S,O,K,M=1.; // M: how much is left of the motes in the air
        mat2 rot2(float a){ float c=cos(a),s=sin(a); return mat2(c,s,-s,c); }
        ${s.glsl ?? 'void scene(){}'}
        void main(){
          vec3 h,fc; float h4,k,fb; vec3 f=fieldLine(float(gl_VertexID),aSeed,h,h4,k,fc,fb);
          P=f; C=fc*fb*uFieldAmp; S=.0095; O=0.; K=.35;
          scene();
          float bok=step(.9945,aSeed.y); // a few always stay behind as soft motes in the air
          float pr=smoothstep(aSeed.w*.6,aSeed.w*.6+.4,uPres)*(1.-bok); pr=pr*pr*(3.-2.*pr);
          f=mix(f,f*vec3(2.3,1.5,2.3)+vec3(0.,.5,0.),bok*uPres); // and make room
          vec3 p=mix(f,P,pr); p+=wob(p*2.2+4.,uTime*.8)*.28*pr*(1.-pr)*1.8;
          vec4 wp=vec4(p,1.), mv=viewMatrix*wp; gl_Position=projectionMatrix*mv; float dist=-mv.z;
          vec3 c=mix(fc*fb*uFieldAmp,C,pr)+uAccent*pr*(1.-pr)*1.2;
          c+=uAccent*uGaze.w*.12*exp(-dot(p-uGaze.xyz,p-uGaze.xyz)*7.)*(1.-pr);
          float size=mix(.0105,S,pr)*(.6+.8*aSeed.z);
          size=mix(size,.07+.06*aSeed.x,bok); c*=(1.-(.93+.04*uPres)*bok)*mix(1.,M,bok);
          float px=size*uScale/max(dist,.05), a=1.; if(px<1.6){ a=px/1.6; a*=a; px=1.6; }
          a*=smoothstep(uFade,uFade+.95,dist);
          if(a<.004||dot(c,c)+O<1e-7){ gl_Position=vec4(2.,2.,2.,1.); }
          gl_PointSize=min(px,uMax); vHard=mix(mix(.35,K,pr),.75,bok); vC=vec4(c*a,a*O*pr);
        }`,
      fragmentShader: /* glsl */`varying vec4 vC; varying float vHard;
        void main(){ vec2 c=gl_PointCoord-.5; float r=length(c)*2.; if(r>1.) discard;
          float a=mix(exp(-r*r*4.2)-.015,smoothstep(1.,.72,r),vHard); gl_FragColor=vec4(vC.rgb*a,vC.a*a); }`
    })
  }

  // id: an answer, or null to give the stage back to the journey
  want(id) {
    if (id === this.id) return
    this.next = id; this.open = 0; this.told = false; this.linger = 0; this.wasOpen = false
    if (id) { this.make(id); this.keep(id); const n = this.after?.(id) ?? ORDER[ORDER.indexOf(id) + 1]; if (n) this.soon = n }
  }
  // the next step of the same scene: it goes on from where it is
  fresh() { this.open = 0; this.told = false; this.linger = 0; this.w.wasOpen = false }
  swap(s) {
    if (this.cur?.group) this.group.remove(this.cur.group)
    if (this.cur?.water) this.group.remove(this.cur.water)
    this.cur = s; this.mesh.visible = !!s; this.next = undefined; this.yaw = 0
    if (!s) return
    this.mesh.material = s.mat; this.geo.setAttribute('aA', s.a); this.geo.setAttribute('aB', s.b)
    if (s.group) this.group.add(s.group)
    if (s.water) this.group.add(s.water)
    s.enter?.()
    if (this.soon) { const n = this.soon; this.soon = null; setTimeout(() => { if (this.cur === s) this.make(n) }, 900) } // the next one gets ready while you look
  }

  // looking: is someone holding? field: has the journey let go of its particles?
  update(dt, { ch, looking, auto, field }) {
    const u = this.u, w = this.w, on = !!ch.answer && this.next === undefined
    if (this.next !== undefined) {
      this.pres = damp(this.pres, 0, 3.4, dt)
      if (this.cur ? this.pres < .02 : field) if (this.next === null) this.swap(null); else if (this.made[this.next]?.ready) this.swap(this.made[this.next].ready)
    } else this.pres = damp(this.pres, this.cur ? 1 : 0, 1.25, dt)
    this.doubt = damp(this.doubt, on && w.doubt ? 1 : 0, 1.8, dt)

    // ---- the answer opens while you hold, stays a while, and closes again
    const T = ch.hold ?? 3.2, awake = on && this.pres > .5
    if (awake && w.doubt) { const to = ch.doubtAt ?? 1; this.open += Math.sign(to - this.open) * Math.min(Math.abs(to - this.open), dt / T * 1.4) }
    else if (awake && looking) { this.open = Math.min(1, this.open + dt / T * (auto ? .8 : 1)); this.linger = this.open > .9 ? ch.linger ?? 3.6 : .5 }
    else if ((this.linger -= dt) < 0) this.open = Math.max(0, this.open - dt / (T * 1.15))
    this.o = smooth(this.open)
    this.told = this.open > (this.told ? .3 : .66)
    this.settled = this.open > .93
    u.uPres.value = this.pres; u.uOpen.value = this.o; u.uDoubt.value = this.doubt; u.uAtt.value = w.st.att
    const s = this.cur; if (!s) return
    this.yaw += dt * ((s.spin ?? 0) + (s.turn === 0 ? 0 : w.yawV))
    u.uRot.value.setFromMatrix4(this.m4.makeRotationY(this.yaw))
    s.update?.(w.t, dt, this)
  }
}
export { damp, smooth }
