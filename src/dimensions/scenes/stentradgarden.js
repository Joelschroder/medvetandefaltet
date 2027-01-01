import * as THREE from 'three'
import { pair, set, gauss, breathe, mesh, NOISE, Shader, V, SEA_Y, TAU, lerp, clamp, step, rng, fbm } from '../../thinkers/kit.js'
import { makeSea } from '../../sea.js'
import { sculpt, ell, smax } from '../sculpt.js'

// Fifteen stones in raked gravel, as in Ryoanji. The gravel lies in rings around them, like water that somebody stopped.
// You walk around them with your finger. Every stone you can see carries a light. The layout is worked out so that there is always one you cannot see:
// what is hidden is measured anew on every frame, from where you stand. When one light is lit, another goes out.
// The objection looks from above. All fifteen are there. One stone stands behind another, and that is the whole secret.
//               x      z     half width, height, half depth
const STONES = [[-2.12,-0.2,0.27,0.5,0.2],[-1.02,-1.02,0.36,0.24,0.17],[0.22,-0.66,0.25,0.32,0.18],[1.32,-1.06,0.3,0.26,0.16],[2.06,0.02,0.23,0.38,0.19],[-1.89,0.27,0.19,0.14,0.14],[-2.2,0.29,0.13,0.11,0.11],[-1.67,-0.03,0.11,0.09,0.1],[-2.41,0.02,0.12,0.12,0.1],[-1.44,-1.47,0.1,0.09,0.09],[0.46,-1.1,0.16,0.12,0.13],[0.21,-1.06,0.1,0.08,0.09],[1.72,-1.34,0.12,0.1,0.1],[2.08,0.44,0.19,0.14,0.15],[1.71,-0.26,0.12,0.1,0.11]]
const SUN = new THREE.Vector3(-.62, .40, -.68).normalize(), BOX = [-3.25, -2.15, 3.25, 1.55], f = x => x.toFixed(3), N15 = STONES.length

// does the straight line from p towards e pass through stone q? gives how far along, or 0
const through = (p, d, q) => { const ox = (p[0] - q[0]) / q[2], oy = p[1] / q[3], oz = (p[2] - q[1]) / q[4], ex = d[0] / q[2], ey = d[1] / q[3], ez = d[2] / q[4], a = ex * ex + ey * ey + ez * ez, b = ox * ex + oy * ey + oz * ez, c = ox * ox + oy * oy + oz * oz - .94, D = b * b - a * c; if (D <= 0) return 0; const t = (-b - Math.sqrt(D)) / a; return t > -1e-4 && (-b + Math.sqrt(D)) / a > 5e-4 ? Math.max(t, 1e-4) : 0 }
const SKIN = STONES.map(s => Array.from({ length: 36 }, (_, n) => { const a = (n % 12) / 12 * TAU, h = [.25, .6, .92][n / 12 | 0], r = Math.sqrt(1 - h * h); return [s[0] + Math.cos(a) * s[2] * r, h * s[3], s[1] + Math.sin(a) * s[4] * r, Math.cos(a) * r / s[2], h / s[3], Math.sin(a) * r / s[4]] }))
function look(eye, i) { // how much of stone i can be seen, and who is in the way
  let n = 0, all = 0, who = -1; for (const p of SKIN[i]) { const d = [eye[0] - p[0], eye[1] - p[1], eye[2] - p[2]]; if (p[3] * d[0] + p[4] * d[1] + p[5] * d[2] <= 0) continue; all++; let hid = -1; for (let j = 0; j < N15 && hid < 0; j++) if (j !== i && through(p, d, STONES[j])) hid = j; if (hid < 0) n++; else who = hid }
  return [all ? n / all : 1, who]
}

