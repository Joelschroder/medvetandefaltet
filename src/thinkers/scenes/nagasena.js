import * as THREE from 'three'
import { pair, body, set, gauss, ball, breathe, makeYou, TAU, SEA_Y } from '../kit.js'

// The monk Nagasena asked King Milinda: is the axle the chariot? The wheels? The pole? No. And apart from them there is nothing either.
// Hold, and every part leaves for its own place in the air. All of them are there. The one who rode in it was parts as well.
export async function build({ N, S, u, fig }) {
  const group = new THREE.Group(), base = makeYou(new THREE.BoxGeometry(.001, .001, .001), S, u), M = base.material, U = base.u, parts = []
  U.uBody.value.set('#3a2016'); U.uRim.value.set('#ffb070')
  // away: where it goes. spin: how it turns once it is on its own
  const part = (g, x, y, z, away, spin = [0, 0, 0], rot = [0, 0, 0]) => { const m = new THREE.Mesh(g, M); m.frustumCulled = false; m.renderOrder = 3; m.position.set(x, y, z); m.rotation.set(...rot); group.add(m); parts.push({ m, p: m.position.clone(), q: m.quaternion.clone(), away: new THREE.Vector3(...away), ax: new THREE.Vector3(...spin), a: Math.hypot(...spin), k: parts.length % 7 / 7 }); return m }
  const tube = (pts, r, n = 60) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, r, 10)
  const R = .60, WY = SEA_Y + R + .05, wz = .66, wheels = []
  for (const s of [1, -1]) { // a wheel: rim, tyre, hub and twelve spokes
    const g = new THREE.Group(); g.position.set(-.05, WY, s * wz); wheels.push(g)
    const w = (geo, away, spin, rot) => { const m = part(geo, 0, 0, 0, away, spin, rot); g.add(m); return m }
    group.add(g); w(new THREE.TorusGeometry(R, .040, 12, 84), [0, .25, s * .62], [.0, .5, .1]); w(new THREE.TorusGeometry(R - .075, .014, 8, 72), [0, .25, s * .92], [.1, -.4, 0])
    w(new THREE.CylinderGeometry(.085, .11, .19, 24), [0, .15, s * .30], [0, 0, .7], [Math.PI / 2, 0, 0])
    const sp = new THREE.CylinderGeometry(.013, .021, R - .10, 8).translate(0, (R - .10) / 2 + .06, 0)
    for (let j = 0; j < 12; j++) { const a = j / 12 * TAU; w(sp, [Math.sin(-a) * .34, Math.cos(a) * .34 + .2, s * (.44 + .10 * (j & 1))], [0, 0, .25 * s], [0, 0, a]) }
  }
  const py = WY + .13
  part(new THREE.CylinderGeometry(.030, .030, wz * 2 + .16, 14), -.05, WY, 0, [0, -.12, 0], [0, .35, 0], [Math.PI / 2, 0, 0])
  part(new THREE.CylinderGeometry(.56, .56, .05, 48), -.05, py, 0, [-.1, .16, 0], [0, .3, .06])
  for (const [y, r, d] of [[.20, .012, .5], [.38, .020, .82]]) part(new THREE.TorusGeometry(.55, r, 8, 60, Math.PI * 1.36).rotateX(-Math.PI / 2).rotateY(Math.PI * .68), -.05, py + y, 0, [.35, d, 0], [.0, .4, .12])
  for (let j = 0; j < 7; j++) { const a = (j / 6 - .5) * Math.PI * 1.32; part(new THREE.CylinderGeometry(.011, .015, .38, 8), -.05 + Math.cos(a) * .55, py + .19, -Math.sin(a) * .55, [Math.cos(a) * .55, .42 + .1 * (j & 1), -Math.sin(a) * .60], [.3, 0, .3 - .1 * j]) }
  part(tube([[.4, py - .04, 0], [.9, py - .02, 0], [1.45, py + .14, 0], [1.85, py + .46, 0]], .026), 0, 0, 0, [.35, .10, 0], [0, .0, .08])
  part(tube([[0, .0, -.52], [0, .07, -.30], [0, -.02, 0], [0, .07, .30], [0, .0, .52]], .024), 1.80, py + .44, 0, [.45, .55, 0], [0, .5, .1])
  // the parasol: a staff, eight ribs and a canopy
  part(new THREE.CylinderGeometry(.013, .018, 1.95, 10), -.46, py + .96, 0, [-.55, .30, 0], [0, 0, .10])
  const top = py + 1.95; part(new THREE.SphereGeometry(.045, 16, 12), -.46, top + .04, 0, [-.35, 1.05, 0])
  for (let j = 0; j < 12; j++) { const a = j / 12 * TAU, c = Math.cos(a), s = Math.sin(a); part(tube([[0, 0, 0], [c * .30, -.05, s * .30], [c * .58, -.16, s * .58], [c * .74, -.32, s * .74]], .008, 20), -.46, top, 0, [c * .42 - .2, .52 + .12 * (j & 1), s * .42], [s * .3, .15, -c * .3]) }
  part(new THREE.TorusGeometry(.74, .010, 8, 72).rotateX(Math.PI / 2), -.46, top - .32, 0, [-.2, .30, 0], [.12, .3, 0])
  // the rider, and light between a part and its place
  const [A, B] = pair(N), home = [], O = new THREE.Vector3()
  group.updateMatrixWorld(true)
  for (const p of parts) { const a = p.m.geometry.attributes.position, m = p.m.matrixWorld; for (let j = 0; j < 90; j++) { O.fromBufferAttribute(a, Math.random() * a.count | 0).applyMatrix4(m); home.push([O.x, O.y, O.z, ...p.away.toArray()]) } }
  for (let i = 0; i < N; i++) {
    if (!(i & 4095)) await breathe(); const k = Math.random()
    if (k < .62) body(A, B, i, fig, 0, Math.random())
    else if (k < .92) { const h = home[Math.random() * home.length | 0]; set(A, i, h[0], h[1], h[2], 2 + Math.random()); set(B, i, h[3], h[4], h[5], Math.random()) }
    else { const d = ball(); set(A, i, gauss() * 1.8, SEA_Y + Math.random() * 3.4, gauss() * 1.2, 4); set(B, i, ...d, Math.random()) }
  }
  return {
    A, B, group, turn: 0,
    glsl: /* glsl */`
      void scene(){
        S=.0085; K=.25; float e=uOpen*uOpen*(3.-2.*uOpen);
        if(aA.w<1.5){ // the rider in five layers, like the five heaps the monk counted
          vec3 q=aA.xyz*.60; float lay=clamp(floor((aA.y+.98)/1.96*5.),0.,4.), up=(lay-1.6)*.20*e; q.xz=rot2(-1.5708+(lay-2.)*.5*e)*q.xz; q.xz*=1.+.30*e*(1.-abs(lay-2.)*.2); P=q+vec3(-.05,${(py + .04 + .58).toFixed(3)}+up+.22*e,0.); P+=wob(q*4.+lay,uTime*.4)*.05*e;
          vec3 n=aB.xyz; n.xz=rot2(-1.5708)*n.xz; float nv=abs(dot(n,normalize(cameraPosition-P))); C=mix(vec3(1.,.62,.34),vec3(1.,.88,.68),aSeed.y)*(.09+.55*pow(1.-nv,1.7)+.25*max(dot(n,uKey),0.))*(1.-.25*e); S=.0088; O=.10*(1.-e); }
        else if(aA.w<3.5){ float t=fract(aB.w+uTime*.10*(.5+aSeed.x)); P=aA.xyz+aB.xyz*e*t+wob(aA.xyz*3.+t,uTime*.4)*.05*e; C=vec3(1.,.66,.36)*(.02+.42*e*sin(t*3.1416)*(.15+pow(aSeed.w,3.))); }
        else { float tw=pow(.5+.5*sin(uTime*(.4+aB.w)+aB.w*70.),6.); P=aA.xyz+wob(aA.xyz,uTime*.2)*.2; C=vec3(1.,.75,.5)*(.02+.35*tw); }
      }`,
    update(t, dt, s) {
      const q = new THREE.Quaternion(), ax = new THREE.Vector3()
      for (const p of parts) { const x = Math.min(1, Math.max(0, s.o * 1.35 - p.k * .35)), e = x * x * (3 - 2 * x); p.m.position.copy(p.p).addScaledVector(p.away, e); p.m.position.y += e * .03 * Math.sin(t * .7 + p.k * 20); if (p.a) { ax.copy(p.ax).normalize(); p.m.quaternion.copy(p.q).premultiply(q.setFromAxisAngle(ax, e * (p.a * 1.2 + .22 * Math.sin(t * .35 + p.k * 9)))) } }
      for (const g of wheels) g.rotation.z = -(this.roll = (this.roll ?? 0) + dt * .28 * (1 - s.o) / 2) // rolling as long as it is a chariot
      U.uIn.value.set(-.05, py + .5, 0, .85); U.uInC.value.set(1, .52, .24).multiplyScalar(.62 * (1 - .35 * s.o)); U.uOut.value.set(-.05, py + .8, 0); U.uOutC.value.set(1, .74, .46).multiplyScalar(.55 + .5 * s.o)
    }
  }
}
