import * as THREE from 'three'
import { pair, set, gauss, breathe, makeYou, makeGlow, mesh, LIGHT, OVER, NOISE, Shader, V, SEA_Y, TAU, step, lerp, clamp } from '../../thinkers/kit.js'
import { SKY } from '../../glsl.js'

// Light comes in from one side: seven waves of different lengths, and not one of them has a colour. The whole picture is grey.
// Hold, and it begins in the head. The waves come out on the other side as colours, and the colour spreads from you, out over sea and sky.
// The objection: a piece of glass in your place. It sorts the waves just as well, and the colour stays without you.
const SZ = 1.06, HEAD = [0, SEA_Y + 1.56 * SZ, 0], WAVES = 7, LONG = 7.5, f = x => x.toFixed(3)
const UP = .66, DOWN = -.58 // how far the fan opens
const LIGHTS = /* glsl */`
  vec3 spectrum(float h){ float w=mix(408.,672.,h); vec3 c=vec3(exp(-sq((w-618.)/48.))+.42*exp(-sq((w-412.)/24.)),exp(-sq((w-541.)/38.)),exp(-sq((w-452.)/34.))); return c*vec3(1.,.86,1.05); }
  float lengthOf(float h){ return mix(.15,.46,h); }`

export async function build({ N, S, u, fig, world }) {
  const [A, B] = pair(N), group = new THREE.Group(), un = { uGlass: V(0), uHead: V(new THREE.Vector3(...HEAD)) }; await breathe()
  const WAY = LIGHTS + /* glsl */`uniform vec3 uHead; uniform float uTime;
    // a place on wave h, s along it (below zero: on its way in), and how far out to the side
    vec3 way(float h,float s,out float ph){ float L=lengthOf(h), k=6.2832/L; ph=k*(s-uTime*.62); float am=L*.118*smoothstep(0.,.55,abs(s)); float y=sin(ph)*am;
      if(s<0.) return uHead+vec3(s,(h-.5)*(.34+.17*min(-s,5.))+y,0.); float a=mix(${f(DOWN)},${f(UP)},h); vec2 d=vec2(cos(a),sin(a)); return uHead+vec3(d*s+vec2(-d.y,d.x)*y,0.)+vec3(0.,(h-.5)*.34*exp(-s*3.),0.); }`
  // ---- seven ribbons of light
  const n = 420, pos = [], idx = []; for (let w = 0; w < WAVES; w++) for (let i = 0; i <= n; i++) for (const z of [-1, 1]) { const t = i / n * 2 - 1, at = pos.length / 3; pos.push(w / (WAVES - 1), Math.sign(t) * Math.pow(Math.abs(t), 1.25), z); if (i < n && z < 0) idx.push(at, at + 1, at + 2, at + 2, at + 1, at + 3) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx)
  const ribbons = mesh(g, new Shader({
    uniforms: { ...un, uTime: S.uTime, uPres: u.uPres, uOpen: u.uOpen, uDoubt: u.uDoubt }, ...LIGHT, side: THREE.DoubleSide,
    vertexShader: WAY + /* glsl */`varying vec4 vS; varying vec3 vW; void main(){ float ph,h=position.x,s=position.y*${f(LONG)}; vec3 p=way(h,s,ph); float w=.11*mix(.35,1.,smoothstep(0.,1.6,abs(s))); p.z+=position.z*w+(h-.5)*.06; vS=vec4(h,s,position.z,ph); vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`.replaceAll('sq(', 'sqq(').replace('vec3 spectrum', 'float sqq(float x){ return x*x; } vec3 spectrum'),
    fragmentShader: NOISE + LIGHTS + /* glsl */`varying vec4 vS; varying vec3 vW; uniform float uTime,uPres,uOpen,uDoubt;
      void main(){ vec3 N=normalize(cross(dFdx(vW),dFdy(vW))), V=normalize(cameraPosition-vW); float h=vS.x, s=vS.y, e=abs(vS.z), face=abs(dot(N,V)); float sheet=pow(1.-face,2.)*.5+.16, rim=smoothstep(.80,1.,e)*.9+smoothstep(.10,.0,abs(e-.0))*.0;
        float on=s<0.?1.:smoothstep(0.,.5,s)*clamp((uOpen*9.-s)*.8,0.,1.); float far=smoothstep(${f(LONG)},3.,abs(s)); float pu=.6+.4*sin(vS.w);
        vec3 c=s<0.?vec3(.62,.66,.72):spectrum(h)*1.5; gl_FragColor=vec4(c*(sheet+rim)*pu*on*far*(s<0.?.42:.62)*smoothstep(.25,.9,uPres),0.); }`
  }), 4); group.add(ribbons)
  // ---- between them every other colour there is
  const fan = mesh(new THREE.PlaneGeometry(1, 1), new Shader({
    uniforms: { ...un, uTime: S.uTime, uPres: u.uPres, uOpen: u.uOpen }, ...LIGHT, side: THREE.DoubleSide,
    vertexShader: 'uniform vec3 uHead; varying vec2 v; void main(){ v=vec2((uv.x)*8.5,(uv.y-.5)*12.); gl_Position=projectionMatrix*viewMatrix*vec4(uHead+vec3(v,-.02),1.); }',
    fragmentShader: NOISE + LIGHTS + /* glsl */`varying vec2 v; uniform float uTime,uPres,uOpen; void main(){ float r=length(v), a=atan(v.y,v.x), h=(a+${f(-DOWN)})/${f(UP - DOWN)}; if(h<-.15||h>1.15) discard; float n=vnoise(vec3(a*26.,r*.5-uTime*.30,uTime*.1))*.6+vnoise(vec3(a*70.,r*.8-uTime*.5,4.))*.4;
      float e=smoothstep(-.15,.06,h)*smoothstep(1.15,.94,h); gl_FragColor=vec4(spectrum(clamp(h,-.08,1.08))*e*(.35+.9*n)*(.16/(r*.55+.35))*smoothstep(.1,.7,r)*clamp((uOpen*9.5-r)*.6,0.,1.)*smoothstep(8.3,4.,r)*smoothstep(.25,.9,uPres),0.); }`
  }), 3); group.add(fan)
  // ---- the glass
  const a = .70, tri = [0, 1, 2].map(i => [Math.sin(i / 3 * TAU) * a, Math.cos(i / 3 * TAU) * a]), D = .52, P = [], Nn = [], E = []
  const face = (q, m, e) => q.forEach((p, i) => { P.push(...p); Nn.push(...m); E.push(...e[i]) })
  for (const s of [1, -1]) face([0, 1, 2].map(i => [...tri[i], s * D]), [0, 0, s], [[1, 0, 0], [0, 1, 0], [0, 0, 1]])
  for (let i = 0; i < 3; i++) { const p = tri[i], q = tri[(i + 1) % 3], m = [(p[0] + q[0]) / a, (p[1] + q[1]) / a, 0]; const c = [[...p, D], [...q, D], [...q, -D], [...p, -D]], e = [[0, 0, 9], [1, 0, 9], [1, 1, 9], [0, 1, 9]]; face([c[0], c[1], c[2]], m, [e[0], e[1], e[2]]); face([c[0], c[2], c[3]], m, [e[0], e[2], e[3]]) }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); pg.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); pg.setAttribute('aE', new THREE.Float32BufferAttribute(E, 3))
  const glass = mesh(pg, new Shader({
    uniforms: { ...un, ...S.sky, uTime: S.uTime, uKey: S.uKey, uPres: u.uPres, uOpen: u.uOpen }, ...OVER, side: THREE.DoubleSide,
    vertexShader: 'attribute vec3 aE; uniform vec3 uHead; varying vec3 vW,vN,vE; void main(){ vec3 p=position*.98; vW=p+uHead+vec3(0.,-.04,0.); vN=normal; vE=aE; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
    fragmentShader: NOISE + SKY + LIGHTS + /* glsl */`varying vec3 vW,vN,vE; uniform vec3 uKey,uHead; uniform float uPres,uGlass;
      void main(){ vec3 V=normalize(cameraPosition-vW), N=normalize(vN); if(dot(N,V)<0.) N=-N; float fr=pow(1.-max(dot(N,V),0.),3.); float d=vE.z<5.?min(vE.x,min(vE.y,vE.z))*1.05:min(min(vE.x,1.-vE.x)*1.2,min(vE.y,1.-vE.y)*1.0); float line=smoothstep(.020,.004,d), soft=exp(-d*16.);
        vec3 r=reflect(-V,N), t=refract(-V,N,.66); vec3 c=skyBase(vec3(t.x,abs(t.y)*.7+.02,t.z))*.34+skyBase(vec3(r.x,abs(r.y),r.z))*(.10+.9*fr)+vec3(.85,.93,1.)*pow(max(dot(N,normalize(uKey+V)),0.),40.)*.5;
        vec3 q=vW-uHead; float h=clamp(.5+q.y*1.05+q.x*.0,0.,1.); c+=spectrum(h)*smoothstep(-.1,.45,q.x)*exp(-abs(q.y)*2.)*.22; c+=vec3(.9,.96,1.)*(line*.85+soft*.10);
        float n=vnoise(vW*8.)*.6+vnoise(vW*24.)*.4, x=uGlass*1.25-n*.95-.12; if(x<0.) discard; c+=vec3(1.,.9,.8)*sq(1.-smoothstep(0.,.14,x))*1.2; gl_FragColor=vec4(c,.30+.5*fr+.5*line); }`
  }), 3); group.add(glass)

  const you = makeYou(fig.geo, S, u), U = you.u, glow = makeGlow(u, S, { rays: .5 }); you.scale.setScalar(SZ); you.position.set(0, SEA_Y + .93 * SZ, 0); you.rotation.y = -Math.PI / 2 + .22; U.uBody.value.set('#2a2c34'); U.uRim.value.set('#d4d8e0'); glow.position.set(...HEAD); group.add(you, glow)
  for (let i = 0; i < N; i++) {
    if (!(i & 4095)) await breathe(); const k = Math.random()
    if (k < .20) { set(A, i, (Math.random() * WAVES | 0) / (WAVES - 1), Math.random(), (Math.random() - .5) * .30, 0); set(B, i, gauss() * .006, gauss() * .006, Math.random(), Math.random()) }
    else if (k < .62) { set(A, i, Math.random(), Math.pow(Math.random(), .7), gauss() * .10, 1); set(B, i, gauss(), gauss(), Math.random(), Math.random()) }
    else { const r = 1 + 5 * Math.cbrt(Math.random()), z = Math.random() * 2 - 1, t = Math.random() * TAU, q = Math.sqrt(1 - z * z); set(A, i, Math.cos(t) * q * r * 1.2, Math.abs(z) * r * .7 - 1.2, Math.sin(t) * q * r - 1, 2); set(B, i, Math.random(), Math.random(), Math.random(), Math.random()) }
  }
  const v = new THREE.Vector3(); let warm = 0
  const self = {
    A, B, group, turn: 0, quiet: 1, hue: [.5, .5, -.3], uniforms: un,
    glsl: WAY.replace('uniform float uTime;', '') + /* glsl */`
      void scene(){ S=.0064; K=.5; M=.25; float ph;
        if(aA.w<.5){ float s=mix(-${f(LONG)},${f(LONG)},fract(aA.y+uTime*${f(.62 / (2 * LONG))})); P=way(aA.x,s,ph)+vec3(0.,aB.x,aA.z*mix(.35,1.,smoothstep(0.,1.6,abs(s)))); float on=s<0.?1.:smoothstep(.05,.5,s)*clamp((uOpen*9.-s)*.8,0.,1.); float big=pow(aB.z,8.); C=(s<0.?vec3(.55,.60,.68):spectrum(aA.x)*1.8)*(.03+.9*big)*on*smoothstep(${f(LONG)},3.,abs(s)); S=.0054+.0060*big; }
        else if(aA.w<1.5){ float s=fract(aA.y+uTime*(.035+.03*aB.w))*${f(LONG)}; float a=mix(${f(DOWN - .03)},${f(UP + .03)},aA.x); float r=s*(1.+.02*aB.x); P=uHead+vec3(cos(a)*r,sin(a)*r,aA.z*(.3+s*.5)); P+=wob(P,uTime*.3)*.05*s; float tw=pow(.5+.5*sin(uTime*(.7+aB.z*2.)+aB.w*80.),5.); C=spectrum(aA.x)*(.020+.55*tw*aSeed.w*aSeed.w)*smoothstep(.2,1.,s)*clamp((uOpen*9.-s)*.8,0.,1.)*smoothstep(${f(LONG)},3.,s); S=.0056+.0040*tw; }
        else { vec3 q=aA.xyz+wob(aA.xyz,uTime*.16)*.35; P=q; float tw=pow(.5+.5*sin(uTime*(.4+aB.x)+aB.y*70.),8.); float a=atan(q.y-uHead.y,q.x); vec3 col=mix(spectrum(aB.z),vec3(1.),.25); C=col*(.005+.34*tw*aB.w)*smoothstep(.4,1.2,length(q-uHead)); if(P.y<${f(SEA_Y)}) C*=0.; }
      }`,
    update(t, dt, s) {
      const d = s.doubt, o = s.o; un.uGlass.value = step(.30, 1, d); U.uShow.value = 1 - step(.0, .62, d); v.set(...HEAD).project(s.w.cam); self.hue[0] = v.x * .5 + .5; self.hue[1] = v.y * .5 + .5; self.hue[2] = lerp(-.30, 2.3, Math.pow(s.open, 1.35))
      warm += ((s.w.st.att > .3 ? 1 : 0) - warm) * (1 - Math.exp(-dt * 2)); const b = .9 + .1 * Math.sin(t * 2.1)
      U.uIn.value.set(...HEAD, .24); U.uInC.value.set(1, .70, .46).multiplyScalar((.10 + 1.25 * o) * b); U.uOut.value.set(HEAD[0] - 1.1, HEAD[1], .35); U.uOutC.value.set(.8, .86, .95).multiplyScalar(.9); U.uBody.value.setRGB(lerp(.024, .070, o), lerp(.026, .022, o), lerp(.034, .060, o)); U.uRim.value.setRGB(lerp(.66, 1, o), lerp(.69, .62, o), lerp(.75, .66, o))
      glow.scale.setScalar(lerp(.6, 1.7, o)); glow.u.uC.value.setRGB(1, lerp(.95, .80, o), lerp(.95, .58, o)); glow.u.uA.value = (.05 + .17 * o) * b * (1 - .75 * d)
    }
  }
  return self
}
