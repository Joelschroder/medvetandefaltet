import * as THREE from 'three'

// The consciousness volume: a small 3D grid around the object that remembers where attention has been.
// Simulated on the CPU (cheap at this size) and read by both particles and solid matter on the GPU.
export const HALF = 1.65
const G = 26

export class Awareness {
  constructor() {
    this.v = new Float32Array(G ** 3)
    this.data = new Uint8Array(G ** 3)
    this.fade = new Float32Array(G ** 3)
    this.inner = []
    this.tex = new THREE.Data3DTexture(this.data, G, G, G)
    Object.assign(this.tex, { format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1, needsUpdate: true })
    const s = 2 * HALF / (G - 1)
    this.c = Float32Array.from({ length: G }, (_, i) => -HALF + i * s)
    let i = 0
    for (let z = 0; z < G; z++) for (let y = 0; y < G; y++) for (let x = 0; x < G; x++, i++) {
      const r = Math.hypot(this.c[x], this.c[y], this.c[z])
      this.fade[i] = .55 + r * .5 + Math.random() * .25
      if (r < 1) this.inner.push(i)
    }
    this.level = 0; this.memory = 0; this.settled = false
  }
  clear() { this.settled = false; this.memory = 0; this.cut = true }
  // o, d: gaze ray in object space. on: 0..1 strength. R: radius of attention.
  update(dt, o, d, on, R) {
    const { v, c, fade, data } = this
    if (on > .01) this.memory = this.settled ? 9 : 1.2
    else this.memory -= dt
    if (this.cut) { this.memory = -1 }
    const fall = this.memory > 0 ? 0 : dt * (this.cut ? 1.5 : .32)
    const gain = 1 - Math.exp(-dt * 5.5), iR = 1 / (R * R)
    let i = 0, any = 0
    for (let z = 0; z < G; z++) {
      const pz = c[z] - o.z
      for (let y = 0; y < G; y++) {
        const py = c[y] - o.y
        for (let x = 0; x < G; x++, i++) {
          let a = v[i]
          if (on > .01) {
            const px = c[x] - o.x, t = px * d.x + py * d.y + pz * d.z
            const q = (px * px + py * py + pz * pz - t * t) * iR
            if (q < 5) {
              const g = Math.min(1, 1.35 * Math.exp(-q * q)) * on
              if (g > a) a += (g - a) * gain
            }
          }
          a -= fall * fade[i]
          if (a < 0) a = 0
          v[i] = a; data[i] = a * 255; any += a
        }
      }
    }
    if (this.cut && any < .5) this.cut = false
    let s = 0
    for (const k of this.inner) s += v[k]
    this.level = s / this.inner.length
    if (this.level > .93) this.settled = true
    else if (this.level < .5) this.settled = false
    this.tex.needsUpdate = true
  }
}
