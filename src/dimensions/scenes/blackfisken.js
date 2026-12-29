import * as THREE from 'three'
import { pair, set, gauss, ball, breathe, mesh, makeGlow, LIGHT, OVER, NOISE, Shader, V, SEA_Y, TAU, step, lerp, clamp } from '../../thinkers/kit.js'

// An octopus, held by the water. Each arm feels its own way, with a colour and a rhythm of its own: eight small minds and one between them.
// Point somewhere, and the arms nearest reach for it, not all of them. Hold, and one and the same wave goes through them all: one, for a while.
// The objection: only the head is lit, and the arms just do as they are told.
const ARMS = 8, L = 48, LEN = 1.62, C = [0, .42, 0], f = x => x.toFixed(3)
const thick = s => .088 * Math.pow(1 - s, .82) + .0045
// reading the arms: the curve is worked out on the processor and laid in a small picture, one row to each arm
const ARM = /* glsl */`
  uniform sampler2D uArm; uniform float uMind[8];
  vec4 at(float arm,float s){ return texture2D(uArm,vec2((clamp(s,0.,1.)*${f(L - 1)}+.5)/${f(L)},(arm+.5)/8.)); }
  // a place on the arm: ang runs around it, 0 is the side with the suckers. n: which way the skin faces
  vec3 onArm(float arm,float s,float ang,float lift,out vec3 n){ vec3 p=at(arm,s).xyz, t=normalize(at(arm,s+.022).xyz-at(arm,s-.022).xyz); vec3 o=normalize(vec3(p.x,.0,p.z)+1e-4), b=normalize(cross(t,normalize(o+vec3(0.,.35,0.)))), m=cross(b,t);
    n=normalize(m*-cos(ang)+b*sin(ang)); float r=.088*pow(max(1.-s,0.),.82)+.0045; return p+n*r*lift; }
  vec3 tint(float h){ return .5+.5*cos(6.2832*(h+vec3(0.,.34,.62))); }
  // what goes through an arm: its own thoughts, or one that they all share
  vec3 mood(float arm,float s,vec3 q,out float lit){ float own=pow(.5+.5*sin(uTime*(1.1+.33*mod(arm*3.,5.))-s*(9.+mod(arm*5.,7.))+arm*2.4),3.), one=pow(.5+.5*sin(uTime*1.9-s*6.),3.); float cells=smoothstep(.42,.72,vnoise(q*15.+vec3(0.,uTime*.24,arm*7.)));
    float o=smoothstep(.15,.9,uOpen); lit=(.24+mix(own,one,o))*(.45+.75*cells); vec3 a=mix(tint(arm/8.+.06*s),vec3(.35,.72,.85),.25), b=mix(vec3(.95,.13,.07),vec3(1.,.50,.14),one); return mix(a,b,o); }
`
export async function build({ N, S, u, world }) {
  const [A, B] = pair(N), data = new Float32Array(ARMS * L * 4), tex = new THREE.DataTexture(data, L, ARMS, THREE.RGBAFormat, THREE.HalfFloatType), half = new Uint16Array(ARMS * L * 4); tex.image.data = half
  tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true
  const toHalf = THREE.DataUtils.toHalfFloat, un = { uArm: V(tex), uTime: S.uTime, uHead: V(new THREE.Vector3(...C)), uLook: V(new THREE.Vector2()), uPulse: V(0) }
  // ---- arms
  const RS = 14, SS = 90, pos = [], idx = []
  for (let a = 0; a < ARMS; a++) { const at = pos.length / 3; for (let i = 0; i <= SS; i++) for (let j = 0; j <= RS; j++) pos.push(a, i / SS, j / RS * TAU); for (let i = 0; i < SS; i++) for (let j = 0; j < RS; j++) { const q = at + i * (RS + 1) + j; idx.push(q, q + RS + 1, q + 1, q + 1, q + RS + 1, q + RS + 2) } }
  const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ag.setIndex(idx)
  const SKIN = /* glsl */`uniform vec3 uKey; uniform float uPres,uOpen,uDoubt; varying vec3 vW,vN; varying vec4 vI;
    vec4 skin(vec3 c,float lit,float bright){ vec3 V=normalize(cameraPosition-vW), N=normalize(vN); float nv=max(dot(N,V),0.), fr=pow(1.-nv,2.4), k=max(dot(N,uKey),0.); vec3 H=normalize(uKey+V); float wet=pow(max(dot(N,H),0.),90.)*.9+pow(max(dot(N,H),0.),14.)*.10;
      vec3 b=vec3(.020,.050,.075)+c*(.05+.10*k); b+=c*lit*(.12+.55*fr+.22*nv)*bright+vec3(.30,.62,.80)*fr*.16+vec3(.85,.96,1.)*wet; float a=smoothstep(.25,1.,uPres)*smoothstep(${f(SEA_Y - .01)},${f(SEA_Y + .05)},vW.y); return vec4(b*a,a*.94); }`
  const arms = mesh(ag, new Shader({
    uniforms: { ...un, uPres: u.uPres, uOpen: u.uOpen, uDoubt: u.uDoubt, uKey: S.uKey }, side: THREE.DoubleSide, ...OVER, depthWrite: true,
    vertexShader: NOISE + `uniform float uTime,uOpen; varying vec3 vW,vN; varying vec4 vI; ${ARM} void main(){ vec3 n; vec3 p=onArm(position.x,position.y,position.z,1.,n); vW=p; vN=n; vI=vec4(position,0.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: NOISE + `uniform float uTime;` + SKIN + ARM + /* glsl */`void main(){ float lit, s=vI.y; vec3 c=mood(vI.x,s,vec3(vI.x*3.,s*3.,sin(vI.z)*.2),lit); float under=smoothstep(.55,.95,cos(vI.z)); // the pale side, with its two rows of cups
      float cup=0.; if(under>0.){ float r=.088*pow(max(1.-s,0.),.82)+.0045, n=26.*(1.-pow(1.-s,1.6)); vec2 g=vec2(fract(n)-.5,(abs(sin(vI.z))-.30)*2.6); float d=length(g); cup=smoothstep(.40,.30,d)*(1.-.75*smoothstep(.24,.14,d)); } c=mix(c,vec3(1.,.62,.50),under*.45); lit=mix(lit,.40,under*.5); lit+=cup*.7*under; c*=mix(vec3(1.),vec3(.10,.16,.22),uDoubt);
      gl_FragColor=skin(c,lit,1.); }`
  }), 3)
  // ---- head and mantle, one soft body
  const HEAD = /* glsl */`uniform vec3 uHead; uniform vec2 uLook; uniform float uPulse;
    vec3 shape(vec3 d,out float web){ float y=d.y; vec3 p; float up=smoothstep(-.15,1.,y); float r=mix(.225,.33+.022*uPulse,smoothstep(.05,.55,y)); r*=1.-.10*exp(-sq((y-.02)*5.)); p=vec3(d.x*r,y*mix(.20,.62,up),d.z*r*.94); p.z-=.20*up*up; p.y+=.02*uPulse*up; web=smoothstep(-.15,-.75,y); p.xz*=1.+.55*web; p.y-=.10*web;
      vec3 e=vec3(abs(p.x)-.165,p.y-.07,p.z-.125); p+=normalize(vec3(sign(d.x)*.72,.35,.6))*.050*exp(-dot(e,e)*170.); p+=d*(vnoise(d*7.)-.5)*.022*up; float c=cos(uLook.x),s=sin(uLook.x); p.xz=mat2(c,s,-s,c)*p.xz; p.yz=mat2(cos(uLook.y),sin(uLook.y),-sin(uLook.y),cos(uLook.y))*p.yz; return uHead+p; }`
  const hg = new THREE.SphereGeometry(1, 96, 72), head = mesh(hg, new Shader({
    uniforms: { ...un, uPres: u.uPres, uOpen: u.uOpen, uDoubt: u.uDoubt, uKey: S.uKey }, ...OVER, depthWrite: true,
    vertexShader: NOISE + `uniform float uTime; varying vec3 vW,vN; varying vec4 vI; ${HEAD} void main(){ float w,q; vec3 d=normalize(position), p=shape(d,w); vec3 t=normalize(cross(d,abs(d.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.))), b=cross(d,t); vec3 p1=shape(normalize(d+t*.03),q), p2=shape(normalize(d+b*.03),q); vN=normalize(cross(p1-p,p2-p)); if(dot(vN,p-uHead)<0.) vN=-vN; vW=p; vI=vec4(d,w); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: NOISE + `uniform float uTime;` + SKIN + ARM + /* glsl */`void main(){ vec3 d=vI.xyz; float cells=smoothstep(.40,.70,vnoise(d*8.+vec3(0.,-uTime*.22,0.))), wave=pow(.5+.5*sin(uTime*1.9+d.y*4.),2.), o=smoothstep(.15,.9,uOpen);
      vec3 c=mix(mix(vec3(.30,.62,.85),vec3(.72,.42,.80),vnoise(d*2.6+uTime*.12)),mix(vec3(.95,.15,.08),vec3(1.,.50,.14),wave),o); c=mix(c,vec3(1.,.50,.18),uDoubt*.8); float lit=(.30+.8*mix(cells,wave,o*.7))*(.5+.6*cells)+uDoubt*.5; gl_FragColor=skin(c,lit,1.); }`
  }), 3)
  // ---- the eyes: gold, with a pupil lying down
  const eye = side => mesh(new THREE.SphereGeometry(.046, 28, 20), new Shader({
    uniforms: { ...un, uPres: u.uPres, uKey: S.uKey, uSide: V(side), uBlink: blink }, ...OVER, depthWrite: true,
    vertexShader: `uniform vec3 uHead; uniform vec2 uLook; uniform float uSide; varying vec3 vW,vN,vL; void main(){ vec3 p=vec3(uSide*.196,.093,.158)+position; float c=cos(uLook.x),s=sin(uLook.x); mat2 a=mat2(c,s,-s,c), b=mat2(cos(uLook.y),sin(uLook.y),-sin(uLook.y),cos(uLook.y)); vec3 n=normal; p.xz=a*p.xz; n.xz=a*n.xz; p.yz=b*p.yz; n.yz=b*n.yz; vW=uHead+p; vN=n; vL=normal; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
    fragmentShader: /* glsl */`uniform vec3 uKey; uniform float uPres,uSide,uBlink; varying vec3 vW,vN,vL; void main(){ vec3 V=normalize(cameraPosition-vW), N=normalize(vN); vec3 f=normalize(vec3(uSide*.50,.02,.86)), r=normalize(cross(vec3(0.,1.,0.),f)); vec2 q=vec2(dot(vL,r),vL.y); float d=length(q), front=step(0.,dot(vL,f)); float slit=smoothstep(.10,.06,abs(q.y+.06*cos(q.x*5.))-.05*(1.-q.x*q.x))*smoothstep(.62,.54,abs(q.x))*front;
      float rays=.75+.25*sin(atan(q.y,q.x)*34.); vec3 c=mix(vec3(1.,.70,.26),vec3(.75,.32,.10),smoothstep(.2,.9,d))*rays*(.55+.55*front); c=mix(c,vec3(.01,.012,.02),slit); c+=vec3(1.,.98,.94)*(pow(max(dot(N,normalize(uKey+V)),0.),120.)*1.6); c=mix(c,vec3(.10,.10,.14),step(uBlink,abs(vL.y))); float a=smoothstep(.4,1.,uPres); gl_FragColor=vec4(c*a,a); }`
  }), 4), blink = V(2)
  const glow = makeGlow(u, S, { rays: .2 }), group = new THREE.Group(); group.add(arms, head, eye(-1), eye(1), glow)

  // ---- the particles: colour cells in the skin, thoughts along the arms, and the sea around
  for (let i = 0; i < N; i++) {
    if (!(i & 4095)) await breathe(); const k = Math.random(), arm = Math.random() * ARMS | 0
    if (k < .46) { const s = Math.pow(Math.random(), 1.25); set(A, i, arm, s, Math.random() * TAU, 1 + .02 * Math.random()); set(B, i, Math.random(), Math.random(), 0, 0) }
    else if (k < .62) { set(A, i, arm, Math.random(), Math.random() * TAU, .35 * Math.random()); set(B, i, Math.random(), Math.random(), 0, 1) }
    else if (k < .74) { const d = ball(); set(A, i, ...d, 0); set(B, i, Math.random(), Math.random(), 0, 2) }
    else { set(A, i, gauss() * 2.2, SEA_Y + Math.random() * 4.6, gauss() * 1.9, 0); set(B, i, Math.random(), Math.random(), Math.random(), 3) }
  }
  // ---- how an arm moves: every joint turns a little, the wish wanders out along it, and it reaches when there is something to feel
  const dir = Array.from({ length: ARMS }, (_, a) => { const w = (a + .5) / ARMS * TAU; return [Math.sin(w), Math.cos(w)] }), reach = new Float32Array(ARMS), tip = new THREE.Vector3(), goal = new THREE.Vector3(), d = new THREE.Vector3(), p = new THREE.Vector3(), side = new THREE.Vector3(), want = new THREE.Vector3(), ax = new THREE.Vector3()
  let clock = Math.random() * 40, blinkAt = 3, lookX = 0, lookY = 0
  const hold = (t, dt, s) => {
    clock += dt * lerp(1, .8, s.o) * (1 - .55 * s.doubt); const near = world.ptr.down || (world.ptr.seen && !world.mobile), H = un.uHead.value
    if (near) { d.set(world.ptr.x, world.ptr.y, .5).unproject(world.cam).sub(world.cam.position).normalize(); const q = -world.cam.position.z / d.z * .86; goal.copy(world.cam.position).addScaledVector(d, q); goal.y = Math.max(goal.y, SEA_Y + .1) }
    for (let a = 0; a < ARMS; a++) {
      const [x, z] = dir[a], own = a * 2.399, to = near ? Math.pow(clamp(.5 + .5 * ((goal.x - H.x) * x + (goal.z + .55 - H.z) * z) / (Math.hypot(goal.x - H.x, goal.z + .55 - H.z) + .001), 0, 1), 3) * (1 - s.doubt) : 0; reach[a] += (to * .9 - reach[a]) * (1 - Math.exp(-dt * (1.2 + (a * 5 % 4) * .35)))
      p.set(H.x + x * .13, H.y - .165, H.z + z * .13); d.set(x * .95, -.62, z * .95).normalize(); side.set(z, 0, -x)
      const one = step(.2, 1, s.o), ph = lerp(own, 0, one * .8), sp = lerp(.55 + .11 * (a * 3 % 5), .7, one)
      for (let i = 0; i < L; i++) {
        const q = i / (L - 1), w = clock * sp - q * 3.4 + ph, h = LEN / (L - 1), curl = lerp(1, .85, one)
        // three wishes: sink and spread, wave, and roll up at the end
        const bend = (.050 * Math.sin(w * 1.3) + .020 * Math.sin(w * 2.3 + own)) * (.35 + 1.1 * q) + (.034 - .15 * Math.pow(q, 3) * (1 + .6 * Math.sin(clock * .5 + own))) * curl * (1 - reach[a] * .8), sway = (.052 * Math.sin(w + own * 1.7) + .018 * Math.sin(clock * .9 + q * 7 + own)) * (.35 + q)
        ax.crossVectors(d, side).normalize(); d.addScaledVector(ax, -bend).addScaledVector(side, sway).normalize()
        if (reach[a] > .01) { want.subVectors(goal, p); const m = want.length(); if (m > .03) d.addScaledVector(want.divideScalar(m), reach[a] * (.05 + .16 * q) * Math.min(1, m * 3)).normalize() }
        if (p.y < SEA_Y + .16) d.y += (.16 - (p.y - SEA_Y)) * 1.1 // the surface holds it up
        d.normalize(); const j = (a * L + i) * 4; half[j] = toHalf(p.x); half[j + 1] = toHalf(p.y); half[j + 2] = toHalf(p.z); half[j + 3] = 15360; p.addScaledVector(d, h)
      }
    }
    tex.needsUpdate = true
  }
  return {
    A, B, group, turn: 0, quiet: 1, uniforms: un, dispose() { tex.dispose() },
    glsl: ARM + HEAD + /* glsl */`
      void scene(){ float k=aB.w, lit; vec3 n; S=.0074; K=.4; M=.5;
        if(k<.5){ P=onArm(aA.x,aA.y,aA.z,aA.w,n); vec3 c=mood(aA.x,aA.y,vec3(aA.x*3.,aA.y*3.,sin(aA.z)*.2),lit); vec3 V=normalize(cameraPosition-P); float nv=dot(n,V); C=c*(.06+.55*lit*pow(aSeed.w,2.5))*smoothstep(-.1,.3,nv)*(.5+.9*pow(1.-abs(nv),1.5))*mix(1.,.10,uDoubt); S=.0072; }
        else if(k<1.5){ // what an arm is thinking, sent along it: at first only to itself, then all the way in
          float o=smoothstep(.2,.9,uOpen), t=fract(aA.y+uTime*(.10+.16*aB.x)*(aB.y<.5?1.:-1.)), at=floor(t*5.)/5.; float s=mix(aA.y+.06*sin(uTime*2.+aB.y*40.),t,o); P=onArm(aA.x,s,aA.z,aA.w,n); vec3 c=mood(aA.x,s,vec3(aA.x*3.,s*3.,0.),lit); C=mix(c,vec3(1.,.86,.62),.35+.3*o)*pow(aSeed.w,3.)*(.35+lit)*(.5+.9*o)*mix(1.,.12,uDoubt); P+=n*.012; S=.0076; }
        else if(k<2.5){ float w; P=shape(normalize(aA.xyz),w); n=normalize(P-uHead); vec3 V=normalize(cameraPosition-P); float nv=dot(n,V), wave=pow(.5+.5*sin(uTime*1.9+aA.y*4.),2.), o=smoothstep(.15,.9,uOpen); vec3 c=mix(mix(vec3(.36,.70,.92),vec3(.85,.50,.90),aB.x),vec3(1.,.66,.40),max(o*wave,uDoubt)); C=c*(.05+.55*pow(aSeed.w,4.))*(.4+wave)*smoothstep(-.1,.3,nv); S=.0070; }
        else { vec3 q=aA.xyz; q.y=${f(SEA_Y)}+mod(q.y-(${f(SEA_Y)})+uTime*(.02+.05*aB.x),4.6); P=q+wob(q,uTime*.25)*.25; float tw=pow(.5+.5*sin(uTime*(.5+aB.x)+aB.y*70.),4.); C=mix(vec3(.40,.85,.95),vec3(1.,.72,.55),aB.z*uOpen)*(.014+.34*pow(aSeed.w,7.)*tw); }
        if(P.y<${f(SEA_Y + .003)}) C*=0.; }`,
    update(t, dt, s) {
      const H = un.uHead.value, b = Math.sin(t * .9), px = world.ptr.down || (world.ptr.seen && !world.mobile) ? world.ptr.x : .35 * Math.sin(t * .23)
      un.uPulse.value = Math.pow(.5 + .5 * Math.sin(t * 1.25), 2); H.set(C[0] + .05 * Math.sin(t * .31), C[1] + .05 * b, C[2]); const k = 1 - Math.exp(-dt * 1.8); lookX += (px * .55 - lookX) * k; lookY += (-.10 + .05 * Math.sin(t * .4) - lookY) * k; un.uLook.value.set(lookX, lookY)
      blinkAt -= dt; if (blinkAt < 0) blinkAt = 3 + Math.random() * 5; blink.value = blinkAt < .16 ? .12 : 2
      hold(t, dt, s)
      glow.position.set(H.x, H.y + .15, H.z - .1); glow.scale.setScalar(1.5 + .8 * s.o); glow.u.uC.value.setRGB(lerp(.35, 1, Math.max(s.o, s.doubt)), lerp(.70, .56, s.o), lerp(.90, .36, s.o)); glow.u.uA.value = .03 + .09 * s.o + .05 * s.doubt
    }
  }
}
