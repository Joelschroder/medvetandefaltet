import * as THREE from 'three'
import { pair, body, set, gauss, breathe, makeGlow, TAU } from '../kit.js'

// Carl Sagan: we are made of star-stuff. We are a way for the cosmos to know itself.
// A galaxy turns above the water. Hold, and some of it comes down and sits, and looks back at where it came from.
const GY = .55, UP = .36, FY = -.56, // the galaxy lifts a little to make room for a head
   TILT = 1.12
export async function build({ N, S, u, fig }) {
  const [A, B] = pair(N), star = () => { // two long arms, a bar and a bulge
    const q = Math.random(); if (q < .20) { const r = .32 * Math.pow(Math.random(), .7), a = Math.random() * TAU; return [Math.cos(a) * r * 1.5, gauss() * .07 * (1 - r), Math.sin(a) * r, 0] }
    const r = .22 + 2.0 * Math.pow(Math.random(), .78), arm = Math.random() < .5 ? 0 : Math.PI, off = gauss() * (.16 + .10 * r) + (Math.random() < .22 ? gauss() * 1.1 : 0), a = arm + Math.log(r / .2) * 2.15 + off; return [Math.cos(a) * r, gauss() * .035, Math.sin(a) * r, Math.exp(-off * off * 30)] }
  for (let i = 0; i < N; i++) {
    if (!(i & 4095)) await breathe(); const s = star(), k = Math.random()
    if (k < .46) { body(A, B, i, fig, 1 + Math.min(.95, s[3])); const r = Math.hypot(s[0], s[2]); A[i * 4 + 3] = r; B[i * 4] = s[0]; B[i * 4 + 1] = s[1]; B[i * 4 + 2] = s[2] }
    else if (k < .95) { set(A, i, s[0], s[1], s[2], 0); set(B, i, s[3], Math.random(), Math.random(), 0) }
    else { set(A, i, gauss() * 3, Math.random() * 4 - 1.2, gauss() * 1.8 - 1, 0); set(B, i, Math.random(), Math.random(), Math.random(), .5) }
    if (k > .88 && k < .95) { set(A, i, Math.random(), gauss(), gauss(), 0); set(B, i, Math.random(), Math.random(), Math.random(), .7) } // the look, there and back
  }
  const core = makeGlow(u, S, { rays: .25 }), heart = makeGlow(u, S), group = new THREE.Group(); core.position.set(0, GY, -.35); core.scale.setScalar(2.4); core.u.uC.value.set('#ffd6a4'); heart.position.set(0, FY + .16, .12); heart.scale.setScalar(.9); group.add(core, heart)
  return {
    A, B, group, turn: 0,
    glsl: /* glsl */`
      const float TI=${TILT.toFixed(2)};
      vec3 disc(vec3 g,float slow){ g.xz=rot2(-uTime*.045*slow)*g.xz; g.yz=rot2(TI)*g.yz; g.xy=rot2(.22)*g.xy; return g+vec3(0.,${GY.toFixed(2)}+${UP.toFixed(2)}*uOpen,-.35); }
      vec3 hue(float r,float arm,float s){ vec3 c=mix(vec3(1.,.80,.56),mix(vec3(.52,.62,1.),vec3(1.,.46,.62),step(.80,s)*arm),smoothstep(.18,1.0,r)); return c; }
      void scene(){ S=.0080; K=.24;
        if(aB.w>.9){ // on its way to become somebody
          vec3 g=aB.xyz, q=aA.xyz*1.0+vec3(0.,${FY.toFixed(2)},0.); float r=length(g.xz), arm=aB.w-1., e=smoothstep(0.,1.,uOpen*1.75-aSeed.w*.35-(aA.y+1.)*.18); vec3 a=disc(g,1.); vec3 m=mix(a,q,e); float mid=e*(1.-e)*4.; vec2 sp=rot2(mid*1.5*(1.-e))*m.xz; m.xz=mix(m.xz,sp,.8); m+=wob(m*1.6+aSeed.x,uTime*.3)*mid*.16; P=m;
          vec3 c=hue(r,arm,aSeed.x); float tw=.55+.45*sin(uTime*(.8+aSeed.z*2.)+aSeed.x*60.), big=pow(aSeed.w,9.); vec3 n=normalize(aA.xyz*vec3(1.,.35,1.)+1e-3); float sh=.20+.55*pow(1.-abs(dot(n,normalize(cameraPosition-q))),1.6);
          C=mix(c*(.09+.20*arm+1.6*big)*tw,mix(c,vec3(1.,.82,.62),.35)*(sh*.55+1.5*big*tw+.35*exp(-dot(q-vec3(0.,${(FY + .15).toFixed(2)},.1),q-vec3(0.,${(FY + .15).toFixed(2)},.1))*8.)),e)+vec3(1.,.72,.5)*mid*.22; S=.0080+.008*big; }
        else if(aB.w<.25){ vec3 g=aA.xyz; float r=length(g.xz), arm=aB.x, big=pow(aSeed.w,12.), tw=.55+.45*sin(uTime*(.6+aB.y*2.)+aB.z*60.); P=disc(g,1.); C=hue(r,arm,aSeed.x)*(.09+.24*arm+2.2*big)*tw*exp(-r*.32)*(1.+.25*uOpen); S=.0080+.010*big; }
        else if(aB.w>.6){ // the look: it goes up, and it comes down
          float on=smoothstep(.62,1.,uOpen), dir=aB.x<.5?1.:-1., t=fract(aA.x+dir*uTime*.13), w=sin(t*3.1416); vec3 a=vec3(0.,${(FY + .80).toFixed(2)},.10), b=vec3(0.,${(GY + UP).toFixed(2)},-.35); vec3 m=mix(a,b,.5)+vec3(0.,.62,.35); P=mix(mix(a,m,t),mix(m,b,t),t)+vec3(aA.y,aA.z,-aA.y)*.022*w; C=mix(vec3(1.,.80,.52),vec3(.66,.78,1.),step(dir,0.))*(.16+1.5*pow(aSeed.w,3.))*w*on; }
        else { float tw=pow(.5+.5*sin(uTime*(.4+aB.x)+aB.y*70.),4.); P=aA.xyz; C=vec3(.8,.84,1.)*(.04+.5*tw*aB.z); }
        if(P.y<-1.41) C*=0.; }`,
    update(t, dt, s) { core.position.y = GY + UP * s.o; core.u.uA.value = .34 * (1 + .04 * Math.sin(t)); heart.u.uA.value = .16 * THREE.MathUtils.smoothstep(s.o, .5, 1) * (1 + .12 * Math.sin(t * 1.3)) }
  }
}
