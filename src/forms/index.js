import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { awaken, AWARE_FRAG } from '../matter.js'
import { NOISE, Shader } from '../glsl.js'
import { samplePoints, alloc, put, gauss, rng, breathe } from './sample.js'

const { sin, cos, PI, sqrt, abs, pow, min, max, random, floor, exp } = Math
const TAU = PI * 2
const V3 = (x, y, z) => new THREE.Vector3(x, y, z)
const mixc = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t)

// ---------------------------------------------------------------- atom
async function atom({ N, shared }) {
  const R = rng(4), root = new THREE.Group()
  // nucleus, packed by relaxation
  const n = 16, q = Array.from({ length: n }, () => V3(R() - .5, R() - .5, R() - .5).multiplyScalar(.3)), rad = .062
  for (let it = 0; it < 300; it++) {
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) {
      const d = q[i].clone().sub(q[j]), l = d.length()
      if (l < rad * 1.86) { d.multiplyScalar((rad * 1.86 - l) / l * .5); q[i].add(d); q[j].sub(d) }
    }
    q.forEach(p => p.multiplyScalar(.985))
  }
  const sph = new THREE.SphereGeometry(rad, 32, 20)
  const mk = (col, em) => awaken(new THREE.MeshPhysicalMaterial({ color: col, roughness: .22, metalness: .1, clearcoat: 1, clearcoatRoughness: .08, emissive: em, emissiveIntensity: 1 }), shared)
  const groups = [[mk('#ffb35c', '#5a2405'), q.filter((_, i) => i % 2)], [mk('#b9d3ff', '#0c1c40'), q.filter((_, i) => !(i % 2))]]
  for (const [m, ps] of groups) {
    const im = new THREE.InstancedMesh(sph, m, ps.length)
    ps.forEach((p, i) => im.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p)))
    im.frustumCulled = false; root.add(im)
  }
  // electron cloud: |psi|^2 of a hydrogen 3d(z2) state, coloured by the sign of the wave function
  const o = alloc(N)
  for (let i = 0; i < N; i++) {
    if (!(i & 1023)) await breathe()
    if (i % 12 === 0) { // nucleus shimmer
      const p = q[random() * n | 0], a = random() * TAU, z = random() * 2 - 1, s = sqrt(1 - z * z), d = [s * cos(a), z, s * sin(a)]
      put(o, i, p.x + d[0] * rad, p.y + d[1] * rad, p.z + d[2] * rad, ...d, 1, .8, .55); continue
    }
    let r; do { let g = 0; for (let k = 0; k < 7; k++) g -= Math.log(random() + 1e-9); r = g * 1.5 * .08 } while (r > 1.3 + .32 * random())
    let c; do c = random() * 2 - 1; while (random() > pow(3 * c * c - 1, 2) / 4)
    const s = sqrt(1 - c * c), a = random() * TAU, lobe = 3 * c * c > 1
    const col = lobe ? mixc([.55, .8, 1], [.95, .98, 1], random() * .7) : mixc([1, .62, .36], [1, .86, .6], random() * .8)
    put(o, i, r * s * cos(a), r * c, r * s * sin(a), 0, 0, 0, ...col)
  }
  return { points: o, solid: root, tilt: .42, spin: .16, solidFade: 0, twinkle: 1, amp: .42 }
}

