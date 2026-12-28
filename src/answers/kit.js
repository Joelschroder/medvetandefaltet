// Small tools the scenes share.
export { breathe, gauss, rng } from '../forms/sample.js'
export const TAU = Math.PI * 2
export const lerp = (a, b, t) => a + (b - a) * t
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const step = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x) }
export const pair = N => [new Float32Array(N * 4), new Float32Array(N * 4)]
export const set = (a, i, x, y, z, w) => { i *= 4; a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = w }
const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s) }
export function noise(x, y, z = 0) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = t => t * t * (3 - 2 * t), a = f(x - X), b = f(y - Y), c = f(z - Z)
  const l = (i, j) => lerp(h3(X, Y + i, Z + j), h3(X + 1, Y + i, Z + j), a)
  return lerp(lerp(l(0, 0), l(1, 0), b), lerp(l(0, 1), l(1, 1), b), c)
}
export const fbm = (x, y, z = 0, n = 4) => { let s = 0, a = .5; for (let i = 0; i < n; i++) { s += a * noise(x, y, z); x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; z = z * 2.03 + 1.3; a *= .5 } return s }
export const ball = () => { const z = Math.random() * 2 - 1, a = Math.random() * TAU, s = Math.sqrt(1 - z * z); return [s * Math.cos(a), z, s * Math.sin(a)] }
// choose from a list by weight: pick(cumulative) -> index
export const pick = c => { const x = Math.random() * c[c.length - 1]; let lo = 0, hi = c.length - 1; while (lo < hi) { const m = lo + hi >> 1; c[m] < x ? lo = m + 1 : hi = m } return lo }
export const sums = w => { let s = 0; return w.map(x => s += x) }
