// Sculpts the meditating figure as a signed distance field and bakes it to a small binary mesh.
// Usage: npm run bake  ->  public/forms/figure.bin
import { writeFileSync } from 'node:fs'

const { hypot, min, max, abs, sqrt } = Math
const clamp = (x, a, b) => min(max(x, a), b)
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25 }
const smax = (a, b, k) => -smin(-a, -b, k)
const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => {
  const px = x - cx, py = y - cy, pz = z - cz
  const k0 = hypot(px / rx, py / ry, pz / rz)
  const k1 = hypot(px / (rx * rx), py / (ry * ry), pz / (rz * rz))
  return k1 < 1e-9 ? -min(rx, ry, rz) : (k0 * (k0 - 1)) / k1
}
const cap = (x, y, z, ax, ay, az, bx, by, bz, ra, rb) => {
  const dx = bx - ax, dy = by - ay, dz = bz - az
  const px = x - ax, py = y - ay, pz = z - az
  const h = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz), 0, 1)
  return hypot(px - dx * h, py - dy * h, pz - dz * h) - (ra + (rb - ra) * h)
}

function head(x, y, z) {
  let h = ell(x, y, z, 0, 0.675, -0.025, 0.148, 0.17, 0.182)
  h = smin(h, ell(x, y, z, 0, 0.565, 0.04, 0.106, 0.15, 0.122), 0.07)
  h = smin(h, ell(x, y, z, 0, 0.45, 0.095, 0.05, 0.042, 0.048), 0.06)
  h = smin(h, cap(x, y, z, 0, 0.648, 0.142, 0.075, 0.645, 0.118, 0.03, 0.024), 0.035)
  h = smax(h, -ell(x, y, z, 0.058, 0.606, 0.185, 0.034, 0.024, 0.034), 0.04)
  h = smin(h, ell(x, y, z, 0.057, 0.604, 0.134, 0.033, 0.021, 0.024), 0.012)
  h = smin(h, cap(x, y, z, 0, 0.64, 0.155, 0, 0.558, 0.187, 0.014, 0.021), 0.022)
  h = smin(h, ell(x, y, z, 0.018, 0.549, 0.17, 0.014, 0.011, 0.016), 0.014)
  h = smin(h, ell(x, y, z, 0, 0.51, 0.152, 0.036, 0.0095, 0.016), 0.012)
  h = smin(h, ell(x, y, z, 0, 0.492, 0.148, 0.031, 0.0105, 0.017), 0.01)
  h = smin(h, ell(x, y, z, 0.15, 0.59, -0.015, 0.018, 0.055, 0.032), 0.02)
  // quiet topknot
  h = smin(h, ell(x, y, z, 0, 0.862, -0.05, 0.066, 0.055, 0.068), 0.035)
  return h
}

function sdf(X, y, z) {
  const x = abs(X)
  // --- head (a touch larger than life, scaled about the top of the neck)
  let h = head(x / 1.09, (y - 0.46) / 1.09 + 0.47, (z + 0.02) / 1.09 - 0.02) * 1.09
  // --- neck, shoulders, torso
  let b = cap(x, y, z, 0, 0.25, -0.05, 0, 0.48, -0.03, 0.088, 0.072)
  b = smin(b, cap(x, y, z, 0, 0.3, -0.075, 0.31, 0.2, -0.055, 0.075, 0.06), 0.1)
  b = smin(b, ell(x, y, z, 0, 0.0, -0.02, 0.285, 0.33, 0.175), 0.1)
  b = smin(b, ell(x, y, z, 0.125, 0.075, 0.09, 0.135, 0.09, 0.068), 0.08)
  b = smin(b, ell(x, y, z, 0, -0.34, -0.005, 0.215, 0.22, 0.15), 0.12)
  b = smin(b, ell(x, y, z, 0, -0.62, -0.05, 0.31, 0.19, 0.22), 0.12)
  // collarbones
  b = smin(b, cap(x, y, z, 0.035, 0.222, 0.075, 0.3, 0.255, -0.005, 0.014, 0.014), 0.05)
  b = smin(b, h, 0.05)
  // --- arms
  let a = ell(x, y, z, 0.375, 0.165, -0.035, 0.092, 0.1, 0.092)
  a = smin(a, cap(x, y, z, 0.4, 0.13, -0.035, 0.485, -0.3, 0.02, 0.076, 0.056), 0.06)
  b = smin(b, a, 0.055)
  let f = cap(x, y, z, 0.487, -0.31, 0.025, 0.585, -0.5, 0.4, 0.06, 0.034)
  f = smin(f, ell(x, y, z, 0.498, -0.36, 0.11, 0.06, 0.055, 0.11), 0.06)
  // hand resting palm-up on the knee, thumb and index touching
  f = smin(f, ell(x, y, z, 0.605, -0.522, 0.468, 0.046, 0.024, 0.062), 0.03)
  for (let i = 0; i < 3; i++) {
    const o = 0.602 + i * 0.026
    f = smin(f, cap(x, y, z, o, -0.52, 0.5, o + 0.012, -0.535 - i * 0.004, 0.615 - i * 0.014, 0.0135, 0.0105), 0.012)
  }
  f = smin(f, cap(x, y, z, 0.572, -0.518, 0.505, 0.558, -0.488, 0.565, 0.0135, 0.011), 0.012)
  f = smin(f, cap(x, y, z, 0.56, -0.515, 0.45, 0.548, -0.488, 0.552, 0.0155, 0.0115), 0.014)
  b = smin(b, f, 0.02)
  // --- legs: thighs are symmetric, shins cross
  let l = cap(x, y, z, 0.17, -0.655, -0.02, 0.655, -0.665, 0.37, 0.155, 0.092)
  l = smin(l, ell(x, y, z, 0.665, -0.668, 0.385, 0.098, 0.088, 0.098), 0.05)
  b = smin(b, l, 0.09)
  let s1 = cap(X, y, z, 0.66, -0.7, 0.42, -0.1, -0.7, 0.6, 0.084, 0.05)
  s1 = smin(s1, ell(X, y, z, -0.2, -0.695, 0.585, 0.125, 0.042, 0.055), 0.04)
  let s2 = cap(X, y, z, -0.66, -0.725, 0.4, 0.14, -0.775, 0.47, 0.084, 0.05)
  s2 = smin(s2, ell(X, y, z, 0.24, -0.775, 0.45, 0.13, 0.042, 0.055), 0.04)
  b = smin(b, s2, 0.035)
  b = smin(b, s1, 0.028)
  return b
}