// ---------------------------------------------------------------- crystal
async function crystal({ N, shared }) {
  const R = rng(11), geos = []
  const shard = (h, r, dir, off) => {
    const pos = [], ring = (y, s) => Array.from({ length: 6 }, (_, i) => { const a = i / 6 * TAU + .3, k = r * s * (1 + (i % 2 ? .13 : -.06)); return V3(cos(a) * k, y, sin(a) * k) })
    const lo = ring(-h * .25, .82), hi = ring(h, 1), tip = V3((R() - .5) * r * .5, h + r * 1.75, (R() - .5) * r * .5)
    hi.forEach((p, i) => p.y += (i % 2 ? .16 : -.12) * r)
    const tri = (a, b, c) => pos.push(...a.toArray(), ...b.toArray(), ...c.toArray())
    for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; tri(lo[i], hi[i], lo[j]); tri(lo[j], hi[i], hi[j]); tri(hi[i], tip, hi[j]); tri(lo[j], V3(0, -h * .25 - r * 1.2, 0), lo[i]) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), dir.clone().normalize())); g.translate(off.x, off.y, off.z)
    g.computeVertexNormals(); geos.push(g)
  }
  shard(1.42, .27, V3(.05, 1, 0), V3(0, -.72, 0))
  for (let i = 0; i < 13; i++) {
    const a = i * 2.399 + .4, lean = .32 + .5 * (i / 13) + R() * .18, h = 1.12 - i * .055 + R() * .16
    shard(h * .92, .19 - i * .0075 + R() * .03, V3(cos(a) * lean, 1, sin(a) * lean), V3(cos(a) * .13, -.72, sin(a) * .13))
  }
  const g = mergeGeometries(geos), u = { ...shared.lights, uAware: shared.uAware, uRootInv: shared.uRootInv, uEdge: shared.uEdge, uTime: shared.uTime }
  // faceted glass: reflection + three dispersed refractions through the studio light
  const mat = side => new Shader({
    side, uniforms: u, transparent: side === THREE.BackSide,
    vertexShader: /* glsl */`uniform mat4 uRootInv; varying vec3 vN,vW,vRoot; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vRoot=(uRootInv*w).xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: NOISE + AWARE_FRAG + /* glsl */`varying vec3 vN,vW; uniform vec3 uKey,uRimCol,uSeaCol;
      float box(vec3 d,vec3 c,float s){ return smoothstep(s,s+.05,dot(d,normalize(c))); }
      vec3 studio(vec3 d){
        vec3 c=mix(vec3(.02,.035,.09),vec3(.10,.17,.30),pow(max(1.-abs(d.y-.1),0.),3.));
        c+=vec3(1.,.86,.66)*5.*box(d,uKey,.90)+vec3(.5,.72,1.)*3.2*box(d,vec3(-1.,.25,.25),.93)+vec3(.72,.62,1.)*2.6*box(d,vec3(.9,.1,-.6),.93);
        c+=vec3(1.,.8,.7)*1.4*box(d,vec3(0.,.35,-1.),.94)+uSeaCol*.9*smoothstep(.1,-1.,d.y);
        return c;
      }
      void main(){
        float e; if(awareCut(e)<0.) discard;
        vec3 V=normalize(cameraPosition-vW), N=normalize(vN)*(gl_FrontFacing?1.:-1.);
        N=normalize(N+(vec3(vnoise(vRoot*9.),vnoise(vRoot*9.+7.),vnoise(vRoot*9.+13.))-.5)*.05);
        float f=.04+.96*pow(1.-max(dot(N,V),0.),4.5);
        vec3 c=vec3(0.);
        vec3 b=normalize(N+.62*sin(N*8.3+vRoot.yzx*2.2+vRoot.zxy*3.1));
        for(int i=0;i<3;i++){ vec3 r=refract(-V,N,1./(1.42+.05*float(i))); r=reflect(r,b); c[i]=studio(r)[i]; }
        float veil=vnoise(vRoot*vec3(5.,1.6,5.))*.7+vnoise(vRoot*14.)*.3; float depth=smoothstep(-1.1,1.,vRoot.y);
        vec3 tint=mix(vec3(.34,.40,.86),vec3(.86,.93,1.),depth);
        c=c*tint*.62*(.55+.7*veil);
        c+=vec3(.42,.36,.9)*.16*smoothstep(.45,.8,veil)*(1.2-depth);
        c=mix(c,studio(reflect(-V,N))*1.05,f);
        float seam=pow(1.-abs(vnoise(vRoot*4.3+4.)*2.-1.),60.);
        c+=uEdge*seam*.22*(.5+.5*sin(uTime*.7+vRoot.y*3.));
        c+=uEdge*(e*e*4.+pow(e,8.)*12.);
        gl_FragColor=vec4(c,1.);
      }`
  })
  const root = new THREE.Group(); root.add(new THREE.Mesh(g, mat(THREE.FrontSide))); root.position.y = -.06; root.scale.setScalar(1.06)
  const o = await samplePoints(root, N, (p, n, m, c) => { const t = min(max((p.y + 1) / 2, 0), 1), k = random() * .25; c[0] = .62 + .32 * t - k; c[1] = .72 + .24 * t - k; c[2] = 1 })
  return { points: o, solid: root, spin: .13, solidFade: 1, amp: .18 }
}

// ---------------------------------------------------------------- lotus
async function lotus({ N, shared }) {
  const petal = (L, W, f0, f1, cup, az, base, curl) => {
    const U = 22, Vn = 12, P = []
    let rho = base, y = 0, prev = 0
    const prof = []
    for (let i = 0; i <= U; i++) { const u = i / U, f = f0 + (f1 - f0) * u + curl * pow(u, 5); if (i) { rho += cos(f) * L / U; y += sin(f) * L / U }; prof.push([rho, y, f]) }
    for (let i = 0; i <= U; i++) {
      const u = i / U, w = W * pow(sin(PI * pow(min(u * .97 + .03, 1), .82)), .72) * (1 - .12 * u)
      const [r, yy, f] = prof[i]
      for (let j = 0; j <= Vn; j++) {
        const v = j / Vn * 2 - 1, c = cup * v * v * w * 1.25, x = v * w
        P.push(...V3(r - sin(f) * c, yy + cos(f) * c, x).applyAxisAngle(V3(0, 1, 0), az).toArray())
      }
    }
    return { P, U, Vn }
  }
  const rows = [
    // count, length, width, closed f0,f1, open f0,f1, cup, base, y, curl
    [6, .56, .17, 1.45, 1.75, .74, 1.36, .55, .10, .10, -.1],
    [8, .80, .215, 1.42, 1.72, .52, 1.12, .50, .13, .06, -.15],
    [9, .98, .24, 1.38, 1.70, .42, .98, .44, .16, .02, -.25],
    [10, 1.06, .25, 1.34, 1.68, .17, .64, .38, .18, -.03, -.35],
    [11, 1.05, .24, 1.30, 1.66, -.04, .34, .32, .19, -.08, -.4]
  ]
  const open = [], closed = [], col = [], idx = []
  rows.forEach(([n, L, W, c0, c1, o0, o1, cup, base, dy, curl], ri) => {
    for (let k = 0; k < n; k++) {
      const az = (k + ri * .47) / n * TAU + (random() - .5) * .07, l = L * (1 + (random() - .5) * .07), j = (random() - .5) * .1
      const A = petal(l, W, o0 + j, o1 + j, cup, az, base, curl), B = petal(l, W, c0, c1, cup * 1.5, az, base * .8, 0)
      const off = open.length / 3
      for (let i = 0; i < A.P.length; i += 3) {
        open.push(A.P[i], A.P[i + 1] + dy, A.P[i + 2]); closed.push(B.P[i], B.P[i + 1] + dy, B.P[i + 2])
        const vi = i / 3, u = floor(vi / 13) / 22, v = (vi % 13) / 12 * 2 - 1
        const vein = .93 + .07 * cos(v * 26 + u * 3)
        const c = mixc(mixc([1, .93, .74], [1, .90, .90], min(u * 2.4, 1)), [.96, .32, .50], pow(max(u - .28, 0) / .72, 1.7) * (.95 - ri * .06))
        col.push(...c.map(x => pow(x * vein, 2.1)))
      }
      for (let i = 0; i < 22; i++) for (let q = 0; q < 12; q++) { const a = off + i * 13 + q; idx.push(a, a + 1, a + 13, a + 1, a + 14, a + 13) }
    }
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(open, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals()
  const gc = new THREE.BufferGeometry(); gc.setAttribute('position', new THREE.Float32BufferAttribute(closed, 3)); gc.setIndex(idx); gc.computeVertexNormals()
  g.morphAttributes.position = [gc.attributes.position]; g.morphAttributes.normal = [gc.attributes.normal]
  const petals = new THREE.Mesh(g, awaken(new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .55, sheen: 1, sheenColor: new THREE.Color('#ffd7e2'), sheenRoughness: .5 }), shared, {
    emissive: `{ vec3 kv=normalize((viewMatrix*vec4(uKeyV,0.)).xyz); float back=max(dot(-normal,kv),0.)*.55+.13; float core=exp(-dot(vRoot-vec3(0.,-.25,0.),vRoot-vec3(0.,-.25,0.))*7.); totalEmissiveRadiance+=diffuseColor.rgb*(back*.8+core*.8*vec3(1.,.72,.38)); }`
  }))
  const obc = petals.material.onBeforeCompile
  petals.material.onBeforeCompile = s => { obc(s); s.uniforms.uKeyV = shared.uKey; s.fragmentShader = 'uniform vec3 uKeyV;\n' + s.fragmentShader }
  petals.frustumCulled = false; petals.morphTargetInfluences = [0]
  const root = new THREE.Group(); root.add(petals)
  const gold = awaken(new THREE.MeshPhysicalMaterial({ color: '#ffc44d', roughness: .4, sheen: 1, emissive: '#7a3a00', emissiveIntensity: .9 }), shared)
  const pod = new THREE.Mesh(new THREE.CylinderGeometry(.125, .06, .17, 40, 1), gold); pod.position.y = .14; root.add(pod)
  const st = new THREE.InstancedMesh(mergeGeometries([new THREE.CylinderGeometry(.0035, .0045, .2, 5).translate(0, .1, 0), new THREE.CapsuleGeometry(.0085, .03, 3, 6).translate(0, .215, 0)]), gold, 120)
  const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion()
  for (let i = 0; i < 120; i++) {
    const a = i * 2.399, r = .1 + (i % 5) * .009, ln = .25 + random() * .45
    qt.setFromUnitVectors(V3(0, 1, 0), V3(cos(a) * ln, 1, sin(a) * ln).normalize())
    m4.compose(V3(cos(a) * r, .05, sin(a) * r), qt, V3(1, .85 + random() * .4, 1)); st.setMatrixAt(i, m4)
  }
  st.frustumCulled = false; st.userData.weight = .5; root.add(st)
  root.position.y = -.42; root.scale.setScalar(1.12)
  const ca = g.attributes.color, o = await samplePoints(root, N, (p, n, m, c) => {
    if (m !== petals) { c[0] = 1; c[1] = .72; c[2] = .3; return }
    const r = Math.hypot(p.x, p.z), h = min(max((r - .25) / .85, 0), 1), k = random() * .12
    const q = mixc([1, .92, .82], [.98, .42, .6], h * h); c[0] = q[0] - k * .5; c[1] = q[1] - k; c[2] = q[2] - k
  })
  let bloom = 1
  return { points: o, solid: root, spin: .07, solidFade: 1, amp: .22, update(t, dt, level) {
    bloom += ((1 - min(1, max(0, (level - .25) / .7))) * .5 - bloom) * (1 - exp(-dt * 1.1))
    petals.morphTargetInfluences[0] = bloom + .012 * sin(t * .8)
  } }
}

// ---------------------------------------------------------------- DNA
async function dna({ N, shared }) {
  const root = new THREE.Group(), T = 2.6, H = 2.5, r = .4, pts = o => Array.from({ length: 121 }, (_, i) => { const u = i / 120, a = u * TAU * T * .8 + o; return V3(cos(a) * r, (u - .5) * H, sin(a) * r) })
  const mat = awaken(new THREE.MeshPhysicalMaterial({ color: '#dfe9ff', roughness: .25, clearcoat: 1, clearcoatRoughness: .1, iridescence: .8, iridescenceIOR: 1.5 }), shared)
  const off = 2.35
  for (const o of [0, off]) { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts(o)), 240, .055, 14), mat); root.add(m) }
  const cols = ['#ff9a5a', '#5fc8ff', '#ffd36b', '#9d8bff'], n = 30, rod = new THREE.CapsuleGeometry(.026, 1, 6, 14)
  const im = new THREE.InstancedMesh(rod, awaken(new THREE.MeshPhysicalMaterial({ roughness: .3, clearcoat: .8 }), shared), n * 2)
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), R = rng(8)
  for (let i = 0; i < n; i++) {
    const u = (i + .5) / n, a = u * TAU * T * .8, y = (u - .5) * H, A = V3(cos(a) * r, y, sin(a) * r), B = V3(cos(a + off) * r, y, sin(a + off) * r), M = A.clone().lerp(B, .5), k = R() * 4 | 0
    ;[[A, M, k], [M, B, k ^ 1]].forEach(([p, s, c], j) => {
      const d = s.clone().sub(p); q.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()); m4.compose(p.clone().lerp(s, .5), q, V3(1, d.length() / 1.052, 1))
      im.setMatrixAt(i * 2 + j, m4); im.setColorAt(i * 2 + j, new THREE.Color(cols[c]))
    })
  }
  im.frustumCulled = false; im.userData.weight = 1.3; root.add(im)
  const cc = cols.map(c => new THREE.Color(c).convertLinearToSRGB().toArray()), tmp = new THREE.Color()
  const o = await samplePoints(root, N, (p, nn, m, c, qi) => { if (m === im) { im.getColorAt(qi, tmp); tmp.convertLinearToSRGB().toArray(c) } else { c[0] = .82; c[1] = .9; c[2] = 1 } })
  return { points: o, solid: root, tilt: .3, spin: .35, solidFade: 1, amp: .2 }
}

// ---------------------------------------------------------------- earth
async function earth({ N, shared, loadTex, renderer }) {
  const [day, mask] = await Promise.all([loadTex('tex/earth-day.webp', true), loadTex('tex/earth-mask.webp', false)])
  for (const t of [day, mask]) { t.anisotropy = min(8, renderer.capabilities.getMaxAnisotropy()); t.wrapS = THREE.RepeatWrapping }
  const R = 1.02, root = new THREE.Group()
  const u = { uDay: { value: day }, uMask: { value: mask }, uAware: shared.uAware, uRootInv: shared.uRootInv, uEdge: shared.uEdge, uTime: shared.uTime, uSun: { value: V3(-.75, .32, .62).normalize() }, uWake: { value: 0 } }
  const globe = new THREE.Mesh(new THREE.SphereGeometry(R, 128, 72), new Shader({
    uniforms: u,
    vertexShader: /* glsl */`uniform mat4 uRootInv; varying vec3 vN,vW,vRoot; varying vec2 vUv; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vRoot=(uRootInv*w).xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: NOISE + AWARE_FRAG + /* glsl */`varying vec3 vN,vW; varying vec2 vUv; uniform sampler2D uDay,uMask; uniform vec3 uSun; uniform float uWake;
      void main(){
        float e; if(awareCut(e)<0.) discard;
        vec3 N=normalize(vN),V=normalize(cameraPosition-vW); vec3 d=texture2D(uDay,vUv).rgb; vec3 m=texture2D(uMask,vUv).rgb;
        float cl=texture2D(uMask,vUv+vec2(uTime*.0012,0.)).b; float sh=texture2D(uMask,vUv+vec2(uTime*.0012+.004,-.002)).b; cl=smoothstep(.02,.85,cl); 
        float nl=dot(N,uSun), day=smoothstep(-.12,.35,nl);
        d=pow(d,vec3(1.12))*1.55; d=mix(d,d*vec3(.55,.85,1.25),m.g*.5);
        vec3 c=d*(day*max(nl,0.)*1.55*(1.-.5*sh)+.012);
        vec3 H=normalize(uSun+V); c+=m.g*(1.-cl)*vec3(1.,.85,.62)*(pow(max(dot(N,H),0.),70.)*1.6+pow(max(dot(N,H),0.),14.)*.12)*day;
        c=mix(c,vec3(1.)*(max(nl+.06,0.)*1.35+.01),cl*.85);
        vec3 term=vec3(1.,.42,.16)*exp(-sq((nl-.04)*7.))*.28; c+=term*(.25+cl);
        float tw=.8+.2*sin(uTime*3.+vnoise2(vUv*900.)*40.);
        c+=vec3(1.,.66,.30)*pow(m.r,1.5)*5.5*(1.-smoothstep(-.18,.12,nl))*(1.-cl*.7)*tw*uWake;
        float fr=pow(1.-max(dot(N,V),0.),3.2); c+=mix(vec3(.10,.2,.6),vec3(.30,.62,1.),day)*fr*(.12+1.5*smoothstep(-.35,.6,nl));
        c+=uEdge*(e*e*4.+pow(e,8.)*12.);
        gl_FragColor=vec4(c,1.);
      }`
  }))
  const air = new THREE.Mesh(new THREE.SphereGeometry(R * 1.16, 96, 48), new Shader({
    uniforms: u, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: /* glsl */`varying vec3 vN,vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */`varying vec3 vN,vW; uniform vec3 uSun; uniform float uWake; void main(){ vec3 V=normalize(cameraPosition-vW); float k=max(dot(normalize(vN),-V),0.); float a=pow(k,4.6)*2.6; float s=smoothstep(-.5,.7,dot(normalize(vN),uSun)); gl_FragColor=vec4(vec3(.24,.55,1.)*a*(.05+s)*uWake,0.); }`
  }))
  air.userData.noSample = true; air.renderOrder = 4
  root.add(globe, air)
  // particles prefer land, coloured by the map itself
  const cv = document.createElement('canvas'), W = 720, H = 360; cv.width = W; cv.height = H
  const cx = cv.getContext('2d', { willReadFrequently: true })
  cx.drawImage(day.image, 0, 0, W, H); const dd = cx.getImageData(0, 0, W, H).data
  cx.drawImage(mask.image, 0, 0, W, H); const mm = cx.getImageData(0, 0, W, H).data
  const o = alloc(N)
  for (let i = 0; i < N; i++) {
    if (!(i & 1023)) await breathe()
    let x, y, z, k, tries = 0
    do {
      z = random() * 2 - 1; const a = random() * TAU, s = sqrt(1 - z * z); x = cos(a) * s; y = z; z = sin(a) * s
      const uu = ((Math.atan2(z, -x) / TAU) + 1) % 1, vv = Math.acos(y) / PI
      k = (min(H - 1, vv * H | 0) * W + min(W - 1, uu * W | 0)) * 4
    } while (mm[k + 1] > 128 && random() > .28 && tries++ < 8)
    const sea = mm[k + 1] > 128, g = sea ? 1 : 1.45
    put(o, i, x * R, y * R, z * R, x, y, z, sea ? .22 : min(1, dd[k] / 255 * g + .18), sea ? .5 : min(1, dd[k + 1] / 255 * g + .16), sea ? .95 : min(1, dd[k + 2] / 255 * g + .06))
  }
  return { points: o, solid: root, spin: .11, tilt: .32, solidFade: 1, amp: .2, yaw: 1.6, update(t, dt, level) { u.uWake.value += (min(1, max(0, (level - .55) / .35)) - u.uWake.value) * (1 - exp(-dt * 1.4)) } }
}

// ---------------------------------------------------------------- eye
async function eye({ N, shared }) {
  const root = new THREE.Group(), o = alloc(N), R = 1.12
  const u = { uAware: shared.uAware, uRootInv: shared.uRootInv, uEdge: shared.uEdge, uTime: shared.uTime, uPupil: { value: .3 }, uWake: { value: 0 }, uSeaCol: shared.lights.uSeaCol }
  const disc = new THREE.Mesh(new THREE.SphereGeometry(1.55, 96, 48, 0, TAU, 0, .82).rotateX(PI / 2).translate(0, 0, -1.55 + .42), new Shader({
    uniforms: u, transparent: true,
    vertexShader: /* glsl */`uniform mat4 uRootInv; varying vec3 vN,vW,vRoot,vP; varying vec3 vVo; void main(){ vP=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vRoot=(uRootInv*w).xyz; vN=mat3(modelMatrix)*normal; vVo=(uRootInv*vec4(cameraPosition,1.)).xyz-vRoot; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: NOISE + AWARE_FRAG + /* glsl */`varying vec3 vN,vW,vP,vVo; uniform float uPupil,uWake; uniform vec3 uSeaCol;
      float fib(float a,float r,float f,float s){ float x=a*f+vnoise(vec3(cos(a)*2.4,sin(a)*2.4,r*3.+s))*3.2; return vnoise(vec3(x,r*2.2,s)); }
      void main(){
        float e; float cutv=awareCut(e); if(cutv<0.) discard;
        vec3 Vo=normalize(vVo); 
        // look through the cornea down to the iris plane
        vec3 rf=refract(-Vo,normalize(vP-vec3(0.,0.,-1.13)),1./1.336); float dp=(vP.z+.08)/max(-rf.z,.2); vec2 q=(vP+rf*dp).xy;
        float r=length(q)/${R.toFixed(2)}; float a=atan(q.y,q.x+1e-5);
        float pu=uPupil; float t=clamp((r-pu)/(1.-pu),0.,1.);
        float A=a+.05*sin(t*5.+a*3.);
        vec2 cs=vec2(cos(A),sin(A));
        #define RDG(n) (1.-abs((n)*2.-1.))
        float f1=vnoise(vec3(cs*26.,t*1.5)), f3=vnoise(vec3(cs*6.,t*2.6+3.));
        float s1=pow(RDG(vnoise(vec3(cs*34.,t*1.1+2.))),5.), s2=pow(RDG(vnoise(vec3(cs*72.,t*1.6+9.))),4.), s3=pow(RDG(vnoise(vec3(cs*130.,t*2.4+5.))),3.);
        float fibr=s1*.95+s2*.7+s3*.45;
        float crypt=smoothstep(.60,.30,vnoise(vec3(cs*8.,t*4.6+2.)))*smoothstep(.2,.38,t)*smoothstep(.92,.6,t);
        float coll=.27+.07*(f3-.5)+.018*sin(A*46.);
        vec3 inner=mix(vec3(.78,.30,.05),vec3(1.,.70,.26),f1), mid=mix(vec3(.02,.20,.27),vec3(.16,.62,.60),f1), outer=vec3(.012,.07,.16);
        vec3 c=mix(inner,mid,smoothstep(coll-.10,coll+.14,t+(f1-.5)*.22)); c=mix(c,outer,smoothstep(.60,1.,t+(f3-.5)*.22));
        c*=(.13+1.5*fibr)*(1.-.72*crypt); c+=vec3(.55,.9,.85)*s1*s2*.9*smoothstep(.12,.45,t)*(1.-t);
        c*=(1.-.55*exp(-abs(t-coll)*26.))*.62;
        c*=smoothstep(0.,.05,t);
        float limb=smoothstep(1.,.86,r+(f3-.5)*.05);
        // light travels across the cornea: caustic glow opposite the key light
        vec2 L=normalize(vec2(.55,.75)); float ca=pow(max(dot(normalize(q),-L),0.),2.5)*smoothstep(.15,.8,t); c*=1.+1.7*ca;
        float pupil=smoothstep(pu-.012,pu+.012,r); c*=pupil;
        // a universe inside the pupil
        vec2 g=q/(${R.toFixed(2)}*pu); float gr=length(g); vec2 gg=vec2(g.x*.94+g.y*.34,(g.y*.94-g.x*.34)*2.1); float ga=atan(gg.y,gg.x+1e-5),gl=length(gg);
        float arm=pow(.5+.5*cos(2.*(ga-log(gl+.05)*2.6+uTime*.16)),2.2)*exp(-gl*2.6)*smoothstep(.95,.55,gr);
        float stv=vnoise2(gg*42.)*vnoise2(gg*19.+4.); vec2 si=floor(g*30.); float st=step(.955,hash12(si))*exp(-dot(fract(g*30.)-.5,fract(g*30.)-.5)*30.);
        vec3 gal=mix(vec3(.42,.6,1.),vec3(1.,.82,.6),exp(-gl*5.))*(arm*(.35+2.6*stv)*1.25+exp(-gl*gl*60.)*2.6)+vec3(.8,.9,1.)*st*.9*smoothstep(1.,.6,gr);
        c+=gal*(1.-pupil)*uWake;
        // cornea highlights
        vec3 N=normalize(vP-vec3(0.,0.,-1.13)); vec3 Rr=reflect(-Vo,N);
        vec2 w1=(Rr.xy-vec2(-.46,.62))*mat2(.94,.34,-.34,.94); float k1=smoothstep(.21,.13,abs(w1.x))*smoothstep(.16,.08,abs(w1.y))*(.35+.65*smoothstep(-.15,.15,w1.y))*step(0.,Rr.z);
        float k2=smoothstep(.985,.999,dot(Rr,normalize(vec3(.5,-.36,.8))));
        c+=vec3(1.,.95,.88)*k1*.95+vec3(.45,.65,1.)*k2*.16+uSeaCol*.25*pow(max(-Rr.y,0.),2.);
        float al=limb; c+=uEdge*(e*e*3.+pow(e,8.)*8.)*limb;
        gl_FragColor=vec4(c*al,al);
      }`
  }))
  disc.material.blending = THREE.CustomBlending; disc.material.blendSrc = THREE.OneFactor; disc.material.blendDst = THREE.OneMinusSrcAlphaFactor
  disc.renderOrder = 3; root.add(disc)
  for (let i = 0; i < N; i++) {
    if (!(i & 1023)) await breathe()
    if (i % 6 === 0) { // sclera & lashes of light around the iris
      const a = random() * TAU, r = R * (1.0 + pow(random(), 2.2) * .5), z = .16 - (r - R) * .9
      put(o, i, cos(a) * r, sin(a) * r, z, cos(a) * .4, sin(a) * .4, .8, .55, .8, .95); continue
    }
    const fibre = floor(random() * 420), a = fibre / 420 * TAU + (random() - .5) * .006, t = pow(random(), .8), r = R * (.33 + .66 * t)
    const z = .05 + .12 * (1 - t) + .02 * sin(fibre * 7)
    const c = t < .3 ? mixc([1, .62, .2], [1, .8, .42], random()) : t < .85 ? mixc([.18, .72, .74], [.55, .95, .9], random()) : [.12, .32, .55]
    put(o, i, cos(a) * r, sin(a) * r, z, 0, 0, 0, ...c)
  }
  return { points: o, solid: root, spin: 0, look: 1, solidFade: 1, amp: .2, update(t, dt, level) {
    const w = min(1, max(0, (level - .5) / .4)); u.uWake.value += (w - u.uWake.value) * (1 - exp(-dt * 1.2))
    u.uPupil.value += ((.27 + .16 * u.uWake.value + .012 * sin(t * .9) + .006 * sin(t * 2.7)) - u.uPupil.value) * (1 - exp(-dt * 1.6))
  } }
}

