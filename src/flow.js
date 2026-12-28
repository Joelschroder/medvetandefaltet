import * as THREE from 'three'
import { NOISE, Shader } from './glsl.js'
import { SEA_Y } from './sea.js'

// The field, drawn the way fields are drawn: as lines you can follow through the room, from high above down to the sea.
// Something that is tuned to the field draws the lines in, as an antenna does. What it takes in is missing below it, and nothing is lost on the way:
// the flow through every slice of the room is the same, and that alone decides how the lines bend.
export const TOP = 4.7, LOW = SEA_Y - .02, CROWD = 150
const v = x => ({ value: x })

// where the many sit: like the seeds in a sunflower. The same rule here and on the graphics card.
export const seat = i => { const r = .62 + .62 * Math.sqrt(i), a = i * 2.39996 + .6; return [Math.sin(a) * r, Math.cos(a) * r - 1.4] }
export const FLOW = /* glsl */`
  uniform vec4 uHead[2],uTune[2]; uniform float uMany,uOff,uSway;
  // how far out a line runs at the height h over a head that takes in everything within R
  float reach(float r0,float h,float R){ float s=R*R, q0=r0*r0, hp=.5*(h+sqrt(h*h+.010)), h2=hp*hp, q=0.; for(int i=0;i<6;i++){ float d=q+h2, e=sqrt(d); q=max(q-(q-q0+s*(1.-hp/e))/(1.+s*hp*.5/(d*e)),0.); } return sqrt(q); }
  vec2 seatOf(float i){ float r=.62+.62*sqrt(i), a=i*2.39996+.6; return vec2(sin(a),cos(a))*r-vec2(0.,1.4); }
  // the many are lit for a while and then go out, each in its own time
  float lifeOf(float i){ float p=fract(uTime*.034+hash11(i*3.7+1.))*1.32; return smoothstep(0.,.10,p)*smoothstep(1.,.86,p)*(1.-smoothstep(hash11(i*1.9)*.6,hash11(i*1.9)*.6+.4,uOff)); }
  // seed: where the line comes from. f: its place in the spectrum. took: is it caught? near: how close to the head
  vec3 bend(vec2 seed,float f,float y,vec3 head,float R,out float took,out float near){
    vec2 w=vec2(sin(y*.62+seed.y*1.3+uTime*.23),cos(y*.55+seed.x*1.1-uTime*.19))*.11+vec2(sin(y*1.7-uTime*.4+seed.x*3.),0.)*.02;
    vec2 d=seed-head.xz; float r0=length(d)+1e-4, h=y-head.y, r=reach(r0,h,R); took=R<.02?0.:smoothstep(1.03,.88,r0/R);
    float a=took*.9*exp(-max(h,0.)*1.0)*sin(f*17.+1.), c=cos(a), s=sin(a); d=mat2(c,s,-s,c)*d/r0*r;
    vec3 p=vec3(head.x+d.x,y,head.z+d.y); near=exp(-(r*r+h*h)*2.2); p.xz+=w*uSway*smoothstep(.0,.9,r+max(h,0.)*.12); return p; }
  // t: where in the spectrum, how wide, how strong, and how bright the caught lines burn
  float tuned(float f,vec4 t){ return exp(-sq((f-t.x)/t.y))*t.z; }
  vec3 lineAt(vec4 a,vec4 m,float y,out float took,out float near){
    int k=a.x<0.?0:1; vec3 p=bend(a.xy,a.z,y,uHead[k].xyz,uHead[k].w*sqrt(tuned(a.z,uTune[k])),took,near);
    if(uMany>.001){ float t2,n2,e=smoothstep(a.w*.4,a.w*.4+.6,uMany); vec2 s=seatOf(m.z); vec3 q=bend(m.xy,a.z,y,vec3(s.x,${(SEA_Y + 1.62 * .30).toFixed(3)},s.y),m.w*lifeOf(m.z),t2,n2); p=mix(p,q,e); took=mix(took,t2,e); near=mix(near,n2*1.3,e); }
    return p; }
  // the spectrum of the field: violet, blue, green, gold, rose
  vec3 hueOf(float f){ vec3 c=mix(vec3(.50,.30,1.),vec3(.24,.46,1.),smoothstep(.08,.30,f)); c=mix(c,vec3(.22,.82,.78),smoothstep(.34,.52,f)); c=mix(c,vec3(1.,.70,.32),smoothstep(.56,.72,f)); return mix(c,vec3(1.,.40,.52),smoothstep(.84,.98,f)); }
`
export const seeds = (n, rnd = Math.random) => {
  const A = new Float32Array(n * 4), M = new Float32Array(n * 4)
  for (let i = 0; i < n; i++) {
    const close = rnd() < .46, a = rnd() * 6.2832, r = close ? 1.9 * Math.sqrt(rnd()) : 0
    A.set(close ? [Math.sin(a) * r, Math.cos(a) * r, rnd(), rnd()] : [(rnd() - .5) * 13, 2.4 - 9.5 * rnd(), rnd(), rnd()], i * 4)
    const j = Math.floor(Math.pow(rnd(), 1.25) * CROWD), [x, z] = seat(j), b = rnd() * 6.2832, q = .72 * Math.sqrt(rnd()) * (rnd() < .22 ? 2.2 : 1); M.set([x + Math.sin(b) * q, z + Math.cos(b) * q, j, .58], i * 4)
  }
  return [A, M]
}

