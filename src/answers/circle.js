import * as THREE from 'three'
import { NOISE, Shader } from '../glsl.js'
import { EYE } from './eye.js'
import { makeGlow } from './you.js'
import { pair, set, gauss, breathe, rng, TAU } from './kit.js'

// John Wheeler drew the universe as a U: thin where it begins, thicker as it grows, until it carries an eye that looks back at its own beginning.
// While the eye is shut the whole of it is only mist. Hold, and the eye opens. Its look goes across to the start, and everything takes shape from there.
// The objection: put a plain detector in the place of the eye, and nothing at all is changed.
const X = .98, C0 = .0, UP = [1.22, .80], EYE_AT = [-X, 1.02] // half width, height of the bend, tops of the arms
const L1 = UP[0] - C0, L2 = Math.PI * X, L3 = UP[1] - C0, L = L1 + L2 + L3
const PATH = /* glsl */`
  vec2 path(float s,out vec2 n){ float l=s*${L.toFixed(4)};
    if(l<${L1.toFixed(4)}){ n=vec2(1.,0.); return vec2(${X.toFixed(2)},${UP[0].toFixed(2)}-l); }
    l-=${L1.toFixed(4)}; if(l<${L2.toFixed(4)}){ float a=l/${X.toFixed(2)}; n=vec2(cos(a),-sin(a)); return vec2(0.,${C0.toFixed(2)})+n*${X.toFixed(2)}; }
    l-=${L2.toFixed(4)}; n=vec2(-1.,0.); return vec2(-${X.toFixed(2)},${C0.toFixed(2)}+l); }
  float girth(float s){ return .010+.05*smoothstep(0.,.10,s)+.19*pow(s,1.25); }`

