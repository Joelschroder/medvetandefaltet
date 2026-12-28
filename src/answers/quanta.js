import * as THREE from 'three'
import { NOISE, Shader } from '../glsl.js'
import { pair, set, gauss, breathe, TAU } from './kit.js'

// Penrose and Hameroff: inside the nerve cell stand hollow tubes, built of small paired beads.
// Hold, and the beads begin to be in two states at once, further and further out from the middle. Then the wave falls, and everything is decided in a flash.
// The objection is heat. In a warm brain the wave breaks almost before it has begun.
const PF = 13, ROWS = 14, L = .56, COUNT = PF * ROWS * 2

// what a bead is doing right now: the same words for the solid bead and for the cloud it turns into
const STATE = /* glsl */`
  const float R0=.62;
  float two,fallen,flash,q,still,chosen,heat,ember; vec3 er,et,ex,c0,shake;
  mat2 turn2(float a){ float c=cos(a),s=sin(a); return mat2(c,s,-s,c); }
  void bead(float x,float ang,float id){
    float th=ang+uTime*.05; er=vec3(0.,cos(th),sin(th)); et=vec3(0.,-sin(th),cos(th)); ex=vec3(1.,0.,0.);
    q=smoothstep(.0,.55,uOpen*1.8-abs(x+.6)*.24)*(1.-uDoubt); // the wave spreads from the middle
    float b=uTime/3.4-abs(x)*.02, bi=floor(b), bf=fract(b); // one beat: grow into two, then fall
    fallen=smoothstep(.68,.70,bf)*(1.-smoothstep(.94,1.,bf)); flash=step(.69,bf)*exp(-(bf-.69)*10.);
    still=sign(hash11(id*3.1)-.5); chosen=sign(sin(ang*2.+x*4.+bi*2.3)+(hash11(id+bi*7.)-.5)*.6);
    two=q*(1.-fallen)*smoothstep(0.,.3,bf);
    // heat: everything shakes, and small beginnings of a wave go out at once
    heat=uDoubt; ember=heat*step(.90,hash11(id*1.7+floor(uTime*2.3+id*.37)))*exp(-fract(uTime*2.3+id*.37)*6.);
    float fr=floor(uTime*22.); shake=(vec3(hash11(id+fr),hash11(id*1.3+fr),hash11(id*1.7+fr))-.5)*(.004+heat*.055);
    c0=ex*x+er*R0;
  }
  vec3 gap(float side,float s){ return (et+ex*.45+er*.5)*side*s; }
  vec3 stand(vec3 p){ p.xz=turn2(.10)*p.xz; p.xy=turn2(.16)*p.xy; p.y+=.02; return p; }`

