import * as THREE from 'three'
import { pair, set, gauss, ball, breathe, makeYou, makeGlow, mesh, OVER, NOISE, Shader, V, TAU, SEA_Y } from '../kit.js'

// William James borrowed a line from the poet Shelley: life is a dome of many-coloured glass. Perhaps the brain does not make the light, but lets it through.
// Hold, and the light outside grows. It is white, and there is only one of it. It is the glass that gives it our colours.
const R = [1.70, 2.28, 1.70], Y = SEA_Y + .02, L = new THREE.Vector3(-.42, .62, -.66).normalize()
// one pane of the dome in every direction: its colour, and how near its lead
const PANE = /* glsl */`
  vec3 tint(float i){ i=mod(i,6.); return i<1.?vec3(.95,.10,.10):i<2.?vec3(.08,.22,.98):i<3.?vec3(1.,.52,.06):i<4.?vec3(.05,.62,.42):i<5.?vec3(.58,.12,.85):vec3(.10,.62,.98); }
  vec3 pane(vec3 d,out float lead){ float a=atan(d.x,d.z)/6.2832+.5, el=asin(clamp(d.y,-1.,1.))/1.5708, n=12., c=cos(el*1.5708);
    float s=a*n, f=abs(fract(s)-.5)*2.; float t=el*5.2+.42*(1.-f)*(1.-f)*step(.0,el)*smoothstep(1.,.75,el); float row=floor(t), y=fract(t), m=mod(row,2.);
    float w=c*6.2832/n; float dl=1e3, id;
    dl=min(dl,min(y,1.-y)*.30); float sub=m<.5?s:s+.5; float sf=fract(sub); dl=min(dl,min(sf,1.-sf)*w);
    // a diamond inside every other pane, a stem inside the rest
    float u1=abs(sf-.5)*2., v1=abs(y-.5)*2., dia=u1+v1; float inn=step(dia,.72); dl=min(dl,abs(dia-.72)*.10); if(inn<.5) dl=min(dl,mix(1e3,abs(sf-.5)*w,step(.5,m))+step(m,.5));
    id=row*1.+inn*2.+m*3.+mod(floor(sub),2.)*step(.5,1.-inn)*1.; if(t>4.75){ float r=t-4.75; id=2.+floor(r*3.); dl=min(abs(fract(r*3.)-.5)*.0+.05,dl); }
    lead=dl; vec3 q=tint(id); return mix(q,vec3(1.,.9,.75),.10+.10*inn); }`