export async function build({ N, S, u, world }) {
  const [A, B] = pair(N), R = rng(11), gal = []
  for (let i = 0; i < 15; i++) { const s = .20 + .40 * (i + .5 * R()) / 15, w = .4 + .8 * R(); gal.push([s, (R() * 2 - 1) * .62, (R() * 2 - 1) * .7, .030 + .072 * w * (.35 + s), R() * 2.6, R() * 2.6]) }
  gal[9][3] = .125; gal[9][1] = .1; gal[9][2] = .3; gal[9][4] = .9 // one of them is ours
  const box = () => { const c = [R() * 2 - 1, R() * 2 - 1, R() * 2 - 1], k = Math.random() * 3 | 0; for (let i = 0; i < 3; i++) if (i !== k) c[i] = Math.random() < .5 ? -1 : 1; else c[i] = Math.random() * 2 - 1; return c }
  for (let i = 0; i < N; i++) {
    if (!(i & 1023)) await breathe()
    const k = Math.random()
    if (k < .40) { // the stream itself
      const s = Math.pow(Math.random(), .85); set(A, i, s, Math.random() * TAU, Math.sqrt(Math.random()), Math.random()); set(B, i, gauss(), gauss(), gauss(), 0)
    } else if (k < .62) { // galaxies
      const g = Math.random() < .34 ? gal[9] : gal[Math.random() * gal.length | 0], r = Math.pow(Math.random(), 1.5), arm = Math.random() < .5 ? 0 : Math.PI
      set(A, i, g[0], g[1], g[2], arm + Math.log(r + .06) * 2.6 + gauss() * (.18 + .3 * r)); set(B, i, r, g[3], g[4] + Math.floor(g[5] * 100), 1)
    } else if (k < .70) { // a star and what goes round it
      const j = Math.random(); set(A, i, j < .42 ? 0 : j < .82 ? 1 : 2, Math.random() * TAU, Math.random() * 2 - 1, Math.random() * 5 | 0); set(B, i, gauss(), gauss(), gauss(), 2)
    } else if (k < .85) { // life
      set(A, i, Math.random(), Math.random() < .3 ? 2 : Math.random() < .5 ? 0 : 1, Math.random() * 2 - 1, Math.random() * 17 | 0); set(B, i, gauss(), gauss(), gauss(), 3)
    } else if (k < .93) { set(A, i, Math.random(), gauss(), gauss(), Math.random()); set(B, i, 0, 0, 0, 4) } // the look
    else { const c = box(); set(A, i, c[0], c[1], c[2], Math.random()); set(B, i, gauss(), gauss(), gauss(), 5) } // the detector
  }

  const group = new THREE.Group(), un = { uTime: S.uTime, uPres: u.uPres, uOpen: u.uOpen, uDoubt: u.uDoubt, uAtt: u.uAtt, uTo: { value: new THREE.Vector2(1, 0) } }
  const eye = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new Shader({
    uniforms: un, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 v; void main(){ v=position.xy; vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.); gl_Position=projectionMatrix*(c+vec4(v*vec2(.44,.27),0.,0.)); }',
    fragmentShader: NOISE + `varying vec2 v; uniform float uTime,uPres,uOpen,uDoubt; uniform vec2 uTo;` + EYE + /* glsl */`
      void main(){ float b=fract(uTime*.13), blink=1.-smoothstep(0.,.012,b)*smoothstep(.04,.02,b); float lid=smoothstep(.0,.30,uOpen)*blink;
        vec4 c=eye(v,uTo*vec2(.40,.18)*smoothstep(.12,.4,uOpen),lid,vec3(1.,.66,.36),1.); gl_FragColor=c*smoothstep(.55,.95,uPres)*(1.-smoothstep(0.,.5,uDoubt)); }`
  }))
  eye.position.set(EYE_AT[0], EYE_AT[1], 0); eye.renderOrder = 6; eye.frustumCulled = false
  const start = makeGlow(u, S, { rays: .7 }); start.position.set(X, UP[0], 0); start.scale.setScalar(1.7); start.u.uC.value.set('#ffd9a0'); group.add(eye, start)
  const v = new THREE.Vector3(), w = new THREE.Vector3()
  return {
    A, B, group, spin: 0,
    glsl: PATH + /* glsl */`
      void scene(){
        float ty=aB.w, s, form; vec2 n; vec3 q=vec3(0.), c=vec3(0.); float see=smoothstep(.22,.42,uOpen), t=uTime, pulse;
        vec3 gold=vec3(1.,.70,.36), blue=vec3(.30,.44,1.), white=vec3(.86,.92,1.), rose=vec3(1.,.46,.56), teal=vec3(.36,.86,.92);
        S=.0095; K=.2; float tw=.55+.45*sin(t*(.6+aSeed.z*2.)+aSeed.x*70.);
        if(ty<.5){ // plasma, then threads, and at last what runs into the eye
          s=fract(aA.x+t*.006); vec2 p=path(s,n); float g=girth(s), a=aA.y+t*.12+s*9., r=aA.z, web=.5+.5*sin(a*3.+s*46.+sin(s*21.+a)*1.7);
          float last=smoothstep(.88,1.,s); r*=1.-.94*pow(last,1.5); q=vec3(p+n*cos(a)*r*g,sin(a)*r*g);
          float hot=exp(-s*17.); vec3 plasma=mix(mix(rose,gold,.6),blue,smoothstep(.03,.24,s)); plasma=mix(plasma,mix(blue,teal,.5),smoothstep(.55,.9,s)); plasma=mix(plasma,gold,last);
          c=plasma*(.10+.60*pow(web,3.)*smoothstep(.9,.3,abs(r-.62)))*(1.+5.*hot)*(.5+tw)*mix(1.,.62,smoothstep(.25,.6,s))*(1.+1.3*last)+white*hot*1.1;
        } else if(ty<1.5){
          s=aA.x; vec2 p=path(s,n); float g=girth(s), tilt1=fract(aB.z)+floor(aB.z)*.0, tilt2=floor(aB.z)*.01, r=aB.x*aB.y*1.25, a=aA.w-t*.10/(.25+aB.x);
          vec3 k=vec3(cos(a)*r,sin(a)*r,(aSeed.w-.5)*.12*aB.y); k.yz=rot2(.5+tilt2)*k.yz; k.xy=rot2(tilt1*2.+tilt2)*k.xy; q=vec3(p+n*aA.y*g,aA.z*g)+k;
          c=mix(vec3(1.,.80,.54),mix(blue,white,.5),smoothstep(.05,.5,aB.x))*(.22+1.8*exp(-aB.x*7.)+.7*pow(aSeed.z,5.))*tw;
        } else if(ty<2.5){
          s=.675; vec2 p=path(s,n); vec3 o=vec3(p,0.); vec3 k; float a=aA.y;
          if(aA.x<.5){ float z=aA.z, w=sqrt(1.-z*z); k=vec3(cos(a+t*.2)*w,z,sin(a+t*.2)*w)*.052; k*=1.+.05*sin(a*5.+t); c=gold*1.7; }
          else { float r=.082+.030*aA.w; if(aA.x>1.5){ float w=t*(.55-.07*aA.w)+aA.w*2.1; k=vec3(cos(w)*r,0.,sin(w)*r)+normalize(aB.xyz)*(.006+.003*aA.w); c=mix(teal,gold,fract(aA.w*.37))*.95; } else { k=vec3(cos(a)*r,0.,sin(a)*r); c=white*.20; S=.006; } }
          k.yz=rot2(-.52)*k.yz; k.xy=rot2(.35)*k.xy; q=o+k;
        } else if(ty<3.5){
          float u1=aA.x; s=mix(.74,.90,u1); float strand=aA.y, tw2=u1*15.-t*.5, r=.074+.030*u1; if(strand>1.5){ float r1=(floor(u1*26.)+.5)/26.; s=mix(.74,.90,r1); tw2=r1*15.-t*.5; r*=aA.z; r=(.074+.030*r1)*aA.z; strand=0.; }
          vec2 p=path(s,n); float a=tw2+strand*PI1; q=vec3(p+n*cos(a)*r,sin(a)*r)+aB.xyz*.0032; float front=.6+.4*sin(a);
          c=(aA.y>1.5?mix(gold,rose,step(0.,aA.z))*.42:mix(teal,white,.35)*.72)*front*smoothstep(0.,.06,u1)*smoothstep(1.,.93,u1);
        } else if(ty<4.5){ // it looks across, and its look is where the story starts
          float u1=fract(aA.x+t*.16); s=0.; vec2 e=vec2(${EYE_AT[0].toFixed(2)},${EYE_AT[1].toFixed(2)}), b=vec2(${X.toFixed(2)},${UP[0].toFixed(2)}); float reach=smoothstep(.10,.34,uOpen);
          float th=.055*(1.-u1)+.004; q=vec3(mix(e+vec2(.22,.02),b,u1)+vec2(0.,aA.y*th+.07*sin(u1*3.1416)),aA.z*th);
          P=uRot*q; C=mix(gold,white,.4)*(.16+1.3*exp(-sq(fract(u1*1.5-t*.35)-.5)*40.))*smoothstep(reach+.01,reach-.05,u1)*step(.02,reach)*(1.-uDoubt)*(.4+.8*aSeed.w)*exp(-dot(aA.yz,aA.yz)*.5); S=.0085; return;
        } else { // nobody. Only something that registers
          vec3 k=aA.xyz*vec3(.17,.17,.17); k.xz=rot2(.6)*k.xz; k.yz=rot2(.3)*k.yz; q=vec3(${EYE_AT[0].toFixed(2)},${EYE_AT[1].toFixed(2)},0.)+k; float lamp=step(.86,aA.w);
          if(lamp>.5) q=vec3(${EYE_AT[0].toFixed(2)},${EYE_AT[1].toFixed(2)},0.)+aB.xyz*.018;
          P=uRot*q; C=mix(vec3(.45,.62,1.)*.75,vec3(1.,.30,.22)*2.4*step(.5,fract(t*.8)),lamp)*smoothstep(.35,1.,uDoubt); S=.0088; return;
        }
        // mist until somebody looks. It clears from the beginning and all the way round
        form=smoothstep(0.,.16,see*0.+smoothstep(.26,1.,uOpen)*1.18-s);
        float edge=form*(1.-form)*4.; vec3 z=vec3(gauss3(aSeed)); vec2 pn=path(s,n);
        vec3 mist=vec3(pn,0.)+z*vec3(.17,.17,.20)*(.35+1.1*s)+wob(vec3(pn,0.)*1.7+z,t*.35)*.11;
        P=uRot*mix(mist,q,form);
        vec3 mc=mix(blue,vec3(.62,.42,1.),aSeed.w)*(.030+.11*exp(-dot(z,z)*.8))*(.6+.8*s);
        pulse=exp(-sq(fract(s-t*.10)-.5)*320.)*form; // and then it goes on, round and round
        C=mix(mc,c*(1.+2.2*pulse),form)+gold*edge*.55; S=mix(.0125,S,form);
      }`.replace('PI1', '3.14159').replace('void scene(){', 'vec3 gauss3(vec4 s){ float a=s.x*6.2832,z=s.y*2.-1.,r=sqrt(-2.*log(max(s.z,1e-3)))*.62; return vec3(cos(a)*sqrt(1.-z*z),z,sin(a)*sqrt(1.-z*z))*r; }\n      void scene(){'),
    update(t, dt, s) {
      const a = s.yaw + (world.still ? 0 : .16 * Math.sin(t * .13)); group.rotation.y = a; group.updateMatrixWorld()
      s.u.uRot.value.setFromMatrix4(s.m4.makeRotationY(a))
      // which way is the beginning, as seen from here?
      v.set(X, UP[0], 0).applyMatrix4(group.matrixWorld).project(world.cam); w.set(EYE_AT[0], EYE_AT[1], 0).applyMatrix4(group.matrixWorld).project(world.cam); un.uTo.value.set((v.x - w.x) * world.cam.aspect, v.y - w.y).normalize()
      start.u.uA.value = .10 + .34 * Math.max(0, Math.min(1, (s.o - .25) * 3)) * (.9 + .1 * Math.sin(t * 2.3))
    }
  }
}