// --- naive surface nets
const cell = 0.0128
const lo = [-0.86, -0.92, -0.42], hi = [0.86, 1.0, 0.76]
const n = lo.map((l, i) => Math.ceil((hi[i] - l) / cell) + 1)
const [nx, ny, nz] = n
const F = new Float32Array(nx * ny * nz)
const id = (i, j, k) => i + nx * (j + ny * k)
for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++)
  F[id(i, j, k)] = sdf(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell)

const vid = new Int32Array(nx * ny * nz).fill(-1)
const V = [], I = []
const C = [[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]]
const E = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]]
for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
  const v = C.map(c => F[id(i + c[0], j + c[1], k + c[2])])
  let sx = 0, sy = 0, sz = 0, c = 0
  for (const [p, q] of E) if ((v[p] < 0) !== (v[q] < 0)) {
    const t = v[p] / (v[p] - v[q])
    sx += C[p][0] + (C[q][0] - C[p][0]) * t
    sy += C[p][1] + (C[q][1] - C[p][1]) * t
    sz += C[p][2] + (C[q][2] - C[p][2]) * t
    c++
  }
  if (!c) continue
  vid[id(i, j, k)] = V.length / 3
  let P = [lo[0] + (i + sx / c) * cell, lo[1] + (j + sy / c) * cell, lo[2] + (k + sz / c) * cell]
  // project onto the true surface
  for (let it = 0; it < 2; it++) { const g = grad(P), d = sdf(...P); P = P.map((x, a) => x - g[a] * clamp(d, -cell, cell)) }
  V.push(...P)
}
function grad(p) {
  const e = 0.004
  const g = [0, 1, 2].map(a => { const u = [...p], w = [...p]; u[a] += e; w[a] -= e; return sdf(...u) - sdf(...w) })
  const m = hypot(...g) || 1
  return g.map(x => x / m)
}
const quad = (a, b, c, d, flip) => flip ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d)
for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
  const s = F[id(i, j, k)] < 0
  if (s !== F[id(i + 1, j, k)] < 0) quad(vid[id(i, j - 1, k - 1)], vid[id(i, j, k - 1)], vid[id(i, j, k)], vid[id(i, j - 1, k)], !s)
  if (s !== F[id(i, j + 1, k)] < 0) quad(vid[id(i - 1, j, k - 1)], vid[id(i - 1, j, k)], vid[id(i, j, k)], vid[id(i, j, k - 1)], !s)
  if (s !== F[id(i, j, k + 1)] < 0) quad(vid[id(i - 1, j - 1, k)], vid[id(i, j - 1, k)], vid[id(i, j, k)], vid[id(i - 1, j, k)], !s)
}
const nv = V.length / 3
if (nv > 65535) throw new Error('too many vertices ' + nv)
// layout: u32 nv, u32 ni, i16 pos*3 (scale 1/32767), pad, i8 normal*4, u16 index
const pos = new Int16Array(nv * 4), nrm = new Int8Array(nv * 4)
for (let v = 0; v < nv; v++) {
  const p = V.slice(v * 3, v * 3 + 3), g = grad(p)
  for (let a = 0; a < 3; a++) { pos[v * 4 + a] = Math.round(p[a] * 32767); nrm[v * 4 + a] = Math.round(g[a] * 127) }
}
const out = Buffer.concat([
  Buffer.from(new Uint32Array([nv, I.length]).buffer), Buffer.from(pos.buffer), Buffer.from(nrm.buffer), Buffer.from(new Uint16Array(I).buffer)
])
writeFileSync(new URL('../public/forms/figure.bin', import.meta.url), out)
console.log('figure', nv, 'verts', I.length / 3, 'tris', (out.length / 1024).toFixed(0), 'kB')
