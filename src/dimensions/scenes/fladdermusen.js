import * as THREE from 'three'
import { pair, set, gauss, ball, breathe, grow, sampler, rng, mesh, makeGlow, LIGHT, OVER, Shader, V, SEA_Y, TAU, step, lerp } from '../../thinkers/kit.js'

// Night, and nothing to see. The bat calls, and the call spreads as a shell. Where it meets something, that something lights up for a moment and sends a little of it back.
// Hold, and the calls come closer together, until the echoes are a world.
// The objection: the light inside goes out. The calls go on, the echoes come back, the bat finds its way. Is there anybody it is like something for?
const CALLS = 10, SPEED = 2.5, X = .46, Y = .40, SC = .86
const f = x => x.toFixed(3)
// the wing, seen from above: x outwards, y towards the head
const J = { shoulder: [.06, .10], elbow: [.27, -.03], wrist: [.45, .19], f2: [.80, .22], f3: [1.12, .03], f4: [.86, -.33], f5: [.50, -.42], foot: [.07, -.36], hip: [.05, -.20] }
// how a wing beats. p: x outwards, y along the body, z out of the wing. The outer half comes a little after the inner.
const FLAP = /* glsl */`
  uniform float uBeat;
  vec3 flap(vec3 p,float side,out vec3 up){ float a=.16+.62*sin(uBeat), b=.12+.58*sin(uBeat-1.15), x=p.x, k=smoothstep(.30,.62,x), t=a*min(x,.45)/.45*.55+a*.45+b*k; float fold=1.-.13*k*(.5+.5*cos(uBeat));
    vec3 q=vec3(cos(a)*min(x,.45),p.y,sin(a)*min(x,.45)); float r=max(x-.45,0.)*fold; q+=vec3(cos(a+b*k)*r,0.,sin(a+b*k)*r); q.z+=p.z+.05*sin(uBeat+1.6)*smoothstep(.0,-.4,p.y)*smoothstep(0.,.3,x); up=vec3(-sin(t)*side,0.,cos(t)); q.x*=side; return q; }
`
// how bright a place is, given how long ago each call left: the shell goes past, and what it touched rings on
const ECHO = /* glsl */`
  uniform float uAge[${CALLS}]; uniform vec3 uBat; uniform float uRing;
  float echo(float d){ float e=0.; for(int i=0;i<${CALLS};i++){ float x=uAge[i]-d/${f(SPEED)}; e+=step(0.,x)*(exp(-x*uRing)+.8*exp(-x*22.)); } return e; }
`
export async function build({ N, S, u, world }) {
  const [A, B] = pair(N), R = rng(41), age = V(new Float32Array(CALLS).fill(99)), bat = V(new THREE.Vector3(0, X, 0)), ringK = V(2), beat = V(0), turn = V(new THREE.Matrix3()), moth = V(new THREE.Vector3()), soul = V(1), un = { uAge: age, uBat: bat, uRing: ringK, uBeat: beat, uTurn: turn, uMoth: moth, uSoul: soul }
  // ---- the forest: trunks out of the still water, on all sides but the one you look from
  const seg = [], tips = []; await breathe()
  const opt = { turn: .16, up: .015, fork: (k, r) => k < 1 ? 3 : 2 + (r() < .3), spread: .62, shrink: .66, deep: 4, n: 6 }
  for (const [a, r, h] of [[-.62, 2.3, 1.5], [.70, 2.1, 1.35], [1.45, 1.75, 1.2], [-1.42, 1.9, 1.3], [2.35, 2.2, 1.6], [-2.3, 2.5, 1.7], [3.05, 3.1, 1.9], [-1.86, 3.6, 1.9], [1.9, 3.6, 1.8], [-2.75, 4.2, 2.1], [2.7, 4.3, 2.0]]) { const t = grow(R, [Math.sin(a) * r, SEA_Y - .02, Math.cos(a) * r], [-.10 * Math.sin(a), 1, -.10 * Math.cos(a)], h * .82, .058 * h / 1.4, opt); seg.push(...t.seg); tips.push(...t.tips) }
  const draw = sampler(seg, .012)
  // reeds and stones by the water's edge
  const reeds = Array.from({ length: 420 }, () => { const a = R() * TAU, r = 1.3 + 3.2 * R(); return [Math.sin(a) * r, Math.cos(a) * r * (Math.cos(a) > .4 ? .55 : 1), .18 + .5 * R() * R(), R() * TAU, .1 + .25 * R()] })
  const stones = Array.from({ length: 16 }, () => { const a = R() * TAU, r = 1.0 + 2.6 * R(); return [Math.sin(a) * r, Math.cos(a) * r * (Math.cos(a) > .4 ? .6 : 1), .07 + .15 * R()] })
  // ---- the bat's own points: fur, ears, the fingers of the wing
  const bones = [['shoulder', 'elbow', .020], ['elbow', 'wrist', .016], ['wrist', 'f2', .008], ['wrist', 'f3', .009], ['wrist', 'f4', .008], ['wrist', 'f5', .009], ['foot', 'f5', .004]]
  for (let i = 0; i < N; i++) {
    if (!(i & 4095)) await breathe(); const k = Math.random()
    if (k < .50) { const [p, d, s] = draw(); set(A, i, ...p, .55 + .45 * Math.min(1, s.k / 3)); set(B, i, ...d, 0) }
    else if (k < .62) { const t = tips[Math.random() * tips.length | 0], d = ball(.15 * Math.cbrt(Math.random())); set(A, i, t.p[0] + d[0], t.p[1] + d[1] * .7, t.p[2] + d[2], 1.15); const m = Math.hypot(...d) || 1; set(B, i, d[0] / m, d[1] / m, d[2] / m, 0) } // leaves
    else if (k < .70) { const q = reeds[Math.random() * reeds.length | 0], t = Math.random(); set(A, i, q[0] + Math.sin(q[3]) * q[4] * t * t, SEA_Y + q[2] * t, q[1] + Math.cos(q[3]) * q[4] * t * t, .8); set(B, i, 0, 1, 0, 0) }
    else if (k < .73) { const q = stones[Math.random() * stones.length | 0], d = ball(); set(A, i, q[0] + d[0] * q[2], SEA_Y + Math.abs(d[1]) * q[2] * .7, q[1] + d[2] * q[2], .8); set(B, i, d[0], Math.abs(d[1]), d[2], 0) }
    else if (k < .80) { const a = Math.random() * TAU, r = .5 + 4.4 * Math.sqrt(Math.random()); set(A, i, Math.sin(a) * r, SEA_Y + .006, Math.cos(a) * r, .5); set(B, i, 0, 1, 0, 0) } // the water answers too
    else if (k < .87) { const [p, , s] = Math.random() < .7 ? draw() : [tips[Math.random() * tips.length | 0].p, 0, 0]; set(A, i, ...p, Math.random()); set(B, i, Math.random(), Math.random(), Math.random(), 1) } // what comes back
    else if (k < .885) { set(A, i, gauss(), gauss(), gauss(), Math.random()); set(B, i, Math.random(), Math.random(), Math.random(), 2) } // the moth
    else { // the bat
      const q = Math.random(); let p, d, w = 1
      if (q < .40) { d = ball(); const r = Math.random() < .8 ? 1 + .10 * Math.abs(gauss()) : 1; p = [d[0] * .082 * r, -.09 + d[1] * .20 * r, d[2] * .075 * r] }
      else if (q < .58) { d = ball(); const r = 1 + .06 * Math.abs(gauss()); p = [d[0] * .070 * r, .15 + d[1] * .068 * r, d[2] * .066 * r]; if (d[1] > .3 && Math.abs(d[0]) < .5 && d[2] < .4) p[1] += .035 * (1 - Math.abs(d[0]) * 2) }
      else if (q < .74) { const s = Math.random() < .5 ? -1 : 1, t = Math.random(), a = (Math.random() - .5) * 2, wd = .042 * Math.pow(Math.sin(Math.PI * Math.min(1, .18 + t * .82)), .7); p = [s * (.040 + .055 * t + a * wd * .8), .195 + .155 * t, .02 + .018 * a * a - .02 * t]; d = [a * .5, .1, .86]; w = Math.abs(a) > .82 ? 1.7 : .8 }
      else { const b = bones[Math.random() * bones.length | 0], t = Math.random(), a = J[b[0]], c = J[b[1]], s = Math.random() < .5 ? -1 : 1; d = ball(); p = [lerp(a[0], c[0], t) + d[0] * b[2] * .5, lerp(a[1], c[1], t) + d[1] * b[2] * .5, d[2] * b[2] * .5 + .004]; set(A, i, ...p, 1.1); set(B, i, s, t, d[2], 4); continue }
      set(A, i, ...p, w); set(B, i, ...d, 3)
    }
  }
  // ---- the skin of the wings: thin, dark, and lit from behind
  const sheets = [[['wrist', 'f2'], ['wrist', 'f3'], .03], [['wrist', 'f3'], ['wrist', 'f4'], .15], [['wrist', 'f4'], ['wrist', 'f5'], .15], [['elbow', 'f5'], ['shoulder', 'foot'], .10], [['wrist', 'f5'], ['elbow', 'f5'], 0], [['shoulder', 'wrist'], ['elbow', 'wrist'], -.04]], pos = [], uv = [], idx = [], NX = 14, NY = 14
  for (const side of [-1, 1]) for (const [p, q, dip] of sheets) {
    const at = pos.length / 3
    for (let i = 0; i <= NX; i++) for (let j = 0; j <= NY; j++) { const s = i / NX, t = j / NY, e = t * (1 - dip * Math.sin(Math.PI * s)), m = n => [0, 1].map(c => lerp(J[n[0]][c], J[n[1]][c], e)), a = m(p), b = m(q); pos.push(lerp(a[0], b[0], s), lerp(a[1], b[1], s), .035 * Math.sin(Math.PI * s) * t); uv.push(s, t, side) }
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) { const a = at + i * (NY + 1) + j; idx.push(a, a + 1, a + NY + 1, a + 1, a + NY + 2, a + NY + 1) }
  }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); wg.setAttribute('aW', new THREE.Float32BufferAttribute(uv, 3)); wg.setIndex(idx)
  const wings = mesh(wg, new Shader({
    uniforms: { uTime: S.uTime, uPres: u.uPres, uOpen: u.uOpen, uKey: S.uKey, ...un }, side: THREE.DoubleSide, ...OVER,
    vertexShader: FLAP + /* glsl */`attribute vec3 aW; uniform mat3 uTurn; uniform vec3 uBat; varying vec3 vW,vN,vS; varying vec2 vP; void main(){ vec3 up, p=flap(position,aW.z,up); vP=position.xy; vS=aW; vN=uTurn*up; vW=uBat+uTurn*(p*${f(SC)}); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
    fragmentShader: /* glsl */`uniform vec3 uKey,uBat; uniform float uPres,uOpen,uSoul,uTime,uAge[${CALLS}]; varying vec3 vW,vN,vS; varying vec2 vP;
      void main(){ vec3 V=normalize(cameraPosition-vW), N=normalize(vN); float nv=abs(dot(N,V)), fr=pow(1.-nv,2.2), edge=smoothstep(.90,1.,vS.y)*.5+pow(abs(vS.x*2.-1.),14.)*.5; float d=length(vP);
        float call=0.; for(int i=0;i<${CALLS};i++) call+=exp(-uAge[i]*9.); call=min(call,1.6);
        float veins=pow(.5+.5*sin(vS.x*46.+4.*sin(vS.y*9.)),10.)*.10*vS.y;
        vec3 c=vec3(.030,.046,.085)+vec3(.30,.44,.78)*(fr*.30+edge*.26+veins)*(.55+.45*uOpen); c+=vec3(1.,.50,.24)*uSoul*exp(-d*d*9.)*(.20+.55*uOpen)+vec3(.62,.80,1.)*call*exp(-d*3.2)*.16;
        float a=.80*smoothstep(.3,1.,uPres); gl_FragColor=vec4(c*a,a); }`
  }), 6)
  // ---- the shells
  const sg0 = new THREE.SphereGeometry(1, 72, 48), sg = new THREE.InstancedBufferGeometry(); sg.index = sg0.index; sg.setAttribute('position', sg0.attributes.position); sg.setAttribute('iK', new THREE.InstancedBufferAttribute(new Float32Array(CALLS).map((_, i) => i), 1)); sg.instanceCount = CALLS
  const shells = mesh(sg, new Shader({
    uniforms: { uPres: u.uPres, uOpen: u.uOpen, ...un }, side: THREE.DoubleSide, ...LIGHT,
    vertexShader: /* glsl */`attribute float iK; uniform float uAge[${CALLS}]; uniform vec3 uBat; varying vec3 vW,vN; varying float vA; void main(){ float a=99.; for(int i=0;i<${CALLS};i++) if(abs(float(i)-iK)<.5) a=uAge[i]; vA=a; vN=position; vW=uBat+position*max(a,0.)*${f(SPEED)}; gl_Position=a>2.4?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vW,1.); }`,
    fragmentShader: /* glsl */`uniform float uPres,uOpen; varying vec3 vW,vN; varying float vA; void main(){ if(vW.y<${f(SEA_Y)}) discard; float nv=abs(dot(normalize(cameraPosition-vW),vN)), rim=exp(-nv*nv*70.)+.30*exp(-nv*nv*7.); float r=vA*${f(SPEED)}; float k=rim*exp(-vA*2.3)*smoothstep(0.,.10,vA)*(.34-.20*uOpen)*uPres; gl_FragColor=vec4(vec3(.50,.74,1.)*k,0.); }`
  }), 4)
  const glow = makeGlow(u, S, { rays: .3 }), group = new THREE.Group(); group.add(shells, wings, glow)
  const e = new THREE.Euler(), m4 = new THREE.Matrix4(); let last = 0, k = 0, w = 0, flight = 0
  const scene = {
    A, B, group, turn: 0, quiet: 1, calls: 0, uniforms: un, enter() { age.value.fill(99); last = 1.2; w = 0 },
    glsl: ECHO + FLAP + /* glsl */`
      uniform mat3 uTurn; uniform vec3 uMoth; uniform float uSoul;
      vec3 far(float d){ vec3 c=mix(vec3(1.,.90,.74),vec3(.52,.80,1.),smoothstep(.6,2.0,d)); return mix(c,vec3(.36,.40,1.),smoothstep(2.0,4.6,d)); } // how far away it is, you hear as time
      void scene(){ float k=aB.w; S=.0078; K=.3; M=.30;
        if(k<.5){ P=aA.xyz; float d=length(P-uBat), e=echo(d); vec3 to=(uBat-P)/d; float face=.30+.70*max(dot(aB.xyz,to),0.); float grain=.25+1.5*pow(aSeed.w,5.);
          C=far(d)*face*grain*aA.w*(e*(.80-.22*uOpen)*(1.2-.10*d)+.10*uOpen); if(uMirror>.5) C*=.6; S=.0088; }
        else if(k<1.5){ // a spark on its way back from the branch
          vec3 q=aA.xyz; float d=length(q-uBat), T=d/${f(SPEED)}, best=-1.; for(int i=0;i<${CALLS};i++){ float x=(uAge[i]-T)/T; if(x>0.&&x<1.) best=max(best,x); }
          float s=best; P=mix(q,uBat+uTurn*vec3((aB.x<.5?-1.:1.)*.07,.21,.03)*${f(SC)},s*s*(1.6-.6*s))+(aB.xyz-.5)*.10*sin(s*3.1416); C=s<0.?vec3(0.):far(d)*(.14+1.2*pow(aSeed.w,6.))*smoothstep(0.,.12,s)*smoothstep(1.,.92,s)*.9; S=.0082; }
        else if(k<2.5){ // the moth, which is what all of it is about
          float d=length(uMoth-uBat), e=echo(d), a=aA.w*6.2832, wing=step(.3,aB.x); vec3 q=wing>.5?vec3((aB.y<.5?-1.:1.)*(.012+.050*sqrt(aB.z)*abs(cos(a*.25))),.034*sin(a)*sqrt(aB.z),0.):aA.xyz*vec3(.005,.014,.005); float fl=.9*sin(uTime*31.); q.z=abs(q.x)*fl; q.x*=.8;
          P=uMoth+q*1.25; C=vec3(1.,.72,.34)*(.10+1.5*e*(1.-.3*uOpen)+.5*uOpen)*(.3+.9*aSeed.w); S=.0070; }
        else if(k<3.5){ vec3 n=uTurn*aB.xyz, p=aA.xyz; P=uBat+uTurn*(p*${f(SC)}); vec3 V=normalize(cameraPosition-P); float nv=dot(n,V); float in1=exp(-dot(p-vec3(0.,-.02,0.),p-vec3(0.,-.02,0.))*30.);
          C=vec3(.40,.56,.92)*(.05+.36*pow(1.-abs(nv),2.)+.12*max(dot(n,uKey),0.))*aA.w*(.7+.5*uOpen)+vec3(1.,.56,.28)*uSoul*in1*(.12+.24*uOpen)*(.4+aSeed.w); C*=smoothstep(-.35,.15,nv)*.9+.1; O=.55*smoothstep(-.1,.3,nv); S=.0092; K=.5;
          vec3 eye=vec3(abs(p.x)-.030,p.y-.165,p.z-.058); float ey=exp(-dot(eye,eye)*5200.); C+=vec3(1.,.78,.5)*ey*(.5+1.6*uSoul); }
        else { vec3 up, q=flap(aA.xyz,aB.x,up); P=uBat+uTurn*(q*${f(SC)}); C=vec3(.52,.70,1.)*(.16+.30*uOpen)*(.4+.9*aSeed.w)+vec3(1.,.55,.28)*uSoul*exp(-aA.x*aA.x*14.)*.25; O=.3; S=.0074; }
        if(uMirror>.5&&P.y<${f(SEA_Y - .002)}) C*=0.; }`,
    update(t, dt, s) {
      const o = s.o, gap = lerp(2.5, .40, Math.min(1, o * 1.15 + world.st.att * .25)); last += dt; w += dt
      for (let i = 0; i < CALLS; i++) age.value[i] += dt
      if (last > gap && s.pres > .6) { last = 0; age.value[k++ % CALLS] = 0; scene.calls++; if (o < .3) world.ripple(0, .1, .35) }
      ringK.value = lerp(2.3, 1.25, o); beat.value += dt * lerp(8.5, 11, o); soul.value = 1 - s.doubt
      // it keeps its place in the air, and leans after whatever you point at
      flight += dt; const b = Math.sin(beat.value + .5), px = world.ptr.down ? world.ptr.x : 0
      bat.value.set(.10 * Math.sin(flight * .53) + px * .10, X + .05 * Math.sin(flight * .81) - .022 * b, .10 * Math.sin(flight * .37))
      e.set(-Math.PI * .5 + 1.02 + .10 * Math.sin(flight * .6), .0, 0, 'YXZ'); e.set(.42 + .08 * Math.sin(flight * .6), .34 * Math.sin(flight * .29) + px * .4, -.20 * Math.sin(flight * .53) - px * .25, 'YXZ'); turn.value.setFromMatrix4(m4.makeRotationFromEuler(e))
      const a = flight * .75; moth.value.set(1.12 * Math.sin(a) + .12 * Math.sin(flight * 3.1), Y + .34 * Math.sin(flight * .93) + .07 * Math.sin(flight * 5.3), .95 * Math.cos(a) + .1)
      const p = .9 + .1 * Math.sin(t * 2.1); glow.position.copy(bat.value); glow.scale.setScalar(.9 + .5 * o); glow.u.uC.value.setRGB(1, .58, .30); glow.u.uA.value = (.05 + .11 * o) * p * soul.value
    }
  }
  return scene
}
