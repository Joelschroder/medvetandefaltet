import * as THREE from 'three'
import { pair, set, gauss, breathe, makeYou, makeGlow, V, SEA_Y, TAU, step, lerp, clamp } from '../../thinkers/kit.js'

// A mandala of coloured sand, strewn on the sea from four directions, a ring at a time from the middle and out.
// It grows for as long as you hold. When you let go it is swept together, from the edge and in, and given back to the water. That is how it is done.
// The objection: not one grain is gone. They lie spread over the whole sea and shine. Only the order has ceased.
const R = 1.52, RINGS = 30, Y = SEA_Y + .035, SZ = .46, f = x => x.toFixed(3)
const C = { ink: '#14204a', blue: '#2a5aa0', sky: '#7aa8cc', red: '#b0392a', rose: '#d08088', gold: '#d99a38', sun: '#f4cf7c', green: '#2f7360', leaf: '#8fbf9c', white: '#f6e8cc', earth: '#6a2a22' }

// the pattern, drawn flat: a lotus in the middle, a palace with four gates, petals and a ring of fire around it
function draw(W) {
  const c = document.createElement('canvas'); c.width = c.height = W; const x = c.getContext('2d', { willReadFrequently: true }); x.translate(W / 2, W / 2); x.scale(W / 2, W / 2)
  const disc = (r, col) => { x.fillStyle = col; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill() }, box = (r, col) => { x.fillStyle = col; x.fillRect(-r, -r, 2 * r, 2 * r) }
  const around = (n, fn) => { for (let i = 0; i < n; i++) { x.save(); x.rotate((i + .5) / n * TAU); fn(i); x.restore() } }, dot = (a, b, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill() }
  const petal = (r0, r1, w, col, edge, k = .012) => { for (const [s, q] of [[0, edge], [k, col]]) { x.fillStyle = q; x.beginPath(); x.moveTo(r0 + s, 0); x.bezierCurveTo(lerp(r0, r1, .25), -w + s, lerp(r0, r1, .80), -w + s, r1 - s * 1.5, 0); x.bezierCurveTo(lerp(r0, r1, .80), w - s, lerp(r0, r1, .25), w - s, r0 + s, 0); x.fill() } }
  disc(1, C.ink); const fire = [C.red, C.gold, C.green, C.sky, C.rose]; around(40, i => { for (const [k, q] of [[1, C.white], [.86, fire[i % 5]], [.50, fire[(i + 1) % 5]], [.2, C.sun]]) { x.fillStyle = q; x.beginPath(); const w = .075 * k; x.moveTo(.895, -w); x.quadraticCurveTo(.94 + .05 * k, -w * .9, .925 + .075 * k, w * .5); x.quadraticCurveTo(.94, w * .2, .895, w); x.fill() } })
  disc(.895, C.white); disc(.882, C.ink); around(64, i => { dot(.853, 0, .0125, C.sun); dot(.853, .0418, .006, C.sky) }); disc(.825, C.white); disc(.815, C.earth); around(32, i => petal(.70, .818, .068, [C.rose, C.sky, C.gold, C.leaf][i % 4], C.white)); around(32, i => petal(.715, .78, .030, [C.red, C.blue, C.red, C.green][i % 4], C.sun, .006))
  disc(.705, C.white); disc(.695, C.green); around(48, i => dot(.655 - (i % 2) * .05, 0, .014, i % 2 ? C.leaf : C.sun)); around(8, () => { for (let k = 0; k < 4; k++) { x.strokeStyle = C.leaf; x.lineWidth = .008; x.beginPath(); x.arc(.60, (k - 1.5) * .07, .025, 0, 4.4); x.stroke() } })
  // the palace: walls inside walls, and a gate to every side
  for (let g = 0; g < 4; g++) { x.save(); x.rotate(g * Math.PI / 2); for (const [a, b, d, q] of [[.17, .695, .44, C.white], [.155, .68, .44, C.red], [.105, .665, .44, C.gold], [.055, .65, .44, C.ink]]) { x.fillStyle = q; x.fillRect(-a, -b, 2 * a, b - d) } x.fillStyle = C.white; x.fillRect(-.215, -.60, .43, .035); x.fillStyle = C.blue; x.fillRect(-.205, -.592, .41, .020); for (const s of [-1, 1]) { dot(s * .19, -.545, .022, C.sun); dot(s * .19, -.545, .012, C.red) } x.restore() }
  ;[[.500, C.white], [.490, C.blue], [.462, C.white], [.456, C.gold], [.430, C.red], [.408, C.white], [.402, C.ink]].forEach(([r, q]) => box(r, q)); for (let g = 0; g < 4; g++) { x.save(); x.rotate(g * Math.PI / 2); for (let i = -7; i <= 7; i++) { dot(i * .060, -.475, .010, C.sun); x.fillStyle = C.green; x.fillRect(i * .060 - .010, -.452, .02, .018) } x.restore() }
  ;[C.blue, C.gold, C.red, C.green].forEach((q, g) => { x.save(); x.rotate(g * Math.PI / 2); x.fillStyle = q; x.beginPath(); x.moveTo(0, 0); x.lineTo(-.392, -.392); x.lineTo(.392, -.392); x.fill(); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { x.strokeStyle = C.white; x.lineWidth = .007; x.beginPath(); x.arc(s * (.05 + .10 * k), -.362, .020, 0, TAU); x.stroke() } x.restore() })
  disc(.338, C.white); disc(.328, C.earth); around(36, i => dot(.314, 0, .0085, C.sun)); disc(.300, C.ink); around(16, i => petal(.15, .298, .046, C.blue, C.sky, .007)); around(8, i => petal(.085, .262, .078, i % 2 ? C.red : C.rose, C.white, .009)); around(8, i => petal(.11, .20, .030, C.sun, C.red, .005)); disc(.105, C.white); disc(.097, C.gold); around(12, () => dot(.078, 0, .010, C.red)); disc(.058, C.white); disc(.050, C.blue); disc(.020, C.sun)
  return x.getImageData(0, 0, W, W).data
}