// ---------------------------------------------------------------- figure
async function figure({ N, shared, base }) {
  const buf = await (await fetch(base + 'forms/figure.bin')).arrayBuffer(), [nv, ni] = new Uint32Array(buf, 0, 2)
  const p16 = new Int16Array(buf, 8, nv * 4), n8 = new Int8Array(buf, 8 + nv * 8, nv * 4), ix = new Uint16Array(buf, 8 + nv * 12, ni)
  const g = new THREE.BufferGeometry(), pos = new Float32Array(nv * 3), nr = new Float32Array(nv * 3)
  for (let i = 0; i < nv; i++) for (let a = 0; a < 3; a++) { pos[i * 3 + a] = p16[i * 4 + a] / 32767; nr[i * 3 + a] = n8[i * 4 + a] / 127 }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1))
  const mat = awaken(new THREE.MeshPhysicalMaterial({ color: '#e9e4dc', roughness: .36, clearcoat: .5, clearcoatRoughness: .25 }), shared, {
    emissive: `{ vec3 q=vRoot*2.6+vec3(3.1,1.7,.4); q+=.5*vec3(vnoise(q*1.7),vnoise(q*1.7+5.),vnoise(q*1.7+9.));
      float v=1.-abs(vnoise(q)*2.-1.), v2=1.-abs(vnoise(q*2.1+7.)*2.-1.); float vein=smoothstep(.955,.992,v)+.45*smoothstep(.965,.995,v2);
      float br=.55+.45*sin(uTime*.9-length(vRoot-vec3(0.,.1,0.))*4.); float heart=exp(-dot(vRoot-vec3(0.,.08,.16),vRoot-vec3(0.,.08,.16))*16.);
      totalEmissiveRadiance+=uEdge*(vein*(.55+1.3*br)*1.15+heart*.32*(.7+.3*sin(uTime*1.1)))*smoothstep(.55,.95,uLevel); }`
  })
  const root = new THREE.Group(), m = new THREE.Mesh(g, mat); root.add(m); root.scale.setScalar(1.12); root.position.y = -.06
  const o = await samplePoints(root, N, (p, n, _, c) => { const k = random() * .12; c[0] = .95 - k; c[1] = .9 - k; c[2] = .84 - k })
  return { points: o, solid: root, spin: 0, sway: .35, solidFade: 1, amp: .17, stay: .32, fieldKeep: 1 }
}

