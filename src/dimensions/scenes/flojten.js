import * as THREE from 'three'
import { pair, set, gauss, breathe, mesh, LIGHT, NOISE, Shader, V, SEA_Y, TAU, step, lerp, clamp, rng, makeGlow } from '../../thinkers/kit.js'

// A reed bed in the evening. One reed has been cut, and hovers above the others as a flute.
// Hold, and it plays. The height of your finger is the height of the tone. The melody does not fade: it goes out over the reeds like a ribbon, and turns back towards the place where the flute was cut.
// The objection: the tones are air, packed and thinned. The ribbon becomes a row of dense and empty places, and not one reed moves.
const TAPE = 72, TICK = .075, L = 2.05, AXIS = -1.12, MID = [-.20, .34, .15], STUB = [-.10, SEA_Y + .62, .62], f = x => x.toFixed(4)
const STEPS = [0, 1.5, 3, 5, 7, 8, 10, 12, 13.5, 15], BASE = 261.3 // a scale with a second between major and minor, as the ney plays it
// what it plays when nobody chooses: [step, seconds]
const TUNE = [[0, .9], [1, .45], [2, .45], [3, 1.5], [2, .3], [3, .3], [4, 1.7], [-1, .5], [5, .4], [4, .4], [3, .4], [4, 1.2], [6, .4], [7, 1.9], [6, .35], [5, .35], [4, 1.0], [-1, .5], [3, .5], [2, .5], [1, .8], [0, 2.3], [-1, 1]], ALL = TUNE.reduce((s, n) => s + n[1], 0)

