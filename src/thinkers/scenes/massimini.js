import * as THREE from 'three'
import { pair, set, ball, gauss, noise, breathe, makeYou, V, SEA_Y, TAU } from '../kit.js'
import { brainShape } from '../../answers/brain.js'

// Marcello Massimini and his colleagues knock on the brain with a magnetic pulse, and listen. In deep sleep the echo dies where it was born.
// Hold, and the brain wakes: the same knock wanders from place to place, and comes back, and goes on. Behind it lie the traces it leaves.
const H = [0, .72, -.02], SC = 3, UP = .16, EVERY = 3.4
export async function build({ N, S, u, fig }) {
  const [A, B] = pair(N), { cortex, fibres, bez } = brainShape()
  // where the knock lands, and the places it reaches afterwards, each with its delay
  const spot = d => { const l = Math.hypot(...d); return cortex(d.map(x => x / l))[0] }
  const hit = spot([.42, .72, -.10]), src = [[hit, 0], [spot([.5, .35, .8]), .34], [spot([.6, .2, -.75]), .46], [spot([-.4, .75, .35]), .62], [spot([.75, -.15, .25]), .84], [spot([-.5, .5, -.7]), 1.02], [spot([.35, .8, .5]), 1.30], [hit, 1.55]]
  for (let i = 0; i < N; i++) {
    if (!(i & 1023)) await breathe(); const k = Math.random()
    if (k < .52) { let d, r; do { d = ball(); r = cortex(d) } while (Math.random() > .08 + r[1] * .92 || d[1] < -.55); set(A, i, ...r[0], 0); set(B, i, noise(d[0] * 8, d[1] * 8, d[2] * 8), r[1], 0, Math.random()) }
    else if (k < .70) { const f = fibres[Math.random() * fibres.length | 0], t = Math.random(), p = bez(f, t); set(A, i, ...p, 1); set(B, i, f.h, t, 0, Math.random()) }
    else if (k < .95) { const l = Math.random() * 18 | 0; set(A, i, (Math.random() * 2 - 1) * 2.9, l, Math.random(), 2); set(B, i, Math.random(), 0, 0, 0) } // the traces, eighteen of them
    else { const a = Math.random() * TAU; set(A, i, Math.cos(a), Math.sin(a), Math.random(), 3); set(B, i, Math.random(), 0, 0, 0) } // the pulse itself
  }
  const group = new THREE.Group(), you = makeYou(fig.geo, S, u, { solid: 0 }), U = you.u; you.scale.setScalar(SC * 1.12); you.position.set(0, -H[1] * SC + UP - .06 * SC, -H[2] * SC); U.uCut.value = SEA_Y - .06; U.uRim.value.set('#8c9cff'); group.add(you)
  const at = p => new THREE.Vector3((p[0] - H[0]) * SC, (p[1] - H[1]) * SC + UP, (p[2] - H[2]) * SC), W = at(hit), n = W.clone().sub(new THREE.Vector3(0, UP - .1, 0)).normalize()
  const tau = V(0), awake = V(0)
  return {
    A, B, group, turn: 0, uniforms: { uSrc: V(src.map(([p, d]) => new THREE.Vector4(...p, d))), uTau: tau, uAwake: awake, uHit: V(W), uN: V(n) },
    glsl: /* glsl */`
      uniform vec4 uSrc[8]; uniform float uTau,uAwake; uniform vec3 uHit,uN;
      // what is left of the knock at a place
      float echo(vec3 p,out float warm){ float e=0.; warm=0.; for(int i=0;i<8;i++){ float w=i==0?1.:uAwake, t=uTau-uSrc[i].w; if(t<0.||w<.01) continue; float d=distance(p,uSrc[i].xyz), front=t*.20, reach=mix(.050,.13,uAwake); float x=(d-front)*42.; float a=exp(-x*x)*exp(-d/reach)*exp(-t*mix(3.4,.75,uAwake))*1.15*w; a+=exp(-d*d*1100.)*exp(-t*3.)*1.6*w; e+=a; if(i>0) warm+=a; } return e; }
      void scene(){
        float k=aA.w, warm; S=.0082; K=.25;
        if(k<1.5){ P=(aA.xyz-vec3(${H.map(x => x.toFixed(3))}))*${SC.toFixed(1)}+vec3(0.,${UP.toFixed(2)},0.); float e=echo(aA.xyz,warm), slow=.5+.5*sin(uTime*1.1-aA.z*9.), busy=smoothstep(.60,.90,vnoise(aA.xyz*34.+vec3(0.,uTime*.8,aB.x)));
          float rest=mix(.055+.075*slow,.07+.26*busy,uAwake); vec3 V=normalize(cameraPosition-P);
          C=mix(vec3(.24,.32,.92),vec3(.42,.62,1.),aB.x)*rest*(k<.5?.45+aB.y:.7); C+=mix(vec3(.75,.90,1.),vec3(1.,.70,.36),clamp(warm/(e+1e-3),0.,1.)*.85)*min(e,1.3)*(k<.5?.25+.8*aB.y:.55)*(.25+aSeed.w*.9); P+=normalize(P-vec3(0.,${UP.toFixed(2)},0.))*e*.018; S=.0080+.0022*min(e,1.); }
        else if(k<2.5){ // the traces: calm hills when asleep, a mountain range when awake
          float l=aA.y, f=l/17., x=aA.x, z=-.75-l*.27, w=exp(-x*x*.55), age=uTau; float h=0.;
          for(int i=0;i<8;i++){ float g=i==0?1.:uAwake, t=age-uSrc[i].w-l*.035; if(t<0.||g<.01) continue; float c=(float(i)*2.4-floor(float(i)*2.4/2.6)*2.6-1.3)*(i==0?0.:1.)*.9, q=x-c; float s=exp(-q*q*mix(26.,7.,uAwake))*exp(-t*mix(2.6,.62,uAwake)); h+=s*sin(t*8.-abs(q)*7.+float(i))*mix(.34,.42,uAwake)*g; }
          h=abs(h)*(1.-.35*f)+.018*w*vnoise(vec3(x*7.,l,uTime*.5))+.10*uAwake*w*pow(vnoise(vec3(x*3.2+l*.7,l*1.3,uTime*.35)),2.);
          P=vec3(x*(1.+.35*f),${(SEA_Y + .10).toFixed(2)}+h*1.5+l*.075,z); P.xz=vec2(.45,-.893)*P.x+vec2(.893,.45)*(z-.15); C=mix(vec3(.26,.34,.92),vec3(1.,.72,.42),smoothstep(.05,.34,h))*(.10+2.0*h)*exp(-x*x*.22)*(1.-.45*f); S=.0078; O=.0; if(uMirror>.5) C*=.4; }
        else { float t=aA.z, p=uTau, live=exp(-p*3.2)*step(0.,p)+smoothstep(${(EVERY - .7).toFixed(2)},${EVERY.toFixed(2)},p); vec3 a=normalize(cross(uN,vec3(0.,0.,1.))), b=cross(uN,a); float j=floor(t*5.), ap=smoothstep(${(EVERY - .8).toFixed(2)},${EVERY.toFixed(2)},p), r=.07+.05*j+.05*(1.-ap)*step(1.6,p)+p*.10*step(p,1.6); P=uHit+uN*(.05+.17*j*(1.-.35*ap)+.35*(1.-ap)*step(1.6,p))+(a*aA.x+b*aA.y)*r; C=vec3(1.,.90,.72)*live*(.65-.09*j)*(.35+aSeed.w); S=.0085; }
      }`,
    update(t, dt, s) { tau.value = (tau.value + dt) % EVERY; awake.value = s.o; const k = Math.exp(-tau.value * 2.4); U.uOut.value.copy(W).addScaledVector(n, .3); U.uOutC.value.set(.9, .95, 1).multiplyScalar(1.6 * k); U.uIn.value.set(0, UP, 0, .42); U.uInC.value.set(.55, .5, 1).multiplyScalar(.10 + s.o * (.28 + .3 * k)) }
  }
}
