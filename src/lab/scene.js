import * as THREE from 'three'
import { lighter } from '../answers/you.js'
import { pair, set, gauss, breathe, makeYou, makeGlow, mesh, OVER, NOISE, Shader, V, SEA_Y, TAU } from '../thinkers/kit.js'
import { FLOW, CROWD, TOP, LOW, seeds, seat } from '../flow.js'
import { grain, WORLD } from './world.js'

// The field and you, in six steps that are one and the same scene.
//   0 the field alone, and it bends towards your finger   1 a body in it: the field goes straight through, until the body is tuned
//   2 the dial: what is let through becomes a world        3 the apparatus breaks, and the picture with it, but not the field
//   4 two of them, a world each, until they are tuned alike  5 very many. They are lit and they go out. The field stays.
// Nothing here is switched on or off. Every step only says where the numbers below should go, and they go there slowly.
const SZ = .62, SMALL = .30, HEAD = SEA_Y + 1.62 * SZ, damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt), smooth = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }, mix = (a, b, t) => a + (b - a) * t
const f3 = x => x.toFixed(3)

// the four stations on the dial, and what is let through at each of them
export const STATIONS = [
  { R: .10, c: .10, w: .10, lit: .03, world: .015, dream: 1, clear: 0 },
  { R: .84, c: .17, w: .16, lit: .60, world: .95, dream: 1, clear: 0 },
  { R: .92, c: .66, w: .14, lit: 1, world: 1, dream: 0, clear: 0 },
  { R: 1.80, c: .5, w: 4, lit: 1.12, world: .85, dream: 0, clear: 1 }
]
const REST = { R: 0, c: .66, w: .30, g: 1, amp: 1, body: 0, lit: 0, world: 0, dream: 0, clear: 0, broken: 0, duo: 0, sync: 0, many: 0, off: 0, send: 0 }
const PACE = { body: 1.5, duo: 1.5, many: 1.25, world: 1.7, broken: 5, dream: 2.6, clear: 2.2, off: 2, R: 2.6 }

