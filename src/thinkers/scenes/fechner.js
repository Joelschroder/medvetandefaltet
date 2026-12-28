import * as THREE from 'three'
import { makePetals, HUE } from '../petals.js'
import { pair, set, gauss, breathe, rng, makeYou, mesh, OVER, NOISE, Shader, TAU, SEA_Y, blades } from '../kit.js'

// Gustav Fechner measured the senses, and lost his sight. After three years in the dark he took off the blindfold and went into his garden.
// The flowers shone with a light of their own. Hold, and take off the blindfold.
const LIT = /* glsl */`float lit(float r,float s){ return smoothstep(0.,1.,uOpen*2.1-r*.36-s*.16); }`
export async function build({ N, S, u, fig }) {
  const R = rng(17), F = []
  while (F.length < 46) { const near = F.length < 12, a = R() * TAU, r = .72 + 2.6 * Math.sqrt(R()), x = Math.cos(a) * r, z = Math.sin(a) * r * .95; if (F.some(f => Math.hypot(f.x - x, f.z - z) < .34) || (z > 0 && Math.abs(x) < .5 && z < 1.3) || z > 2.3) continue; const front = z > .7; F.push({ x, z, h: (front ? .16 + .24 * R() : .40 + .85 * R()) + (near ? .05 : 0), s: (front ? .85 : 1.05) + .55 * R(), k: R() * 4 | 0, c: HUE[R() * 6 | 0], tilt: (R() - .5) * .9, face: R() * TAU, r }) }
  const petals = makePetals(F, S, u, { lit: LIT, Y: SEA_Y, R })
  const you = makeYou(fig.geo, S, u), U = you.u, group = new THREE.Group(); you.scale.setScalar(.98); you.position.y = SEA_Y + .93; you.rotation.y = .25; U.uRim.value.set('#86b8c0'); U.uBody.value.set('#122430')
  // the blindfold, a strip of cloth that loosens and is carried off
  const cloth = mesh(new THREE.PlaneGeometry(1, 1, 90, 5), new Shader({
    uniforms: { uTime: S.uTime, uPres: u.uPres, uOpen: u.uOpen }, ...OVER, side: THREE.DoubleSide,
    vertexShader: NOISE + /* glsl */`uniform float uTime,uOpen; varying vec3 vN,vW; varying vec2 vU;
      vec3 f(vec2 q){ float o=smoothstep(.02,.62,uOpen), a=(q.x)*6.2832*mix(1.,.55,o), s=q.x; vec3 on=vec3(sin(a)*.150,q.y*.052+.012*cos(a),cos(a)*.186-.020); // round the head
        vec3 off=vec3(s*.95+.30*o,.12*sin(s*5.+uTime*1.6)+.22*o+q.y*.060,.16*cos(s*4.+uTime*1.3)-.1); off+=vec3(.55,.42,-.1)*o*o; return mix(on,off,o); }
      void main(){ vec2 q=position.xy; vec3 p=f(q), t=f(q+vec2(.01,0.))-p, b=f(q+vec2(0.,.01))-p; vU=q; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vN=mat3(modelMatrix)*normalize(cross(t,b)); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */`varying vec3 vN,vW; varying vec2 vU; uniform float uPres,uOpen; void main(){ float nv=abs(dot(normalize(vN),normalize(cameraPosition-vW))), th=.8+.2*sin(vU.y*70.), a=smoothstep(.55,.9,uPres)*(1.-smoothstep(.45,.85,uOpen)); vec3 c=vec3(.52,.60,.74)*(.16+.50*nv)*th+vec3(1.,.8,.6)*.5*smoothstep(.2,.6,uOpen)*(1.-nv*.5); gl_FragColor=vec4(c*a,a*.95); }`
  }), 4); cloth.scale.setScalar(.98 * 1.0); cloth.position.set(0, .700, 0); cloth.rotation.y = 0; you.add(cloth); cloth.scale.setScalar(1)
  group.add(petals, you)
  // stems, leaves, grass and pollen
  const [A, B] = pair(N), G = blades(1500, () => { const a = Math.random() * TAU, r = .5 + 3.0 * Math.sqrt(Math.random()); return [Math.cos(a) * r, Math.sin(a) * r, .8] })
  for (let i = 0; i < N; i++) {
    if (!(i & 2047)) await breathe(); const k = Math.random(), t = Math.random()
    if (k < .26) { const f = F[Math.random() * F.length | 0]; if (Math.random() < .62) { const a = Math.random() * TAU; set(A, i, f.x + Math.cos(a) * .010, t, f.z + Math.sin(a) * .010, f.h); set(B, i, Math.cos(f.face) * .05, 0, f.r, 0) } else { const s = Math.random() * 2 - 1, j = Math.random() * 3 | 0, a = f.face + j * 2.2, y0 = .15 + j * .2, w = .035 * Math.sin(t * Math.PI) * s, l = .20 + .06 * j; set(A, i, f.x + Math.cos(a) * l * t - Math.sin(a) * w, y0 + (.75 * t - .55 * t * t) * .5, f.z + Math.sin(a) * l * t + Math.cos(a) * w, f.h); set(B, i, 0, Math.abs(s) > .8 || Math.abs(s) < .08 ? 1 : .2, f.r, 1) } }
    else if (k < .86) { const b = G[Math.random() * G.length | 0], w = (Math.random() - .5) * .012 * (1 - t); set(A, i, b[0] + w, t, b[1], b[2]); set(B, i, Math.cos(b[3]), Math.sin(b[3]), Math.hypot(b[0], b[1]), 2 + b[4] * .9) }
    else { const f = F[Math.random() * F.length | 0]; set(A, i, f.x + gauss() * .06, f.h, f.z + gauss() * .06, t); set(B, i, Math.random(), Math.random(), f.r, 3) }
  }
  return {
    A, B, group, turn: 0,
    glsl: LIT + /* glsl */`
      void scene(){
        float r=aB.z, L=lit(r,.5), k=aB.w, y0=${SEA_Y.toFixed(2)}, up=smoothstep(.1,1.,uPres); S=.0082; K=.25;
        if(k<1.5){ float y=aA.y*aA.w; P=vec3(aA.x,y0+y*up,aA.z); if(k<.5) P.x+=aB.x*sin(aA.y*3.1416); P.xz+=vec2(sin(uTime*.6+aA.x*2.),cos(uTime*.5+aA.z*2.))*.035*y; C=mix(vec3(.10,.26,.24),vec3(.30,.95,.52),L)*(.10+.42*L)*(k<.5?.35+1.3*pow(aA.y,3.)*L:.25+aB.y); }
        else if(k<2.95){ float t=aA.y,h=aA.w,s=fract(k)/.9; vec2 w=vec2(sin(uTime*.8+aA.x*1.6+s*2.),cos(uTime*.6+aA.z*1.7))*.10; P=vec3(aA.x,y0+h*t*up*(1.-.25*t),aA.z); P.xz+=(aB.xy*.45+w)*h*t*t; C=mix(vec3(.05,.13,.15),vec3(.16,.60,.36),L)*(.12+.75*t*t)*(.5+s)*mix(.35,1.,L); S=.0074; }
        else { // pollen lifts from the open flowers
          float t=fract(aA.w+uTime*(.035+.05*aB.x)); P=vec3(aA.x,y0+aA.y+t*(.4+1.6*aB.y),aA.z); P+=wob(P*1.2+aB.x*9.,uTime*.3)*.35*t; C=mix(vec3(1.,.84,.56),vec3(1.,.66,.62),aB.x)*L*sin(t*3.1416)*(.10+1.1*pow(aSeed.w,6.)); }
      }`,
    update(t, dt, s) { U.uIn.value.set(0, -.55, .1, .55); U.uInC.value.set(.9, .42, .28).multiplyScalar(.30 * s.o); U.uOut.value.set(.5, SEA_Y + .5, 1.3); U.uOutC.value.set(1, .66, .52).multiplyScalar(.95 * s.o) }
  }
}
