import * as THREE from 'three'
import { NOISE, Shader } from '../glsl.js'
import { pair, set, gauss, breathe, rng, TAU } from './kit.js'

// Donald Hoffman: what you see is an interface. The sun and the tree are icons, made to be useful and not to be true.
// Hold, and the picture turns over, tile by tile. Behind it is something with no sun and no tree: a web of others who look.
// The objection: perhaps the picture is good because it is right. Behind it stands the same landscape, only deeper.
const W = 1.20, H = 1.02, CX = 36, CY = 31, Y0 = .08
// the landscape. p: -W..W, -H..H. deep: how far away that part of it would be. thing: 1 for what stands out
const LAND = /* glsl */`
  float ridge(float x,float k,float o){ return (vnoise2(vec2(x*k+o,o*3.))*.55+vnoise2(vec2(x*k*2.3+o,o))*.28+vnoise2(vec2(x*k*5.7,o*7.))*.12+vnoise2(vec2(x*k*13.,o*2.))*.05); }
  vec3 land(vec2 p,out float deep,out float thing){
    float shore=-.40; vec2 sun=vec2(-.30,.26); deep=0.; thing=0.; bool lake=p.y<shore; vec2 q=p; float rip=0.;
    if(lake){ float d=shore-p.y; q.y=shore+d*1.25; rip=(vnoise2(vec2(p.x*3.,p.y*42.-uTime*.8))-.5)*(.02+.16*d); q.x+=rip; }
    float r=length(q-sun); 
    vec3 c=mix(vec3(1.,.52,.34),vec3(.62,.24,.52),smoothstep(-.35,.25,q.y)); c=mix(c,vec3(.07,.08,.36),smoothstep(.06,.90,q.y)); c*=mix(.46,.30,smoothstep(0.,.9,q.y));
    c+=vec3(1.,.55,.25)*(exp(-r*3.4)*.50+exp(-r*10.)*.55);
    float cl=smoothstep(.52,.78,vnoise2(vec2(q.x*1.7+uTime*.012,q.y*7.))*.62+vnoise2(vec2(q.x*4.1+uTime*.02,q.y*17.))*.38)*smoothstep(-.1,.3,q.y); c=mix(c,mix(vec3(1.,.50,.36),vec3(.62,.30,.52),smoothstep(.2,.9,length(q-sun)))*.62,cl*.62);
    float disc=smoothstep(.150,.142,r); c=mix(c,vec3(2.7,1.55,.72),disc); if(disc>.5){ deep=-2.1; thing=1.; } else deep=-2.4;
    float m1=shore+.10+.72*ridge(q.x,1.1,3.1)*smoothstep(-1.7,.7,q.x+.25), m2=shore+.03+.52*ridge(q.x,1.7,8.4)*smoothstep(1.3,-.9,q.x), m3=shore+.02+.22*ridge(q.x,2.6,5.2);
    if(q.y<m1){ c=mix(vec3(.34,.17,.44),vec3(.62,.26,.40),smoothstep(m1-.5,m1,q.y))*.42; c+=vec3(1.,.6,.4)*exp(-(m1-q.y)*34.)*.30; deep=-1.7; thing=.8*exp(-(m1-q.y)*9.)+.2; }
    if(q.y<m2){ c=mix(vec3(.14,.11,.32),vec3(.24,.14,.36),smoothstep(m2-.4,m2,q.y))*.42; c+=vec3(1.,.55,.4)*exp(-(m2-q.y)*40.)*.20; deep=-1.1; thing=.8*exp(-(m2-q.y)*9.)+.2; }
    if(q.y<m3){ c=vec3(.028,.040,.085); c+=vec3(.8,.4,.4)*exp(-(m3-q.y)*60.)*.10; deep=-.7; thing=.5; }
    if(lake){ c*=.80; c+=vec3(1.,.62,.36)*exp(-sq((p.x-sun.x)*(5.+0.*p.y)))*smoothstep(.45,.95,vnoise2(vec2(p.x*7.,p.y*52.-uTime*1.1)))*.9; deep=-.7+1.1*(shore-p.y); thing=.35; }
    // a tree, close by, with some fruit on it
    vec2 t=p-vec2(.66,-.62); float bend=.05*sin(t.y*2.6)+.012*sin(uTime*.7)*max(t.y,0.); float trunk=smoothstep(.008,0.,abs(t.x-bend)-(.034-.020*t.y)*(1.+.8*exp(-max(t.y,0.)*14.)))*step(-.02,t.y)*step(t.y,.72);
    float br=smoothstep(.006,0.,abs(t.x-bend-(t.y-.36)*.62)-.010)*step(.36,t.y)*step(t.y,.62)+smoothstep(.006,0.,abs(t.x-bend+(t.y-.42)*.70)-.009)*step(.42,t.y)*step(t.y,.66);
    vec2 k=t-vec2(.05+.014*sin(uTime*.7),.76); float crown=length(k*vec2(.92,1.18)), leaf=vnoise2(t*17.)*.5+vnoise2(t*39.)*.32+vnoise2(t*7.)*.3, edge=.385-crown+(leaf-.55)*.20;
    float ground=smoothstep(.004,-.004,p.y+.60+.05*sin(p.x*3.+1.)-.10*smoothstep(.0,1.2,p.x)+.012*vnoise2(vec2(p.x*60.,1.))); 
    if(ground>.01){ c=mix(c,mix(vec3(.018,.034,.040),vec3(.10,.070,.045),vnoise2(p*vec2(46.,16.)))*(.7+.5*vnoise2(p*5.)),ground); deep=mix(deep,.25,ground); thing=max(thing,.4*ground); }
    if(trunk+br>.02){ c=mix(c,vec3(.055,.030,.034)+vec3(.9,.4,.2)*.16*smoothstep(.02,-.03,t.x-bend),min(trunk+br,1.)); deep=.18; thing=1.; }
    if(edge>0.&&leaf>.30){ float lit=smoothstep(.35,-.35,k.x-k.y*.8)*leaf; c=mix(vec3(.016,.050,.056),vec3(.86,.40,.14),lit*lit*1.35); deep=.18+.22*(1.-crown*2.)+.1*leaf; thing=1.; }
    for(int i=0;i<7;i++){ float f=float(i); vec2 a=vec2(sin(f*2.4+.6),cos(f*1.7))*vec2(.25,.20)*(.55+.08*f); float d=length(k-a); if(d<.026){ c=vec3(1.,.16,.12)*(.55+.9*smoothstep(.026,0.,length(k-a-vec2(-.008,.009)))); deep=.5; thing=1.; } }
    return c; }`