export class Flow {
  constructor(w) {
    this.w = w; this.amp = 0; this.want = 0
    const L = this.L = w.mobile ? 780 : 1040, SEG = 84, V4 = () => new THREE.Vector4(), S = w.shared
    const u = this.u = { uTime: S.uTime, uMirror: w.parts.u.uMirror, uHead: v([V4(), V4()]), uTune: v([new THREE.Vector4(.7, .3, 0, 0), new THREE.Vector4(.7, .3, 0, 0)]), uMany: v(0), uOff: v(0), uSway: v(1), uAmp: v(0), uSend: v(0), uBreak: v(0), uAsp: v(1), uH: v(800), uClear: v(new THREE.Vector4()) }
    const g = new THREE.InstancedBufferGeometry(), pos = [], idx = []
    for (let i = 0; i <= SEG; i++) { pos.push(i / SEG, -1, 0, i / SEG, 1, 0); if (i < SEG) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3) } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx)
    const [A, M] = seeds(L); g.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('iM', new THREE.InstancedBufferAttribute(M, 4)); g.instanceCount = L
    this.mesh = new THREE.Mesh(g, new Shader({
      uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      vertexShader: NOISE + /* glsl */`attribute vec4 iA,iM; uniform float uTime,uAmp,uSend,uBreak,uAsp,uH,uMirror; varying vec3 vC; varying float vS; ${FLOW}
        float hy(float t){ float x=4.*(.665-t); return .5*(exp(x)-exp(-x)); } // more points where the line bends
        void main(){
          int k=iA.x<0.?0:1; float H=mix(uHead[k].y,${(SEA_Y + 1.62 * .30).toFixed(3)},uMany), t=position.x; float up=(${TOP.toFixed(2)}-(H))/hy(0.), dn=(H-(${LOW.toFixed(3)}))/-hy(1.);
          float y=H+hy(t)*(t<.665?up:dn), y2=H+hy(t+.004)*(t<.665?up:dn), took,near,x1,x2;
          vec3 p=lineAt(iA,iM,y,took,near), q=lineAt(iA,iM,y2,x1,x2);
          vec4 a=projectionMatrix*viewMatrix*vec4(p,1.), b=projectionMatrix*viewMatrix*vec4(q,1.); float dist=a.w;
          vec2 dir=(b.xy/b.w-a.xy/a.w)*vec2(uAsp,1.); dir=length(dir)<1e-6?vec2(0.,1.):normalize(dir);
          float wide=(1.5+1.3*iA.w+1.5*near*took)*max(uH/1000.,.8)*(uMirror>.5?2.:1.); a.xy+=vec2(-dir.y/uAsp,dir.x)*position.y*wide/uH*a.w; gl_Position=a; vS=position.y;
          // waves run down along the lines, all in step, so that you see the fronts pass
          float ph=y*2.1+uTime*1.15+.5*sin(p.x*.7+p.z*.5+uTime*.2), front=pow(.5+.5*sin(ph),2.5), run=pow(.5+.5*sin(y*1.1+uTime*1.7+iA.w*40.),14.);
          float below=p.y<H?1.:0.;
          // and what somebody does goes out again, as rings from the head
          float d0=distance(p,uHead[0].xyz), d1=distance(p,uHead[1].xyz), out1=(sin(d0*9.-uTime*3.2)*exp(-d0*.55)+sin(d1*9.-uTime*3.2)*exp(-d1*.55))*uSend;
          vec3 c=hueOf(iA.z); float glow=(.10+.20*iA.w*iA.w)*(.42+1.0*front)+.55*run*(.3+iA.w)+max(out1,0.)*.42;
          glow*=1.+took*(1.4+6.5*near)*mix(uTune[k].w,1.,uMany); c=mix(c,vec3(1.,.93,.82),clamp(took*near*1.1,0.,.75));
          glow*=mix(1.,exp((p.y-H)*3.4),below*took); // it is taken up on the way down through the body
          glow*=1.-uBreak*took*step(.5,hash12(vec2(iA.w*91.,floor(uTime*11.))))*.92;
          glow*=smoothstep(${TOP.toFixed(2)},2.3,p.y)*smoothstep(${LOW.toFixed(3)},${(LOW + .25).toFixed(3)},p.y)*smoothstep(2.4,5.2,dist)*exp(-max(dist-7.5,0.)*.13);
          // a small picture has thicker lines, and no more light
          vC=c*glow*uAmp*(uMirror>.5?.55:1.)*min(uH/780.,1.); if(uAmp*glow<.002) gl_Position=vec4(2.,2.,2.,1.); }`,
      fragmentShader: 'varying vec3 vC; varying float vS; void main(){ gl_FragColor=vec4(vC*exp(-vS*vS*2.6)*(1.-vS*vS),0.); }'
    }))
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.mesh.visible = false; w.scene.add(this.mesh)
  }
  thin(k) { this.mesh.geometry.instanceCount = this.L * k | 0 } // for a slower machine
  update(dt) {
    const { u, w } = this, k = 1 - Math.exp(-dt * 1.7)
    if (this.amp2 !== undefined) { this.amp = this.amp2; this.amp2 = undefined } // a scene is playing the field
    else { // the journey: the field stands over the sea, and bends towards the place you touch
      this.amp += (this.want - this.amp) * k; if (!this.want && this.amp < .004) this.amp = 0
      if (this.want) { u.uMany.value = u.uOff.value = u.uSend.value = u.uBreak.value = 0; const g = w.gaze, R = (this.R ?? 0) + (w.st.att * (.45 + .65 * Math.min(1, w.st.hold / 3)) - (this.R ?? 0)) * (1 - Math.exp(-dt * 3)); this.R = R; for (const h of u.uHead.value) h.set(h.x + (g.x - h.x) * k * 4, h.y + (Math.max(g.y, SEA_Y) + .06 + .5 * w.st.att - h.y) * k * 4, h.z + (g.z - h.z) * k * 4, R); for (const t of u.uTune.value) t.set(.5, 4, 1, .16) }
    }
    u.uAmp.value = this.amp; u.uAsp.value = w.cam.aspect; u.uH.value = w.H; this.mesh.visible = this.amp > 0
  }
}
