import * as THREE from 'three'

// Heavy loops call this now and then so the sea keeps moving while forms are prepared.
let last = 0
export const breathe = async () => { if (performance.now() - last > 5) { await new Promise(r => setTimeout(r, 6)); last = performance.now() } }

const v = new THREE.Vector3(), n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3()

export const alloc = N => ({ pos: new Float32Array(N * 3), nrm: new Int8Array(N * 4), col: new Uint8Array(N * 4) })

export function put(o, i, x, y, z, nx, ny, nz, r, g, bl, w = 1) {
  o.pos[i * 3] = x; o.pos[i * 3 + 1] = y; o.pos[i * 3 + 2] = z
  o.nrm[i * 4] = nx * 127; o.nrm[i * 4 + 1] = ny * 127; o.nrm[i * 4 + 2] = nz * 127
  o.col[i * 4] = r * 255; o.col[i * 4 + 1] = g * 255; o.col[i * 4 + 2] = bl * 255; o.col[i * 4 + 3] = w * 255
}

// Scatter N points over all meshes below root, area-weighted. color(pos, normal, mesh, out) -> rgb 0..1 (sRGB-ish)
export async function samplePoints(root, N, color) {
  root.updateMatrixWorld(true)
  const tris = [], cum = []
  let sum = 0
  root.traverse(m => {
    if (!m.isMesh || m.userData.noSample) return
    const g = m.geometry, p = g.attributes.position, ix = g.index, cnt = (ix ? ix.count : p.count) / 3
    const inst = m.isInstancedMesh ? m.count : 1, w = m.userData.weight ?? 1
    for (let q = 0; q < inst; q++) {
      const M = m.matrixWorld.clone()
      if (m.isInstancedMesh) { const I = new THREE.Matrix4(); m.getMatrixAt(q, I); M.multiply(I) }
      const W = new Float32Array(p.count * 3)
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); v.toArray(W, i * 3) }
      const e = { m, W, ix, start: cum.length, q }
      for (let t = 0; t < cnt; t++) {
        const i0 = ix ? ix.getX(t * 3) : t * 3, i1 = ix ? ix.getX(t * 3 + 1) : t * 3 + 1, i2 = ix ? ix.getX(t * 3 + 2) : t * 3 + 2
        a.fromArray(W, i0 * 3); b.fromArray(W, i1 * 3).sub(a); c.fromArray(W, i2 * 3).sub(a)
        sum += b.cross(c).length() * w
        cum.push(sum)
      }
      tris.push(e)
    }
  })
  const o = alloc(N), rgb = [1, 1, 1]
  const cumA = Float64Array.from(cum), T = cumA.length
  // stratified walk through the cumulative area, then shuffled so any draw range looks even
  const order = new Uint32Array(N); for (let i = 0; i < N; i++) order[i] = i
  for (let i = N - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; const t = order[i]; order[i] = order[j]; order[j] = t }
  let t = 0, e = 0
  for (let s = 0; s < N; s++) {
    if (!(s & 1023)) await breathe()
    const x = (s + Math.random()) / N * sum
    while (t < T - 1 && cumA[t] < x) t++
    while (e < tris.length - 1 && tris[e + 1].start <= t) e++
    const { m, W, ix, start } = tris[e], k = t - start
    const i0 = ix ? ix.getX(k * 3) : k * 3, i1 = ix ? ix.getX(k * 3 + 1) : k * 3 + 1, i2 = ix ? ix.getX(k * 3 + 2) : k * 3 + 2
    let u = Math.random(), w = Math.random(); if (u + w > 1) { u = 1 - u; w = 1 - w }
    a.fromArray(W, i0 * 3); b.fromArray(W, i1 * 3).sub(a); c.fromArray(W, i2 * 3).sub(a)
    n.copy(b).cross(c).normalize()
    v.copy(a).addScaledVector(b, u).addScaledVector(c, w)
    color(v, n, m, rgb, tris[e].q)
    put(o, order[s], v.x, v.y, v.z, n.x, n.y, n.z, rgb[0], rgb[1], rgb[2])
  }
  return o
}

export const gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += Math.random(); return (u - 3) / .707 }
export function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