export async function build({ N, S, u }) {
  const [A, B] = pair(N), R = rng(41), group = new THREE.Group(), END = [MID[0] + Math.sin(-AXIS) * L / 2, MID[1] - Math.cos(AXIS) * L / 2, MID[2]]
  const un = { uTape: V(Array.from({ length: TAPE }, () => new THREE.Vector2())), uPast: V(0), uTone: V(0), uLoud: V(0), uPhase: V(0), uWave: V(.5) }
  const HEAR = /* glsl */`uniform vec2 uTape[${TAPE}]; uniform float uPast,uLoud,uTone;
    vec2 played(float age){ float k=max(age/${f(TICK)}+uPast,0.); int i=int(k); if(i>=${TAPE - 1}) return vec2(0.); return mix(uTape[i],uTape[i+1],k-float(i)); }
    const vec3 END=vec3(${END.map(f)}), MID=vec3(${MID.map(f)}), STUB=vec3(${STUB.map(f)}), DIR=vec3(${f(Math.sin(-AXIS))},${f(-Math.cos(AXIS))},0.);
    // the way the melody takes: out of the flute, away over the reeds, and back to where it was cut
    vec3 path(float a){ float t=a/${f((TAPE - 2) * TICK)}, th=-.62+t*5.9, r=.95+.95*sin(t*3.1416); vec3 c=vec3(.05+cos(th)*r,-.16+.46*sin(t*3.1416),-.35-sin(th)*r); c=mix(END+DIR*a*.9,c,smoothstep(0.,.22,t)); return mix(c,STUB,smoothstep(.70,1.,t)); }
    vec3 dye(float n){ return mix(mix(vec3(.95,.34,.40),vec3(1.,.62,.28),smoothstep(0.,6.,n)),vec3(1.,.93,.74),smoothstep(5.,15.,n)); }`
  await breathe()
  // ---- the flute: nine joints, seven holes
  const prof = [], RAD = .046; for (let i = 0; i <= 180; i++) { const t = i / 180, k = t * 9, j = Math.abs(k - Math.round(k)), knot = k > .4 && k < 8.6 ? Math.exp(-j * j * 2400) : 0, lip = t > .955 ? step(.955, .985, t) * (1 - step(.992, 1, t) * .35) * .020 : 0; prof.push(new THREE.Vector2(RAD * (1 - .05 * t) + knot * .0075 + lip + (t < .004 || t > .999 ? -.012 : 0), (t - .5) * L)) } prof.unshift(new THREE.Vector2(.030, prof[0].y)); prof.push(new THREE.Vector2(.028, prof.at(-1).y + .002), new THREE.Vector2(.026, prof.at(-1).y - .05))
  const HOLES = [-.235, -.175, -.115, -.015, .045, .105, .205].map(t => t * L - .22)
  const flute = mesh(new THREE.LatheGeometry(prof, 40), new Shader({
    uniforms: { ...S.sky, ...un, uTime: S.uTime, uKey: S.uKey, uPres: u.uPres, uDoubt: u.uDoubt, uHole: V(HOLES) }, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vO,vN,vW,vL; void main(){ vO=position; vL=normal; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: NOISE + HEAR + /* glsl */`varying vec3 vO,vN,vW,vL; uniform vec3 uKey,uHorizon; uniform float uTime,uPres,uDoubt,uGlow,uHole[7];
      void main(){ vec3 N=normalize(vN), V=normalize(cameraPosition-vW); if(!gl_FrontFacing) N=-N; float a=atan(vO.x,vO.z); float grain=vnoise(vec3(vO.y*2.2,a*16.,1.))*.6+vnoise(vec3(vO.y*7.,a*50.,3.))*.4; float k=(vO.y/${f(L)}+.5)*9., j=abs(k-floor(k+.5)); float knot=k>.4&&k<8.6?exp(-j*j*900.):0.; N=normalize(N+vec3(0.,(vnoise(vO*60.)-.5)*.10,(grain-.5)*.16));
        vec3 base=mix(vec3(.20,.105,.040),vec3(.42,.255,.105),grain); base*=1.-.60*knot; base=mix(base,vec3(.10,.050,.022),smoothstep(.935,.95,k/9.)*.9); float mot=smoothstep(.62,.80,vnoise(vec3(vO.y*6.,a*2.2,8.))); base*=1.-.35*mot;
        float wrap=max(dot(N,uKey)*.6+.4,0.), fr=pow(1.-max(dot(N,V),0.),3.); vec3 c=base*(wrap*wrap*.75+.10)+uHorizon*uGlow*fr*.35+vec3(1.,.85,.62)*pow(max(dot(N,normalize(uKey+V)),0.),46.)*.30;
        float in0=uLoud*(1.-uDoubt*.6); c+=vec3(1.,.48,.18)*base*in0*1.5*(.5+.5*sin(vO.y*3.+uTime*5.)); // the breath inside it
        for(int i=0;i<7;i++){ vec2 d=vec2(a*${f(RAD)},vO.y-uHole[i]); float r=length(d); float open=smoothstep(float(i)*2.1-.4,float(i)*2.1+.8,uTone); float h=smoothstep(.0155,.0125,r); c=mix(c,vec3(.010,.006,.004)+vec3(1.,.62,.28)*in0*open*2.2,h); c+=vec3(1.,.55,.24)*exp(-r*48.)*in0*open*.55; c*=1.-.5*smoothstep(.022,.016,r)*(1.-h); }
        if(!gl_FrontFacing) c=vec3(.012,.007,.005)+vec3(1.,.56,.24)*in0*.5; float n=vnoise(vO*9.)*.6+vnoise(vO*26.)*.4, x=smoothstep(.2,1.,uPres)*1.25-n*.95-.12; if(x<0.) discard; c+=vec3(1.,.6,.3)*sq(1.-smoothstep(0.,.14,x))*2.; gl_FragColor=vec4(c,1.); }`
  }), 3); flute.position.set(...MID); flute.rotation.z = -AXIS; group.add(flute)
  const breath = makeGlow(u, S, { rays: .2 }), home = makeGlow(u, S, { rays: .4 }); breath.position.set(...END); home.position.set(STUB[0], STUB[1] + .01, STUB[2]); group.add(breath, home)

  // ---- the reeds: a stalk, leaves that hang, and a plume
  const pos = [], uv = [], idx = [], strip = (pts, kind) => { const a = pos.length / 3; pts.forEach(([p, w, s], i) => { for (const e of [-1, 1]) { pos.push(...p); uv.push(kind, e * w, s) } if (i) { const q = a + i * 2; idx.push(q - 2, q - 1, q, q, q - 1, q + 1) } }) }
  strip(Array.from({ length: 9 }, (_, i) => [[0, i / 8 * .93, 0], .0085 * (1 - .55 * i / 8), i / 8]), 0)
  for (let l = 0; l < 5; l++) { const y = .22 + .13 * l + .05 * R(), a = R() * TAU, len = .26 + .16 * R(), c = Math.cos(a), s = Math.sin(a); strip(Array.from({ length: 7 }, (_, i) => { const t = i / 6; return [[c * len * t * (1 - .2 * t), y + .20 * t - .30 * t * t, s * len * t * (1 - .2 * t)], .017 * Math.sin(Math.PI * Math.min(1, t * .9 + .1)) * (1 - t * .3), t] }), 1) }
  for (let b = 0; b < 15; b++) { const t0 = b / 15, a = b * 2.4, c = Math.cos(a), s = Math.sin(a), len = .15 * (1 - t0 * .75) + .02; strip(Array.from({ length: 4 }, (_, i) => { const t = i / 3; return [[c * len * .42 * t + .03 * t0, .84 + .15 * t0 + len * (.75 * t - .35 * t * t), s * len * .42 * t], .0125 * (1 - t * .8), t] }), 2) }
  const reeds = []; for (let n = 0; n < 14000 && reeds.length < 620; n++) { const a = R() * TAU, r = .5 + 7.5 * Math.pow(R(), .62), x = Math.cos(a) * r, z = Math.sin(a) * r - .6; const d = Math.hypot(x - STUB[0], z - STUB[2]); if (d < .16) continue; const front = z > .35, lane = Math.abs(x - z * .12); if (front && lane < .95 + .24 * z) { if (R() > .05 || z > 1.6) continue } const cl = Math.sin(x * 1.7 + 1) * Math.sin(z * 1.9) * .5 + .5; if (R() > .25 + .75 * cl) continue; const h = front && lane < 1.6 ? .55 + .35 * R() : (1.25 + .75 * R()) * (z < -3 ? 1.15 : 1); reeds.push([x, z, h, R() * TAU, R()]) }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(uv, 3)); g.setIndex(idx); g.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(reeds.flatMap(q => q.slice(0, 4))), 4)); g.setAttribute('iS', new THREE.InstancedBufferAttribute(new Float32Array(reeds.map(q => q[4])), 1)); g.instanceCount = reeds.length
  const BEND = HEAR + /* glsl */`vec3 bend(vec3 root,float y,float seed,float still,float t){ float d=distance(root.xz,END.xz); vec2 m=played(d*.55); float w=.05*sin(t*.9+root.x*1.1+seed*3.)+.03*sin(t*1.7+root.z*2.+seed*9.); vec2 away=(root.xz-END.xz)/max(d,.3); vec2 q=vec2(w,w*.4)+away*m.y*(.13+.05*sin(t*7.+seed*20.))*exp(-d*.16); return vec3(q.x,-dot(q,q)*.5,q.y)*y*y*(1.-still); }`
  const field = mesh(g, new Shader({
    uniforms: { ...S.sky, ...un, uTime: S.uTime, uPres: u.uPres, uDoubt: u.uDoubt, uOpen: u.uOpen }, side: THREE.DoubleSide,
    vertexShader: BEND + /* glsl */`attribute vec4 iP; attribute float iS; attribute vec3 aU; uniform float uTime,uPres,uDoubt; varying vec3 vW,vU; varying vec2 vS; void main(){ float c=cos(iP.w), s=sin(iP.w), g=smoothstep(.1,.9,uPres); vec3 p=position; p.xz=mat2(c,s,-s,c)*p.xz; p.y*=iP.z*mix(.5,1.,g); vec3 root=vec3(iP.x,${f(SEA_Y - .02)},iP.y); vec3 q=root+p+bend(root,p.y,iS,uDoubt,uTime);
        vec4 m=viewMatrix*vec4(q,1.); float w=aU.y*(aU.x<.5?1.:1.)*max(1.,-m.z*.11); m.x+=aU.x<.5?w:w*.8; m.y+=aU.x<.5?0.:w*.5; vW=q; vU=aU; vS=vec2(iS,position.y); gl_Position=projectionMatrix*m; }`,
    fragmentShader: NOISE + HEAR + /* glsl */`varying vec3 vW,vU; varying vec2 vS; uniform vec3 uHorizon,uSunDir,uSkyMid; uniform float uTime,uPres,uDoubt,uOpen,uGlow;
      void main(){ if(hash13(floor(vW*90.))>smoothstep(.1,.8,uPres)) discard; vec3 V=normalize(cameraPosition-vW); float y=vS.y, plume=step(1.5,vU.x); float back=pow(max(dot(-V,normalize(uSunDir+vec3(0.,.04,0.))),0.),5.);
        vec3 c=mix(vec3(.012,.013,.010),vec3(.050,.034,.020),y*y)*(.6+.7*vS.x); c=mix(c,vec3(.085,.055,.042)*(.6+.8*vS.x),plume*.8); c+=uHorizon*uGlow*back*(.045+.16*plume*(.4+.6*vU.z)+.05*step(.5,vU.x)*(1.-plume));
        vec2 m=played(distance(vW.xz,END.xz)*.55); vec3 to=END-vW; c+=dye(m.x)*m.y*(.015+.11*plume+.03*y)*exp(-length(to.xz)*.30)*(1.-uDoubt); c+=vec3(1.,.55,.26)*exp(-distance(vW,STUB)*3.2)*.10*(1.+1.4*uOpen)*(1.-uDoubt);
        float far=1.-exp(-sq(length(cameraPosition-vW)*.060)); c=mix(c,uSkyMid*.8+uHorizon*uGlow*.05,far*.75); c*=mix(1.,.62,uDoubt); gl_FragColor=vec4(c,1.); }`
  }), 1); group.add(field)
  // the one that was cut
  const stub = mesh(new THREE.CylinderGeometry(.021, .026, STUB[1] - SEA_Y + .06, 18, 1), new Shader({ uniforms: { uPres: u.uPres, uOpen: u.uOpen, uDoubt: u.uDoubt, uKey: S.uKey }, vertexShader: 'varying vec3 vN,vO; void main(){ vec3 p=position; if(p.y>0.) p.y+=p.x*1.5; vO=p; vN=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }', fragmentShader: 'varying vec3 vN,vO; uniform vec3 uKey; uniform float uPres,uOpen,uDoubt; void main(){ float top=step(.9,vN.y); vec3 c=vec3(.20,.13,.055)*(.15+.8*max(dot(vN,uKey),0.)); float h=clamp(1.-(' + f((STUB[1] - SEA_Y) / 2) + '-vO.y)*3.2,0.,1.); c+=vec3(1.,.52,.22)*h*h*(.10+.35*uOpen)*(1.-uDoubt); c=mix(c,mix(vec3(.9,.6,.32),vec3(.06,.03,.015),smoothstep(.014,.010,length(vO.xz)))*(.45+.8*uOpen*(1.-uDoubt)),top); if(uPres<.35) discard; gl_FragColor=vec4(c,1.); }' }), 1); stub.position.set(STUB[0], (STUB[1] + SEA_Y) / 2 - .03, STUB[2]); group.add(stub)

  // ---- the melody as a ribbon
  const n = 520, rp = [], ri = []; for (let i = 0; i <= n; i++) for (const e of [-1, 1]) { rp.push(i / n, e, 0); if (i < n && e < 0) { const q = i * 2; ri.push(q, q + 1, q + 2, q + 2, q + 1, q + 3) } }
  const LONG = (TAPE - 2) * TICK, rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setIndex(ri)
  const RIB = HEAR + /* glsl */`vec3 song(float a,float e,float t,out vec2 m){ m=played(a); float k=a/${f(LONG)}; vec3 p=path(a); p.y+=(m.x-5.)*.052*smoothstep(0.,.10,k)*(1.-smoothstep(.78,1.,k)); p+=vec3(sin(a*1.3-t*.5),sin(a*2.1-t*.8),cos(a*1.1-t*.4))*.035*smoothstep(0.,.1,k); float w=m.y*(.055+.05*sin(a*1.9-t*.9))*smoothstep(0.,.06,k)*(1.-.75*smoothstep(.75,1.,k)); return p+vec3(.25*sin(a*1.1),1.,.35*cos(a*1.4))*e*(w+.004*m.y); }`
  const ribbon = mesh(rg, new Shader({
    uniforms: { ...un, uTime: S.uTime, uPres: u.uPres, uDoubt: u.uDoubt }, ...LIGHT, side: THREE.DoubleSide,
    vertexShader: RIB + `uniform float uTime; varying vec4 vS; varying vec3 vW; void main(){ vec2 m; vec3 p=song(position.x*${f(LONG)},position.y,uTime,m); vS=vec4(position.xy,m); vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: NOISE + HEAR + /* glsl */`varying vec4 vS; varying vec3 vW; uniform float uTime,uPres,uDoubt; void main(){ vec3 N=normalize(cross(dFdx(vW),dFdy(vW))), V=normalize(cameraPosition-vW); float e=abs(vS.y), face=abs(dot(N,V)); float silk=.20+.75*pow(1.-face,2.)+.35*vnoise(vec3(vS.x*70.-uTime*.6,vS.y*2.,1.)); float rim=smoothstep(.82,1.,e);
      float th=pow(.5+.5*cos(vS.y*15.+sin(vS.x*24.-uTime*.5)*1.2),5.); gl_FragColor=vec4(dye(vS.z)*(silk*.20+th*.30+rim*.60)*smoothstep(.02,.4,vS.w)*(1.-.55*vS.x)*(1.-smoothstep(0.,.55,uDoubt))*smoothstep(.3,.9,uPres),0.); }`
  }), 4); group.add(ribbon)

  for (let i = 0; i < N; i++) {
    if (!(i & 4095)) await breathe(); const k = Math.random()
    if (k < .52) { set(A, i, Math.pow(Math.random(), .85), Math.random() * 2 - 1, gauss(), 0); set(B, i, gauss(), gauss(), Math.random(), Math.random()) }
    else if (k < .78) { const q = reeds[Math.random() * reeds.length | 0]; set(A, i, q[0] + gauss() * .035, q[1] + gauss() * .035, q[2] * (.84 + .17 * Math.random()), 1); set(B, i, q[0], q[1], q[4], Math.random()) }
    else { set(A, i, gauss() * 2.6, Math.random() * 2.6 - 1.3, gauss() * 2.4 - .4, 2); set(B, i, Math.random(), Math.random(), Math.random(), Math.random()) }
  }
  let acc = 0, at = 0, loud = 0, pitch = 0, last = -9, moved = -9, y0 = 0
  const self = {
    A, B, group, turn: 0, quiet: 1, uniforms: un, tone: { kind: 'flute', f: BASE, g: 0 }, enter() { at = 0; loud = 0; moved = -9; un.uTape.value.forEach(v => v.set(5, 0)) },
    glsl: RIB + BEND.replace(HEAR, '') + /* glsl */`uniform float uPhase,uWave;
      void scene(){ S=.0060; K=.45; M=.35;
        if(aA.w<.5){ vec2 m; float a=aA.x*${f(LONG)}; vec3 p=song(a,aA.y,uTime,m); float k=aA.x; p+=vec3(aB.x,aB.y,aA.z)*(.006+.050*k*k+.02*aB.z); float tw=pow(.5+.5*sin(uTime*(.8+aB.z*2.)+aB.w*80.),4.); P=p; C=dye(m.x)*(.018+.42*tw*aSeed.w*aSeed.w)*m.y*(1.-.5*k); S=.0054+.0045*tw*aSeed.w;
          // air: packed and thinned
          float d=smoothstep(aB.w*.4,aB.w*.4+.6,uDoubt); float x=(k*2.-.72)*1.55; float ph=x*6.2832/uWave-uPhase; float far=smoothstep(2.05,.9,abs(x-.45)); x+=sin(ph)*uWave*.150*uLoud*far; float rr=.11+.10*max(x-.2,0.); vec2 q=vec2(cos(aB.z*6.2832),sin(aB.z*6.2832))*sqrt(aSeed.w)*rr; vec3 N1=vec3(-DIR.y,DIR.x,0.); vec3 w=MID+DIR*(x+${f(L / 2 - .35)})+N1*q.x+vec3(0.,0.,1.)*q.y; P=mix(P,w,d); float pack=.5+.5*cos(ph+3.1416); C=mix(C,mix(vec3(.50,.62,.76),vec3(.95,.97,1.),pack)*(.016+.085*aSeed.y)*far*(.5+.9*pack),d); S=mix(S,.0054,d); }
        else if(aA.w<1.5){ vec3 root=vec3(aB.x,${f(SEA_Y)},aB.y); P=vec3(aA.x,${f(SEA_Y)}+aA.z,aA.y)+bend(root,aA.z,aB.z,uDoubt,uTime); vec2 m=played(distance(root.xz,END.xz)*.55); float tw=pow(.5+.5*sin(uTime*(.5+aB.w)+aB.w*90.),6.); C=mix(vec3(1.,.66,.42),dye(m.x),.6)*(.004+.05*tw*aSeed.w+m.y*.10*aSeed.w*aSeed.w*exp(-length(root.xz)*.28))*(1.-.8*uDoubt); S=.0056; }
        else { float tw=pow(.5+.5*sin(uTime*(.5+aB.x)+aB.y*70.),9.); P=aA.xyz+wob(aA.xyz,uTime*.2)*.35; C=mix(vec3(1.,.70,.40),vec3(1.,.90,.72),aB.z)*(.005+.40*tw*aB.w)*(1.-.6*uDoubt); if(P.y<${f(SEA_Y)}) C*=0.; } }`,
    update(t, dt, s) {
      const p = s.w.ptr, hold = (p.down || s.w.auto) && !s.w.doubt && s.pres > .6, free = s.w.doubt && s.pres > .6
      if (p.down) { if (last < 0) { y0 = p.y; last = 1 } if (Math.abs(p.y - y0) > .05 || t - moved < 3) { if (Math.abs(p.y - y0) > .02) { moved = t; y0 = p.y } } } else { last = -9; moved = -9 }
      const own = p.down && t - moved < 3; let note = -1
      if (own) note = clamp(Math.round((p.y + .75) / 1.5 * (STEPS.length - 1)), 0, STEPS.length - 1)
      else if (hold || free) { at = (at + dt) % ALL; let q = at; for (const [k, l] of TUNE) { if (q < l) { note = q > l - .05 ? -1 : k; break } q -= l } } else at = 0
      if (note >= 0) pitch += (STEPS[note] - pitch) * (1 - Math.exp(-dt * 22)); loud += ((note >= 0 ? 1 : 0) - loud) * (1 - Math.exp(-dt * (note >= 0 ? 9 : 6))); const v = un.uTape.value
      acc += dt; while (acc > TICK) { acc -= TICK; for (let i = TAPE - 1; i > 0; i--) v[i].copy(v[i - 1]) } v[0].set(pitch, loud * (1 - step(.5, 1, s.doubt) * .0)); un.uPast.value = 1 - acc / TICK
      un.uTone.value = pitch; un.uLoud.value = loud; un.uWave.value = .62 / Math.pow(2, pitch / 12); un.uPhase.value = (un.uPhase.value + dt * 7) % TAU; self.tone.f = BASE * Math.pow(2, pitch / 12); self.tone.g = loud * (free ? .5 : .95)
      const b = 1 - s.doubt; breath.scale.setScalar(.8); breath.u.uA.value = loud * .13 * b; breath.u.uC.value.setRGB(1, .74, .46); home.scale.setScalar(.9); home.u.uC.value.setRGB(1, .62, .32); home.u.uA.value = (.05 + .11 * s.o + .05 * Math.sin(t * 1.1) * s.o) * b
      flute.position.y = MID[1] + .018 * Math.sin(t * .6); flute.rotation.y = .05 * Math.sin(t * .31)
    }
  }
  return self
}
