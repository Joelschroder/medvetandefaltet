import * as THREE from 'three'
import { pair, set, gauss, ball, breathe, makeYou, makeGlow, mesh, OVER, NOISE, Shader, V, SEA_Y, TAU, step, lerp, clamp, rng } from '../../thinkers/kit.js'
import { sculpt, scatter, cap, ell, smin } from '../sculpt.js'

// Six sit in a ring on the water and throw a ball of light. You are asked to count the throws.
// Hold, and the world narrows to the ball. Somebody tall walks straight through the ring. When the light comes back they stand there.
// The objection: the water kept every footstep, and all six had looked right at them. Something in you saw.
const R = 1.52, SZ = .36, TALL = 1.02, Z = -.12, FLY = .78, REST = .34, LONG = FLY + REST, STEP = .40, f = x => x.toFixed(3)
const SIX = Array.from({ length: 6 }, (_, i) => { const a = (i + .5) / 6 * TAU; return [Math.cos(a) * R, Math.sin(a) * R * .92] })
const WORDS = ['Inget', 'Ett', 'Två', 'Tre', 'Fyra', 'Fem', 'Sex', 'Sju', 'Åtta', 'Nio', 'Tio', 'Elva', 'Tolv', 'Tretton', 'Fjorton', 'Femton', 'Sexton', 'Sjutton', 'Arton', 'Nitton', 'Tjugo']
const tall = (X, y, z) => { const x = Math.abs(X) // thin as an evening shadow, feet together. The shader makes it walk.
  let d = ell(x, y, z, 0, 1.565, .012, .060, .086, .074); d = smin(d, cap(x, y, z, [0, 1.34, -.012], [0, 1.50, .0], .027, .024), .03); d = smin(d, cap(x, y, z, [0, .94, 0], [0, 1.27, -.012], .060, .080), .05)
  d = smin(d, cap(x, y, z, [0, 1.305, -.012], [.155, 1.285, -.012], .034, .030), .05); d = smin(d, ell(x, y, z, 0, .90, 0, .084, .075, .058), .05)
  let l = cap(x, y, z, [.052, .88, 0], [.060, .46, .012], .050, .033); l = smin(l, cap(x, y, z, [.060, .46, .012], [.060, .06, -.012], .033, .021), .02); l = smin(l, cap(x, y, z, [.060, .024, -.030], [.068, .018, .125], .023, .016), .02); d = smin(d, l, .025)
  let a = cap(x, y, z, [.166, 1.285, -.012], [.190, 1.02, -.02], .030, .022); a = smin(a, cap(x, y, z, [.190, 1.02, -.02], [.186, .76, .03], .022, .015), .015); a = smin(a, ell(x, y, z, .186, .70, .036, .017, .050, .024), .015); return smin(d, a, .015) }