export async function build({ N, S, u, world }) {
  const [A, B] = pair(N), R = rng(3)
  // the others: points in the dark behind, each tied to its nearest
  const V = []; let guard = 0
  while (V.length < 64 && guard++ < 9000) { const p = [(R() * 2 - 1) * 1.75, (R() * 2 - 1) * 1.28 + Y0 + .05, -.15 - 2.6 * R()]; if (V.every(q => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > .46)) V.push([...p, .06 + .09 * R() * R() + (V.length < 7 ? .06 : 0)]) }
  const E = []; V.forEach((a, i) => V.map((b, j) => [Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), j]).sort((x, y) => x[0] - y[0]).slice(1, 5).forEach(([, j]) => { if (!E.some(e => e[0] === j && e[1] === i)) E.push([i, j]) }))
  for (let i = 0; i < N; i++) {
    if (!(i & 1023)) await breathe()
    const k = Math.random()
    if (k < .46) { const [a, b] = E[Math.random() * E.length | 0], t = Math.random(), p = V[a], q = V[b], o = .16 * Math.sin(t * Math.PI), h = (a * 7 + b * 3) % 11 / 11; set(A, i, p[0] + (q[0] - p[0]) * t + gauss() * .004 + o * Math.sin(h * 20), p[1] + (q[1] - p[1]) * t + gauss() * .004 + o * Math.cos(h * 33), p[2] + (q[2] - p[2]) * t, t); set(B, i, h, 0, 0, 0) }
    else if (k < .90) { const j = Math.random() * V.length | 0, v = V[j]; set(A, i, v[0], v[1], v[2], v[3]); set(B, i, j / V.length, Math.random() * TAU, Math.random(), 1 + (Math.random() < .5 ? 0 : 1)) }
    else { set(A, i, (Math.random() * 2 - 1) * 2.4, (Math.random() * 2 - 1) * 1.4 + .1, -3.2 * Math.random(), 0); set(B, i, Math.random(), 0, 0, 3) }
  }

  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position)
  const at = []; for (let y = 0; y < CY; y++) for (let x = 0; x < CX; x++) { const px = ((x + .5) / CX * 2 - 1) * W, py = ((y + .5) / CY * 2 - 1) * H; const ex = Math.max(0, Math.abs(px) - W + .24), ey = Math.max(0, Math.abs(py) - H + .24); if (Math.hypot(ex, ey) < .30) at.push(px, py, R(), R()) }
  g.setAttribute('aT', new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); g.instanceCount = at.length / 4
  const un = { uTime: S.uTime, uPres: u.uPres, uOpen: u.uOpen, uDoubt: u.uDoubt, uAtt: u.uAtt, uEdge: S.uEdge, uFrom: { value: new THREE.Vector2(-.3, .2) }, uGaze: world.parts.u.uGaze }
  const tiles = new THREE.Mesh(g, new Shader({
    uniforms: un, side: THREE.DoubleSide, transparent: true, depthWrite: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: /* glsl */`attribute vec4 aT; uniform float uTime,uPres,uOpen; uniform vec2 uFrom; varying vec2 vP,vQ; varying float vT,vS,vI;
      mat2 r2(float a){ float c=cos(a),s=sin(a); return mat2(c,s,-s,c); }
      void main(){
        float d=distance(aT.xy,uFrom); // it lets go where you look
        float t=smoothstep(0.,1.,(uOpen*1.5-d*.36-aT.z*.10)/.42), come=smoothstep(aT.z*.5+.1,aT.z*.5+.5,uPres); vT=t; vI=come;
        float s=(1.-smoothstep(.55,1.,t))*mix(.2,1.,come), a=t*3.1416*.94+(1.-come)*2.; vS=s; vQ=position.xy;
        vec3 q=vec3(position.xy*vec2(${(2 * W / CX).toFixed(5)},${(2 * H / CY).toFixed(5)})*.965*s,0.); vP=aT.xy+position.xy*vec2(${(2 * W / CX).toFixed(5)},${(2 * H / CY).toFixed(5)})*.965;
        vec2 ax=normalize(aT.xy-uFrom+.001); float al=atan(ax.y,ax.x); q.xy=r2(-al)*q.xy; q.xz=r2(a)*q.xz; q.xy=r2(al)*q.xy;
        q+=vec3(aT.xy,0.); q.z+=.34*sin(t*3.1416)*(.6+.8*aT.w)+(1.-come)*(aT.w-.5)*2.4; q.y+=${Y0.toFixed(2)};
        gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.); }`,
    fragmentShader: NOISE + `varying vec2 vP,vQ; varying float vT,vS,vI; uniform float uTime,uPres,uOpen,uAtt; uniform vec3 uEdge;` + LAND + /* glsl */`
      void main(){ if(vS<.02) discard; vec2 cr=max(abs(vP)-vec2(${(W - .16).toFixed(3)},${(H - .16).toFixed(3)}),0.); if(length(cr)>.16) discard; float deep,thing; vec3 c=land(vP,deep,thing); 
        vec2 b=abs(vQ)*2.; float rim=smoothstep(.80,1.,max(b.x,b.y));
        if(!gl_FrontFacing) c=vec3(.035,.035,.10)+vec3(.45,.48,1.)*rim*.30;
        c*=1.-.16*rim; c+=mix(vec3(.6,.62,1.),uEdge,.5)*smoothstep(0.,.25,vT)*smoothstep(1.,.5,vT)*(.10+1.1*rim);
        c+=vec3(.7,.6,1.)*rim*.022; gl_FragColor=vec4(c*vI,vI); }`
  }))
  tiles.frustumCulled = false; tiles.renderOrder = 7
  const group = new THREE.Group(); group.add(tiles)
  let held = 0
  return {
    A, B, group, turn: 0,
    glsl: LAND + /* glsl */`
      void scene(){
        float o=smoothstep(.10,.95,uOpen), h=aB.x, live=o*(1.-uDoubt), ty=aB.w; vec3 cool=vec3(.26,.34,1.), pink=vec3(1.,.30,.66), gold=vec3(1.,.74,.42), c=mix(cool,pink,smoothstep(.35,.9,h));
        vec3 q=aA.xyz; float far=exp(aA.z*.26); K=.2; S=.0088;
        if(ty<.5){ float t=aA.w, run=exp(-sq(fract(t*.8+h*5.-uTime*(.16+.1*h))-.5)*260.); q+=wob(q*1.3,uTime*.3)*.03*sin(t*3.1416);
          C=c*(.10+.14*aSeed.x)*far+mix(c,gold,.55)*run*.62*far; S+=.002*run; }
        else if(ty<2.5){ float R=aA.w, a=aB.y+uTime*(.3+h)*(ty<1.5?1.:-.7), beat=.7+.3*sin(uTime*(.7+h)+h*40.); vec3 k; // each of them a small ring around a small light
          if(aB.z<.42){ float z=aSeed.x*2.-1.; k=vec3(cos(a)*sqrt(1.-z*z),z,sin(a)*sqrt(1.-z*z))*R*.30*pow(aSeed.w,.6); C=gold*.55*beat*far; }
          else { k=vec3(cos(a),sin(a),0.)*R*(ty<1.5?1.:.66); float w=h*20.; k.yz=rot2(w+uTime*.2)*k.yz; k.xz=rot2(w*1.7+(ty<1.5?0.:1.2)-uTime*.16)*k.xz; C=c*(.16+.34*pow(.5+.5*sin(a*3.-uTime),3.))*far; }
          q+=k+wob(aA.xyz*1.3,uTime*.3)*.03; }
        else { C=c*.10*pow(.5+.5*sin(uTime*(.4+h)+h*50.),4.); q.x+=.1*sin(uTime*.1+h*30.); }
        P=vec3(q.xy*mix(.86,1.,o),q.z-.5*(1.-o)); C*=live*.95+.05*(1.-uDoubt);
        if(uDoubt>.001){ // the same view, but with room in it
          vec2 p=vec2((aSeed.x*2.-1.)*${W.toFixed(2)},(fract(aSeed.w*7.13+aSeed.y*3.7)*2.-1.)*${H.toFixed(2)}); float deep,thing; vec3 l=land(p,deep,thing); 
          float g=smoothstep(aSeed.z*.4,aSeed.z*.4+.6,uDoubt), pers=1.-deep*.13; vec3 w=vec3(p.x*pers,(p.y+.40)*pers-.40+${Y0.toFixed(2)},deep*.72+.2+(aSeed.w-.5)*.05);
          vec2 cr=max(abs(p)-vec2(${(W - .16).toFixed(3)},${(H - .16).toFixed(3)}),0.); if(length(cr)>.16) l*=0.;
          P=mix(P,w,g); C=mix(C,l*1.25,g); O=.8*g*step(length(cr),.16); S=mix(S,.0165*pers,g); K=mix(K,.7,g); }
      }`,
    update(t, dt, s) {
      if (s.open < .02) { const g = world.gaze; if (s.u.uAtt.value > .2 && !held) { un.uFrom.value.set(Math.max(-W, Math.min(W, g.x)), Math.max(-H, Math.min(H, g.y - Y0))); held = 1 } if (s.u.uAtt.value < .1) held = 0 }
      tiles.visible = s.pres > .02 && s.o < .985
    }
  }
}