// ---------------------------------------------------------------- galaxy
async function galaxy({ N }) {
  const o = alloc(N)
  for (let i = 0; i < N; i++) {
    if (!(i & 1023)) await breathe()
    const k = random()
    let x, y, z, c
    if (k < .13) { x = gauss() * .12; y = gauss() * .075; z = gauss() * .12; const d = .35 + .3 * random(); c = mixc([1, .70, .42], [1, .92, .78], random()).map(v => v * d) }
    else if (k < .42) { const r = .08 + 1.35 * pow(random(), .8), a = random() * TAU; x = r * cos(a); z = r * sin(a); y = gauss() * .035; const d = .16 + .28 * random(); c = mixc([1, .82, .62], [.5, .66, 1], min(1, r * .9)).map(v => v * d) }
    else {
      const r = .12 + 1.4 * pow(random(), .75), arm = floor(random() * 2) * PI + (random() < .22 ? PI * .55 : 0), sp = .13 + .15 * r
      const a = arm + Math.log(r + .1) * 2.5 + gauss() * sp / (r * 1.2 + .3); x = r * cos(a) + gauss() * .035; z = r * sin(a) + gauss() * .035; y = gauss() * .024 * (1.3 - r * .5)
      c = random() < .07 ? [1, .36, .52] : mixc([1, .84, .66], [.48, .70, 1], min(1, r * 1.05 + random() * .35 - .15)); const d = random() < .05 ? 1.0 : .28 + .5 * random(); c = c.map(v => v * d)
    }
    put(o, i, x, y, z, 0, 0, 0, ...c)
  }
  return { points: o, solid: null, tilt: .95, spin: .1, solidFade: 0, amp: .22, twinkle: .12 }
}

