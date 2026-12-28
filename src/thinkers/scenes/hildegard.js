import * as THREE from 'three'
import { pair, set, gauss, breathe, rng, grow, sampler, makeYou, mesh, OVER, LIGHT, NOISE, Shader, TAU, V } from '../kit.js'

// Hildegard of Bingen heard the fire of life speak: I am aflame beyond the beauty of the meadows, I gleam in the waters, I burn in the sun, moon and stars.
// She had it painted as a wheel, with a person in the middle: fire outermost, then stars, then water, then green. Hold, and the same fire goes through all of it.
const Y = .34, R0 = 1.72
export async function build({ N, S, u, fig }) {
  const [A, B] = pair(N), R = rng(8), group = new THREE.Group()
  const un = { uTime: S.uTime, uPres: u.uPres, uOpen: u.uOpen }
  // fire, water and gold in one disc of light
  const disc = mesh(new THREE.PlaneGeometry(4.4, 4.4), new Shader({
    uniforms: un, ...LIGHT, vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: NOISE + /* glsl */`varying vec2 v; uniform float uTime,uPres,uOpen;
      float ringd(float r,float R,float w){ return exp(-sq((r-R)/w)); }
      void main(){ float r=length(v); if(r>2.15) discard; vec2 d=v/(r+1e-4); float a=atan(v.y,v.x), o=uOpen, in1=smoothstep(.15,1.,uPres); vec3 c=vec3(0.);
        // flames, licking outwards
        float x=r-1.46; vec3 q=vec3(d*3.1,x*2.6-uTime*.55); float n=fbm(q+fbm(q*1.7+uTime*.1)*.9), tongue=.10+.50*n*(.62+.5*o); float f=smoothstep(tongue,tongue*.25,x)*smoothstep(-.03,.03,x); f*=.35+.95*pow(n,1.6);
        c+=mix(vec3(1.,.72,.30),vec3(1.,.20,.05),smoothstep(0.,.42,x/(.12+tongue)))*f*(.50+1.75*o);
        c+=vec3(.70,.12,.03)*exp(-sq((x-.10)*3.4))*.10*(1.+o);
        // the ring of water: waves that run round
        float w=r-.98, wv=sin(a*18.+uTime*.9+sin(r*30.)*1.4)*.022+sin(a*7.-uTime*.6)*.016, band=smoothstep(.115,.075,abs(w)); float line=0.; for(float k=0.;k<4.;k++) line+=exp(-sq((w-.072+k*.048-wv)*95.));
        c+=vec3(.12,.42,.62)*band*(.10+.16*o)+vec3(.45,.82,1.)*line*band*(.20+.35*o)+vec3(1.,.82,.5)*line*band*pow(.5+.5*sin(a*5.-uTime*1.4),8.)*1.5*o;
        // thin rims of gold
        for(float k=0.;k<5.;k++){ float R=k<1.?1.455:k<2.?1.425:k<3.?1.105:k<4.?.855:.830; float l=exp(-sq((r-R)*mod(k,2.)*60.+(r-R)*110.)); float run=pow(.5+.5*cos(a*2.+uTime*(.3+.1*k)*(mod(k,2.)*2.-1.)+k*2.),6.); c+=vec3(1.,.76,.42)*l*(.30+.9*run*(.4+o)); }
        // rays of life from the middle, once it has caught
        float ray=pow(vnoise(vec3(d*5.,uTime*.12))*.6+vnoise(vec3(d*15.,uTime*.2))*.4,3.); c+=vec3(1.,.66,.30)*ray*o*exp(-r*1.5)*1.5*smoothstep(.12,.4,r);
        c*=in1*smoothstep(2.15,1.9,r); gl_FragColor=vec4(c,0.); }`
  }), 2); disc.position.set(0, Y, -.18); group.add(disc)
  const you = makeYou(fig.geo, S, u), U = you.u; you.scale.setScalar(.76); you.position.y = Y + .02; U.uRim.value.set('#ffc080'); U.uBody.value.set('#1e2412'); group.add(you)
  // green shoots grow from the person to the water
  const G = []; for (let j = 0; j < 13; j++) { const a = -Math.PI * .5 + (j / 13 + .5 / 13) * TAU; G.push(sampler(grow(R, [Math.cos(a) * .10, Math.sin(a) * .10 - .1, -.12], [Math.cos(a), Math.sin(a), 0], .54 + (Math.sin(a) > 0 ? .10 : 0), .010, { turn: .40, flat: .12, fork: () => 2, spread: .55, shrink: .44, deep: 2 }).seg, .008)) }
  for (let i = 0; i < N; i++) {
    if (!(i & 1023)) await breathe(); const k = Math.random(), a = Math.random() * TAU
    if (k < .26) { const [p, , s, t] = G[Math.random() * 13 | 0](), at = s.at + t * .1; if (Math.random() < .42) { // leaves, in pairs
      const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], m = Math.hypot(dx, dy), e = Math.random() < .5 ? 1 : -1, q = Math.random(), w = Math.sin(q * Math.PI) * .022 * (Math.random() * 2 - 1), c = Math.cos(.8 * e), z = Math.sin(.8 * e), lx = (dx * c - dy * z) / m, ly = (dx * z + dy * c) / m
      set(A, i, s.b[0] + lx * q * .085 - ly * w, s.b[1] + ly * q * .085 + lx * w, s.b[2], 0); set(B, i, at, 1, Math.random(), Math.abs(w) < .003 ? 1 : .35) } else { set(A, i, ...p, 0); set(B, i, at, 0, Math.random(), .5) } }
    else if (k < .56) { // sparks from the fire
      set(A, i, a, 1.46 + Math.abs(gauss()) * .05, gauss() * .07 - .18, 1); set(B, i, Math.random(), Math.random(), Math.random(), 0) }
    else if (k < .76) { // stars, some of them with rays
      const j = Math.random() * 64 | 0, h = Math.sin(j * 91.7) * .5 + .5, g = Math.sin(j * 37.3) * .5 + .5, b = j / 64 * TAU + h * .09, r = 1.145 + .24 * g, big = j % 4 === 0, m = Math.random() * 8 | 0, t = Math.pow(Math.random(), 1.6), l = (big ? .075 : .030) * (m & 1 ? .5 : 1) * t, e = m / 8 * TAU
      set(A, i, b, r, l, 2); set(B, i, e, h, big ? 1 : 0, t) }
    else if (k < .92) { const r = .865 + .22 * Math.random(); set(A, i, a, r, gauss() * .02 - .18, 3); set(B, i, Math.random(), Math.random(), Math.random(), 0) } // drops
    else { set(A, i, gauss() * 2.4, Math.random() * 3.6 - 1.35, gauss() * 1.6 - .8, 4); set(B, i, Math.random(), Math.random(), Math.random(), 0) }
  }
  return {
    A, B, group, turn: 0,
    glsl: /* glsl */`
      void scene(){
        float k=aA.w, o=uOpen; S=.0082; K=.25;
        if(k<.5){ // the green
          float at=aB.x, g=smoothstep(at-.02,at+.10,.12+o*1.35); P=vec3(aA.x,aA.y+${Y.toFixed(2)},aA.z)+wob(vec3(aA.xy*3.,1.),uTime*.4)*.018; P.xy=mix(vec2(0.,${(Y - .1).toFixed(2)}),P.xy,mix(.72,1.,g)); float run=exp(-sq(fract(at*1.2-uTime*.3)-.5)*60.);
          C=mix(vec3(.10,.30,.12),mix(vec3(.30,1.,.42),vec3(.85,1.,.45),aB.w*aB.z),g)*(.12+.75*aB.w*g)+vec3(1.,.75,.35)*run*g*o*.55; C*=smoothstep(-.1,.25,g)*.9; }
        else if(k<1.5){ float t=fract(aB.x+uTime*(.10+.16*aB.y)), r=aA.y+t*(.18+.55*aB.z*(.5+.7*o)), a=aA.x+.12*sin(t*5.+aB.z*30.)+uTime*.02; P=vec3(cos(a)*r,sin(a)*r+${Y.toFixed(2)},aA.z); P+=wob(P*2.,uTime*.6)*.06*t; C=mix(vec3(1.,.74,.36),vec3(1.,.26,.06),t)*(1.-t)*(.10+.9*pow(aSeed.w,4.))*(.35+1.1*o); }
        else if(k<2.5){ float a=aA.x-uTime*.018, tw=.55+.45*sin(uTime*(1.+aB.y*2.)+aB.y*50.), e=aB.x+uTime*.05; vec2 c=vec2(cos(a),sin(a))*aA.y; P=vec3(c+vec2(cos(e),sin(e))*aA.z*(1.+.35*o*tw),-.16); P.y+=${Y.toFixed(2)}; C=mix(vec3(.80,.88,1.),vec3(1.,.80,.48),max(aB.z*.6,o*.7))*(1.-aB.w)*(.22+.55*tw*aB.z+.9*o*tw)*.75; S=.0078; }
        else if(k<3.5){ float a=aA.x+uTime*(.05+.04*aB.x), r=aA.y+.02*sin(a*18.+uTime*.9); P=vec3(cos(a)*r,sin(a)*r+${Y.toFixed(2)},aA.z); float gl=pow(.5+.5*sin(uTime*(1.+2.*aB.y)+aB.z*60.),12.); C=vec3(.30,.66,.95)*(.05+.12*o)+mix(vec3(.6,.9,1.),vec3(1.,.82,.5),o)*gl*(.35+1.4*o); }
        else { float tw=pow(.5+.5*sin(uTime*(.4+aB.x)+aB.y*70.),6.); P=aA.xyz+wob(aA.xyz,uTime*.2)*.25; C=vec3(1.,.70,.4)*(.02+.4*tw*(.4+o)); }
      }`,
    update(t, dt, s) { group.rotation.y = .06 * Math.sin(t * .13); const b = 1 + .06 * Math.sin(t * 1.1); U.uIn.value.set(0, Y - .02, .08, .16 + .20 * s.o); U.uInC.value.set(1, .56, .22).multiplyScalar((.55 + 1.25 * s.o) * b); U.uOut.value.set(0, Y + 1.3, .6); U.uOutC.value.set(1, .6, .3).multiplyScalar(.6 + .8 * s.o) }
  }
}
