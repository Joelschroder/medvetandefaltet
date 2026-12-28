import * as THREE from 'three'
import { makeYou, makeGlow } from './you.js'

// The brain takes it in. A river of light passes over everybody, and everybody gets a thin thread of it through the crown.
// Hold, and the valve opens: the whole river comes down.
// The objection: nobody has ever found the river. Take it away, and the light in the heads burns on.
const SZ = .8, OY = -.62, TOP = .17
const OTHERS = [[-1.55, -1.7, .3], [1.62, -2.0, -.35], [-3.1, -4.2, .2], [3.3, -4.6, -.2], [.35, -6.0, 0]]
export async function build({ S, u, fig }) {
  const group = new THREE.Group(), you = makeYou(fig.geo, S, u), U = you.u, rest = makeYou(fig.crowd, S, u, { instances: OTHERS.length, local: 1 }), V = rest.u
  you.scale.setScalar(1.12 * SZ); you.position.y = OY - .05
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0)
  OTHERS.forEach(([x, z, a], i) => rest.setMatrixAt(i, m.compose(new THREE.Vector3(x, OY - .05, z), q.setFromAxisAngle(up, a), new THREE.Vector3().setScalar(1.12 * SZ))))
  for (const w of [U, V]) { w.uBody.value.set('#1b2142'); w.uRim.value.set('#8f8fe8') }
  const glow = makeGlow(u, S, { rays: .8 }); glow.scale.setScalar(4.2); glow.position.set(0, .05, -.2); glow.u.uC.value.set('#ffc07a'); glow.renderOrder = 2; group.add(glow, you, rest)
  return {
    group, turn: 0,
    uniforms: { uHeads: { value: [[0, 0], ...OTHERS].map(([x, z]) => new THREE.Vector2(x, z)) } },
    glsl: /* glsl */`
      uniform vec2 uHeads[${OTHERS.length + 1}];
      void scene(){
        float id=float(gl_VertexID), L=130., th=floor(id/L), k=fract(id/L); vec3 h=hash31(th+1.9); float h4=hash11(th*2.13+.7), h5=hash11(th*.71+3.1);
        float o=uOpen*(1.-uDoubt), gone=1.-smoothstep(0.,.8,uDoubt);
        vec3 lilac=vec3(.50,.36,1.), rose=vec3(1.,.52,.62), gold=vec3(1.,.72,.38);
        // the river: long threads drifting past, high above
        float go=(h5<.5?.35:.5)*uTime, x=mod(h.x*20.+k*2.6+go,20.)-10., z=mix(1.6,-9.,h.y);
        float fold=sin(x*.55+z*.4+uTime*.16)+.5*sin(x*1.1-z*.7-uTime*.21);
        vec3 r=vec3(x,2.62+.34*fold+(h.z-.5)*(.5+.55*sin(x*.4+z*.3+1.))-.030*z,z+.5*sin(x*.5+uTime*.12));
        float ends=smoothstep(10.,6.5,abs(x))*smoothstep(0.,.25,k)*smoothstep(1.,.75,k);
        vec3 rc=mix(lilac,mix(rose,gold,h4),smoothstep(-.7,1.3,fold))*(.13+1.5*pow(h4,6.))*ends;
        P=r; C=rc; S=.0105; K=.2;
        // the part of it that finds its way down
        float pick1=hash11(th*5.7+2.), mine=step(pick1,.34), theirs=step(.34,pick1)*step(pick1,.52);
        if(mine+theirs>.5){
          int w=theirs>.5?1+int(mod(th,${OTHERS.length.toFixed(1)})):0; vec2 c=uHeads[w]; float wide=mine*o;
          float t=fract(h.x+k*mix(.30,.46,wide)+uTime*(.055+.03*h4)*(1.+wide)), s=pow(t,mix(1.9,1.1,wide));
          float top=2.62+.3*sin(h.y*TAU+uTime*.2), y=mix(top+wide*1.2,${TOP.toFixed(2)}-.10-wide*(.45+.95*h.z),s);
          float neck=mix(.010,.05+.66*h.z,wide), R=mix(neck,(.35+1.5*sqrt(h.z))*mix(1.,.85,wide),pow(1.-s,mix(3.4,1.5,wide)));
          float a=h.y*TAU+s*(3.2-2.5*wide)+uTime*.22;
          P=vec3(c.x+cos(a)*R,y,c.y+sin(a)*R*.8); P+=wob(P*1.4,uTime*.4)*.05*(1.-s);
          float body=smoothstep(0.,.18,t)*mix(1.,smoothstep(1.,.86,t),wide);
          float slim=smoothstep(.12,.0,R);
          C=mix(mix(lilac,rose,h4),gold,smoothstep(.35,1.,s+.3*wide))*(.10+.9*pow(h4,4.)+slim*mix(.55,.2,wide)*(1.+theirs*.4))*body*(1.+1.7*wide*(.3+.7*exp(-R*1.6)));
          C*=smoothstep(0.,.2,k)*smoothstep(1.,.8,k);
          S=.0095;
        }
        C*=mix(.02,1.,gone);
      }`,
    update(t, dt, s) {
      const o = s.o * (1 - s.doubt), b = .92 + .08 * Math.sin(t * 1.7)
      U.uIn.value.set(0, -.03 - .38 * o, -.02 + .08 * o, .13 + .52 * o); U.uInC.value.set(1, .58, .28).multiplyScalar((1.5 + 1.9 * o) * b)
      U.uOut.value.set(0, 1.6, .4); U.uOutC.value.set(1, .72, .5).multiplyScalar(1.6 * o + .12 * (1 - s.doubt))
      glow.u.uA.value = .16 * o * b
      V.uIn.value.set(0, .70, 0, .19); V.uInC.value.set(1, .58, .28).multiplyScalar(1.25 * b); V.uOut.value.set(0, 2.6, -2); V.uOutC.value.set(.62, .5, 1).multiplyScalar(1.0 * (1 - s.doubt) + .1)
    }
  }
}
