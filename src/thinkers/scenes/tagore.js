import * as THREE from 'three'
import { pair, set, gauss, noise, breathe, rng, grow, sampler, makeYou, SEA_Y, TAU, blades } from '../kit.js'

// Rabindranath Tagore: the same stream of life that runs through my veins runs through the world, and breaks into leaves and flowers and waves.
// Hold, and one heartbeat leaves the body, runs out through the grass, up into the tree, and away over the water.
const FY = SEA_Y + .90, SC = .95, HEART = [.03, FY + .30, .08]
export async function build({ N, S, u, fig }) {
  const [A, B] = pair(N), R = rng(41), { pos, nrm } = fig
  const root = [-1.12, SEA_Y, -.85], tree = grow(R, root, [.22, 1, .05], 1.05, .050, { turn: .20, up: .035, fork: k => k ? 2 + (k < 3 ? 1 : 0) : 3, spread: .66, shrink: .70, deep: 5, flat: .8, n: 6 }), wood = sampler(tree.seg, .012), G = blades(1500, () => { let a, r, x, z; do { a = Math.random() * TAU; r = .45 + 2.7 * Math.sqrt(Math.random()); x = Math.cos(a) * r; z = Math.sin(a) * r * .9 } while (z > 1.0 && Math.abs(x) < 1.0 || z > 1.9); return [x, z, .75 + .75 * Math.min(1, r / 1.6)] })
  const vein = (x, y, z) => { const w = noise(x * 2.4 + 2, y * 2.4, z * 2.4) * 1.8, a = Math.abs(noise(x * 4.6 + w, y * 3.6 - w, z * 4.6) * 2 - 1), b = Math.abs(noise(x * 10 + w * 2 + 9, y * 8, z * 10 - w) * 2 - 1); return Math.max(1 - a * 8, (1 - b * 6) * .6) }
  for (let i = 0; i < N; i++) {
    if (!(i & 511)) await breathe(); const k = Math.random()
    if (k < .24) { let j, v = 0, n = 0; do { j = Math.random() * N | 0; v = vein(pos[j * 3], pos[j * 3 + 1], pos[j * 3 + 2]) } while (v < .15 && n++ < 9); const p = [pos[j * 3] * SC, pos[j * 3 + 1] * SC + FY, pos[j * 3 + 2] * SC]; set(A, i, ...p, 0); set(B, i, Math.hypot(p[0] - HEART[0], p[1] - HEART[1], p[2] - HEART[2]), Math.max(v, .06), 0, 0) }
    else if (k < .60) { const b = G[Math.random() * G.length | 0], t = Math.random(), w = (Math.random() - .5) * .016 * (1 - t); set(A, i, b[0] + w, t, b[1], 1); set(B, i, b[2] * 1.7, b[3], b[4], Math.hypot(b[0], b[1])) }
    else if (k < .74) { const [p, , s, t] = wood(); set(A, i, ...p, 2); set(B, i, s.at + t * .15, s.k / 5, Math.random(), 0) }
    else if (k < .92) { // leaves
      const q = tree.tips[Math.random() * tree.tips.length | 0], j = Math.random() * 6 | 0, h = Math.sin(q.p[0] * 91 + j * 17.3), g = Math.sin(q.p[1] * 71 + j * 31.1), a = j / 6 * TAU + h, t = Math.random(), w = Math.sin(Math.pow(t, .8) * Math.PI) * .030 * (Math.random() * 2 - 1), l = .13 + .03 * g, off = .09 * (j / 6)
      set(A, i, q.p[0] - q.d[0] * off + (Math.cos(a) * t * l - Math.sin(a) * w), q.p[1] - q.d[1] * off + t * l * (.35 + .5 * g) - t * t * .05, q.p[2] - q.d[2] * off + (Math.sin(a) * t * l + Math.cos(a) * w), 3); set(B, i, q.at + .1 + t * .1, Math.abs(w) < .004 ? 1 : .4, h, Math.random()) }
    else { const r = .7 + 6 * Math.random(), a = Math.random() * TAU; set(A, i, Math.cos(a) * r, 0, Math.sin(a) * r, 4); set(B, i, r, Math.random(), Math.random(), 0) }
  }
  const you = makeYou(fig.geo, S, u, { solid: 0 }), U = you.u, group = new THREE.Group(); you.scale.setScalar(SC); you.position.y = FY; U.uRim.value.set('#ffd9a0'); group.add(you)
  return {
    A, B, group, turn: 0,
    glsl: /* glsl */`
      // one heartbeat, a double knock, on its way outwards. d: how far it has come
      float beat(float d){ float x=d*.42-uTime*.62, f=fract(x), g=fract(x+.16); return exp(-sq(f-.5)*190.)+.6*exp(-sq(g-.5)*260.); }
      float reach(float d){ return smoothstep(0.,1.,uOpen*2.6-d*.42); }
      void scene(){ float k=aA.w; S=.0082; K=.25; P=aA.xyz; vec3 gold=vec3(1.,.74,.38);
        if(k<.5){ float b=beat(aB.x), v=aB.y; C=mix(vec3(1.,.36,.22),vec3(1.,.80,.48),v)*(.03+.50*v*v+1.5*v*b); P+=normalize(P-vec3(0.,P.y,0.)+1e-3)*.006*b; }
        else if(k<1.5){ float t=aA.y, h=aB.x, d=aB.w, L=reach(d), b=beat(d+t*h+.55); vec2 w=vec2(sin(uTime*.9+aA.x*1.5+aA.z*.7),cos(uTime*.7+aA.z*1.6))*.13; P=vec3(aA.x,${SEA_Y.toFixed(2)}+h*t*(1.-.25*t)*smoothstep(.1,1.,uPres),aA.z); P.xz+=(vec2(cos(aB.y),sin(aB.y))*.45+w)*h*t*t;
          C=mix(vec3(.05,.17,.14),vec3(.20,.74,.36),L)*(.16+.85*t*t)*(.5+aB.z)*mix(.5,1.,L)+gold*b*L*(.14+.95*t*t); S=.0084; }
        else if(k<2.5){ float d=1.3+aB.x*1.1, L=reach(d*.85), b=beat(d); P+=wob(P*1.2,uTime*.3)*.05*aB.y; C=mix(vec3(.13,.12,.13),vec3(.50,.36,.20),L)*(.22+.25*aB.z)+gold*b*L*1.05; }
        else if(k<3.5){ float d=1.3+aB.x*1.1, L=reach(d*.85), b=beat(d); P+=wob(P*1.2,uTime*.3)*.05+wob(P*5.+aB.z,uTime*1.1)*.018; C=mix(vec3(.06,.16,.15),mix(vec3(.18,.72,.34),vec3(.72,.95,.38),aB.w*aB.w),L)*(.16+.60*aB.y)+gold*b*L*.8; }
        else { float r=aB.x, L=reach(r*.8), b=beat(r); P.y=${SEA_Y.toFixed(2)}+.03+.10*b*L; C=(vec3(.25,.75,.70)*.05+gold*b*(.35+.9*pow(aSeed.w,3.)))*L*exp(-r*.16); S=.010; if(uMirror>.5) C*=0.; } }`,
    update(t, dt, s) { const x = (t * .62) % 1, b = Math.exp(-Math.pow((x - .5) * 8, 2)); U.uIn.value.set(...HEART, .20 + .06 * b); U.uInC.value.set(1, .42, .22).multiplyScalar(.7 + .9 * b); U.uOut.value.set(-.6, SEA_Y + .4, .9); U.uOutC.value.set(.7, 1, .6).multiplyScalar(.5 * s.o) }
  }
}