export async function build({ N, S, u, fig }) {
  const [A, B] = pair(N), W = 1200, D = draw(W), group = new THREE.Group(), un = { uGrow: V(0), uSweep: V(0) }, lin = v => Math.pow(v / 255, 2.2)
  for (let i = 0; i < N; i++) {
    if (!(i & 4095)) await breathe()
    if (i < N * .90) { const r = Math.sqrt((i + Math.random()) / (N * .90)) * .998, a = Math.random() * TAU, x = Math.cos(a) * r, z = Math.sin(a) * r, k = ((z + 1) / 2 * (W - 1) | 0) * W + ((x + 1) / 2 * (W - 1) | 0), q = (a / TAU * 4) % 1; set(A, i, x * R, z * R, (Math.floor(r * RINGS) + q) / RINGS, Math.random()); set(B, i, lin(D[k * 4]), lin(D[k * 4 + 1]), lin(D[k * 4 + 2]), 0) }
    else { set(A, i, gauss() * 2.8, Math.random() * 3.6 - 1.3, gauss() * 2.4 - .6, Math.random()); set(B, i, Math.random(), Math.random(), Math.random(), 1) }
  }
  // somebody who watches it come and go
  const you = makeYou(fig.geo, S, u), U = you.u, glow = makeGlow(u, S, { rays: .3 }); you.scale.setScalar(SZ); you.position.set(0, SEA_Y + .93 * SZ, -R - .62); U.uBody.value.set('#2a1420'); U.uRim.value.set('#ffb890'); glow.position.set(0, SEA_Y + 1.0 * SZ, -R - .60); group.add(you, glow)
  let grow = 0, sweep = 0, done = 0
  const self = {
    A, B, group, turn: 0, quiet: 1, uniforms: un, rain: 0, rang: { n: 0, m: 8, g: .03 }, enter() { grow = sweep = done = 0 },
    says: s => s.w.doubt ? '' : sweep > .03 ? 'Nu är den borta. Sanden går tillbaka till havet.' : grow > .985 ? 'Den är färdig. Släpp, så sveps den bort.' : done && grow < .01 && s.w.st.att < .3 ? 'Nu är den borta. Sanden går tillbaka till havet.' : '',
    glsl: /* glsl */`
      uniform float uGrow,uSweep;
      void scene(){ S=.0112; K=.8; M=.5; float y0=${f(Y)};
        if(aB.w<.5){ float r=length(aA.xy), g=uGrow*1.03; float left=(aA.z-g)*${f(RINGS)}; // the rings still to go
          vec3 rest=vec3(aA.x,y0+.010*aSeed.x+.012*sin(r*${f(TAU / R * 6)})*.5,aA.y); float fall=clamp(left/.30,0.,1.), here=step(left,.30*(1.-step(.9999,uGrow))+1e-4); // about to land, out of four hands
          P=rest+vec3((aSeed.x-.5)*.03,.95,(aSeed.y-.5)*.03)*sqrt(fall)*(1.-.0*fall); P.xz=mix(P.xz,P.xz*.985,fall);
          // swept: from the edge towards the middle, in a turn
          float s0=(1.-r/${f(R)})*.42+.05*aA.w, e=clamp((uSweep-s0)/.20,0.,1.); e=e*e*(3.-2.*e); float q=.34*sqrt(aA.w); float a=atan(aA.y,aA.x)+e*2.6+(aSeed.x-.5)*e*2.; float rr=mix(r,q,e); vec3 heap=vec3(cos(a)*rr,y0+.008+e*(.30*(1.-sqrt(aA.w))*(.5+.5*aSeed.y))+.05*e*(1.-e)*4.*aSeed.z,sin(a)*rr); P=mix(P,heap,step(.0001,uSweep)*step(.0001,e));
          // and given back: it sinks, and the sea carries it out
          float w=clamp((uSweep-.66-.10*aA.w)/.24,0.,1.); float o=w*w*(3.-2.*w); float out2=q+o*(.5+3.4*aSeed.y*aSeed.y); vec3 sea=vec3(cos(a+o*.7)*out2,y0+.30*(1.-sqrt(aA.w))*(1.-o)*.5-.02*o,sin(a+o*.7)*out2); P=mix(P,sea,step(.0001,w));
          float gl=pow(.5+.5*sin(aA.w*900.+uTime*(.8+aSeed.x)),18.); vec3 col=aB.xyz*mix(vec3(1.25,.92,.66),vec3(.62,.50,.48),smoothstep(.15,1.15,length(aA.xy-vec2(0.,-.55))/1.9)); C=col*(.40+.30*aSeed.w+1.1*gl*aSeed.w)*here; O=.90*here; C*=mix(1.,.9,e); float away=1.-o; C=mix(C,col*(.5+2.*gl),o)*(away+.5*o*(1.-o)); O*=away; S=mix(.0112,.0085,max(o,fall));
          C+=vec3(1.,.66,.34)*fall*here*.18*aSeed.w;
          // nothing is ever lost
          float d=smoothstep(aA.w*.5,aA.w*.5+.5,uDoubt); d=d*d*(3.-2.*d); vec3 h=hash31(aSeed.x*911.+aSeed.y*57.); float far=.3+9.5*sqrt(h.x)*(.55+.45*h.y), an=h.z*TAU+.35*sin(far*1.7)+uTime*.010; vec3 lie=vec3(cos(an)*far,y0-.01,sin(an)*far-.4); lie.xz+=vec2(sin(uTime*.2+h.z*9.),cos(uTime*.17+h.x*9.))*.06; P=mix(P,lie,d)+vec3(0.,.55*d*(1.-d)*h.z*4.*.5,0.);
          float tw=pow(.5+.5*sin(uTime*(.5+h.y)+h.z*70.),4.); vec3 pure=col/max(max(col.r,max(col.g,col.b)),.05); float big=pow(aSeed.w,9.); C=mix(C,pure*(.010+2.6*big*tw+.12*tw*aSeed.w)*smoothstep(10.5,4.,far),d); O=mix(O,0.,d); S=mix(S,.0066+.0125*big,d); }
        else { float tw=pow(.5+.5*sin(uTime*(.4+aB.x)+aB.y*70.),6.); P=aA.xyz+wob(aA.xyz,uTime*.22)*.3; C=mix(vec3(1.,.66,.36),vec3(1.,.86,.66),aB.z)*(.010+.22*tw); if(P.y<${f(SEA_Y)}) C*=0.; }
      }`,
    update(t, dt, s) {
      const hold = (s.w.ptr.down || s.w.auto) && s.pres > .6 && !s.w.doubt
      if (sweep > 0) { sweep += dt / (hold ? 3.4 : 6.2); if (sweep >= 1) { sweep = grow = 0; done = 1 } }
      else if (hold) { const was = grow; grow = Math.min(1, grow + dt / 6.2); if (Math.floor(was * 15) !== Math.floor(grow * 15)) { self.rang.n++; self.rang.m = [8, 9, 10, 12, 40 / 3][Math.floor(grow * 15) % 5]; self.rang.g = .010 } if (grow === 1 && was < 1) { self.rang.n++; self.rang.m = 16; self.rang.g = .05 } }
      else if (!s.w.doubt && grow > .02 && s.linger < 0) sweep = .0005
      else if (s.w.doubt) grow = Math.min(1, grow + dt / 2)
      un.uGrow.value = grow; un.uSweep.value = sweep; self.rain = (sweep > 0 && sweep < .66 ? .10 : 0) * s.pres // the sound of a brush over sand
      const there = grow * (1 - step(.7, .95, sweep)), b = .93 + .07 * Math.sin(t * 1.3); U.uIn.value.set(0, SEA_Y + 1.0 * SZ, -R - .60, .17); U.uInC.value.set(1, .58, .30).multiplyScalar(1.0 * b); U.uOut.value.set(0, SEA_Y + .15, -R * .55); U.uOutC.value.set(1, .62, .36).multiplyScalar(.25 + 1.1 * there); glow.scale.setScalar(.95); glow.u.uA.value = .085 * b
    }
  }
  return self
}
