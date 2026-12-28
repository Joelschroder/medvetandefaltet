import * as THREE from 'three'
import { makeYou } from './you.js'
import { pair, set, ball, noise, clamp, step, breathe, rng, TAU } from './kit.js'

// The brain makes it. A head rises from the sea, and inside it a hundred thousand sparks, none of which knows anything.
// Hold, and they catch: a wave from the back of the head takes them all, and the head lights up from within.
// The objection leaves every spark at work and puts out the light. That is the whole riddle.
const H0 = [0, .72, -.02], SC = 3, UP = .10

// the brain as a shape: a point on the folded surface for every direction, and long arcs through the white matter
export function brainShape() {
  const R = rng(5), c0 = [0, .748, -.036], rad = [.143, .128, .186]
  // folds: ridged noise, bent by more noise, so the valleys wander the way they do on a real cortex
  const fold = (x, y, z) => { const w = noise(x * 2.2 + 9, y * 2.2, z * 2.2) * 2.6; return Math.abs(noise(x * 3.6 + w, y * 3.6 - w, z * 3.6 + 4) * 2 - 1) }
  const cortex = (d) => {
    const [x, y, z] = d, v = clamp(fold(x, y, z) / .34), split = Math.exp(-Math.pow(x / .055, 2)) * step(-.35, .1, y)
    const r = (.93 + .075 * Math.sqrt(v)) * (1 - .20 * split), low = y < 0 ? .60 + .1 * Math.abs(z) : 1
    return [[c0[0] + x * rad[0] * r + Math.sign(x) * .003, c0[1] + y * rad[1] * r * low, c0[2] + z * rad[2] * r], v * (1 - split)]
  }
  const from = p => clamp(Math.hypot(p[0], (p[1] - .74) * 1.1, p[2] + .22) / .42) // how far the wave has to travel from the back of the head
  // fibres: long arcs through the white matter, many of them crossing between the halves
  const fibres = Array.from({ length: 760 }, () => {
    let a = ball(), b = ball(); if (a[1] < -.4) a[1] *= -1; if (b[1] < -.4) b[1] *= -1
    if (R() < .4) b = [-a[0] + (R() - .5) * .3, a[1] + (R() - .5) * .4, a[2] + (R() - .5) * .4]
    else if (b[0] * a[0] < 0) b[0] *= -1
    const n = Math.hypot(...b); const p = cortex(a)[0], q = cortex(b.map(x => x / n))[0], cross = p[0] * q[0] < 0, k = cross ? .82 : .45 + R() * .3
    const mid = cross ? [0, .765, c0[2] + (a[2]) * .09] : [Math.sign(p[0]) * .045, .75, c0[2] + (p[2] + q[2] - 2 * c0[2]) * .3]
    const pull = p2 => p2.map((x, i) => x + (mid[i] - x) * k)
    return { p, q, a: pull(p), b: pull(q), h: R() }
  })
  const bez = (f, t) => { const s = 1 - t; return [0, 1, 2].map(i => s * s * s * f.p[i] + 3 * s * s * t * f.a[i] + 3 * s * t * t * f.b[i] + t * t * t * f.q[i]) }
  return { cortex, from, fibres, bez }
}

