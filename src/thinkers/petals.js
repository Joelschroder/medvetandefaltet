import * as THREE from 'three'
import { mesh, OVER, NOISE, Shader, TAU } from './kit.js'

// Flowers. Every petal is one small sheet that the shader bends: closed like a bud, open like a bowl, and at last hanging.
// F: { x, z, h, s, k, c, tilt, face, r } for each flower. lit: a function lit(r, seed) in glsl. die: a uniform, 0 to 1.
const KIND = [[8, .34, .15, 1.25, .5], [13, .30, .085, 1.35, .75], [5, .36, .24, .85, .7], [21, .27, .050, 1.45, .35]] // petals, length, width, how far it opens, curl
export const HUE = ['#ff9a6a', '#ff7fa0', '#ffd27a', '#b48cff', '#7fc4ff', '#fff0d8'].map(c => new THREE.Color(c))
export function makePetals(F, S, u, { lit, Y: y0, R, die = { value: 0 } }) {
  // one petal is a small sheet; the shader bends it, and opens it
  const P = [], I = [], X = 6, Y = 14; for (let j = 0; j <= Y; j++) for (let i = 0; i <= X; i++) P.push(i / X * 2 - 1, j / Y, 0)
  for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) { const a = j * (X + 1) + i; I.push(a, a + 1, a + X + 1, a + 1, a + X + 2, a + X + 1) }
  const g = new THREE.InstancedBufferGeometry(), a1 = [], a2 = [], a3 = [], a4 = []; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I)
  for (const f of F) { const [n, len, w, op, cu] = KIND[f.k], rows = n > 9 ? 1 : 2; for (let q = 0; q < rows; q++) for (let j = 0; j < n; j++) { a1.push(f.x, y0 + f.h, f.z, f.s * (1 - .25 * q)); a2.push((j + q * .5) / n * TAU + f.face, len, w * (.9 + .2 * R()), op * (1 - .38 * q) + (R() - .5) * .12); a3.push(f.c.r, f.c.g, f.c.b, f.r); a4.push(f.tilt, f.face, cu, R()) } }
  g.instanceCount = a1.length / 4; for (const [n, a] of [['a1', a1], ['a2', a2], ['a3', a3], ['a4', a4]]) g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(a), 4))
  return mesh(g, new Shader({
    uniforms: { uTime: S.uTime, uPres: u.uPres, uOpen: u.uOpen, uKey: S.uKey, uKeyCol: S.uKeyCol, uDie: die }, ...OVER, depthWrite: true, side: THREE.DoubleSide,
    vertexShader: NOISE + /* glsl */`attribute vec4 a1,a2,a3,a4; uniform float uTime,uPres,uOpen,uDie; varying vec3 vW,vN,vC; varying vec2 vP; varying float vL,vS,vD;` + lit + /* glsl */`
      void main(){ float s=position.x, t=position.y, L=lit(a3.w,a4.w), up=smoothstep(.1,1.,uPres); vL=L; vS=a4.w; vP=vec2(s,t); vC=a3.rgb;
        float a=mix(.10,.42,L)+.04*sin(uTime*.7+a4.y*3.), b=mix(.30,a2.w*1.15,L)+a4.z*L*.6; a*=mix(.6,1.,L);
        float dead=smoothstep(0.,1.,uDie*1.9-a3.w*.16-a4.w*.45); vD=dead; a+=dead*1.5; b+=dead*1.1; // a dying petal bends down before it lets go
        float ph=a+b*t, r=(cos(a)-cos(ph))/b, h=(sin(ph)-sin(a))/b, w=a2.z*pow(sin(3.1416*pow(t,.62)),.72)*mix(.8,1.,L);
        vec3 rad=vec3(cos(a2.x),0.,sin(a2.x)), tan=vec3(-rad.z,0.,rad.x), n=normalize(-rad*cos(ph)+vec3(0.,sin(ph),0.)); float cup=.30*(1.-.5*L);
        vec3 p=(rad*(r*a2.y+.018)+vec3(0.,h*a2.y,0.)+tan*s*w+n*(s*s*w*cup+.012*sin(t*9.+s*4.)*L))*a1.w*up; n=normalize(n-tan*s*cup*1.4);
        float ct=cos(a4.x),st=sin(a4.x); mat3 T=mat3(ct,st,0.,-st,ct,0.,0.,0.,1.); float lean=.10+.25*L; float cl=cos(lean),sl=sin(lean); mat3 T2=mat3(1.,0.,0.,0.,cl,sl,0.,-sl,cl); p=T2*T*p; n=T2*T*n;
        vec3 q=a1.xyz; q.y=mix(${y0.toFixed(2)},q.y,up); q.xz+=vec2(sin(uTime*.6+a1.x*2.),cos(uTime*.5+a1.z*2.))*.035*(a1.y-(${y0.toFixed(2)})); float fall=smoothstep(.45,1.,dead)*step(.25,fract(a4.w*7.3)); p*=1.-.45*dead; p=mix(p,p*.7+vec3(sin(a4.w*40.+uTime)*.10,-(q.y-(${y0.toFixed(2)}))*.96,cos(a4.w*31.+uTime*.8)*.10),fall); vW=q+p; vN=n; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
    fragmentShader: NOISE + /* glsl */`varying vec3 vW,vN,vC; varying vec2 vP; varying float vL,vS,vD; uniform vec3 uKey,uKeyCol; uniform float uTime,uPres;
      void main(){ if(vD>.5&&vnoise(vec3(vP*vec2(3.,5.),vS*40.))*.8+.1<(vD-.5)*1.7) discard; // and it crumbles
        vec3 V=normalize(cameraPosition-vW), N=normalize(vN); float nv=abs(dot(N,V)), fr=pow(1.-nv,2.2), s=vP.x, t=vP.y;
        float vein=pow(abs(sin((s*(1.15-.55*t))*13.+.6*sin(t*5.))),14.)*.5+exp(-s*s*90.)*.7; vein*=1.-t*.65; float edge=smoothstep(.72,1.,abs(s))*.5+smoothstep(.86,1.,t)*.6;
        // the light sits in the throat of the flower and shines out through the petals
        float heart=exp(-t*3.6)*2.1+exp(-t*1.1)*.34, beat=.90+.10*sin(uTime*.9+vS*6.28); vec3 hot=mix(vC,vec3(1.,.93,.78),exp(-t*2.6)*.8);
        vec3 c=vC*(.012+.05*fr+.02*max(dot(N,uKey),0.))*(1.-vL)+vec3(.35,.5,.75)*fr*.10*(1.-vL); c+=hot*heart*vL*beat*(.55+.45*nv)*(1.-.32*vein)+vC*vL*(.10+.42*edge+.30*fr);
        float g=dot(c,vec3(.3,.5,.2)); c=mix(c,vec3(.50,.34,.22)*(g*.22+.03+.05*fr),vD); gl_FragColor=vec4(c*smoothstep(0.,.5,uPres)*(1.-.5*vD),mix(.96,.78+.2*edge,vL)); }`
  }), 3)
}