export async function build({ N, S, u, fig, world }) {
  const [A, B] = pair(N), group = new THREE.Group(), rnd = rng(11)
  // ---- the order of the throws: always to somebody else, and never straight back
  const order = [0]; for (let i = 1; i < 64; i++) { let k; do k = rnd() * 6 | 0; while (k === order[i - 1] || k === order[i - 2] || Math.abs(k - order[i - 1]) === 5 && rnd() < .7 || Math.abs(k - order[i - 1]) === 1 && rnd() < .6); order.push(k) }
  const hand = k => { const [x, z] = SIX[order[((k % 64) + 64) % 64]]; return [x * .86, SEA_Y + .62 * SZ / .36 * .62, z * .86] }
  // ---- six around the ring
  const folk = makeYou(fig.crowd, S, u, { instances: 6, local: 1 }), F = folk.u, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0)
  SIX.forEach(([x, z], i) => folk.setMatrixAt(i, m4.compose(new THREE.Vector3(x, SEA_Y + .93 * SZ, z), q.setFromAxisAngle(up, Math.atan2(-x, -z)), new THREE.Vector3(SZ, SZ, SZ)))); F.uIn.value.set(0, .1, 0, .3); group.add(folk)
  // ---- and the one who walks
  const geo = await sculpt(tall, [-.25, -.02, -.12], [.25, 1.70, .18], .0125), un = { uStep: V(0), uStride: V(0), uSeen: V(0), uAt: V(new THREE.Vector3()), uBall: V(new THREE.Vector3()), uBallC: V(new THREE.Color()), uTurn: V(0) }
  const WALK = /* glsl */`uniform float uStep,uStride,uTurn; uniform vec3 uAt;
    vec3 walk(vec3 p,bool dir){ float s=sign(p.x), leg=smoothstep(.96,.80,p.y)*(1.-smoothstep(.12,.15,abs(p.x))*step(.66,p.y)), arm=smoothstep(.135,.165,abs(p.x))*smoothstep(.60,.68,p.y); float a=s*sin(uStep)*.50*uStride; vec3 o=p;
      float al=a*leg; vec2 h=vec2(.90,0.); vec2 d=dir?o.yz:o.yz-h; float knee=uStride*max(0.,-s*cos(uStep))*.75*smoothstep(.50,.40,p.y); d=mat2(cos(al),sin(al),-sin(al),cos(al))*d; o.yz=dir?d:d+h; if(!dir) o.z-=knee*(.46-min(p.y,.46))*.9, o.y+=knee*(.46-min(p.y,.46))*.18;
      float aa=-a*.8*arm; h=vec2(1.28,0.); d=dir?o.yz:o.yz-h; d=mat2(cos(aa),sin(aa),-sin(aa),cos(aa))*d; o.yz=dir?d:d+h; float c=cos(uTurn), n=sin(uTurn); o.xz=vec2(c*o.x+n*o.z,-n*o.x+c*o.z); return dir?o:o*${f(TALL)}+uAt+vec3(0.,.014*abs(cos(uStep))*uStride,0.); }`
  const who = mesh(geo, new Shader({
    uniforms: { ...un, uTime: S.uTime, uKey: S.uKey, uKeyCol: S.uKeyCol, uPres: u.uPres, uDoubt: u.uDoubt }, ...OVER, depthWrite: true,
    vertexShader: WALK + 'varying vec3 vW,vN,vO; void main(){ vO=position; vW=walk(position,false); vN=walk(normal,true); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
    fragmentShader: NOISE + /* glsl */`varying vec3 vW,vN,vO; uniform vec3 uKey,uKeyCol,uBall,uBallC; uniform float uTime,uSeen,uPres,uDoubt;
      void main(){ vec3 N=normalize(vN), V=normalize(cameraPosition-vW); float nv=max(dot(N,V),0.), fr=pow(1.-nv,2.6);
        vec3 c=vec3(.006,.008,.018)+vec3(.22,.30,.60)*fr*(.10+.9*uSeen)+uKeyCol*pow(max(dot(N,normalize(uKey+V)),0.),40.)*(.02+.4*uSeen);
        vec3 e=uBall-vW; float l=length(e); c+=uBallC*(max(dot(N,e/l),0.)*.35+fr*.5)/(1.+l*l*5.)*.40; // the ball does light them as it passes, for whoever sees it
        // a night sky inside
        vec3 g=vO*46.+vec3(0.,uTime*.25,0.), i=floor(g); float h=hash13(i); vec3 r=fract(g)-.5; float st=step(.80,h)*exp(-dot(r,r)*26.)*(.5+.5*sin(uTime*(1.+2.*h)+h*80.)); c+=mix(vec3(.7,.82,1.),vec3(1.,.8,.55),fract(h*37.))*st*uSeen*3.2;
        c+=vec3(1.,.60,.30)*exp(-distance(vO,vec3(0.,1.16,0.))*9.)*uSeen*.50*(.5+.5*nv);
        gl_FragColor=vec4(c*smoothstep(.3,.9,uPres),1.); }`
  }), 3); group.add(who)
  const glow = makeGlow(u, S, { rays: .2 }), halo = makeGlow(u, S, { rays: .9 }); halo.renderOrder = 1; halo.material.depthTest = true; group.add(glow, halo)
  // ---- motes: the ball with its tail, footsteps, looks, and the air
  const pts = scatter(geo, 9000), steps = Math.ceil(3.5 / STEP), passes = V(Array.from({ length: 8 }, () => new THREE.Vector4())), T = V(0)
  for (let i = 0; i < N; i++) {
    if (!(i & 4095)) await breathe(); const k = Math.random()
    if (k < .22) { const d = ball(); set(A, i, ...d, Math.pow(Math.random(), 1.7)); set(B, i, Math.random(), Math.random(), 0, 0) } // age in w
    else if (k < .50) { const n = Math.random() * steps | 0, a = Math.random() * TAU; set(A, i, -3.5 + (n + .5) * STEP, Z + (n & 1 ? .07 : -.07), a, .05 + .30 * Math.sqrt(Math.random())); set(B, i, Math.random(), n / steps, 0, 1) }
    else if (k < .64) { const n = Math.random() * 6 | 0; set(A, i, SIX[n][0], SIX[n][1], Math.random(), Math.random()); set(B, i, gauss() * .006, gauss() * .006, gauss() * .006, 2) }
    else if (k < .74) { const j = (Math.random() * 9000 | 0) * 6; set(A, i, pts[j], pts[j + 1], pts[j + 2], Math.random()); set(B, i, pts[j + 3], pts[j + 4], pts[j + 5], 3) }
    else if (k < .88) { const n = Math.random() * 6 | 0, j = Math.random() * fig.pos.length / 3 | 0, a = Math.atan2(-SIX[n][0], -SIX[n][1]), x = fig.pos[j * 3] / 1.12, y = (fig.pos[j * 3 + 1] + .06) / 1.12, z = fig.pos[j * 3 + 2] / 1.12; set(A, i, SIX[n][0] + (Math.cos(a) * x + Math.sin(a) * z) * SZ, SEA_Y + (.93 + y) * SZ, SIX[n][1] + (-Math.sin(a) * x + Math.cos(a) * z) * SZ, Math.random()); const nx = fig.nrm[j * 4] / 127, nz = fig.nrm[j * 4 + 2] / 127; set(B, i, Math.cos(a) * nx + Math.sin(a) * nz, fig.nrm[j * 4 + 1] / 127, -Math.sin(a) * nx + Math.cos(a) * nz, 4) }
    else { set(A, i, gauss() * 3, Math.random() * 4.2 - 1.3, gauss() * 2.6 - .6, 0); set(B, i, Math.random(), Math.random(), Math.random(), 5) }
  }
  let clock = 0, count = 0, began = -1, way = 0, out = 0, was = 0, foot = -1, narrow = 0
  const self = {
    A, B, group, turn: 0, quiet: 1, uniforms: { ...un, uP: passes, uT: T }, dim: 0, rang: { n: 0, m: 8, g: .03 },
    enter() { way = out = 0; began = -1; foot = -1; count = 0 },
    says: s => un.uSeen.value > .3 && count && s.open > .3 ? `${WORDS[count] ?? count} kast. Och någon gick rakt igenom. Såg du det?` : '',
    glsl: WALK + /* glsl */`
      uniform vec4 uP[8]; uniform float uT,uSeen; uniform vec3 uBall;
      vec3 throwAt(float t){ float k=floor(t/${f(LONG)}), x=clamp((t/${f(LONG)}-k)*${f(LONG / FLY)},0.,1.); int i=int(k-uP[0].w+.5); i=clamp(i,0,6); vec3 a=uP[i].xyz,b=uP[i+1].xyz; return mix(a,b,x)+vec3(0.,(.34+.16*length(b-a))*4.*x*(1.-x),0.); }
      void scene(){ float k=aB.w; S=.0072; K=.35; M=mix(1.,.35,uOpen);
        if(k<.5){ float a=aA.w; vec3 b=throwAt(uT-a*.62); P=b+aA.xyz*(.030+.055*a)*(.4+.6*aB.x)+wob(b*3.+aA.xyz,uTime)*.02*a; float g=pow(1.-a,2.2); C=mix(vec3(1.,.48,.20),vec3(1.,.86,.66),g)*(.02+.34*g)*(.3+aSeed.w); S=mix(.0105,.0058,a); }
        else if(k<1.5){ // footsteps: rings that the water still carries
          float at=aA.x, on=uDoubt*smoothstep(0.,.25,uDoubt*1.5-aB.y); float w=fract(aB.x*.999+uTime*.10), r=aA.w*(.35+.9*w); P=vec3(at+cos(aA.z)*r,${f(SEA_Y + .012)}+.004*aSeed.w,aA.y+sin(aA.z)*r*.9); float ring=pow(.5+.5*cos(r*72.-uTime*1.6),5.); C=vec3(1.,.70,.40)*(.06+.60*ring)*exp(-r*3.4)*on*(.3+aSeed.w)*2.6; S=.0072; }
        else if(k<2.5){ // everybody's look had met them
          vec3 a=vec3(aA.x*.90,${f(SEA_Y + 1.58 * SZ)},aA.y*.90), b=uAt+vec3(0.,1.42*${f(TALL)},0.); float t=aA.z; P=mix(a,b,t)+aB.xyz+vec3(0.,.10*sin(t*3.1416),0.); float pu=pow(.5+.5*sin((t*1.2-uTime*.22)*TAU+aA.x*3.),10.); C=vec3(.52,.68,1.)*(.016+.26*pu)*uDoubt*smoothstep(0.,.06,t)*(.4+aSeed.w); S=.0058; }
        else if(k<3.5){ vec3 n=walk(aB.xyz,true); P=walk(aA.xyz,false)+n*.006; vec3 v=normalize(cameraPosition-P); float rim=pow(1.-abs(dot(n,v)),2.); float tw=.5+.5*sin(uTime*(1.+2.*aSeed.x)+aSeed.y*80.); C=mix(vec3(.62,.76,1.),vec3(1.,.80,.56),aSeed.w)*(.04+rim)*uSeen*.24*tw; S=.0062; }
        else if(k<4.5){ P=aA.xyz+aB.xyz*.003; vec3 v=normalize(cameraPosition-P), e=uBall-P; float rim=pow(1.-abs(dot(aB.xyz,v)),2.2), l=length(e); C=vec3(1.,.74,.48)*(max(dot(aB.xyz,e/l),0.)*.6+rim)*.34/(1.+l*l*2.4)+mix(vec3(.5,.62,1.),vec3(1.,.8,.6),aSeed.w)*rim*.035*(.25+uSeen); S=.0060; }
        else { float tw=pow(.5+.5*sin(uTime*(.4+aB.x)+aB.y*70.),6.); P=aA.xyz+wob(aA.xyz,uTime*.25)*.25; C=mix(vec3(.55,.68,1.),vec3(1.,.82,.62),aB.z)*(.010+.26*tw)*(.25+.75*uSeen+.4*(1.-uOpen)); }
        if(P.y<${f(SEA_Y)}) C*=0.; }`,
    update(t, dt, s) {
      const o = s.open, d = s.doubt; clock += dt; T.value = clock + 8 * LONG; const k0 = Math.floor(T.value / LONG) - 2; for (let i = 0; i < 8; i++) { const h = hand(k0 + i); passes.value[i].set(h[0], h[1], h[2], k0) }
      // where the ball is now
      const k = Math.floor(T.value / LONG), x = clamp((T.value / LONG - k) * LONG / FLY), a = hand(k), b = hand(k + 1), len = Math.hypot(b[0] - a[0], b[2] - a[2]), bp = un.uBall.value.set(lerp(a[0], b[0], x), a[1] + (.34 + .16 * len) * 4 * x * (1 - x), lerp(a[2], b[2], x))
      if (k !== self.k) { self.k = k; self.rang.n++; self.rang.m = [8, 9, 10, 12, 40 / 3, 16][order[k % 64]]; self.rang.g = .016 + .02 * (1 - narrow * .2); if (began >= 0 && un.uSeen.value < .3) count = k - began }
      // somebody comes: in while you look at the ball, and on again when you let go
      const rising = o > was + 1e-5 || s.w.doubt; was = o; if (began < 0 && o > .03) { began = k; count = 0 } if (o < .02 && !s.w.doubt) { if (way > 0 && out <= 0) out = .001; else if (way <= 0) began = -1 }
      if (out > 0) { out += dt / 4.2; if (out >= 1) { out = 0; way = 0; began = -1; foot = -1 } } else way = Math.max(way, step(.10, .15, o) * clamp((o - .12) / .70)); if (s.w.doubt && out <= 0) way = Math.max(way, clamp(o * 1.2))
      if (!rising && way >= .999 && o < .30 && out <= 0) out = .001
      const px = out > 0 ? out * 4.6 : lerp(-3.5, 0, way), moving = out > 0 || (way > 0 && way < .999) ? 1 : 0; un.uStride.value += (moving - un.uStride.value) * (1 - Math.exp(-dt * 6)); un.uStep.value = px / STEP * Math.PI
      un.uAt.value.set(px, SEA_Y, Z); who.visible = way > 0; un.uTurn.value = lerp(Math.PI / 2, .12, step(.985, 1, way) * (out > 0 ? 0 : 1)) // facing where they walk, then towards you
      if (self.tu === undefined) self.tu = un.uTurn.value; self.tu += (un.uTurn.value - self.tu) * (1 - Math.exp(-dt * 2.2)); un.uTurn.value = self.tu
      const n = Math.floor(px / STEP); if (moving && n !== foot) { foot = n; s.w.ripple(px, Z, .09) } // the water feels every step
      const seen = un.uSeen.value = step(.90, 1, way) * step(.80, .97, o) * (out > 0 ? 1 - step(0, .5, out) : 1); narrow = step(.02, .28, o) * (1 - seen) * (1 - d); self.dim = .93 * narrow
      // the ball is the only lamp while you follow it
      const w = .9 + .1 * Math.sin(t * 9); un.uBallC.value.setRGB(1, .62, .32).multiplyScalar(1.5 * w); F.uOut.value.copy(bp); F.uOutC.value.set(1, .60, .30).multiplyScalar(1.35 * w); F.uBody.value.setRGB(.10, .14, .26).multiplyScalar(1 - .86 * narrow); F.uRim.value.setRGB(.50, .62, 1).multiplyScalar(1 - .90 * narrow); F.uInC.value.set(1, .58, .30).multiplyScalar(.10 + .30 * seen)
      glow.position.copy(bp); glow.scale.setScalar(.80 + .25 * narrow); glow.u.uA.value = .20 * w; halo.position.set(px, SEA_Y + 1.25, Z - .25); halo.scale.setScalar(5.4); halo.u.uC.value.setRGB(.62, .70, 1); halo.u.uA.value = .17 * seen * (1 - .35 * d)
    }
  }
  return self
}
