import * as THREE from 'three'
import { pair, set, gauss, breathe, makeGlow, mesh, LIGHT, NOISE, Shader, V, TAU } from '../kit.js'

// Meister Eckhart: the eye with which I see God is the same eye with which God sees me.
// One eye looks up out of the water, one looks down out of the sky. Hold, and they come to each other, until nobody can say which one is looking.
const UP = .92, DOWN = -.50, MID = .22, R = .50
export async function build({ N, S, u }) {
  const [A, B] = pair(N), lid = V(1), group = new THREE.Group()
  // an iris is a forest of fine threads round a dark middle. Both eyes are made alike, and the threads of one fit between the threads of the other
  for (let i = 0; i < N; i++) {
    if (!(i & 4095)) await breathe(); const k = Math.random(), e = i & 1
    if (k < .66) { const n = 210, j = Math.random() * n | 0, h = Math.sin(j * 127.1 + e * 31) * .5 + .5, g = Math.sin(j * 311.7 + e * 17) * .5 + .5, t = Math.pow(Math.random(), .85), a = (j + e * .5) / n * TAU, bend = (h - .5) * .16 * Math.sin(t * Math.PI) + .035 * Math.sin(t * 13 + g * 9), r = .30 + .70 * t; set(A, i, a + bend + gauss() * .003, r * (1 + .004 * gauss()), h, e); set(B, i, t, g, Math.random(), 0) }
    else if (k < .76) { const a = Math.random() * TAU, b = Math.random() < .55; set(A, i, a, b ? 1 + gauss() * .012 : .355 + .03 * Math.sin(a * 23) + gauss() * .012, 0, e); set(B, i, Math.random(), Math.random(), Math.random(), b ? 1 : 2) } // the outer rim and the collar
    else if (k < .90) { const x = Math.random() * 2 - 1, w = Math.random() < .5; set(A, i, x, w ? 1 : -1, Math.pow(Math.random(), 1.5), e); set(B, i, Math.random(), Math.random(), Math.random(), 3) } // the lids, and lashes of light
    else { set(A, i, gauss() * 2.4, Math.random() * 3.8 - 1.35, gauss() * 1.6 - .8, e); set(B, i, Math.random(), Math.random(), Math.random(), 4) }
  }
  const un = { uTime: S.uTime, uPres: u.uPres, uOpen: u.uOpen, uLid: lid }
  // the moist light over the eye, and the dark that belongs to it
  const veil = (e) => { const m = mesh(new THREE.PlaneGeometry(4.4, 2.6), new Shader({
    uniforms: { ...un, uE: V(e) }, ...LIGHT, vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: NOISE + /* glsl */`varying vec2 v; uniform float uTime,uPres,uOpen,uE,uLid;
      void main(){ vec2 p=v/${R.toFixed(2)}; float r=length(p), a=atan(p.y,p.x), x=p.x/2.15, bow=max(1.-x*x,0.), up=1.18*pow(bow,1.1)*uLid, dn=-.98*pow(bow,1.25)*uLid; float d=min(up-p.y,p.y-dn), in1=smoothstep(0.,.10,d); vec3 tint=mix(vec3(.30,.52,1.),vec3(1.,.66,.26),uE); tint=mix(tint,vec3(1.,.76,.50),uOpen*.55);
        float iris=smoothstep(1.02,.96,r)*smoothstep(.26,.36,r); float f=fbm(vec3(cos(a)*3.,sin(a)*3.,r*1.6-uTime*.05)); vec3 c=tint*iris*(.10+.22*f)*(1.-.4*smoothstep(.7,1.,r)); c+=tint*.030*smoothstep(2.3,.9,r);
        float hole=smoothstep(.34,.0,r); c+=vec3(1.,.92,.80)*(exp(-r*r*70.)*(.8+2.2*uOpen)+hole*.10*uOpen);
        c+=vec3(1.)*exp(-dot(p-vec2(-.34,.42),p-vec2(-.34,.42))*90.)*.55; c*=in1; c+=tint*exp(-sq(d*26.))*.20*step(.001,bow); gl_FragColor=vec4(c*smoothstep(.2,1.,uPres)*mix(1.,.45,uOpen),0.); }`
  }), 2); group.add(m); return m }, below = veil(0), above = veil(1)
  const glow = makeGlow(u, S, { rays: 1 }); glow.position.set(0, MID, -.05); glow.scale.setScalar(3.4); group.add(glow)
  return {
    A, B, group, turn: 0, uniforms: { uLid: lid },
    glsl: /* glsl */`
      uniform float uLid;
      void scene(){ float e=aA.w, k=aB.w, o=uOpen, cy=mix(mix(${DOWN.toFixed(2)},${UP.toFixed(2)},e),${MID.toFixed(2)},o), side=e*2.-1.; S=.0080; K=.3;
        vec3 tint=mix(vec3(.34,.56,1.),vec3(1.,.68,.28),e), warm=mix(tint,vec3(1.,.90,.70),.55);
        if(k<2.5){ float spin=side*(1.-o)*.9+side*.03*sin(uTime*.4), a=aA.x+spin, pulse=1.+.05*sin(uTime*.7+e*3.1416*(1.-o)), r=aA.y; r=r<.999?mix(1.,r,clamp((1.-r)/.7,0.,1.)*0.+1.):r; float dil=mix(.0,.07,o)*pulse; r+=dil*(1.-smoothstep(.3,1.,r))*2.; float x=cos(a)*r, y=sin(a)*r, bx=x/2.15, bow=max(1.-bx*bx,0.); float up=1.18*pow(bow,1.1)*uLid, dn=-.98*pow(bow,1.25)*uLid, vis=smoothstep(-.02,.05,min(up-y,y-dn));
          P=vec3(x*${R.toFixed(2)},cy+y*${R.toFixed(2)},.02+.05*(1.-r)); float t=aB.x, run=pow(.5+.5*sin(r*11.-uTime*1.5*side+aA.z*4.),4.);
          if(k<.5){ C=mix(mix(warm,tint,.7*o),tint,smoothstep(.1,.75,t))*(.16+.62*pow(aB.y,2.)+.45*run*aB.z)*(1.-.42*o)*(1.-.55*smoothstep(.72,1.,t))*vis; C+=vec3(1.,.84,.6)*o*.12*run*vis; }
          else if(k<1.5) C=tint*.30*vis*(.4+aB.x); else C=warm*.55*vis*(.4+aB.x); }
        else if(k<3.5){ float x=aA.x, bow=max(1.-x*x,0.), y=(aA.y>0.?1.18*pow(bow,1.1):-.98*pow(bow,1.25))*uLid, L=(aA.y>0.?.42:.20)*bow, h=aA.z*aA.z; vec2 n=normalize(vec2(x*.9,aA.y*(1.1-.4*abs(x)))); float comb=step(.55,aB.x); if(comb>.5){ x=(floor(x*36.)+.5)/36.+.004*(aB.y-.5); }
          P=vec3(x*2.15*${R.toFixed(2)},cy+y*${R.toFixed(2)},.05); if(comb>.5) P.xy+=n*h*L*.5+vec2(x*.12*h,0.); C=tint*(comb>.5?.42*(1.-h):.34)*(.45+.55*aB.z)*smoothstep(.0,.08,bow); C=mix(C,vec3(1.,.80,.52)*length(C)*.9,o*.7); }
        else { float tw=pow(.5+.5*sin(uTime*(.4+aB.x)+aB.y*70.),6.); P=aA.xyz+wob(aA.xyz,uTime*.2)*.2; C=mix(vec3(.6,.74,1.),vec3(1.,.78,.5),smoothstep(-.6,1.2,P.y))*(.02+.4*tw); } 
        if(P.y<-1.40) C*=0.; }`,
    update(t, dt, s) { const b = t % 5.3, w = Math.exp(-Math.pow((b - 2.6) * 9, 2)) * (1 - s.o); lid.value = 1 - .93 * w; const o = s.o; below.position.y = DOWN + (MID - DOWN) * o; above.position.y = UP + (MID - UP) * o; below.position.z = above.position.z = 0; glow.u.uA.value = .75 * THREE.MathUtils.smoothstep(o, .6, 1) * (1 + .06 * Math.sin(t * 1.1)) }
  }
}