export async function build({ N, S, u }) {
  const [A, B] = pair(N), place = j => { const pf = (j >> 1) % PF, row = ((j >> 1) / PF | 0) - ROWS + 3.2; return [row * L + pf / PF * L * 1.5 + (j & 1 ? .14 : -.14), pf / PF * TAU, j & 1, (j >> 1) + .5] } // a helix of three starts, as in a real microtubule
  for (let i = 0; i < N; i++) {
    if (!(i & 1023)) await breathe()
    const r = Math.pow(Math.random(), .42), z = Math.random() * 2 - 1, a = Math.random() * TAU, s = Math.sqrt(1 - z * z)
    set(A, i, ...place(i % COUNT)); set(B, i, s * Math.cos(a) * r, z * r, s * Math.sin(a) * r, gauss())
  }
  // the beads themselves
  const g = new THREE.InstancedBufferGeometry(), ball = new THREE.SphereGeometry(1, 20, 14); g.index = ball.index; g.attributes = { ...ball.attributes }; g.instanceCount = COUNT
  const at = new Float32Array(COUNT * 4); for (let j = 0; j < COUNT; j++) set(at, j, ...place(j)); g.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4))
  const beads = new THREE.Mesh(g, new Shader({
    uniforms: { uTime: S.uTime, uKey: S.uKey, uKeyCol: S.uKeyCol, uPres: u.uPres, uOpen: u.uOpen, uDoubt: u.uDoubt },
    vertexShader: NOISE + `attribute vec4 aAt; uniform float uTime,uPres,uOpen,uDoubt; varying vec3 vN,vW,vS,vO; varying float vT; ` + STATE + /* glsl */`
      void main(){
        bead(aAt.x,aAt.y,aAt.w); float in1=smoothstep(.25+.5*hash11(aAt.w*5.3),.6+.4*hash11(aAt.w*5.3),uPres);
        vec3 p=position*.139*in1*(1.-.5*two)*(1.+.12*flash*q); vec3 w=stand(c0+ex*p.x+er*p.y+et*p.z+gap(mix(still,chosen,q),.016)+shake+er*flash*q*.045);
        vN=stand(ex*normal.x+er*normal.y+et*normal.z)-stand(vec3(0.)); vW=w; vO=position; vT=two; vS=vec3(q*fallen,flash*q*(.35+.65*step(0.,chosen)),aAt.z);
        gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
      }`,
    fragmentShader: NOISE + /* glsl */`varying vec3 vN,vW,vS,vO; varying float vT; uniform vec3 uKey,uKeyCol; uniform float uDoubt;
      void main(){
        if(vnoise(vO*4.+vW*3.)<vT*1.05) discard; // a bead in two states is no longer quite a bead
        vec3 V=normalize(cameraPosition-vW), N=normalize(vN); float nv=max(dot(N,V),0.), k=max(dot(N,uKey),0.), fr=pow(1.-nv,3.);
        vec3 base=mix(mix(vec3(.10,.17,.46),vec3(.20,.20,.52),vS.z),vec3(.62,.13,.05),uDoubt*.85);
        vec3 c=base*(.10+.85*k*k+.12*max(N.y,0.))+mix(vec3(.36,.52,1.),vec3(1.,.42,.2),uDoubt)*fr*.42+uKeyCol*pow(max(dot(N,normalize(uKey+V)),0.),50.)*.45;
        c=mix(c,vec3(1.,.50,.16)*(.05+.55*k*k+.35*fr),vS.x*.9)+vec3(1.,.62,.26)*vS.y*(.12+1.25*nv*nv);
        c*=exp(-max(length(vW-cameraPosition)-4.6,0.)*.24);
        c*=.35+.65*smoothstep(-.25,.35,dot(N,V)); // the inside of the tube is dark
        gl_FragColor=vec4(c,1.);
      }`
  }))
  beads.frustumCulled = false
  const group = new THREE.Group(); group.add(beads)
  return {
    A, B, group,
    glsl: STATE + /* glsl */`
      void scene(){
        float x=aA.x, id=aA.w; bead(x,aA.y,id); vec3 l=aB.xyz; float half2=step(.5,aSeed.x)*2.-1., breathe1=.65+.35*(.5+.5*sin(uTime*1.1+x*1.6));
        P=c0+(ex*l.x+er*l.y+et*l.z)*(.128+.018*two)*(1.+.8*ember)+gap(half2,.120*breathe1*two)+shake;
        P+=er*flash*q*(.05+.9*aSeed.z*aSeed.z*step(.8,aSeed.y)*(1.-flash)); // the flash throws a little light outwards
        P=stand(P);
        float fringe=.45+.55*sin(dot(l,vec3(9.,4.,7.))+half2*1.6-uTime*4.);
        vec3 sup=mix(vec3(.10,.60,1.35),vec3(.95,.30,1.25),step(0.,half2));
        float far=exp(-max(length(P-cameraPosition)-4.6,0.)*.24);
        C=sup*(.10+.62*fringe*fringe)*breathe1*two*far+vec3(1.,.72,.38)*flash*q*.55*step(0.,chosen)+vec3(.75,.45,1.4)*ember*.5;
        S=.0120+.004*flash*q; O=.10*two; K=.2;
      }`
  }
}