export async function build({ N, S, u, fig }) {
  const [A, B] = pair(N), { cortex, from, fibres, bez } = brainShape()
  for (let i = 0; i < N; i++) {
    if (!(i & 1023)) await breathe()
    const k = Math.random()
    if (k < .47) { let d, r; do { d = ball(); r = cortex(d) } while (Math.random() > .10 + r[1] * .9 || (d[1] < -.55 && Math.random() < .7)); set(A, i, ...r[0], 0); set(B, i, noise(d[0] * 9, d[1] * 9, d[2] * 9), 0, r[1], from(r[0])) }
    else if (k < .90) { const f = fibres[Math.random() * fibres.length | 0], t = Math.random(), p = bez(f, t), j = .0022; set(A, i, p[0] + (Math.random() - .5) * j, p[1] + (Math.random() - .5) * j, p[2] + (Math.random() - .5) * j, t); set(B, i, f.h, 1, .5 + .5 * Math.pow(Math.abs(t * 2 - 1), 2), from(p)) }
    else if (k < .965) { const d = ball(), g = .90 + .10 * Math.abs(Math.sin(d[1] * 17 + Math.abs(d[0]) * 2)); const p = [d[0] * .088 * g, .652 + d[1] * .046 * g, -.142 + d[2] * .052 * g]; set(A, i, ...p, 0); set(B, i, Math.random(), 2, g > .955 ? 1 : .2, from(p)) }
    else { const t = Math.random(), a = Math.random() * TAU, r = .024 - .009 * t; const p = [Math.cos(a) * r, .672 - .30 * t, -.082 - .035 * t + Math.sin(a) * r]; set(A, i, ...p, t); set(B, i, Math.floor(a * 8) / 50, 1, .5, .55 + t * .4) }
  }
  const group = new THREE.Group(), you = makeYou(fig.geo, S, u, { solid: 0 }), U = you.u
  you.scale.setScalar(SC * 1.12); you.position.set(0, -H0[1] * SC + UP - .06 * SC, -H0[2] * SC); U.uCut.value = -1.48; group.add(you)
  const glass = U.uRim.value.clone(), cold = new THREE.Color('#5a78b8')
  return {
    A, B, group, turn: 0,
    glsl: /* glsl */`
      void scene(){
        P=(aA.xyz-vec3(${H0.map(x => x.toFixed(3))}))*${SC.toFixed(1)}+vec3(0.,${UP.toFixed(2)},0.);
        float kind=aB.y, fibre=1.-abs(kind-1.), t=aA.w, lit=uOpen*(1.-uDoubt), n=aB.x;
        // each fibre fires on its own, now and then
        float rate=.32+.5*hash11(n*37.), turn=uTime*rate+n*13., x=t-fract(turn)*1.5+.25;
        float mine=step(hash11(n*91.+floor(turn)*1.7),mix(.17,.6,uOpen));
        float spark=fibre*mine*(exp(-x*x*900.)*3.2+exp(-max(-x,0.)*16.)*step(x,0.)*.45);
        // patches of cortex murmur among themselves
        float murmur=smoothstep(.66,.90,vnoise(aA.xyz*38.+vec3(0.,uTime*.45,n)))*(1.-fibre);
        // and then the one wave that takes all of them
        float wave=pow(.5+.5*sin(aB.w*8.5-uTime*2.6),4.);
        vec3 cool=mix(vec3(.05,.13,.46),vec3(.22,.50,1.),aB.z), warm=mix(vec3(1.,.48,.16),vec3(1.,.86,.62),wave);
        float body=mix(.115,.075,fibre)*(.06+aB.z*aB.z*aB.z);
        C=cool*body+vec3(.42,.72,1.)*(spark+murmur*.20*aB.z);
        C+=cool*wave*uOpen*uDoubt*(.05+aB.z*aB.z)*.55; // the same work, without the light
        C=mix(C,warm*(body*2.4+wave*(.03+.34*aB.z*aB.z)*mix(.75,1.1,fibre)+spark*.9),lit);
        S=mix(.0088,.0066,fibre)+spark*.004; K=.25; O=.10*(1.-fibre)*aB.z;
      }`,
    update(t, dt, s) {
      const lit = s.o * (1 - s.doubt), beat = .82 + .18 * Math.sin(t * 2.6 + .6)
      U.uIn.value.set(0, UP + .06, -.02, .30 + .28 * lit); U.uInC.value.set(1, .56, .24).multiplyScalar(.05 + 1.9 * lit * beat)
      U.uRim.value.copy(glass).lerp(cold, s.doubt).multiplyScalar(.62)
    }
  }
}
