import * as THREE from 'three'
import { pair, body, set, gauss, breathe, rng, makeYou, makeGlow, V, TAU } from '../kit.js'

// Ibn Sina, called Avicenna in Europe: imagine that you hang in the air. You see nothing, you hear nothing, and no limb touches another.
// Hold, and the senses leave one by one: the birds, the wind, the horizon, and last your own body. One small light is still there.
const Y = .44
export async function build({ N, S, u, fig }) {
  const [A, B] = pair(N), R = rng(12), RIB = Array.from({ length: 26 }, () => ({ y: -.9 + 2.3 * R(), r: .85 + 1.0 * R(), a: R() * TAU, l: 1.4 + 2.6 * R(), w: .05 + .13 * R(), t: (R() - .5) * .8, s: .6 + .8 * R() }))
  for (let i = 0; i < N; i++) {
    if (!(i & 2047)) await breathe(); const k = Math.random()
    if (k < .40) body(A, B, i, fig, 0, 0)
    else if (k < .84) { const j = Math.random() * 26 | 0, r = RIB[j], t = Math.random(), q = Math.pow(Math.random(), 1.4) * (Math.random() < .5 ? -1 : 1), e = Math.abs(q) > .9 ? 1 : 0; set(A, i, r.a + t * r.l, r.r, r.y + r.t * t, 1); set(B, i, q * r.w, t, j / 26, Math.random() < .3 ? 1 : .35) } // the wind, in ribbons
    else if (k < .93) { const j = Math.random() * 34 | 0, h = Math.sin(j * 12.99) * .5 + .5, g = Math.sin(j * 78.2) * .5 + .5, s = Math.random() < .5 ? -1 : 1, t = Math.random(); set(A, i, s, t, h, 2); set(B, i, j / 34, g, (Math.random() - .5) * (1 - t) * .5, Math.random()) } // birds
    else { set(A, i, gauss() * 2.6, Math.random() * 3.4 - 1.2, gauss() * 1.8 - .4, 3); set(B, i, Math.random(), Math.random(), Math.random(), 0) }
  }
  const you = makeYou(fig.geo, S, u, { solid: 0 }), U = you.u, glow = makeGlow(u, S), group = new THREE.Group(); you.scale.setScalar(1.0); U.uRim.value.set('#b8ccff'); glow.scale.setScalar(1.5); glow.u.uC.value.set('#ffd9a8'); group.add(you, glow)
  return {
    A, B, group, turn: 0, quiet: 1,
    glsl: /* glsl */`
      // the world goes away in this order
      float gone(float at){ return smoothstep(at,at+.26,uOpen); }
      void scene(){
        float k=aA.w, bob=.05*sin(uTime*.55); S=.0084; K=.25; M=1.-gone(.5);
        if(k<.5){ float g=clamp(gone(.60)*1.7-aSeed.w*.7,0.,1.); vec3 q=aA.xyz; float out1=length(q-vec3(0.,.12,.05)); P=q+vec3(0.,${Y.toFixed(2)}+bob,0.); P+=normalize(q+vec3(.001))*g*g*.5+wob(q*2.4+aSeed.x*2.,uTime*.4)*g*.55;
          float nv=abs(dot(aB.xyz,normalize(cameraPosition-P))), key=max(dot(aB.xyz,uKey),0.); C=(mix(vec3(.50,.64,1.),vec3(1.,.88,.74),key)*(.07+.42*pow(1.-nv,1.8)+.34*key*key))*(1.-g)+vec3(1.,.78,.5)*g*(1.-g)*.45; O=.06*(1.-g); }
        else if(k<1.5){ float g=gone(.26+.12*aB.z), a=aA.x+uTime*.10*(.6+aB.z), t=aB.y, w=sin(t*3.1416); float r=aA.y+.16*sin(a*2.+aB.z*30.+uTime*.3), y=aA.z+.14*sin(a*3.-uTime*.5+aB.z*20.)+aB.x*(1.+.7*sin(a*4.+uTime*.6)); P=vec3(cos(a)*r,y+${Y.toFixed(2)},sin(a)*r*.9)*(1.+g*.8);
          float str=pow(.5+.5*sin(aB.x*160.+aB.z*9.),2.), run=.35+.65*pow(.5+.5*sin(t*7.-uTime*1.3+aB.z*40.),2.); C=mix(vec3(.42,.58,1.),vec3(1.,.80,.70),aB.z)*w*(.16+.62*aB.w*str)*run*(1.-g); S=.0084; }
        else if(k<2.5){ float j=aB.x, h=aA.z, g=gone(.10*j), a=j*6.2832*2.+uTime*(.16+.05*h), r=1.25+.75*aB.y; vec3 c=vec3(cos(a)*r,.95+.55*h+.10*sin(uTime*.6+j*30.),sin(a)*r*.7-.5); vec3 f=normalize(vec3(-sin(a),0.,cos(a)*.7)), sd=normalize(vec3(f.z,0.,-f.x)); float fl=sin(uTime*(5.+2.*h)+j*40.)*(.35+.65*step(.4,fract(uTime*.13+j*7.))), t=aA.y;
          P=c+(sd*aA.x*t*(1.-.18*t)+vec3(0.,1.,0.)*(t*fl*.45+.16*sin(t*3.1416))-f*(t*t*.42)+f*aB.z*.45)*.105*(1.+.6*aB.y); P*=1.+g*.4; C=mix(vec3(.75,.84,1.),vec3(1.,.82,.62),h)*.36*(1.-.4*t)*(1.-g); S=.0068; }
        else { float g=gone(.36), tw=pow(.5+.5*sin(uTime*(.4+aB.x)+aB.y*70.),5.); P=aA.xyz+wob(aA.xyz,uTime*.25)*.3; C=vec3(.75,.85,1.)*(.03+.35*tw)*(1.-g); }
      }`,
    update(t, dt, s) {
      const bob = .05 * Math.sin(t * .55), g = THREE.MathUtils.smoothstep(s.o, .58, .92), br = 1 + .10 * Math.sin(t * 1.25); you.position.y = Y + bob; U.uShow.value = 1 - g; you.visible = g < .995; glow.position.set(0, Y + .12 + bob, .06)
      U.uIn.value.set(0, Y + .12 + bob, .06, .14 + .10 * s.o); U.uInC.value.set(1, .62, .34).multiplyScalar(.55 + .9 * s.o); glow.u.uA.value = (.07 + .34 * THREE.MathUtils.smoothstep(s.o, .3, 1)) * br
    }
  }
}
