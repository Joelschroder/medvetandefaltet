import * as THREE from 'three'
import { makePetals, HUE } from '../petals.js'
import { pair, set, gauss, noise, breathe, rng, mesh, OVER, NOISE, Shader, V, TAU, blades } from '../kit.js'

// Carl Jung: life has always seemed to me like a plant that lives on its rhizome. What we see is the blossom, which passes. The rhizome remains.
// Hold, and look under the ground. The flowers wither up there, and down here somebody sits who was all of them.
const Y = .40, SC = .84, LOW = -.56, RAD = 1.62
export async function build({ N, S, u, fig }) {
  const R = rng(23), F = [], die = V(0)
  while (F.length < 26) { const a = R() * TAU, r = .12 + 1.38 * Math.sqrt(R()), x = Math.cos(a) * r, z = Math.sin(a) * r; if (F.some(f => Math.hypot(f.x - x, f.z - z) < .27)) continue; F.push({ x, z, h: .26 + .62 * R() * (z > .5 ? .5 : 1), s: .62 + .42 * R(), k: R() * 4 | 0, c: HUE[R() * 6 | 0], tilt: (R() - .5) * .9, face: R() * TAU, r }) }
  const petals = makePetals(F, S, u, { lit: 'float lit(float r,float s){ return .92; }', Y, R, die }), group = new THREE.Group()
  // a thin round of earth, that turns to glass
  const earth = mesh(new THREE.CircleGeometry(RAD * 1.12, 96).rotateX(-Math.PI / 2), new Shader({
    uniforms: { uTime: S.uTime, uPres: u.uPres, uOpen: u.uOpen, uKeyCol: S.uKeyCol }, ...OVER, side: THREE.DoubleSide, vertexShader: 'varying vec3 vW,vO; void main(){ vO=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: NOISE + /* glsl */`varying vec3 vW,vO; uniform float uTime,uPres,uOpen; uniform vec3 uKeyCol;
      void main(){ float r=length(vO.xz), a=atan(vO.z,vO.x), rag=${RAD.toFixed(2)}+.10*(vnoise(vec3(cos(a)*3.,sin(a)*3.,1.))-.5)+.05*(vnoise(vec3(cos(a)*11.,sin(a)*11.,4.))-.5); float m=smoothstep(rag,rag-.03,r)*smoothstep(.1,.8,uPres-.2*vnoise(vO*4.)); if(m<.01) discard;
        float n=fbm(vO*4.), up=gl_FrontFacing?1.:0.; vec3 V=normalize(cameraPosition-vW); float fr=pow(1.-abs(V.y),3.), rim=exp(-(rag-r)*26.);
        vec3 c=mix(vec3(.030,.020,.016),vec3(.020,.050,.032),up)*(.5+1.3*n)+uKeyCol*fr*.05*up; c+=vec3(1.,.74,.46)*rim*(.05+.28*uOpen); float line=pow(1.-abs(vnoise(vO*7.)*2.-1.),12.); c+=vec3(1.,.66,.36)*line*uOpen*.16*exp(-r*.8); gl_FragColor=vec4(c*m,m*mix(.96,.30+.3*rim,smoothstep(0.,.7,uOpen))); }`
  }), 1); earth.position.y = Y; group.add(earth, petals)
  const [A, B] = pair(N), { pos, nrm } = fig, G = blades(1100, () => { const a = Math.random() * TAU, r = RAD * .96 * Math.sqrt(Math.random()); return [Math.cos(a) * r, Math.sin(a) * r, .55] })
  // the root is a person: only where thin veins would run over the body
  const vein = (x, y, z) => { const w = noise(x * 2.6 + 4, y * 2.6, z * 2.6) * 1.7, a = Math.abs(noise(x * 5.2 + w, y * 5.2 - w, z * 5.2) * 2 - 1), b = Math.abs(noise(x * 11 + w * 2 + 9, y * 11, z * 11 - w) * 2 - 1); return Math.max(1 - a * 7.5, (1 - b * 5) * .55) }
  const top = LOW + .97 * SC
  for (let i = 0; i < N; i++) {
    if (!(i & 511)) await breathe(); const k = Math.random()
    if (k < .50) { let j, v = 0, n = 0; do { j = Math.random() * N | 0; v = vein(pos[j * 3], pos[j * 3 + 1], pos[j * 3 + 2]) } while (v < .12 && n++ < 9); set(A, i, pos[j * 3] * SC, pos[j * 3 + 1] * SC + LOW, pos[j * 3 + 2] * SC, 0); set(B, i, nrm[j * 4] / 127, nrm[j * 4 + 1] / 127, nrm[j * 4 + 2] / 127, Math.max(v, .08)) }
    else if (k < .73) { // from the crown of the head up to every flower
      const j = Math.random() * F.length | 0, f = F[j], t = Math.random(), s = 1 - t, h = Math.sin(j * 9.1) * .5, a = [0, top - .05, 0], b = [f.x * .15 + h * .3, top + .16, f.z * .15], c = [f.x * .9, Y - .22 - .12 * Math.abs(h), f.z * .9], e = [f.x, Y, f.z], q = n => s * s * s * a[n] + 3 * s * s * t * b[n] + 3 * s * t * t * c[n] + t * t * t * e[n], w = .012 * (1 - t * .6), fine = Math.random() < .35 ? .07 * t * (Math.random() - .5) : 0
      set(A, i, q(0) + gauss() * w * .6 + fine + .03 * Math.sin(t * 14 + j), q(1) + gauss() * w * .6 - Math.abs(fine) * 1.4, q(2) + gauss() * w * .6 + .03 * Math.cos(t * 12 + j), 1); set(B, i, t, j / F.length, fine ? .4 : 1, f.r) }
    else if (k < .82) { const f = F[Math.random() * F.length | 0], t = Math.random(), a = Math.random() * TAU; set(A, i, f.x + Math.cos(a) * .008, t, f.z + Math.sin(a) * .008, 2); set(B, i, f.h, f.r, f.tilt, Math.random()) }
    else if (k < .95) { const b = G[Math.random() * G.length | 0], t = Math.random(); set(A, i, b[0], t, b[1], 3); set(B, i, b[2], Math.cos(b[3]), Math.sin(b[3]), b[4]) }
    else { set(A, i, gauss() * 2.4, Math.random() * 3.6 - 1.35, gauss() * 1.6 - .5, 4); set(B, i, Math.random(), Math.random(), 0, 0) }
  }
  return {
    A, B, group, turn: 0, uniforms: { uDie: die },
    glsl: /* glsl */`
      uniform float uDie;
      void scene(){ float k=aA.w, o=uOpen, y0=${Y.toFixed(2)}; S=.0084; K=.28; P=aA.xyz;
        if(k<.5){ P+=wob(P*2.,uTime*.3)*.012; float nv=abs(dot(aB.xyz,normalize(cameraPosition-P))), d=distance(P,vec3(0.,${(LOW + .1).toFixed(2)},.1)); float run=pow(.5+.5*sin(d*9.-uTime*1.7+aSeed.x),6.), on=smoothstep(0.,1.,o*1.9-(${(top + .1).toFixed(2)}-P.y)*.45);
          C=mix(vec3(.95,.45,.24),vec3(1.,.84,.56),aB.w)*(.04+.62*aB.w*aB.w+.20*pow(1.-nv,2.)+.55*run*aB.w)*(.045+on); S=.0092; }
        else if(k<1.5){ float t=aB.x, on=smoothstep(0.,1.,o*2.2-(1.-t)*.35), run=exp(-sq(fract(t*.9+uTime*.26+aB.y*3.)-.5)*70.); C=mix(vec3(1.,.72,.42),vec3(1.,.50,.30),t)*aB.z*(.16+.95*run)*(.06+on)*.9; }
        else if(k<2.5){ float t=aA.y, dead=smoothstep(0.,1.,uDie*1.9-aB.y*.16-.2), h=aB.x*t; P.y=y0+h*(1.-.30*dead*t); P.x+=.05*sin(t*3.1416)*aB.z+.16*dead*t*t*sign(aB.z)+sin(uTime*.6+aA.x*2.)*.035*h; P.z+=cos(uTime*.5+aA.z*2.)*.035*h; C=mix(vec3(.26,.72,.40),vec3(.42,.28,.18),dead)*(.12+.35*t)*(1.-.55*dead); }
        else if(k<3.5){ float t=aA.y; P=vec3(aA.x,y0+aB.x*t,aA.z); P.xz+=(aB.yz*.4+vec2(sin(uTime*.8+aA.x*2.),cos(uTime*.6+aA.z*2.))*.08)*aB.x*t*t; C=mix(vec3(.14,.48,.32),vec3(.30,.24,.16),uDie*.8)*(.05+.42*t*t)*(.4+aB.w)*(1.-.5*uDie); S=.0074; }
        else { float tw=pow(.5+.5*sin(uTime*(.4+aB.x)+aB.y*70.),6.); P+=wob(P,uTime*.2)*.2; C=vec3(1.,.80,.66)*(.02+.35*tw); } }`,
    update(t, dt, s) { die.value = THREE.MathUtils.smoothstep(s.o, .22, 1) }
  }
}
