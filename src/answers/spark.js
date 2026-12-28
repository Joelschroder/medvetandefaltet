import * as THREE from 'three'
import { makeYou } from './you.js'
import { pair, set, ball, gauss, noise, fbm, breathe, rng, pick, sums, TAU } from './kit.js'

// Everything has a little of it. Ground, stone, tree and person are made of the same grains, and every grain blinks to a time of its own.
// Hold, and the grains in you find each other's time, until they breathe as one.
// The objection: why should they? Then the grains part again, and each is alone with its spark.
export async function build({ N, S, u, fig }) {
  const [A, B] = pair(N), R = rng(12), G = -1.0
  const hill = (x, z) => { const r = Math.hypot(x, z + .25); return G + .05 - .62 * Math.pow(r / 2.15, 2.6) + (fbm(x * 1.6 + 5, z * 1.6, 2) - .47) * .22 }
  // a tree, grown branch by branch towards the light
  const seg = [], tips = []
  const grow = (p, d, len, w, k) => {
    const n = 7; let a = p, w0 = w
    for (let i = 0; i < n; i++) {
      d = [d[0] + (R() - .5) * .34, d[1] + (R() - .5) * .26 + .045, d[2] + (R() - .5) * .34]; const m = Math.hypot(...d); d = d.map(x => x / m)
      const b = a.map((x, q) => x + d[q] * len / n), w1 = w0 * (k ? .94 : .93); seg.push([a, b, w0, w1]); a = b; w0 = w1
      if (k > 2) tips.push(a)
    }
    if (k > 4) return
    const c = k < 1 ? 5 : 2 + (R() < .35)
    for (let j = 0; j < c; j++) { const t = j / c * TAU + R() * 1.2, s = k < 1 ? .95 : .72; grow(a, [d[0] + Math.cos(t) * s, d[1] * .8 + (k < 1 ? .15 : .05), d[2] + Math.sin(t) * s], len * (k < 1 ? .62 : .80), w0 * .72, k + 1) }
  }
  grow([-.62, hill(-.6, -.85) - .06, -.85], [.20, 1, -.02], 1.62, .20, 0)
  const sc = sums(seg.map(s => Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1], s[1][2] - s[0][2]) * (s[2] + .035)))
  const stones = [[1.06, -.12, .27], [-1.18, .22, .20], [.78, .62, .13], [-1.45, -.35, .30], [1.42, .34, .12]].map(([x, z, r], i) => [x, hill(x, z) + r * .35, z, r, i])
  const fp = fig.pos, fn = fig.nrm
  for (let i = 0; i < N; i++) {
    if (!(i & 1023)) await breathe()
    const k = Math.random()
    if (k < .28) { const j = i, y = fp[j * 3 + 1]; set(A, i, fp[j * 3], y - .02, fp[j * 3 + 2], .5 + y * .5); set(B, i, fn[j * 4] / 127, fn[j * 4 + 1] / 127, fn[j * 4 + 2] / 127, 4) }
    else if (k < .48) { const s = seg[pick(sc)], t = Math.random(), d = ball(), w = s[2] + (s[3] - s[2]) * t, r = w * (.85 + .3 * noise(d[0] * 5 + s[0][1] * 3, d[2] * 5, s[0][1] * 2)); set(A, i, s[0][0] + (s[1][0] - s[0][0]) * t + d[0] * r, s[0][1] + (s[1][1] - s[0][1]) * t + d[1] * r * .4, s[0][2] + (s[1][2] - s[0][2]) * t + d[2] * r, .5); set(B, i, d[0], d[1] * .3, d[2], 2) }
    else if (k < .78) { const t = tips[Math.random() * tips.length | 0], q = .092; set(A, i, t[0] + gauss() * q, t[1] + gauss() * q * .7 + .02, t[2] + gauss() * q, Math.random()); const d = ball(); set(B, i, d[0], Math.abs(d[1]), d[2], 3) }
    else if (k < .85) { const s = stones[Math.random() * Math.random() * stones.length | 0], d = ball(); d[1] = Math.abs(d[1]) * 1.4 - .4; const r = s[3] * (.80 + .42 * noise(d[0] * 2 + s[4] * 5, d[1] * 2, d[2] * 2)); set(A, i, s[0] + d[0] * r * 1.15, s[1] + d[1] * r * .72, s[2] + d[2] * r, .5); set(B, i, d[0], d[1], d[2], 1) }
    else { const r = 2.35 * Math.sqrt(Math.random()), a = Math.random() * TAU, x = r * Math.cos(a), z = r * Math.sin(a) - .25, grass = Math.random() < .35 ? Math.random() ** 2 * .10 : 0; set(A, i, x + grass * .3, hill(x, z) + grass, z, grass * 10); set(B, i, 0, 1, 0, 0) }
  }
  const group = new THREE.Group(), you = makeYou(fig.geo, S, u), U = you.u
  you.scale.setScalar(1.105); you.position.y = -.08; group.add(you); U.uBody.value.set('#141a2c'); U.uRim.value.set('#5f8fa8')
  return {
    A, B, group, turn: 0,
    glsl: /* glsl */`
      void scene(){
        float g=aB.w, stone=1.-step(.5,abs(g-1.)), wood=1.-step(.5,abs(g-2.)), leaf=1.-step(.5,abs(g-3.)), you=step(3.5,g), earth=1.-step(.5,g);
        vec3 n=aB.xyz; P=aA.xyz; float o=uOpen*(1.-uDoubt);
        P+=leaf*vec3(sin(uTime*.7+P.y*2.+P.x*3.),.5*sin(uTime*.9+P.z*4.),cos(uTime*.6+P.x*2.))*.016;
        P+=n*you*(.012+uDoubt*(.03+.26*aSeed.x*aSeed.x)*(.85+.15*sin(uTime+aSeed.y*40.))); // apart again
        // a clock of its own in every grain, and a shared one to fall in with
        float own=uTime*(.5+aSeed.x*1.5)+aSeed.y*TAU, all=uTime*1.35-length(P-vec3(0.,.1,0.))*2.2;
        float sync=o*(you*.97+leaf*.62+wood*.62+earth*.12+stone*.05); all-=(leaf+wood)*(1.4+P.y*.8);
        vec2 z=mix(vec2(cos(own),sin(own)),vec2(cos(all),sin(all)),sync); float b=.5+.5*z.x/(length(z)+.05);
        float blink=mix(pow(b,26.)*step(.62,aSeed.z),pow(b,2.5)*.42,smoothstep(.45,1.,sync));
        float key=max(dot(n,uKey),0.);
        vec3 stuff=you*vec3(.42,.50,.66)*(.10+.42*key)+wood*vec3(.62,.44,.40)*(.10+.62*key)+leaf*mix(vec3(.04,.24,.22),vec3(.34,.46,.18),aA.w)*(.06+.42*key*key)+stone*vec3(.26,.32,.42)*(.05+.60*key*key)+earth*vec3(.09,.24,.20)*(.55+aA.w*1.8);
        // the spark: every grain a slightly different colour, until they agree
        vec3 hue=mix(mix(vec3(.45,.85,1.),vec3(1.,.72,.38),aSeed.w),vec3(.75,1.,.62),step(.7,aSeed.y)*.8);
        vec3 one=you*vec3(1.,.62,.28)+(leaf+wood)*vec3(.95,.86,.40)+(stone+earth)*hue; hue=mix(hue,one,smoothstep(.2,.9,sync));
        C=stuff+hue*blink*(you*2.0+leaf*1.9+wood*1.6+stone*2.6+earth*2.0);
        S=.0105+.004*leaf+blink*.005; O=.55*(you+stone)+.8*wood+.22*leaf+.25*earth; K=.45;
      }`,
    update(t, dt, s) {
      const o = s.o * (1 - s.doubt), b = .5 + .5 * Math.cos(t * 1.35 - .2)
      U.uIn.value.set(0, .08, .08, .42); U.uInC.value.set(1, .54, .22).multiplyScalar(o * (.35 + 1.5 * b * b))
    }
  }
}