export async function build({ N, S, u, world }) {
  const [A, B] = pair(N), group = new THREE.Group(), R = rng(15)
  // ---- the stones: rounded, with a few faces broken off, each of its own kind
  const pos = [], nrm = [], own = [], idx = []
  for (let i = 0; i < N15; i++) {
    const [x, z, a, h, c] = STONES[i], cuts = Array.from({ length: 5 }, (_, n) => { const t = R() * TAU, e = .1 + .7 * R(), m = new THREE.Vector3(Math.cos(t) / a, e / h, Math.sin(t) / c).normalize(), far = Math.hypot(m.x * a, m.y * h, m.z * c); return [m.x, m.y, m.z, far * (.74 + .16 * R())] }), seed = i * 7.3, k = Math.min(a, h, c)
    const g = await sculpt((X, Y, Z) => { let d = ell(X, Y, Z, 0, 0, 0, a * 1.06, h * 1.06, c * 1.06); for (const q of cuts) d = smax(d, X * q[0] + Y * q[1] + Z * q[2] - q[3], k * .22); d += (fbm(X * 7 + seed, Y * 9, Z * 7, 3) - .45) * k * .26; return smax(d, -Y - .04, .01) }, [-a * 1.25, -.09, -c * 1.25], [a * 1.25, h * 1.25, c * 1.25], Math.max(.011, k * .075))
    const at = pos.length / 3, P = g.attributes.position.array, Q = g.attributes.normal.array; for (let n = 0; n < P.length; n += 3) { pos.push(P[n] + x, P[n + 1], P[n + 2] + z); nrm.push(Q[n], Q[n + 1], Q[n + 2]); own.push(i) } for (const n of g.index.array) idx.push(n + at); g.dispose()
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); geo.setAttribute('aI', new THREE.Float32BufferAttribute(own, 1)); geo.setIndex(idx)
  // ---- the ground: how far it is to the nearest stone, and where the low sun does not reach
  const W = 320, H = 182, px = new Uint16Array(W * H * 2), half = THREE.DataUtils.toHalfFloat
  for (let j = 0; j < H; j++) { if (!(j & 3)) await breathe(); for (let i = 0; i < W; i++) {
    const x = lerp(BOX[0], BOX[2], (i + .5) / W), z = lerp(BOX[1], BOX[3], (j + .5) / H); let d = 9, sh = 0
    for (const q of STONES) { const e = Math.hypot((x - q[0]) / q[2], (z - q[1]) / q[4]), l = (e - 1) * Math.min(q[2], q[4]) * .55 + (Math.hypot(x - q[0], z - q[1]) - Math.max(q[2], q[4])) * .45, k = Math.max(.10 - Math.abs(d - l), 0) / .10; d = Math.min(d, l) - k * k * .025 }
    for (const n of [-1, 1]) { const s = [SUN.x + .05 * n, SUN.y + .04 * n, SUN.z]; if (d < 1.1 && STONES.some(q => through([x, .002, z], s, q))) sh += .5 }
    px[(j * W + i) * 2] = half(d); px[(j * W + i) * 2 + 1] = half(sh)
  } }
  const map = new THREE.DataTexture(px, W, H, THREE.RGFormat, THREE.HalfFloatType); map.minFilter = map.magFilter = THREE.LinearFilter; map.needsUpdate = true
  const seen = V(new Float32Array(N15).fill(1)), fresh = V(new Float32Array(N15).fill(0)), stop = V(new Float32Array(N15).fill(1)), eye = V(new THREE.Vector3()), un = { uV: seen, uF: fresh, uStop: stop, uFrom: eye, uSun: V(SUN), uMap: V(map) }

  const rocks = mesh(geo, new Shader({
    uniforms: { ...un, ...S.sky, uKey: S.uKey, uPres: u.uPres, uDoubt: u.uDoubt },
    vertexShader: `attribute float aI; uniform float uV[${N15}]; varying vec3 vW,vN; varying float vL; void main(){ vL=uV[int(aI+.5)]; vN=normal; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: NOISE + /* glsl */`varying vec3 vW,vN; varying float vL; uniform vec3 uSun,uKey,uHorizon; uniform float uPres,uDoubt;
      void main(){ float y=vW.y-(${f(SEA_Y)}); vec3 q=vW*17.; vec2 e=vec2(.12,0.); float r0=fbm(q); vec3 n=normalize(normalize(vN)-vec3(fbm(q+e.xyy)-r0,fbm(q+e.yxy)-r0,fbm(q+e.yyx)-r0)*3.2), V=normalize(cameraPosition-vW);
        float sun=max(dot(n,uSun),0.), key=max(dot(n,uKey),0.), up=max(n.y,0.), fr=pow(1.-max(dot(n,V),0.),3.); float moss=smoothstep(.10,.0,y-.03*r0)*smoothstep(-.3,.5,n.y+r0*.5);
        vec3 a=mix(vec3(.060,.066,.078),vec3(.17,.165,.16),r0*r0*1.9); a=mix(a,vec3(.060,.085,.035)*(.6+r0),moss*.9);
        vec3 c=a*(vec3(1.,.80,.58)*sun*2.5+vec3(.50,.62,.90)*key*key*.55+vec3(.24,.28,.38)*(.35+.65*up)); c+=uHorizon*fr*.16*(.3+.7*up); c*=.35+.65*smoothstep(0.,.07,y);
        c+=vec3(1.,.72,.40)*smoothstep(.10,.55,y)*.0+vec3(1.,.70,.40)*up*up*vL*.05;
        if(hash13(floor(vW*90.))>smoothstep(.2,.9,uPres)) discard; gl_FragColor=vec4(c,1.); }`
  }), 1); rocks.position.y = SEA_Y; group.add(rocks)

  const water = makeSea(S, world.sea, {
    uniforms: { ...un, uPres: u.uPres, uDoubt: u.uDoubt },
    head: 'uniform sampler2D uMap; uniform vec3 uSun; uniform float uPres,uDoubt;',
    wave: '', end: /* glsl */`{
      vec2 b0=vec2(${f(BOX[0])},${f(BOX[1])}), b1=vec2(${f(BOX[2])},${f(BOX[3])}), m=(p-b0)/(b1-b0); vec2 io=min(p-b0,b1-p); float edge=min(io.x,io.y), in0=smoothstep(.16,.24,edge)*smoothstep(.25,.9,uPres);
      if(in0>.001){ const float K=${f(TAU / .088)}; vec2 t=texture2D(uMap,m).rg; vec2 e2=vec2(.012,0.);
        #define RAKE(q) (mix(cos((q).y*K),cos(texture2D(uMap,((q)-b0)/(b1-b0)).r*K),smoothstep(.335,.315,texture2D(uMap,((q)-b0)/(b1-b0)).r)))
        float h0=RAKE(p), hx=RAKE(p+e2.xy), hz=RAKE(p+e2.yx); float px2=max(length(fwidth(p)),1e-4), fine=smoothstep(.060,.022,px2);
        vec2 gg=vec2(hx-h0,hz-h0)/.012*.0125*fine*smoothstep(.0,.03,t.r); float gn=hash12(floor(p*230.)), gn2=vnoise2(p*40.); gg+=(vec2(hash12(floor(p*230.)+7.),gn)-.5)*.35*smoothstep(.02,.006,px2);
        vec3 n=normalize(vec3(-gg.x,1.,-gg.y)); float sun=max(dot(n,uSun),0.)*(1.-.88*t.g), sky=.5+.5*n.y, ao=smoothstep(-.02,.16,t.r);
        vec3 al=vec3(.62,.60,.57)*(.80+.25*gn+.12*gn2)*(.86+.14*h0*fine); vec3 gc=al*(vec3(1.,.76,.52)*sun*.98+vec3(.30,.37,.54)*.50*sky)*(.35+.65*ao);
        vec3 moss=vec3(.045,.062,.026)*(.5+gn2)*(.5+sun*2.); gc=mix(gc,moss,smoothstep(.055,.02,t.r+.02*gn2)*.9);
        float vr=max(dot(reflect(-V,n),uSun),0.); gc+=vec3(1.,.74,.46)*pow(vr,10.)*.10*(1.-t.g);
        gc*=(.80+.20*smoothstep(2.9,1.2,abs(p.x)))*(1.-.42*uDoubt); gl_FragColor.rgb=mix(gl_FragColor.rgb,gc*(1.-fog*.5),in0); }
      float rim=exp(-sq((edge-.20)*16.))*step(-.3,edge); gl_FragColor.rgb*=1.-.55*rim*smoothstep(.25,.9,uPres); }`
  })

  // ---- a light above every stone that can be seen, lines of sight, dust in the evening sun
  for (let i = 0; i < N; i++) {
    if (!(i & 4095)) await breathe(); const k = Math.random(), j = i % N15, [x, z, , h] = STONES[j]
    if (k < .30) { const r = Math.pow(Math.random(), 2.6) * .085; set(A, i, x + gauss() * r, h + .11 + Math.abs(gauss()) * r * 1.7, z + gauss() * r, j); set(B, i, Math.random(), Math.random(), r / .085, 0) }
    else if (k < .36) { const a = Math.random() * TAU; set(A, i, x, h + .11, z, j); set(B, i, Math.cos(a), Math.sin(a), Math.random(), 1) }
    else if (k < .74) { set(A, i, x, h * .8, z, j); set(B, i, gauss() * .004, gauss() * .004, Math.random(), 2) }
    else { set(A, i, gauss() * 3.4, Math.random() * 3.2, gauss() * 2.6 - .8, 0); set(B, i, Math.random(), Math.random(), Math.random(), 3) }
  }
  const lit = new Float32Array(N15).fill(1), was = new Uint8Array(N15).fill(1); let first = 1
  const self = {
    A, B, group, water, turn: 0, quiet: 1, uniforms: un, rang: { n: 0, m: 8, g: .03 }, dispose() { map.dispose() }, enter() { first = 1 },
    glsl: /* glsl */`
      uniform float uV[${N15}],uF[${N15}],uStop[${N15}]; uniform vec3 uFrom;
      void scene(){ float k=aB.w; K=.35; S=.0066; int j=int(aA.w+.5); float y0=${f(SEA_Y)}; vec3 warm=vec3(1.,.74,.42);
        if(k<.5){ float v=max(uV[j],uDoubt); float fl=.86+.14*sin(uTime*(2.+aB.x*2.)+aA.w*9.); P=vec3(aA.x,y0+aA.y,aA.z)+vec3(sin(uTime*.9+aA.w),0.,cos(uTime*.7+aA.w*2.))*.008; P.y+=.03*(1.-v)*aB.y*6.; C=mix(vec3(1.,.90,.70),warm,aB.z)*(.030+.20*(1.-aB.z))*v*fl*(1.+2.*uF[j]); C*=.4+aSeed.w; S=.0072; }
        else if(k<1.5){ float r=(1.-uF[j])*.42; P=vec3(aA.x,y0+aA.y,aA.z)+vec3(aB.x,0.,aB.y)*r; P.y+=.01*aB.z; C=warm*.55*uF[j]*uF[j]*(1.-uDoubt)*(.3+aSeed.w); S=.0060; }
        else if(k<2.5){ // lines of sight, from where you stood
          vec3 a=vec3(aA.x,y0+aA.y,aA.z); float t=aB.z*aB.z*.9, on=smoothstep(0.,.9,uDoubt), hid=1.-step(.5,uStop[j]), len=distance(a,uFrom); P=mix(a,uFrom,t)+vec3(aB.x,aB.y,0.); float pu=pow(.5+.5*sin(len*t*2.2-uTime*1.6+aA.w),8.);
          float past=step(len*t,-uStop[j]); C=mix(warm*(.10+.30*pu),mix(vec3(.40,.55,1.)*(.06+.10*pu),vec3(.50,.70,1.)*(.60+1.2*pu),past),hid)*on*(.35+aSeed.w)*smoothstep(1.,.6,aB.z); S=.0070; }
        else { float tw=pow(.5+.5*sin(uTime*(.3+aB.x)+aB.y*70.),5.); P=vec3(aA.x,y0+aA.y,aA.z)+wob(aA.xyz,uTime*.2)*.3; C=mix(vec3(1.,.80,.56),vec3(.7,.78,1.),aB.z)*(.006+.12*tw)*(1.-.6*uDoubt); S=.0060; }
      }`,
    update(t, dt, s) {
      const c = s.w.cam.position, e = [c.x, c.y - SEA_Y, c.z]; if (s.doubt < .02) eye.value.copy(c); const at = s.w.doubt ? [eye.value.x, eye.value.y - SEA_Y, eye.value.z] : e
      let came = -1; for (let i = 0; i < N15; i++) {
        const [v, who] = look(at, i), on = was[i] ? v > .03 : v > .12; if (on && !was[i] && !first) { fresh.value[i] = 1; came = i } was[i] = on ? 1 : 0
        seen.value[i] += ((on ? 1 : 0) - seen.value[i]) * (1 - Math.exp(-dt * (on ? 5 : 3.2))); fresh.value[i] = Math.max(0, fresh.value[i] - dt / 1.5)
        if (s.w.doubt) { stop.value[i] = on ? 1 : who < 0 ? 1 : -Math.max(.05, (() => { const q = STONES[i], p = [q[0], q[3] * .8, q[1]], d = [at[0] - p[0], at[1] - p[1], at[2] - p[2]], l = Math.hypot(...d); return through(p, d.map(x => x / l), STONES[who]) || .2 })()) }
      }
      first = 0; if (came >= 0 && s.pres > .6) { self.rang.n++; self.rang.m = [8, 9, 10, 12, 40 / 3, 16, 18, 20][came % 8]; self.rang.g = .035 }
      self.count = was.reduce((a, b) => a + b, 0)
    }
  }
  return self
}
