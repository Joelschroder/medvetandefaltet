import * as THREE from 'three'
import { breathe, rng } from '../forms/sample.js'

// Shapes described as distances (how far is this point from the surface?) and carved into meshes while the visitor looks at something else.
const { hypot, min, max } = Math
export const smin = (a, b, k) => { const h = max(k - Math.abs(a - b), 0) / k; return min(a, b) - h * h * k * .25 }
export const smax = (a, b, k) => -smin(-a, -b, k)
export const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => { const a = x - cx, b = y - cy, c = z - cz, k0 = hypot(a / rx, b / ry, c / rz), k1 = hypot(a / (rx * rx), b / (ry * ry), c / (rz * rz)); return k1 < 1e-9 ? -min(rx, ry, rz) : k0 * (k0 - 1) / k1 }
// a limb from a to b, as thick as ra at one end and rb at the other. flat: squeezed along an axis [x, y, z]
export const cap = (x, y, z, a, b, ra, rb) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], h = min(1, max(0, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz))); return hypot(px - dx * h, py - dy * h, pz - dz * h) - (ra + (rb - ra) * h) }

// surface nets: one corner per cell that the surface passes through, placed at the mean of its crossings
export async function sculpt(f, lo, hi, cell) {
  const n = [0, 1, 2].map(k => Math.ceil((hi[k] - lo[k]) / cell) + 1), [X, Y, Z] = n, D = new Float32Array(X * Y * Z), at = (i, j, k) => (k * Y + j) * X + i
  for (let k = 0; k < Z; k++) { await breathe(); for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) D[at(i, j, k)] = f(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell) }
  const id = new Int32Array(X * Y * Z).fill(-1), pos = [], idx = []
  const E = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) E.push([a, a | b])
  for (let k = 0; k < Z - 1; k++) { await breathe(); for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
    const c = q => D[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; let s = 0; for (let q = 0; q < 8; q++) if (c(q) < 0) s++
    if (!s || s === 8) continue
    let x = 0, y = 0, z = 0, m = 0
    for (const [a, b] of E) { const u = c(a), v = c(b); if (u < 0 === v < 0) continue; const t = u / (u - v); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; m++ }
    id[at(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + x / m) * cell, lo[1] + (j + y / m) * cell, lo[2] + (k + z / m) * cell)
  } }
  const quad = (a, b, c, d, flip) => flip ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c)
  for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) {
    const o = D[at(i, j, k)] < 0
    if (o !== D[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j - 1, k)], id[at(i, j, k)], !o)
    if (o !== D[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], o)
    if (o !== D[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i - 1, j, k)], id[at(i, j, k)], !o)
  }
  // the slope of the distance is the normal: smoother than what the triangles know
  const N = new Float32Array(pos.length), e = cell * .6
  for (let i = 0; i < pos.length; i += 3) { if (!(i & 8191)) await breathe(); const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]], a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = hypot(a, b, c) || 1; N.set([a / l, b / l, c / l], i) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(idx)
  return g
}

// n points spread evenly over a mesh: [x, y, z, nx, ny, nz] each
export function scatter(g, n) {
  const p = g.attributes.position, m = g.attributes.normal, ix = g.index, T = ix.count / 3, c = new Float64Array(T), out = new Float32Array(n * 6); let s = 0
  const v = (k, q) => [p.getX(k), p.getY(k), p.getZ(k)][q]
  for (let t = 0; t < T; t++) { const [a, b, d] = [0, 1, 2].map(i => ix.getX(t * 3 + i)), u = [0, 1, 2].map(q => v(b, q) - v(a, q)), w = [0, 1, 2].map(q => v(d, q) - v(a, q)); s += hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]); c[t] = s }
  for (let i = 0; i < n; i++) {
    const x = Math.random() * s; let lo = 0, hi = T - 1; while (lo < hi) { const q = lo + hi >> 1; c[q] < x ? lo = q + 1 : hi = q }
    let a = Math.random(), b = Math.random(); if (a + b > 1) { a = 1 - a; b = 1 - b } const w = [1 - a - b, a, b], t = [0, 1, 2].map(j => ix.getX(lo * 3 + j))
    for (const [att, o] of [[p, 0], [m, 3]]) for (let q = 0; q < 3; q++) out[i * 6 + o + q] = t.reduce((r, j, l) => r + w[l] * att.array[j * 3 + q], 0)
  }
  return out
}
export { rng }