export async function build({ N, S, u, fig }) {
  const un = { uTime: S.uTime, uPres: u.uPres, uOpen: u.uOpen, uL: V(L) }
  const g = new THREE.SphereGeometry(1, 96, 40, 0, TAU, 0, Math.PI / 2)
  const dome = back => mesh(g, new Shader({
    uniforms: un, ...OVER, side: back ? THREE.BackSide : THREE.FrontSide, vertexShader: 'varying vec3 vD,vW; void main(){ vD=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: NOISE + PANE + /* glsl */`varying vec3 vD,vW; uniform float uTime,uPres,uOpen; uniform vec3 uL;
      void main(){ vec3 d=normalize(vD); float lead; vec3 q=pane(d,lead); float in1=smoothstep(.1,.9,uPres*1.4-.4*d.y-.25*vnoise(d*6.)); if(in1<.01) discard;
        float f=fwidth(lead)+1e-4, bar=1.-smoothstep(.011,.011+f*1.5,lead), bev=exp(-sq((lead-.020)*130.)); float streak=.62+.55*vnoise(d*vec3(9.,26.,9.)+3.)+.25*vnoise(d*70.);
        vec3 V=normalize(cameraPosition-vW), N=normalize(vD/vec3(${R.map(x => x.toFixed(2))})); float nv=abs(dot(N,V)), fr=pow(1.-nv,2.5);
        // how much of the one light comes through just here
        float sun=max(dot(d,uL),0.), through=pow(max(dot(-V,uL),0.),5.); float lit=.05+.05*sun+uOpen*(.18+.55*sun*sun+1.5*through);
        ${back ? '' : 'lit=.016+.012*uOpen;'}
        vec3 c=q*streak*lit*(.75+.6*exp(-lead*9.)); c+=vec3(1.,.93,.82)*pow(sun,34.)*1.8*uOpen*(1.-bar)${back ? '' : '*.0'};
        c=mix(c,vec3(.010,.009,.012)+vec3(1.,.86,.66)*(.03+.20*uOpen*sun),bar*${back ? '1.' : '.85'}); c+=vec3(1.,.9,.74)*bev*(.05+.30*uOpen*sun)*${back ? '1.' : '(1.-.7*uOpen)'}+q*fr*.16*(.4+uOpen);
        float a=${back ? 'mix(.62,.98,bar)' : 'mix(.05,.62,bar)*(1.-.62*uOpen)+fr*.14'}; gl_FragColor=vec4(c,a)*in1; }`
  }), back ? 1 : 7)
  const group = new THREE.Group(), A1 = dome(1), A2 = dome(0); for (const m of [A1, A2]) { m.scale.set(...R); m.position.y = Y; group.add(m) }
  const sun = makeGlow(u, S, { rays: .9 }); sun.position.copy(L).multiplyScalar(4.6); sun.position.y += .1; sun.scale.setScalar(4.6); sun.u.uC.value.set('#fff2e2'); sun.renderOrder = 0
  const you = makeYou(fig.geo, S, u), U = you.u; you.scale.setScalar(.78); you.position.y = SEA_Y + .76; group.add(you, sun)
  // where the coloured light falls: on the figure and on the water
  const carpet = mesh(new THREE.CircleGeometry(1.66, 64).rotateX(-Math.PI / 2), new Shader({ uniforms: un, ...OVER, vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: NOISE + PANE + `varying vec3 vW; uniform float uTime,uPres,uOpen; uniform vec3 uL; void main(){ vec3 k=1./vec3(${R.map(x => x.toFixed(2))}); vec3 o=(vW-vec3(0.,${Y.toFixed(2)},0.))*k, d=uL*k; o.xz+=.012*vec2(vnoise(vec3(vW.xz*9.,uTime*.5)),vnoise(vec3(vW.zx*9.,uTime*.5+4.))); float a=dot(d,d), b=dot(o,d), c=dot(o,o)-1.; float t=(-b+sqrt(max(b*b-a*c,0.)))/a; float lead; vec3 q=pane(normalize(o+d*t),lead); float l=smoothstep(.004,.030,lead); gl_FragColor=vec4(q*l*(.02+.62*uOpen)*smoothstep(1.66,1.4,length(vW.xz))*smoothstep(.3,1.,uPres)*(.75+.4*vnoise(vec3(vW.xz*14.,uTime*.4))),0.); }` }), 2); carpet.position.y = SEA_Y + .035; group.add(carpet)
  const [A, B] = pair(N)
  for (let i = 0; i < N; i++) { if (!(i & 4095)) await breathe(); const a = Math.random() * TAU, r = 1.62 * Math.sqrt(Math.random()); if (i % 7) set(A, i, Math.cos(a) * r, Math.sin(a) * r, Math.random(), 0); else set(A, i, gauss() * 2.8, Math.random() * 3.8 - 1.35, gauss() * 1.7 - .6, 1); set(B, i, Math.random(), Math.random(), Math.random(), 0) }
  return {
    A, B, group, turn: 0, uniforms: { uL: un.uL },
    glsl: PANE + /* glsl */`
      uniform vec3 uL;
      void scene(){ S=.0082; K=.25;
        if(aA.w>.5){ float tw=pow(.5+.5*sin(uTime*(.4+aB.x)+aB.y*70.),6.); P=aA.xyz+wob(aA.xyz,uTime*.2)*.2; C=vec3(.9,.88,1.)*(.02+.3*tw); return; }
        // the same white light, ray by ray. It gets its colour where it goes through
        vec3 g=vec3(aA.x,${(SEA_Y + .04).toFixed(2)},aA.y); float s=5.6*fract(aA.z-uTime*(.045+.02*aB.x)); P=g+uL*s; vec3 k=1./vec3(${R.map(x => x.toFixed(2))}), o=(g-vec3(0.,${Y.toFixed(2)},0.))*k, d=uL*k; float a=dot(d,d), b=dot(o,d), c=dot(o,o)-1., t=(-b+sqrt(max(b*b-a*c,0.)))/a;
        float lead; vec3 q=pane(normalize(o+d*t),lead); float in1=step(s,t); C=mix(vec3(1.,.95,.88)*.55,q*1.25,in1)*smoothstep(.0,.35,s)*smoothstep(5.6,3.6,s)*(.012+.95*uOpen)*(.10+.75*pow(aSeed.w,4.)); C*=mix(1.,smoothstep(.0,.02,lead),in1); C+=vec3(1.,.9,.8)*exp(-sq((s-t)*14.))*.35*uOpen*aSeed.w; }`,
    update(t, dt, s) { sun.u.uA.value = .10 + .95 * s.o; U.uIn.value.set(0, SEA_Y + 1.05, .05, .2); U.uInC.value.set(1, .7, .5).multiplyScalar(.35 + .5 * s.o); U.uOut.value.copy(L).multiplyScalar(1.6); U.uOutC.value.set(1, .86, .8).multiplyScalar(.3 + 2.6 * s.o) }
  }
}