export async function build({ N, S, u, fig, world }) {
  const F = world.flow.u, group = new THREE.Group(), a = makeYou(fig.geo, S, u), b = makeYou(fig.crowd, S, u), folk = [a, b]
  for (const p of folk) { p.u.uBody.value.set('#1b2450'); p.u.uShow.value = 0 }
  const dome = V([new THREE.Vector4(0, 0, 1, 0), new THREE.Vector4(0, 0, 1, 0)]), mind = V([new THREE.Vector4(), new THREE.Vector4()])
  // the glass over each world
  const ball = new THREE.SphereGeometry(1.24, 72, 40), glass = [0, 1].map(j => mesh(ball, new Shader({
    uniforms: { uTime: S.uTime, uPres: u.uPres, uD: V(dome.value[j]), uM: V(mind.value[j]) }, ...OVER,
    vertexShader: `uniform vec4 uD; varying vec3 vW,vN; void main(){ vN=normal; vW=position*uD.z+vec3(uD.x,${f3(SEA_Y)},uD.y); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
    fragmentShader: NOISE + /* glsl */`uniform vec4 uM; uniform float uTime,uPres; varying vec3 vW,vN; void main(){ if(vW.y<${f3(SEA_Y - .01)}) discard; vec3 V=normalize(cameraPosition-vW), N=normalize(vN); float nv=abs(dot(N,V)), fr=pow(1.-nv,3.4), th=nv*3.2+vnoise(vec3(N*2.2+uTime*.05))*1.6; vec3 film=.5+.5*cos(6.2832*(th*.6+vec3(0.,.33,.67)));
      vec3 tint=mix(mix(vec3(.62,.80,1.),vec3(.72,.46,1.),uM.x),vec3(1.,.84,.60),uM.y); float gap=uM.z*step(.62,hash12(vec2(floor(vW.y*26.),floor(uTime*10.)))); vec3 c=mix(tint,film*tint*1.5,.45)*(fr*.62+.012)+vec3(1.,.95,.88)*pow(max(dot(N,vec3(-.60,.62,.50)),0.),520.)*.30; float k=min(uM.w,1.)*(1.-.88*uM.y)*(1.-gap)*uPres; gl_FragColor=vec4(c*k,fr*.12*k); }`
  }), 5))
  const lamp = [0, 1].map(() => { const g = makeGlow(u, S, { rays: .5 }); g.scale.setScalar(1.5); return g })
  // the many
  await breathe(); const g0 = lighter(fig.geo, .085), ig = new THREE.InstancedBufferGeometry(); ig.index = g0.index; for (const k of ['position', 'normal']) ig.setAttribute(k, g0.attributes[k]); ig.setAttribute('iAt', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: CROWD }, (_, i) => { const [x, z] = seat(i); return [i, x, z, i ? Math.sin(i * 12.9) * 3 : 0] }).filter(q => q[2] < 3.1).flat()), 4)); ig.instanceCount = ig.attributes.iAt.count
  const crowd = mesh(ig, new Shader({
    uniforms: { uTime: S.uTime, uPres: u.uPres, uKey: S.uKey, uHead: F.uHead, uTune: F.uTune, uMany: F.uMany, uOff: F.uOff, uSway: F.uSway }, ...OVER, depthWrite: true,
    vertexShader: NOISE + `attribute vec4 iAt; uniform float uTime; ${FLOW} varying vec3 vW,vN,vO,vH; varying float vL; void main(){ vL=lifeOf(iAt.x); vH=hueOf(.10+.80*hash11(iAt.x*5.3)); vO=position; float c=cos(iAt.w),s=sin(iAt.w); mat3 T=mat3(c,0.,-s,0.,1.,0.,s,0.,c); vec3 p=T*position*${f3(SMALL)}+vec3(iAt.y,${f3(SEA_Y + .93 * SMALL)},iAt.z); vN=T*normal; vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); if(vL*uMany<.01) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: NOISE + /* glsl */`varying vec3 vW,vN,vO,vH; varying float vL; uniform float uTime,uPres,uMany; uniform vec3 uKey; void main(){ float x=uPres*vL*smoothstep(.45,1.,uMany)*1.3-vnoise(vO*6.)*.95-.10; if(x<0.||vW.y<${f3(SEA_Y - .02)}) discard; float edge=1.-smoothstep(0.,.16,x); vec3 V=normalize(cameraPosition-vW), N=normalize(vN); float nv=abs(dot(N,V)), fr=pow(1.-nv,2.4); vec3 h=vO-vec3(0.,.66,.02), q=vO-vec3(0.,.05,0.);
      vec3 warm=mix(vH,vec3(1.,.74,.42),.55), c=vec3(.020,.026,.060)*(.4+.6*N.y)+vH*fr*.40+warm*(exp(-dot(h,h)*9.)*1.5+exp(-dot(q,q)*3.)*.34)*vL*vec3(1.,.82,.66)+vec3(1.,.82,.56)*edge*edge*1.3; c*=exp(-max(distance(cameraPosition,vW)-9.,0.)*.10); gl_FragColor=vec4(c,1.); }`
  }), 3)
  group.add(a, b, ...glass, ...lamp, crowd); for (const g of glass) g.visible = false

  const [A, B] = pair(N), G = N * .20 | 0, [sA] = seeds(G), D = N * .10 | 0
  for (let i = 0; i < N; i++) {
    if (!(i & 4095)) await breathe()
    if (i < G) { const j = Math.floor(Math.pow(Math.random(), 1.25) * CROWD), an = Math.random() * TAU, r = .72 * Math.sqrt(Math.random()); set(A, i, sA[i * 4], sA[i * 4 + 1], sA[i * 4 + 2], 0); set(B, i, Math.random(), j, Math.sin(an) * r, Math.cos(an) * r) }
    else if (i < G + D) { set(A, i, gauss() * 3.6, Math.random() * 5 - 1.35, gauss() * 2.6 - .6, 9); set(B, i, Math.random(), Math.random(), Math.random(), 0) }
    else grain(A, B, i)
  }

  const cur = { ...REST }, two = { c: .66, dream: 0 }, col = new THREE.Color(), VIO = new THREE.Color(.52, .34, 1), GOLD = new THREE.Color(1, .56, .24), WHITE = new THREE.Color(1, .80, .52), gz = new THREE.Vector3(0, .2, 0)
  let stepNow = -1, tour = 0, drop = 0
  const dial = world.dial = { v: 2, to: 2, touched: false, slide: false, at: 2, lit: .5 } // slide: the control on the page has hold of it
  const scene = {
    A, B, group, turn: 0, quiet: 1, uniforms: { uHead: F.uHead, uTune: F.uTune, uMany: F.uMany, uOff: F.uOff, uSway: F.uSway, uDome: dome, uMind: mind, uFlow: F.uAmp },
    enter() { Object.assign(cur, REST); stepNow = -1 },
    glsl: FLOW + 'uniform vec4 uDome[2],uMind[2]; uniform float uFlow;' + WORLD.replace('SEA', f3(SEA_Y)) + /* glsl */`
      void scene(){ float k=aA.w; int j=aSeed.z<.5?0:1; S=.0085; K=.2;
        if(k<.5){ // grains that are carried along the lines
          float t=fract(aB.x+uTime*(.045+.035*aSeed.w)), y=mix(${f3(TOP)},${f3(LOW + .03)},t), took,near; vec2 s=seatOf(aB.y); vec3 q=lineAt(vec4(aA.xyz,aSeed.w),vec4(s+aB.zw,aB.y,.58),y,took,near);
          float H=uHead[j].y; P=q; C=mix(hueOf(aA.z),vec3(1.,.92,.80),.35)*(.10+1.1*pow(aSeed.w,5.))*(1.+took*(1.+5.*near))*smoothstep(0.,.12,t)*smoothstep(1.,.94,t)*uFlow; if(took>.5&&uMany<.5) C*=exp(min(y-H,0.)*4.); S=.0085+.003*near; }
        else if(k>8.5){ float tw=pow(.5+.5*sin(uTime*(.4+aB.x)+aB.y*70.),6.); P=aA.xyz+wob(aA.xyz,uTime*.2)*.2; C=mix(vec3(.62,.72,1.),vec3(1.,.82,.62),aB.z)*(.02+.34*tw)*uFlow; }
        else { place(uDome[j],uMind[j]); C*=1.-uMany; O*=1.-uMany; if(uMind[j].w<.004||uMany>.995){ C=vec3(0.); O=0.; } }
        if(P.y<${f3(SEA_Y - .012)}) C*=0.; }`,
    update(t, dt, s) {
      const ch = world.ch, k = ch.lab ? ch.step : stepNow, o = s.o, d = s.doubt, T = { ...REST }; let c2 = .66, dream2 = 0
      if (k !== stepNow) { stepNow = k; tour = 0; if (k === 2) Object.assign(dial, { v: 2, to: 2, at: 2, touched: false }) }
      if (k === 0) { T.R = .55 * world.st.att + 1.15 * o; T.w = 3; T.amp = 1.05 + .3 * o; if (world.st.att > .5 && t > drop) { drop = t + .55; world.ripple(gz.x, gz.z, .7) } } // the sea feels where it comes down
      if (k === 1) { T.body = 1; T.lit = o; T.R = 1.22 * o; T.w = .42; T.c = .62 }
      if (k === 2) { // the dial turns by itself until somebody takes hold of it, and falls into place when they let go
        const p = world.ptr; if (p.down && !dial.slide) { if (dial.px !== undefined && p.moved > .012) { dial.touched = true; dial.to = Math.min(3, Math.max(0, dial.to + (p.x - dial.px) * (world.cam.aspect < 1 ? 1.7 : 2.6))) } dial.px = p.x } else { dial.px = undefined; if (!dial.slide) dial.to = damp(dial.to, Math.round(dial.to), 5, dt) }
        if (!dial.touched) { tour += dt; dial.to = [2, 1, 0, 1, 2, 3][Math.floor(tour / 5.2) % 6] }
        dial.v = damp(dial.v, dial.to, dial.touched ? 9 : 1.6, dt)
        const i = Math.min(2, Math.floor(dial.v)), e = smooth(dial.v - i), q = STATIONS[i], r = STATIONS[i + 1], off = Math.abs(dial.v - Math.round(dial.v)), hiss = smooth((off - .10) / .24); dial.at = off < .22 ? Math.round(dial.v) : -1; dial.lit = smooth(dial.v / 3) * (1 - hiss)
        for (const n in q) T[n] = mix(q[n], r[n], e); T.w = Math.exp(mix(Math.log(q.w), Math.log(r.w), e)); T.body = 1; T.broken = .62 * hiss; T.R *= 1 - .45 * hiss
      }
      if (k === 3) { Object.assign(T, { body: 1, lit: 1, world: 1, R: .95, w: .20, broken: o * (1 - d) }) }
      if (k === 4) { Object.assign(T, { body: 1, lit: 1, world: 1, R: .80, w: .20, duo: 1, sync: o, send: .30 + .85 * o }); c2 = mix(.17, .66, o); dream2 = 1 - smooth(o * 1.3) }
      if (k === 5) { Object.assign(T, { body: 1, lit: 1, many: 1, off: o * (1 - d), amp: 1.05 + 1.1 * o, w: 3 }) }
      if (k < 0) T.body = cur.body
      for (const n in REST) cur[n] = damp(cur[n], T[n], PACE[n] ?? 2.4, dt); two.c = damp(two.c, c2, 2.4, dt); two.dream = damp(two.dream, dream2, 2.6, dt)
      world.flow.amp2 = damp(world.flow.amp, ch.lab ? cur.amp * (1 - d) : world.flow.want, 1.9, dt); world.hiss = cur.broken

      // ---- where everybody sits
      const body = smooth(cur.body), many = smooth(cur.many), duo = smooth(cur.duo) * (1 - many), syn = smooth(cur.sync), apart = duo * mix(.74, .48, syn), size = SZ * mix(1, .74, duo) * mix(1, SMALL / SZ, many), [sx, sz] = seat(0)
      const calm = 1 - .16 * cur.broken * (.5 + .5 * Math.sin(t * 31) * Math.sin(t * 17)), beat = .95 + .05 * Math.sin(t * 1.4)
      if (k === 0 || body < .999) gz.lerp(world.gaze, 1 - Math.exp(-dt * 9)); gz.y = Math.max(gz.y, SEA_Y + .1)
      folk.forEach((p, j) => {
        const x = (j ? 1 : -1) * apart + many * sx, z = many * sz, y = SEA_Y + .93 * size, h = SEA_Y + 1.62 * size, w = p.u, dream = mix(j ? two.dream : cur.dream, cur.dream, 1 - duo)
        p.position.set(x, y, z); p.scale.setScalar(size); w.uShow.value = (j ? smooth(cur.duo * 1.6 - .35) * (1 - smooth(many * 1.6)) : smooth(cur.body * 1.1) * (1 - smooth(many * 2.4 - 1.3))); p.visible = w.uShow.value > .01
        const H = F.uHead.value[j], U = F.uTune.value[j]; H.set(mix(gz.x, x, body), mix(gz.y, h, body), mix(gz.z, z, body), cur.R * mix(1, .88, duo) * calm); U.set(j ? mix(cur.c, two.c, duo) : cur.c, cur.w, cur.g, mix(.22, 1.7 / (1 + .9 * cur.R * cur.R), body))
        col.copy(GOLD).lerp(VIO, dream).lerp(WHITE, cur.clear); const lit = cur.lit * beat * calm * (dream > 0 && j ? mix(1, .75, dream) : 1), wide = mix(.15, .42, cur.clear) * (size / SZ)
        w.uIn.value.set(x, mix(h, y + .1, cur.clear * .5), z + .03, wide + .05 * cur.lit); w.uInC.value.set(col.r, col.g, col.b).multiplyScalar(1.75 * lit); w.uOut.value.set(x, h + 1.1, z + .3); w.uOutC.value.set(col.r, col.g, col.b).multiplyScalar(.55 * lit * cur.world + (.10 + .24 * (1 - Math.min(lit, 1))) * cur.amp * (1 - d)); w.uRim.value.set('#b4bfff').lerp(col, .35 * Math.min(lit, 1))
        const L = lamp[j]; L.position.set(x, h + .02 * size, z + .04); L.u.uC.value.copy(col).lerp(WHITE, .35); L.u.uA.value = (j ? duo * .8 : 1) * (1 - many) * (.10 * lit + .16 * cur.clear * lit); L.scale.setScalar(mix(1.5, 3.4, cur.clear) * mix(1, .75, duo))
        // the domes: one each, until they agree. Then it is one and the same
        const D = dome.value[j], M = mind.value[j]; D.set((j ? 1 : -1) * duo * .74 * (1 - syn), 0, mix(mix(1, .62, duo), 1.10, duo * syn) * mix(1, .5, many) * (1 + .5 * cur.clear), 0); M.set(dream, cur.clear, cur.broken, cur.world * body * (1 - many) * (.96 + .04 * Math.sin(t * .9 + j)))
        glass[j].visible = M.w > .01 && (!j || (duo > .02 && syn < .97))
      })
      F.uMany.value = cur.many; F.uOff.value = cur.off; F.uSend.value = cur.send * duo; F.uBreak.value = cur.broken; crowd.visible = cur.many > .02
    }
  }
  return scene
}
