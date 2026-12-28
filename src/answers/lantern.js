import * as THREE from 'three'
import { NOISE, Shader } from '../glsl.js'
import { makeGlow } from './you.js'
import { EYE } from './eye.js'
import { pair, set, gauss, breathe, rng, TAU } from './kit.js'

// One flame, and a lantern full of eyes. Each looks its own way, blinks when it likes and has a colour of its own, and takes the light to be its own.
// Hold, and the metal turns to glass. All the beams begin in the same place, and from then on the eyes blink as one.
// The objection: a lamp behind each eye explains just as much, and your toothache stays with you.
const M = 84, R = .80
export async function build({ N, S, u, world }) {
  const rnd = rng(5), dirs = [], [A, B] = pair(N)
  for (let i = 0; i < M; i++) { const y = .93 * (1 - 2 * (i + .5) / M), a = i * 2.399963, s = Math.sqrt(1 - y * y); dirs.push([Math.cos(a) * s, y, Math.sin(a) * s, rnd()]) }
  const at = new THREE.InstancedBufferAttribute(new Float32Array(dirs.flat()), 4)
  const many = g => { const b = new THREE.InstancedBufferGeometry(); b.index = g.index; b.setAttribute('position', g.attributes.position); b.setAttribute('aI', at); b.instanceCount = M; return b }
  const un = { uTime: S.uTime, uPres: u.uPres, uOpen: u.uOpen, uDoubt: u.uDoubt, uAtt: u.uAtt, uGaze: world.parts.u.uGaze, uKey: S.uKey, uKeyCol: S.uKeyCol }
  const blend = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }
  const TINT = /* glsl */`
    vec3 tint(float h){ vec3 own=.5+.5*cos(6.2832*(h+vec3(.02,.36,.62))); own=mix(vec3(1.,.58,.30),own*vec3(1.15,.72,.95),.46); // colours of their own, and the one they share
      return mix(own,vec3(1.,.60,.27),smoothstep(.45,1.,uOpen)*(1.-uDoubt)); }`
  const group = new THREE.Group()

  const shell = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), new Shader({
    uniforms: un, ...blend, vertexShader: 'varying vec3 vO,vN,vW; void main(){ vO=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: NOISE + /* glsl */`varying vec3 vO,vN,vW; uniform float uTime,uPres,uOpen,uDoubt; uniform vec3 uKey,uKeyCol;
      void main(){
        float n=vnoise(vO*9.)*.6+vnoise(vO*26.)*.4, x=smoothstep(.2,1.,uPres)*1.25-n*.95-.12; if(x<0.) discard; float edge=1.-smoothstep(0.,.14,x);
        vec3 V=normalize(cameraPosition-vW), N=normalize(vN); vec3 q=vO*16.; vec2 e=vec2(.08,0.); float b0=vnoise(q);
        N=normalize(N-vec3(vnoise(q+e.xyy)-b0,vnoise(q+e.yxy)-b0,vnoise(q+e.yyx)-b0)*.9); // hammered by hand
        float nv=max(dot(N,V),0.), fr=pow(1.-nv,3.); vec3 H=normalize(uKey+V); float k=max(dot(N,uKey),0.);
        vec3 metal=vec3(.115,.055,.030)*(.18+1.1*k)+uKeyCol*vec3(1.,.66,.40)*(pow(max(dot(N,H),0.),26.)*.50+pow(max(dot(N,H),0.),5.)*.07)+vec3(.55,.34,.42)*fr*.42;
        vec3 glass=vec3(1.,.72,.46)*fr*.55+uKeyCol*pow(max(dot(N,H),0.),90.)*.8+vec3(1.,.55,.25)*.02;
        float o=smoothstep(.05,.75,uOpen); vec3 c=mix(metal,glass,o)+vec3(1.,.6,.3)*edge*edge*2.2;
        gl_FragColor=vec4(c,mix(1.,.05+.25*fr,o)); }`
  }))
  shell.renderOrder = 2

  const eyes = new THREE.Mesh(many(new THREE.PlaneGeometry(2, 2, 8, 4)), new Shader({
    uniforms: un, ...blend, side: THREE.DoubleSide,
    vertexShader: /* glsl */`attribute vec4 aI; varying vec2 v,vL; varying float vF,vH; uniform vec4 uGaze; uniform float uTime,uAtt,uOpen,uDoubt;
      void main(){
        vec3 d=aI.xyz, x=normalize(cross(vec3(0.,1.,0.),d)), y=cross(d,x); v=position.xy; vH=aI.w;
        vec3 p=normalize(d+x*v.x*.188+y*v.y*.112)*${(R + .006).toFixed(3)}; vec4 w=modelMatrix*vec4(p,1.);
        vec3 D=mat3(modelMatrix)*d, X=mat3(modelMatrix)*x, Y=mat3(modelMatrix)*y, V=normalize(cameraPosition-w.xyz); vF=dot(D,V);
        float o=smoothstep(.5,1.,uOpen)*(1.-uDoubt), t=uTime*.6+vH*40.*(1.-o); // each on its own, until they are not
        vec2 stray=vec2(sin(floor(t)*7.3+vH*50.*(1.-o)),cos(floor(t)*4.1+vH*31.*(1.-o))), next=vec2(sin(floor(t+1.)*7.3+vH*50.*(1.-o)),cos(floor(t+1.)*4.1+vH*31.*(1.-o)));
        stray=mix(stray,next,smoothstep(.82,1.,fract(t)))*vec2(.34,.16);
        vec3 to=uGaze.xyz+V*1.4-w.xyz; vec2 see=vec2(dot(to,X),dot(to,Y)); see/=max(length(see),.6); 
        vL=mix(stray,see*vec2(.42,.24),uAtt);
        gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: NOISE + /* glsl */`varying vec2 v,vL; varying float vF,vH; uniform float uTime,uPres,uOpen,uDoubt;` + EYE + TINT + /* glsl */`
      void main(){
        float o=smoothstep(.5,1.,uOpen)*(1.-uDoubt), b=fract(uTime*.19+vH*7.*(1.-o)), blink=1.-smoothstep(0.,.018,b)*smoothstep(.055,.03,b);
        float wake=smoothstep(vH*.35+.45,vH*.35+.62,uPres);
        vec4 c=eye(v,vL,blink*wake,tint(vH),.25); float back=smoothstep(-.05,.10,vF);
        c*=mix(.42*smoothstep(.1,.8,uOpen),1.,back)*smoothstep(.2,.6,uPres); c.a*=back; c.rgb*=.85+.35*uOpen;
        gl_FragColor=c; }`
  }))
  eyes.renderOrder = 3; eyes.frustumCulled = false

  const strip = new THREE.PlaneGeometry(2, 1, 1, 12); strip.translate(0, .5, 0)
  const beams = new THREE.Mesh(many(strip), new Shader({
    uniforms: un, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: /* glsl */`attribute vec4 aI; varying vec2 v; varying float vH,vK,vR; uniform float uOpen,uDoubt;
      void main(){ v=position.xy; vH=aI.w; vec3 D=normalize(mat3(modelMatrix)*aI.xyz), O=modelMatrix[3].xyz; float from=mix(${(R * .99).toFixed(3)},.0,smoothstep(.1,.8,uOpen)*(1.-uDoubt)), r=mix(from,3.7,v.y*v.y); vR=r;
        vec3 p=O+D*r, V=normalize(cameraPosition-p), s=cross(D,V); vK=length(s); s/=max(vK,.05);
        vK=smoothstep(.12,.6,vK)*mix(smoothstep(-.35,.25,dot(D,normalize(cameraPosition-O))),1.,.35+.65*uOpen); 
        vec3 E=normalize(cameraPosition-O), a=p-O; float off=length(a-E*dot(a,E)); vK*=mix(smoothstep(.62,.95,off),1.,smoothstep(.1,.8,uOpen)); // the metal stays dark
        gl_Position=projectionMatrix*viewMatrix*vec4(p+s*v.x*(.012+.105*r),1.); }`,
    fragmentShader: NOISE + /* glsl */`varying vec2 v; varying float vH,vK,vR; uniform float uTime,uPres,uOpen,uDoubt;` + TINT + /* glsl */`
      void main(){ float a=pow(max(1.-abs(v.x),0.),mix(1.7,3.,uOpen))*exp(-vR*1.05)*(.6+.6*vnoise2(vec2(vR*2.4-uTime*.3,v.x*1.6+vH*40.)));
        a*=smoothstep(3.7,2.2,vR); vec3 c=mix(tint(vH),vec3(1.,.90,.74),pow(max(1.-abs(v.x),0.),7.)*exp(-vR*.9)*uOpen); gl_FragColor=vec4(c*a*vK*(.13+.42*uOpen*(1.-.6*uDoubt))*smoothstep(.55,1.,uPres),0.); }`
  }))
  beams.renderOrder = 4; beams.frustumCulled = false
  const glow = makeGlow(u, S, { rays: 1.1 }); glow.scale.setScalar(3.1); glow.u.uC.value.set('#ffb45e')
  group.add(shell, eyes, beams, glow)

  for (let i = 0; i < N; i++) {
    if (!(i & 1023)) await breathe()
    const k = Math.random()
    if (k < .74) { const [x, y, z, h] = dirs[Math.random() * M | 0]; set(A, i, x, y, z, h); set(B, i, gauss() * .42, gauss() * .42, Math.random(), 0) }
    else if (k < .82) { const [x, y, z, h] = dirs[Math.random() * M | 0]; set(A, i, x, y, z, h); set(B, i, gauss(), gauss(), gauss(), 1) }
    else { const a = Math.random() * TAU, r = .1 + 3.6 * Math.sqrt(Math.random()); set(A, i, Math.cos(a) * r, Math.random(), Math.sin(a) * r, Math.random()); set(B, i, 0, 0, 0, 2) }
  }
  return {
    A, B, group, spin: .07,
    glsl: TINT + /* glsl */`
      void scene(){
        float o=smoothstep(.1,.8,uOpen)*(1.-uDoubt), h=aA.w; vec3 d=uRot*aA.xyz;
        if(aB.w<.5){ // dust, seen only where a beam goes through it
          vec3 x=normalize(cross(vec3(0.,1.,0.),d)), y=cross(d,x); float from=mix(${R.toFixed(2)},.02,o), t=fract(aB.z+uTime*(.010+.02*aSeed.x)), r=from+(3.4-from)*t;
          P=d*r+(x*aB.x+y*aB.y)*(.01+.085*r); P+=wob(P*1.7,uTime*.35)*.03*r;
          float tw=.35+.65*pow(.5+.5*sin(uTime*(.5+aSeed.z*1.5)+aSeed.x*70.),3.);
          C=tint(h)*tw*exp(-r*.72)*(.55+1.1*pow(aSeed.w,4.))*smoothstep(0.,.05,t)*(.55+.75*uOpen); S=.0082; K=.2;
          if(P.y<-1.42) C*=.15; C*=mix(smoothstep(.70,.95,length(P-normalize(cameraPosition)*dot(P,normalize(cameraPosition)))),1.,o);
        } else if(aB.w<1.5){ // a lamp of its own, for those who would rather have it that way
          P=d*.60+normalize(aB.xyz)*.030*pow(aSeed.x,2.); C=mix(tint(h),vec3(1.),.3)*.55*uDoubt*smoothstep(.4,1.,uOpen); S=.009;
        } else { // sparks on the water
          float tw=pow(.5+.5*sin(uTime*(.4+h)+h*60.),10.); P=vec3(aA.x,-1.40+.03*aA.y,aA.z); C=vec3(1.,.62,.34)*(.03+.6*tw)*exp(-dot(P.xz,P.xz)*.13); S=.010; }
      }`,
    update(t, dt, s) {
      group.rotation.y = s.yaw; group.updateMatrixWorld()
      const beat = .94 + .06 * Math.sin(t * 1.9) + .03 * Math.sin(t * 5.3)
      glow.u.uA.value = .95 * s.o * (1 - s.doubt) * beat; glow.visible = glow.u.uA.value > .004
    }
  }
}