// ---------------------------------------------------------------- cosmic web <-> neurons
async function web({ N }) {
  const R = rng(21), nodes = []
  let g = 0
  while (nodes.length < 130 && g++ < 9000) { const p = V3(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1).multiplyScalar(1.45); if (p.length() < 1.42 && nodes.every(n => n.distanceTo(p) > .235)) nodes.push(p) }
  const edges = [], seen = new Set()
  nodes.forEach((p, i) => { nodes.map((n, j) => [n.distanceTo(p), j]).sort((a, b) => a[0] - b[0]).slice(1, 4).forEach(([d, j]) => { const k = min(i, j) + '_' + max(i, j); if (!seen.has(k)) { seen.add(k); const m = p.clone().lerp(nodes[j], .5).add(V3(R() - .5, R() - .5, R() - .5).multiplyScalar(d * .35)); edges.push([p, m, nodes[j], d]) } }) })
  const mass = nodes.map(() => pow(R(), 3) + .08), ec = [], q = V3(0, 0, 0); let es = 0; edges.forEach(e => ec.push(es += e[3])); let ms = 0; const mc = mass.map(m => ms += m)
  const pick = (c, s) => { const x = random() * s; let lo = 0, hi = c.length - 1; while (lo < hi) { const m = lo + hi >> 1; c[m] < x ? lo = m + 1 : hi = m } return lo }
  const bez = (e, t, out) => { const a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t; return out.set(a * e[0].x + b * e[1].x + c * e[2].x, a * e[0].y + b * e[1].y + c * e[2].y, a * e[0].z + b * e[1].z + c * e[2].z) }
  // neurons: somas with tapering, branching arms
  const soma = [V3(-.62, .5, .1), V3(.55, .62, -.25), V3(.12, -.12, .3), V3(-.7, -.55, -.3), V3(.78, -.5, .15), V3(0, 1.02, -.5), V3(.05, -1.0, -.25)], seg = []
  const grow = (p, d, len, w, depth, path) => {
    const n = 7; let a = p.clone(), dir = d.clone()
    for (let i = 0; i < n; i++) { dir.add(V3(R() - .5, R() - .5, R() - .5).multiplyScalar(.52)).normalize(); const b = a.clone().addScaledVector(dir, len / n), w2 = w * .93; if (b.length() < 1.5) seg.push([a, b, w, w2, path + i * .04]); a = b; w = w2 }
    if (depth > 0) for (let k = 0; k < 2; k++) grow(a, dir.clone().add(V3(R() - .5, R() - .5, R() - .5).multiplyScalar(1.25)).normalize(), len * .78, w * .68, depth - 1, path + n * .04)
  }
  soma.forEach((s, i) => { for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + i, z = (R() - .5) * 1.5; grow(s, V3(cos(a), sin(a), z).normalize(), .42, .030, 3, 0) } })
  const sc = []; let ss = 0; seg.forEach(s => sc.push(ss += s[0].distanceTo(s[1]) * (s[2] + .012)))
  const o = alloc(N); o.pos2 = new Float32Array(N * 3)
  for (let i = 0; i < N; i++) {
    if (!(i & 1023)) await breathe()
    let c, w = random()
    if (random() < .15) { const k = pick(mc, ms), n = nodes[k], r = (.008 + .036 * mass[k]) * abs(gauss()) * 1.1, a = random() * TAU, z = random() * 2 - 1, s = sqrt(1 - z * z); q.set(n.x + r * s * cos(a), n.y + r * z, n.z + r * s * sin(a)); c = mixc([1, .78, .5], [1, .95, .85], random()) }
    else { const e = edges[pick(ec, es)], t = random(); w = t; bez(e, t, q); const f = .006 + .011 * sin(PI * t); q.x += gauss() * f; q.y += gauss() * f; q.z += gauss() * f; c = mixc([.38, .5, 1], [.75, .62, 1], random()); const d = .5 + .5 * pow(abs(t * 2 - 1), 1.5); c = c.map(v => v * d) }
    put(o, i, q.x, q.y, q.z, 0, 0, 0, ...c, w)
    if (random() < .16) { const s = soma[random() * soma.length | 0], a = random() * TAU, z = random() * 2 - 1, k = sqrt(1 - z * z), r = .085 * pow(random(), .33); q.set(s.x + r * k * cos(a), s.y + r * z * 1.2, s.z + r * k * sin(a)); w = 0 }
    else { const s = seg[pick(sc, ss)], t = random(), r = (s[2] + (s[3] - s[2]) * t) * sqrt(random()), a = random() * TAU; q.copy(s[0]).lerp(s[1], t); q.x += cos(a) * r * .8; q.y += sin(a) * r * .8; q.z += (random() - .5) * r * 1.6; w = min(.99, s[4] + t * .04) }
    o.pos2[i * 3] = q.x; o.pos2[i * 3 + 1] = q.y; o.pos2[i * 3 + 2] = q.z; o.col[i * 4 + 3] = w * 255
  }
  return { points: o, solid: null, spin: .07, solidFade: 0, amp: .06, dual: 1, pulse: 1, share: .93 }
}

export const BUILD = { atom, crystal, lotus, dna, earth, eye, figure, galaxy, web }
