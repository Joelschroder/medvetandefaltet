import * as THREE from 'three'
import { ball, gauss, noise, clamp, lerp, step, TAU, pick, sums, set } from '../answers/kit.js'
export * from '../answers/kit.js'
export { makeYou, makeGlow } from '../answers/you.js'
export { SEA_Y } from '../sea.js'
export { NOISE, Shader } from '../glsl.js'

export const V = x => ({ value: x })
const base = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor }
export const OVER = { ...base, blendDst: THREE.OneMinusSrcAlphaFactor }, LIGHT = { ...base, blendDst: THREE.OneFactor } // laid over, or simply added as light
export const mesh = (g, m, order = 2) => { const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.renderOrder = order; return x }
// where things gather out of nothing with a burning edge. Needs NOISE and uPres.
export const GATHER = /* glsl */`float gather(vec3 p,out float edge){ float n=vnoise(p*7.)*.6+vnoise(p*21.)*.4, x=smoothstep(.2,1.,uPres)*1.25-n*.95-.12; edge=1.-smoothstep(0.,.14,x); return x; }`

// the figure as a cloud: position in A, normal in B, kind in B.w
export const body = (A, B, i, fig, kind = 0, w = 0, j = i) => { const { pos: p, nrm: n } = fig; set(A, i, p[j * 3], p[j * 3 + 1], p[j * 3 + 2], w); set(B, i, n[j * 4] / 127, n[j * 4 + 1] / 127, n[j * 4 + 2] / 127, kind) }

// the cloud was measured on the sculpture as it stands in the journey, a little larger. This lays it on the mesh itself.
export const onMesh = fig => ({ ...fig, pos: fig.pos.map((v, i) => i % 3 === 1 ? (v + .06) / 1.12 : v / 1.12) })

// something that grows: p from, d towards, len, w thick. o: turn (how much it wanders), up (what it longs for), fork(k), spread, shrink, deep
export function grow(R, p, d, len, w, o, k = 0, seg = [], tips = [], at = 0) {
  const n = o.n ?? 7; let a = p, w0 = w
  for (let i = 0; i < n; i++) {
    d = [d[0] + (R() - .5) * o.turn, d[1] + (R() - .5) * o.turn + (o.up ?? 0), d[2] + (R() - .5) * o.turn * (o.flat ?? 1)]; const m = Math.hypot(...d); d = d.map(x => x / m)
    const b = a.map((x, q) => x + d[q] * len / n), w1 = w0 * (o.thin ?? .93); seg.push({ a, b, w0, w1, k, at }); at += len / n; a = b; w0 = w1
  }
  if (k >= o.deep) { tips.push({ p: a, d, at }); return { seg, tips } }
  const c = o.fork(k, R), turn0 = R() * TAU
  for (let j = 0; j < c; j++) { const t = turn0 + j / c * TAU, s = o.spread * (.7 + .6 * R()); grow(R, a, [d[0] + Math.cos(t) * s, d[1] + (R() - .5) * s, d[2] + Math.sin(t) * s * (o.flat ?? 1)], len * o.shrink * (.8 + .4 * R()), w0 * .74, o, k + 1, seg, tips, at) }
  return { seg, tips }
}
// draws points from what has grown, evenly along its length: [position, normal, segment]
export const sampler = (seg, extra = .03) => { const c = sums(seg.map(s => Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1], s.b[2] - s.a[2]) * (s.w0 + extra))); return () => { const s = seg[pick(c)], t = Math.random(), d = ball(), r = lerp(s.w0, s.w1, t); return [[0, 1, 2].map(q => lerp(s.a[q], s.b[q], t) + d[q] * r), d, s, t] } }

// A butterfly's wing, seen from above: the hinge in the middle, x outwards, y towards the head. Gives [x, y, how bright, which part].
// part: 0 field, 1 vein, 2 edge, 3 eyespot
const lobe = (a, at, w, r) => { const t = (a - at) / w; return Math.abs(t) < 1 ? r * Math.pow(1 - t * t, .36) : 0 }
export const wingR = a => Math.max(lobe(a, .74, .78, 1.12) * (1 + .10 * Math.sin((a - .4) * 3)), lobe(a, -.72, .80, .80) * (1 + .05 * Math.cos(a * 16)))
export function wing() {
  const k = Math.random()
  if (k < .30) { // veins fan out from the hinge and fork on the way
    const n = 17, j = Math.random() * n | 0, a0 = lerp(-1.40, 1.44, (j + .5) / n), t = Math.sqrt(Math.random()), f = t > .55 ? (Math.random() < .5 ? -1 : 1) * (t - .55) * .16 : 0, a = a0 + f, r = wingR(a) * t * .985
    return [Math.cos(a) * r, Math.sin(a) * r, 1.05 - .35 * t, 1]
  }
  if (k < .52) { const a = lerp(-1.50, 1.50, Math.random()), r = wingR(a) * (1 - Math.abs(gauss()) * .016); return [Math.cos(a) * r, Math.sin(a) * r, 1, 2] }
  if (k < .64) { const [cx, cy, R] = [[.62, .56, .115], [.46, -.42, .10], [.78, .30, .06], [.30, -.55, .055]][Math.random() * 4 | 0], a = Math.random() * TAU, r = R * (Math.random() < .6 ? .82 + .18 * Math.random() : Math.random() * .4); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1.15, 3] }
  const a = lerp(-1.46, 1.46, Math.random()), t = Math.sqrt(Math.random()), r = wingR(a) * t; return [Math.cos(a) * r, Math.sin(a) * r, .16 + .30 * Math.pow(t, 5), 0]
}
// and the body between the wings, with two feelers
export const torso = () => {
  if (Math.random() < .24) { const s = Math.random() < .5 ? -1 : 1, t = Math.random(); return [s * (.02 + .20 * t * t + .06 * t), .34 + .40 * t, .03 + .10 * t, t > .93 ? 1.6 : .7] }
  const t = Math.random() * 2 - 1, a = Math.random() * TAU, r = .052 * Math.sqrt(1 - t * t) * (t > .62 ? 1.1 : t > .1 ? 1.25 : .8); return [Math.cos(a) * r, t * .42 - .04, Math.sin(a) * r, .9]
}
// a meadow: every blade is a curve that leans. Gives [root x, root z, height along 0..1, blade height, lean angle, seed]
export const blades = (n, place) => Array.from({ length: n }, () => { const [x, z, h = 1] = place(); return [x, z, (.16 + .22 * Math.random()) * h, Math.random() * TAU, Math.random()] })
