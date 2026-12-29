import * as THREE from 'three'
import { SKY } from '../../glsl.js'
import { pair, set, gauss, ball, breathe, makeYou, makeGlow, mesh, OVER, NOISE, Shader, V, SEA_Y, TAU } from '../../thinkers/kit.js'

// It rains. Every drop is a moment: it is on its way, it is here, it is gone.
// Hold, and the rain stands still. The drops hang in the air, and in each of them there is a small light upside down: you.
// The objection: there is no now that holds everywhere. Close to you the drops stand still, and further out it goes on raining.
const TOP = 3.9, H = TOP - SEA_Y, SZ = .66, FALL = 3.4, NEAR = 1.45
const f = x => x.toFixed(3)
// where a drop is. clock: how far the rain has fallen, close to you and further out. a: x, z, phase, size
const DROP = /* glsl */`
  uniform vec2 uClock,uRate;
  float mine(vec2 p){ return 1.-smoothstep(${f(NEAR - .1)},${f(NEAR + .1)},length(p)); }
  float fallen(vec4 a,out float rate){ float m=step(.5,mine(a.xy)); rate=mix(uRate.y,uRate.x,m); return a.z*${f(H)}+mix(uClock.y,uClock.x,m)*(.86+.28*fract(a.z*7.31)); }
`
export async function build({ N, S, u, fig }) {
  const [A, B] = pair(N), clock = V(new THREE.Vector2()), rate = V(new THREE.Vector2(1, 1)), group = new THREE.Group(), un = { uClock: clock, uRate: rate }
  const spot = (r0, r1) => { const a = Math.random() * TAU, r = Math.sqrt(r0 * r0 + (r1 * r1 - r0 * r0) * Math.random()); return [Math.sin(a) * r, Math.cos(a) * r] }
  // drops of glass, near enough to look into
  const D = 460, big = Array.from({ length: D }, (_, i) => { const [x, z] = i < 190 ? spot(.50, NEAR - .1) : spot(NEAR, 4.2); return [x, z, Math.random(), .016 + .026 * Math.pow(Math.random(), 2.2)] })
  const g0 = new THREE.SphereGeometry(1, 18, 12), g = new THREE.InstancedBufferGeometry(); g.index = g0.index; g.setAttribute('position', g0.attributes.position); g.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(big.flat()), 4)); g.instanceCount = D
  const drops = mesh(g, new Shader({
    uniforms: { ...S.sky, uTime: S.uTime, uPres: u.uPres, uKey: S.uKey, ...un }, ...OVER,
    vertexShader: DROP + /* glsl */`attribute vec4 iA; uniform float uTime; varying vec3 vW,vN,vC; varying float vR,vF;
      void main(){ float r, y=mod(-fallen(iA,r),${f(H)}); vec3 c=vec3(iA.x,${f(SEA_Y)}+y,iA.y); float s=iA.w; vec3 p=position*s; p.xz*=mix(1.,.42,r); p.y*=mix(1.+.05*sin(uTime*2.+iA.z*40.),9.,r); // a falling drop is a line, a waiting one is round
        vF=smoothstep(0.,.25,y)*smoothstep(${f(H)},${f(H - .8)},y); vN=normalize(vec3(position.x,position.y*mix(1.,.15,r),position.z)); vC=c; vW=c+p; vR=r; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
    fragmentShader: NOISE + SKY + /* glsl */`uniform vec3 uKey; uniform float uPres; varying vec3 vW,vN,vC; varying float vR,vF;
      void main(){ vec3 V=normalize(cameraPosition-vW), N=normalize(vN); float nv=max(dot(N,V),0.), fr=pow(1.-nv,3.); vec3 across=N-V*nv;
        vec3 d=normalize(-V-across*1.55); vec3 c=d.y>0.?skyBase(d)*1.5:skyBase(vec3(d.x,-d.y*.6,d.z))*.45; // the whole world, upside down
        vec3 to=normalize(vec3(0.,${f(SEA_Y + 1.0 * SZ)},0.)-vC); float seen=max(dot(d,to),0.); c+=vec3(1.,.66,.36)*(pow(seen,42.)*1.5+pow(seen,6.)*.20);
        vec3 R=reflect(-V,N); c+=skyBase(vec3(R.x,abs(R.y),R.z))*fr*1.3+vec3(.75,.85,1.)*fr*.30+vec3(1.,.97,.92)*pow(max(dot(R,uKey),0.),60.)*1.6;
        float a=mix(.90,.0,vR), k=vF*smoothstep(.2,1.,uPres); c=mix(c,vec3(.62,.76,.95)*(.10+.12*fr),vR); gl_FragColor=vec4(c*k,a*k); }`
  }), 5)
  const you = makeYou(fig.geo, S, u), U = you.u, glow = makeGlow(u, S, { rays: .35 }); you.scale.setScalar(SZ); you.position.set(0, SEA_Y + .93 * SZ, 0); U.uBody.value.set('#1a2440'); U.uRim.value.set('#a8c8f0'); glow.position.set(0, SEA_Y + 1.04 * SZ, .02); group.add(you, glow, drops)
  // the fine rain, each drop drawn by a handful of points, and the crowns where they land
  const M = 2300, fine = Array.from({ length: M }, (_, i) => { const [x, z] = i < M * .30 ? spot(.44, NEAR) : spot(NEAR, 6.2); return [x, z, Math.random(), .5 + .5 * Math.random()] })
  for (let i = 0; i < N; i++) {
    if (!(i & 4095)) await breathe(); const k = Math.random()
    if (k < .56) { const q = fine[Math.random() * M | 0], d = ball(); set(A, i, ...q); set(B, i, d[0], d[1], d[2], 0) }
    else if (k < .90) { const q = Math.random() < .5 ? big[Math.random() * D | 0] : fine[Math.random() * M | 0]; set(A, i, q[0], q[1], q[2], q[3]); set(B, i, Math.random() * TAU, Math.random(), Math.random(), 1) }
    else { set(A, i, gauss() * 3, Math.random() * 4.6 - 1.3, gauss() * 2.6, 0); set(B, i, Math.random(), Math.random(), Math.random(), 2) }
  }
  const scene = {
    A, B, group, turn: 0, quiet: 1, rain: 0, uniforms: un,
    glsl: DROP + /* glsl */`
      void scene(){ float k=aB.w, r; S=.0078; K=.3;
        if(k<.5){ float y=mod(-fallen(aA,r),${f(H)}); vec3 c=vec3(aA.x,${f(SEA_Y)}+y,aA.y); float s=.0085*aA.w; vec3 d=aB.xyz; P=c+vec3(d.x*s*mix(1.,.35,r),d.y*mix(s,.15*aA.w,r),d.z*s*mix(1.,.35,r));
          float top=smoothstep(-.6,.9,d.y); vec3 still=mix(vec3(1.,.72,.44),vec3(.72,.86,1.),top)*(.16+.55*pow(abs(d.y),3.)+1.6*pow(aSeed.w,14.)); C=mix(still,vec3(.52,.68,.92)*(.10+.10*top),r)*smoothstep(0.,.12,y)*smoothstep(${f(H)},${f(H - .9)},y); S=.0068; }
        else if(k<1.5){ // a drop that has just landed: a ring, and a crown of smaller drops
          float w=fallen(aA,r), age=mod(w,${f(H)})/${f(FALL)}, a=aB.x, life=1.-smoothstep(.0,.95,age); float ring=step(aB.y,.62); 
          if(ring>.5){ float R=.03+age*.34; float two=step(.6,aB.z); R*=1.-.38*two; P=vec3(aA.x+cos(a)*R,${f(SEA_Y + .012)},aA.y+sin(a)*R); C=vec3(.66,.80,1.)*(.10+.42*pow(aSeed.w,3.))*life*life*(1.-.5*two); S=.0066; }
          else { float v=.30+.45*aB.z, n=floor(a*1.6), an=n/1.6+.3*aA.z; float t=age, h=v*1.5*t-3.2*t*t; P=vec3(aA.x+cos(an)*(.02+v*.22*t),${f(SEA_Y + .01)}+max(h,0.),aA.y+sin(an)*(.02+v*.22*t))+(hash31(aSeed.x*91.)-.5)*.006; C=vec3(.80,.90,1.)*(.22+.5*aSeed.w)*step(.001,h)*step(t,.5); S=.0070; } }
        else { float tw=pow(.5+.5*sin(uTime*(.4+aB.x)+aB.y*70.),6.); P=aA.xyz+wob(aA.xyz,uTime*.2)*.2; C=mix(vec3(.7,.82,1.),vec3(1.,.82,.64),aB.z)*(.01+.30*tw*uOpen); }
        if(uMirror>.5&&P.y<${f(SEA_Y + .03)}) C*=0.; }`,
    update(t, dt, s) {
      const still = Math.pow(s.o, .6), a = Math.max(0, 1 - still), b = 1 - still * (1 - s.doubt) // close to you, and further out
      rate.value.set(a, b); clock.value.x += dt * FALL * a; clock.value.y += dt * FALL * b; scene.rain = s.pres * (.34 * b + .10 * a)
      const w = .95 + .05 * Math.sin(t * 1.3); U.uIn.value.set(0, SEA_Y + 1.05 * SZ, .02, .16 + .16 * s.o); U.uInC.value.set(1, .60, .32).multiplyScalar((.7 + 1.3 * s.o) * w); U.uOut.value.set(.3, 1.6, .6); U.uOutC.value.set(.6, .76, 1).multiplyScalar(.45)
      glow.scale.setScalar(1.6 + 1.2 * s.o); glow.u.uA.value = (.04 + .16 * s.o) * w
    }
  }
  return scene
}
