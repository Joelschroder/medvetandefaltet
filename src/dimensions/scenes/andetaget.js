import * as THREE from 'three'
import { onMesh, pair, body, set, gauss, ball, breathe, sampler, makeYou, makeGlow, V, SEA_Y, TAU, lerp, step, clamp } from '../../thinkers/kit.js'

// One breath. Hold while you breathe in: what was light in the leaves goes in through the nose and down, and lights the lungs. Let go, and it returns.
// The tree in the chest and the tree outside are drawn by the same rule: gather the tips, go towards the middle of them, split in two, and again.
// For every whole breath the glass around you grows a little thinner. The objection: the tree goes dark. A chest that moves and a heart that slows down, and that is all.
const SZ = .92, Y0 = SEA_Y + .93 * SZ, L = 32, ROWS = 320, f = x => x.toFixed(3)
const world3 = p => [p[0] * SZ, p[1] * SZ + Y0, p[2] * SZ]
// the rule. p: from where, pts: what it has to reach. Gives branches, and the way to each tip
function reach(p, pts, w, o, k = 0, seg = [], ways = [], way = [p]) {
  const c = [0, 1, 2].map(q => pts.reduce((s, x) => s + x[q], 0) / pts.length)
  if (pts.length === 1) { seg.push({ a: p, b: pts[0], w0: w, w1: w * .4, k }); ways.push([...way, pts[0]]); return { seg, ways } }
  const g = o.go(k), b = p.map((x, q) => lerp(x, c[q], g) + (k ? (Math.random() - .5) * o.bend * Math.hypot(c[0] - p[0], c[1] - p[1], c[2] - p[2]) : 0)), n = o.n ?? 3; let a = p
  for (let i = 1; i <= n; i++) { const t = i / n, m = p.map((x, q) => lerp(x, b[q], t) + (i < n ? (Math.random() - .5) * o.bend * .25 * Math.abs(b[1] - p[1] + .02) : 0)); seg.push({ a, b: m, w0: lerp(w, w * .76, (i - 1) / n), w1: lerp(w, w * .76, t), k }); a = m }
  const v = [0, 1, 2].map(q => pts.reduce((s, x) => s + (x[q] - c[q]) ** 2, 0)), ax = v.indexOf(Math.max(...v)), s = [...pts].sort((x, y) => x[ax] - y[ax]), h = s.length * (.38 + .24 * Math.random()) | 0 || 1
  reach(b, s.slice(0, h), w * .74, o, k + 1, seg, ways, [...way, b]); reach(b, s.slice(h), w * .74, o, k + 1, seg, ways, [...way, b]); return { seg, ways }
}
const even = way => { // the same way, in equal steps
  const d = [0]; for (let i = 1; i < way.length; i++) d.push(d[i - 1] + Math.hypot(...way[i].map((x, q) => x - way[i - 1][q])))
  let j = 0; return Array.from({ length: L }, (_, i) => { const t = i / (L - 1) * d.at(-1); while (j < d.length - 2 && d[j + 1] < t) j++; const k = (t - d[j]) / (d[j + 1] - d[j] || 1); return way[j].map((x, q) => lerp(x, way[j + 1][q], clamp(k, 0, 1))) })
}
export async function build({ N, S, u, fig, world }) {
  fig = onMesh(fig)
  const [A, B] = pair(N), n = fig.pos.length / 3, inside = (c, r) => { const d = ball(Math.cbrt(Math.random())); return c.map((x, q) => x + d[q] * r[q]) }
  // ---- the lungs. The left one leaves room for a heart
  const lobes = [-1, 1].map(s => Array.from({ length: ROWS / 2 }, () => { let p; do p = inside([s * .112, .080, -.005], [.082, .225, .080]); while (s > 0 && p[0] < .10 && p[1] < .08 && p[2] > 0); p[0] += s * (.030 * step(.25, -.10, p[1]) - .030 * step(.12, .30, p[1])); return p }))
  const fork = [0, .245, -.010], nose = [0, .655, .125], neck = [[0, .60, .085], [0, .53, .010], [0, .38, -.012]], o = { go: k => k ? .52 : .42, bend: .16 }, lung = lobes.map(pts => reach(fork, pts, .0125, o)), ways = lung.flatMap(l => l.ways.map(w => even([nose, ...neck, ...w]))), lungSeg = [...lung.flatMap(l => l.seg), ...[...neck, fork].slice(1).map((b, i) => ({ a: neck[i], b, w0: .015, w1: .015, k: 0 }))]
  await breathe()
  const half = new Uint16Array(ROWS * L * 4), H = THREE.DataUtils.toHalfFloat; ways.forEach((w, r) => w.forEach((p, i) => { const q = world3(p), j = (r * L + i) * 4; half[j] = H(q[0]); half[j + 1] = H(q[1]); half[j + 2] = H(q[2]); half[j + 3] = 15360 }))
  const tex = new THREE.DataTexture(half, L, ROWS, THREE.RGBAFormat, THREE.HalfFloatType); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true
  // ---- the tree, by the same rule
  const PUFF = [[[-.62, .98, -.75], [.66, .46, .60]], [[.12, 1.34, -.62], [.78, .52, .66]], [[.78, 1.00, -.60], [.60, .42, .56]], [[-.12, .92, -.95], [.70, .40, .50]], [[-1.02, .70, -.55], [.40, .28, .40]], [[1.12, .70, -.40], [.34, .24, .34]]]
  const crown = Array.from({ length: 900 }, () => { let p; do p = inside(...PUFF[Math.random() * PUFF.length | 0]); while (p[1] < .34); return p }), tree = reach([-.80, SEA_Y - .02, -1.0], crown, .075, { go: k => k ? .50 : .62, bend: .14, n: 5 })
  await breathe(); const wood = sampler(tree.seg, .010), pipes = sampler(lungSeg, .006), leaves = tree.ways.map(w => w.at(-1))
  for (let i = 0; i < N; i++) {
    if (!(i & 4095)) await breathe(); const k = Math.random()
    if (k < .20) { const [p, d, s] = wood(); set(A, i, ...p, s.k); set(B, i, ...d, 0) }
    else if (k < .28) { const [p, d, s] = pipes(); set(A, i, ...world3(p), s.k); set(B, i, ...d, 1) }
    else if (k < .74) { const l = leaves[Math.random() * leaves.length | 0], d = ball(.085 * Math.cbrt(Math.random())); set(A, i, l[0] + d[0], l[1] + d[1] * .7, l[2] + d[2], Math.random()); set(B, i, (Math.random() * ROWS | 0) + .5, Math.random(), Math.random(), 2) }
    else if (k < .84) body(A, B, i, fig, 3, Math.random(), Math.random() * n | 0)
    else if (k < .90) { const a = Math.random() * TAU; set(A, i, Math.cos(a), Math.sin(a), gauss(), Math.random()); set(B, i, Math.random(), Math.random(), Math.random(), 4) }
    else { set(A, i, gauss() * 2.8, Math.random() * 4.6 - 1.3, gauss() * 2.4, 0); set(B, i, Math.random(), Math.random(), Math.random(), 5) }
  }
  const you = makeYou(fig.geo, S, u, { solid: .5 }), U = you.u, glow = makeGlow(u, S, { rays: .25 }), group = new THREE.Group(); you.scale.setScalar(SZ); you.position.y = Y0; U.uBody.value.set('#14252a'); U.uRim.value.set('#c8e8d4'); glow.position.set(0, Y0 + .09 * SZ, .05); group.add(you, glow)
  const air = V(0), thin = V(0), heart = V(0), flow = V(0), un = { uWay: V(tex), uAir: air, uThin: thin, uHeart: heart, uFlow: flow }
  let b = 0, dir = 1, mine = 0, rest = 0, whole = 0, full = false, beat = 0
  const scene = {
    A, B, group, turn: 0, quiet: 1, wind: 0, uniforms: un, enter() { b = 0; dir = 1; mine = 0; whole = 0; full = false; thin.value = 0 }, dispose() { tex.dispose() },
    glsl: /* glsl */`
      uniform sampler2D uWay; uniform float uAir,uThin,uHeart,uFlow;
      const vec3 NOSE=vec3(${world3(nose).map(f).join(',')}), CHEST=vec3(0.,${f(Y0 + .09 * SZ)},0.);
      vec3 way(float row,float s){ return texture2D(uWay,vec2((clamp(s,0.,1.)*${f(L - 1)}+.5)/${f(L)},row/${f(ROWS)})).xyz; }
      vec3 swell(vec3 p){ vec3 d=p-CHEST; return CHEST+d*(1.+uAir*vec3(.13,.07,.13)*smoothstep(.36,.14,abs(d.y))); }
      void scene(){ float k=aB.w; S=.0074; K=.3; M=.6; float dark=1.-uDoubt; vec3 leaf=mix(vec3(.46,.95,.62),vec3(1.,.90,.52),aB.z), warm=mix(vec3(1.,.60,.40),vec3(1.,.86,.62),aSeed.w);
        if(k<.5){ P=aA.xyz; float hi=smoothstep(-1.4,1.8,P.y); P+=wob(P*.8,uTime*.25)*.035*hi; vec3 V=normalize(cameraPosition-P); float nv=abs(dot(aB.xyz,V)); C=mix(vec3(.86,.70,.50),vec3(.50,.86,.66),smoothstep(3.,8.,aA.w))*(.040+.24*pow(1.-nv,2.)+.10*max(dot(aB.xyz,uKey),0.)+.16*pow(aSeed.w,6.))*mix(1.5,.70,smoothstep(2.,8.,aA.w))*mix(1.,.62,uAir)*mix(1.,.06,uDoubt); S=.0080; }
        else if(k<1.5){ P=swell(aA.xyz)+aB.xyz*.002; C=mix(vec3(.55,.75,.80),vec3(1.,.66,.46),.25+.75*uAir)*(.055+.20*pow(aSeed.w,2.))*(.6+1.1*uAir)*(1.-.04*aA.w); S=.0056; }
        else if(k<2.5){ // the air: from its leaf, in through the nose, down to its own place in the lungs, and the same way back
          float t=clamp(uAir*1.62-aA.w*.62,0.,1.), out1=clamp(t/.52,0.,1.), in1=clamp((t-.52)/.48,0.,1.); vec3 q=aA.xyz+wob(aA.xyz*.8,uTime*.25)*.035+wob(aA.xyz*3.,uTime*.6)*.012; 
          vec3 mid=mix(q,NOSE,.55)+vec3(0.,.16,.62)+(vec3(aB.y,aB.z,aSeed.w)-.5)*.34; float g=out1*out1*(3.-2.*out1); vec3 a=mix(mix(q,mid,g),mix(mid,NOSE,g),g); float tight=1.-smoothstep(.55,1.,g); a+=wob(q*2.+uTime*.1,uTime*.4)*.10*g*tight;
          vec3 c=way(aB.x,in1), d=(hash31(aSeed.x*917.)-.5); float end=smoothstep(.86,1.,in1); c=swell(c+d*mix(.010,.034,end)); P=t<.52?a:c;
          float going=smoothstep(0.,.05,t)*smoothstep(1.,.95,t), here=1.-smoothstep(.0,.10,t); float tw=.6+.4*sin(uTime*(1.+aB.y)+aB.z*50.);
          C=leaf*here*(.030+.80*pow(aSeed.w,7.)*tw+.05*aSeed.w)+vec3(.86,1.,.94)*going*(.05+.40*pow(aSeed.w,4.))*(.35+.65*uFlow)*mix(1.,.30,step(.52,t))+warm*end*(.009+.26*pow(aSeed.w,7.)*(.7+.3*uHeart)); C*=mix(1.,smoothstep(.36,.56,t),uDoubt); S=mix(.0084,.0066,smoothstep(.4,.6,t)); }
        else if(k<3.5){ // the skin, which is thinner than you think
          vec3 p=aA.xyz*${f(SZ)}+vec3(0.,${f(Y0)},0.), n=aB.xyz; float off=uThin*pow(aA.w,3.)*(.10+.30*uAir); P=p+n*off+wob(p*2.+3.,uTime*.4)*off*1.6; vec3 V=normalize(cameraPosition-P); float nv=dot(n,V); C=mix(vec3(.66,.92,.84),vec3(1.,.84,.62),aSeed.w)*pow(1.-abs(nv),1.6)*(.05+.13*uThin)*(.4+aSeed.w); S=.0070; }
        else if(k<4.5){ float R=mix(.86,1.42,uAir)+aA.z*.006*(1.+3.*pow(aB.x,8.)); P=vec3(aA.x*R,${f(SEA_Y + .012)},aA.y*R); C=mix(vec3(.70,1.,.86),vec3(1.,.84,.58),uAir)*(.05+.30*pow(aSeed.w,3.))*(.5+.5*uFlow+.3*uAir); S=.0070; }
        else { float tw=pow(.5+.5*sin(uTime*(.4+aB.x)+aB.y*70.),6.); P=aA.xyz+wob(aA.xyz,uTime*.2)*.25; P+=normalize(CHEST+vec3(0.,.3,0.)-P)*uAir*.14; C=mix(vec3(.60,.95,.80),vec3(1.,.86,.62),aB.z)*(.012+.30*tw)*mix(1.,.2,uDoubt); }
        if(P.y<${f(SEA_Y)}) C*=0.; }`,
    update(t, dt, s) {
      // your own breath, if you want to. Otherwise it breathes by itself, as it always does
      if (world.ptr.down) { mine = 9; dir = 1 } else if ((mine -= dt) > 0) dir = -1; else if (b >= 1 && (rest += dt) > .5) { dir = -1; rest = 0 } else if (b <= 0 && (rest += dt) > .9) { dir = 1; rest = 0 }
      const was = b; b = clamp(b + dir * dt / (dir > 0 ? 4.2 : 6), 0, 1); if (s.pres < .7) b = 0
      if (b >= .98) full = true; if (b <= .02 && full) { full = false; whole = Math.min(3, whole + 1) }
      const going = b === was ? 0 : 1, a = air.value = b * b * (3 - 2 * b); flow.value += (going - flow.value) * (1 - Math.exp(-dt * 4)); thin.value += (whole / 3 * (1 - s.doubt) - thin.value) * (1 - Math.exp(-dt * .8)); scene.wind = (.022 + .10 * Math.sin(Math.PI * b)) * flow.value * s.pres * (dir > 0 ? 1 : .8)
      // the heart is a little quicker on the way in, and slower on the way out
      beat += dt * (going && dir > 0 ? 1.25 : .82); const h = beat % 1; heart.value = Math.exp(-h * 9) + .55 * Math.exp(-Math.abs(h - .26) * 16)
      const w = .8 + .2 * heart.value; U.uSolid.value = lerp(.5, .16, thin.value); U.uIn.value.set(0, Y0 + .10 * SZ, .02, .10 + .13 * a); U.uInC.value.set(1, .60, .40).multiplyScalar((.40 + 1.0 * a) * w); U.uOut.value.set(-.2, 1.5, .4); U.uOutC.value.set(.62, 1, .74).multiplyScalar(.75 * (1 - a) * (1 - s.doubt) + .1)
      glow.scale.setScalar(.8 + .8 * a); glow.u.uC.value.setRGB(1, lerp(.45, .70, a), lerp(.36, .42, a)); glow.u.uA.value = (.030 + .085 * a) * w
    }
  }
  return scene
}
