import * as THREE from 'three'
import { makeYou, makeGlow } from './you.js'
import { pair, set } from './kit.js'

// A spirit lives in the body. Hold, and it rises out of it, tied to it by a single thread, and looks down on the one it used to be.
// The objection: how would a thing without weight ever move a hand? The thread is gone, and the two pass straight through each other.
const Y = -.42, CROWN = .56, RISE = 1.98
export async function build({ N, S, u, fig }) {
  const [A, B] = pair(N), { pos, nrm } = fig
  for (let i = 0; i < N; i++) { set(A, i, pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], i < N * .035 ? 1 : 0); set(B, i, nrm[i * 4] / 127, nrm[i * 4 + 1] / 127, nrm[i * 4 + 2] / 127, 0) }
  const group = new THREE.Group(), you = makeYou(fig.geo, S, u), U = you.u, glow = makeGlow(u, S, { rays: .35 })
  you.scale.setScalar(1.12); you.position.y = -.06 + Y; U.uBody.value.set('#27324e'); U.uRim.value.set('#7f9fd8')
  glow.scale.setScalar(2.6); group.add(you, glow)
  const at = { value: new THREE.Vector4() }
  return {
    A, B, group, turn: 0, uniforms: { uSoul: at },
    glsl: /* glsl */`
      uniform vec4 uSoul; // where it is, and how far out of the body
      void scene(){
        vec3 q=aA.xyz, n=aB.xyz; float out1=uSoul.w;
        // lighter than air: the further down, the more it trails away
        float tail=smoothstep(.1,-1.1,q.y)*out1; vec3 fl=wob(q*2.3+aSeed.w*.6,uTime*.75);
        P=q*(1.+.03*out1)+uSoul.xyz+fl*(.012+.045*out1*aSeed.y*aSeed.y+.10*tail*aSeed.x)+n*aSeed.z*aSeed.z*.05*out1; P.y-=tail*aSeed.x*aSeed.x*.45;
        vec3 V=normalize(cameraPosition-P); float nv=abs(dot(n,V)), veil=pow(1.-nv,2.2);
        vec3 h=q-vec3(0.,.10,.10); float heart=exp(-dot(h,h)*6.);
        float shim=.75+.25*sin(dot(q,vec3(4.,9.,5.))-uTime*2.2);
        C=mix(vec3(.62,.74,1.),vec3(1.,.80,.52),clamp(heart*1.5+.35-tail*.5,0.,1.))*(.045+.62*veil+.30*heart)*shim*(1.-.55*tail*aSeed.x)*smoothstep(0.,.12,out1);
        S=.0100; K=.15;
        if(aA.w>.5){ // the thread between them
          float t=aSeed.y, y0=${CROWN.toFixed(2)}, y1=uSoul.y-.80; float len=max(y1-y0,0.); float hold1=1.-smoothstep(0.,.35,uDoubt);
          vec3 r=vec3(sin(t*7.+uTime*.8)*.035*sin(t*3.1416),mix(y0-.55,y1+.55,t),-.03+cos(t*6.+uTime*.6)*.03*sin(t*3.1416));
          r.xz+=(vec2(aSeed.z,aSeed.x)-.5)*.011; r.x+=uSoul.x*t; P=r;
          float pulse=exp(-sq(fract(t-uTime*.35)-.5)*90.);
          C=vec3(1.,.84,.6)*(.55+2.4*pulse)*smoothstep(.15,.5,out1)*hold1; S=.0085; K=.2;
        }
      }`,
    update(t, dt, s) {
      const o = s.o, d = s.doubt, pass = Math.sin(t * .62) * 1.55 * d
      at.value.set(pass, Y + (RISE + .03 * Math.sin(t * .8)) * o * (1 - d) + .10 * d, 0, Math.max(o, d))
      const inside = 1 - Math.max(o, d * .0)
      U.uIn.value.set(0, Y + .12, .06, .40); U.uInC.value.set(1, .62, .32).multiplyScalar(1.15 * inside * (.9 + .1 * Math.sin(t * 1.4)))
      U.uOut.value.set(pass, at.value.y + .1, .25); U.uOutC.value.set(1, .8, .56).multiplyScalar(.95 * o * (1 - d))
      glow.position.set(pass, at.value.y + .12, .1); glow.u.uA.value = .10 * Math.max(o, d)
    }
  }
}
