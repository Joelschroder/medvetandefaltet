import * as THREE from 'three'
import { NOISE, Shader } from '../glsl.js'
import { SEA_Y, makeSea } from '../sea.js'
import { makeYou } from './you.js'
import { pair, set, noise, fbm, gauss, breathe, rng, clamp, step, lerp, TAU } from './kit.js'

// William James: we are like islands in the sea. Each with its own small light, each to look at quite alone.
// Hold, and the water sinks and clears. It is one mountain, and light runs through its roots from the one to the other.
// The objection puts out the roots. The ground may well be shared without any thought passing through it.
const W = 9.5, DEEP = -2.7
//            x     z     top  width
const ISLES = [[0, .15, .30, 1.15], [-2.5, -1.35, .22, .95], [2.35, -1.75, .28, 1.05], [-.75, -4.2, .30, 1.1], [4.3, -4.9, .26, 1.0], [-4.9, -4.6, .3, 1.1], [1.95, 1.75, .17, .72], [-2.05, 1.9, .16, .70]]
const LINKS = [[0, 1], [0, 2], [0, 6], [0, 7], [1, 3], [2, 3], [2, 4], [1, 5], [1, 7], [2, 6], [3, 4], [3, 5], [0, 3]]

export async function build({ N, S, u, fig, world }) {
  const R = rng(7), dist = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); return [Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t), t] }
  const land = (x, z) => {
    const wx = x + (noise(x * .9, z * .9, 2) - .5) * .7, wz = z + (noise(x * .9 + 9, z * .9, 5) - .5) * .7
    let h = 0
    for (const [a, b, top, w] of ISLES) {
      const r = Math.hypot(wx - a, wz - b) / w, near = Math.hypot(x - a, z - b) / w, body = (top - DEEP) * (.72 * Math.exp(-Math.pow(r, 1.5) * 1.15) + .28 * Math.exp(-Math.pow(r * 2.1, 2.6)))
      h = Math.max(h, lerp(body, top - DEEP, 1 - step(.10, .30, near))) // a level place to sit
    }
    for (const [i, j] of LINKS) { const [d, t] = dist(wx, wz, ISLES[i], ISLES[j]); const s = 1.05 + .55 * Math.pow(Math.abs(t * 2 - 1), 2); h = Math.max(h, s * Math.exp(-d * d * 2.4)) * .5 + .5 * Math.hypot(h * .999, s * Math.exp(-d * d * 2.4) * .55) } // ridges join them down there
    const rock = Math.abs(fbm(x * 1.7 + 3, z * 1.7 + 8, 1, 4) * 2 - .94), crag = Math.abs(fbm(x * 5 + 1, z * 5 + 2, 4, 3) * 2 - .88); let sit = 1; for (const [a, b, , w] of ISLES) sit = Math.min(sit, step(.14, .40, Math.hypot(x - a, z - b) / w))
    return DEEP + h - (rock * .55 + crag * .30) * sit
  }
  // the ground as a mesh, and the same heights as a map for the water to read
  const G = 260, pos = new Float32Array(G * G * 3), idx = [], vein = new Float32Array(G * G * 2)
  for (let j = 0; j < G; j++) {
    await breathe()
    for (let i = 0; i < G; i++) {
      const x = (i / (G - 1) * 2 - 1) * W, z = (j / (G - 1) * 2 - 1) * W, k = j * G + i
      pos[k * 3] = x; pos[k * 3 + 1] = land(x, z); pos[k * 3 + 2] = z
      let v = 9, l = 9; for (const [a, b] of LINKS) v = Math.min(v, dist(x, z, ISLES[a], ISLES[b])[0]); for (const [a, b] of ISLES) l = Math.min(l, Math.hypot(x - a, z - b))
      vein[k * 2] = v; vein[k * 2 + 1] = l
      if (i < G - 1 && j < G - 1) idx.push(k, k + G, k + 1, k + 1, k + G, k + G + 1)
    }
  }
  const height = (x, z) => { const a = clamp((x / W + 1) / 2 * (G - 1), 0, G - 1.001), b = clamp((z / W + 1) / 2 * (G - 1), 0, G - 1.001), i = a | 0, j = b | 0, h = (p, q) => pos[(q * G + p) * 3 + 1]; return lerp(lerp(h(i, j), h(i + 1, j), a - i), lerp(h(i, j + 1), h(i + 1, j + 1), a - i), b - j) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aVein', new THREE.BufferAttribute(vein, 2)); g.setIndex(idx); g.computeVertexNormals()
  const map = new THREE.DataTexture(Uint16Array.from({ length: G * G }, (_, k) => THREE.DataUtils.toHalfFloat(pos[k * 3 + 1])), G, G, THREE.RedFormat, THREE.HalfFloatType); map.minFilter = map.magFilter = THREE.LinearFilter; map.needsUpdate = true
  const un = { uH: { value: map }, uDrop: { value: 0 }, uRise: { value: 0 }, uOpen: u.uOpen, uDoubt: u.uDoubt, uPres: u.uPres }

  const P = world.parts.u, ground = new THREE.Mesh(g, new Shader({
    uniforms: { ...un, uTime: S.uTime, uKey: S.uKey, uKeyCol: S.uKeyCol, uMirror: P.uMirror, uAccent: P.uAccent, uSkyTint: S.sky.uHorizon },
    vertexShader: 'attribute vec2 aVein; uniform float uRise; varying vec3 vW,vN; varying vec2 vV; void main(){ vV=aVein; vN=normal; vec4 w=modelMatrix*vec4(position,1.); w.y+=uRise; vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: NOISE + /* glsl */`varying vec3 vW,vN; varying vec2 vV; uniform vec3 uKey,uKeyCol,uAccent,uSkyTint; uniform float uTime,uOpen,uDoubt,uMirror,uDrop;
      float line(float x){ float f=fwidth(x)+1e-5; return 1.-smoothstep(.4,1.5,abs(fract(x-.5)-.5)/f); }
      void main(){
        float over=vW.y-(${SEA_Y.toFixed(2)}); if(uMirror>.5&&over+uDrop<-.02) discard; // what lies under water does not show in it
        vec3 q=vec3(vW.x,vW.y*1.0,vW.z)*5.; vec2 e=vec2(.05,0.); float r0=fbm(q); // rock: the slope of a noise, laid on the slope of the ground
        vec3 n=normalize(normalize(vN)-vec3(fbm(q+e.xyy)-r0,fbm(q+e.yxy)-r0,fbm(q+e.yyx)-r0)*9.), V=normalize(cameraPosition-vW);
        float k=max(dot(n,uKey),0.), up=max(n.y,0.), under=smoothstep(.02,-.25,over+uDrop), wet=1.-.6*exp(-sq((over+uDrop)*14.));
        vec3 c=mix(vec3(.040,.050,.088),vec3(.13,.13,.14),r0*r0*2.2*(.4+.6*up))*(.10+1.35*k*k)*(1.+.8*smoothstep(.0,.05,over+uDrop))+uSkyTint*pow(1.-max(dot(n,V),0.),3.)*.13;
        c*=wet; c+=vec3(1.,.56,.24)*exp(-vV.y*5.2)*(.06+1.1*up*up*up)*(.35+r0)*(.9+.1*sin(uTime*1.3+vW.x)); // the light of the one who lives there
        vec3 blue=vec3(.030,.085,.17)*(.25+.9*up*up)*exp(over*.42); c=mix(c,blue+c*.35,under);
        c+=vec3(.20,.42,.80)*line(over*7.)*.085*under*smoothstep(9.,4.,length(vW.xz))*(.5+uOpen);
        float vein=exp(-vV.x*vV.x*5.)*uOpen*(1.-uDoubt); c+=uAccent*vein*under*.20*(.6+.4*sin(uTime*1.1-length(vW.xz)*1.6));
        c*=smoothstep(9.4,7.4,max(abs(vW.x),abs(vW.z)));
        gl_FragColor=vec4(c,1.);
      }`
  }))
  ground.position.y = SEA_Y; ground.frustumCulled = false; ground.renderOrder = 1

  const water = makeSea(S, world.sea, {
    clear: true, uniforms: un,
    head: 'uniform sampler2D uH; uniform float uDrop,uRise,uOpen,uPres;',
    lift: 'w.y-=uDrop;', wave: 'gr*=1.-.8*uOpen; hr*=1.-.8*uOpen; g*=1.-.5*uOpen;',
    end: /* glsl */`
      float inside=step(max(abs(vW.x),abs(vW.z)),${(W - .1).toFixed(1)}); float bed=mix(${DEEP.toFixed(1)}*1.2,texture2D(uH,vW.xz/${(2 * W).toFixed(1)}+.5).r,inside)+uRise+${SEA_Y.toFixed(2)};
      float depth=max(vW.y-bed,0.), through=depth/max(V.y,.12);
      float cover=1.-(1.-F)*exp(-through*mix(2.6,.085,uOpen)); cover=max(cover,1.-smoothstep(0.,.35,uPres)); cover=mix(cover,1.,smoothstep(8.6,13.,length(vW.xz)));
      float shore=exp(-depth*26.)*(.6+.4*sin(depth*90.-uTime*1.6)); 
      gl_FragColor=vec4(col*mix(1.,.55,uOpen*(1.-cover))+uLine*shore*.34*inside,max(cover,shore*.5));`
  })
  water.renderOrder = 2

  // somebody on every island
  const folk = makeYou(fig.crowd, S, u, { instances: ISLES.length, local: 1 }), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), sizes = ISLES.map(([, , , w]) => .25 + .07 * w)
  ISLES.forEach(([x, z], i) => folk.setMatrixAt(i, m.compose(new THREE.Vector3(x, SEA_Y + height(x, z) + sizes[i] * .82, z), q.setFromAxisAngle(up, .5 + (R() - .5) * 1.3), new THREE.Vector3().setScalar(sizes[i]))))
  folk.u.uIn.value.set(0, .15, .05, .55); folk.u.uInC.value.set(1, .58, .26).multiplyScalar(2.1); folk.u.uBody.value.set('#2a2230')
  const group = new THREE.Group(); group.add(ground, folk)

  // roots: down from every top, wandering along the ground, and across to the neighbours
  const [A, B] = pair(N), roots = []
  LINKS.forEach(([i, j], l) => { for (let s = 0; s < 5; s++) { const a = ISLES[i], b = ISLES[j], o = R() * 90, w = .16 + s * .11, path = []; for (let k = 0; k <= 70; k++) { const t = k / 70, e = Math.sin(t * Math.PI), dx = b[0] - a[0], dz = b[1] - a[1], n = (noise(t * 5, o) - .5) * 2.2 * w * e, L = Math.hypot(dx, dz); path.push([a[0] + dx * t - dz / L * n, a[1] + dz * t + dx / L * n]) } roots.push({ path, h: l / LINKS.length, both: 1, w: 1 - s * .14 }) } })
  ISLES.forEach(([x, z, , w], i) => { for (let s = 0; s < 26; s++) { let a = s / 26 * TAU + R() * .3, p = [x + Math.cos(a) * .12, z + Math.sin(a) * .12]; const path = [p], n = 26 + R() * 44; for (let k = 0; k < n; k++) { a += (R() - .5) * .75; p = [p[0] + Math.cos(a) * .042 * (1 + w), p[1] + Math.sin(a) * .042 * (1 + w)]; path.push(p) } roots.push({ path, h: i / 9 + .03, both: 0, w: .5 }) } })
  for (let i = 0; i < N; i++) {
    if (!(i & 1023)) await breathe()
    const k = Math.random()
    if (k < .80) {
      const r = roots[(Math.random() < .62 ? Math.random() * LINKS.length * 5 : LINKS.length * 5 + Math.random() * (roots.length - LINKS.length * 5)) | 0], t = Math.random() * (r.path.length - 1.001), a = r.path[t | 0], b = r.path[(t | 0) + 1], f = t % 1, j = .010
      const x = lerp(a[0], b[0], f) + gauss() * j, z = lerp(a[1], b[1], f) + gauss() * j
      set(A, i, x, height(x, z) + .012 + Math.random() * .012, z, t / (r.path.length - 1)); set(B, i, r.h, 1, r.w * (r.both ? 1 : 1 - .8 * t / (r.path.length - 1)), r.both)
    } else { const r = 7 * Math.sqrt(Math.random()), a = Math.random() * TAU; set(A, i, r * Math.cos(a), Math.random(), r * Math.sin(a), 0); set(B, i, Math.random(), 0, 0, 0) }
  }
  return {
    A, B, group, water, turn: 0, uniforms: un, drop: () => un.uDrop.value, dispose() { map.dispose() },
    glsl: /* glsl */`
      uniform float uDrop,uRise;
      void scene(){
        float o=uOpen*(1.-uDoubt);
        if(aB.y>.5){
          P=vec3(aA.x,aA.y+${SEA_Y.toFixed(2)}+uRise,aA.z); float under=smoothstep(.05,-.12,aA.y+uDrop), t=aA.w, h=aB.x;
          float there=smoothstep(0.,.5,o*1.6-(aB.w>.5?.5-abs(t-.5):t)*1.1); // the light goes down from the tops and meets
          float go=exp(-sq(fract(t+h*7.-uTime*.16)-.5)*160.)+aB.w*exp(-sq(fract(1.-t+h*3.-uTime*.13)-.5)*160.);
          C=mix(vec3(1.,.55,.22),vec3(1.,.82,.52),go)*(.16+.9*aSeed.x*aSeed.x+3.2*go)*aB.z*there*under; S=.0095+.005*go; K=.2;
        } else { // dust in the water, and a few sparks on it
          float y=mix(-2.2,-.04,aA.y); P=vec3(aA.x,${SEA_Y.toFixed(2)}-uDrop+y,aA.z); P.x+=.2*sin(uTime*.2+aB.x*40.); 
          float tw=pow(.5+.5*sin(uTime*(.5+aB.x)+aB.x*60.),8.);
          C=vec3(.35,.62,1.)*(.05+.5*tw)*uOpen*.5; S=.009;
        }
        if(uMirror>.5&&P.y<${SEA_Y.toFixed(2)}-uDrop) C=vec3(0.);
      }`,
    update(t, dt, s) {
      const p = Math.min(1, Math.max(0, (s.pres - .15) / .8)); un.uRise.value = -1.25 * Math.pow(1 - p, 2)
      un.uDrop.value = .55 * s.o; folk.position.y = un.uRise.value
    }
  }
}
