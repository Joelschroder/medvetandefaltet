import * as THREE from 'three'
import { pair, set, gauss, ball, breathe, mesh, makeYou, makeGlow, LIGHT, Shader, V, SEA_Y, TAU, step, lerp } from '../../thinkers/kit.js'

// Starlings at dusk. Nobody leads. Each keeps an eye on a few neighbours, and that is all it takes.
// Point, and they give way, the way they do for a falcon. Hold, and the many become one: a single bird, with thousands of wings in it.
// The objection: back to a cloud, and thin threads. There is no big bird, only small ones who look at each other.
const Y = .92, f = x => x.toFixed(3), PER = 8
const sweep = a => .16 * Math.sin(a * 3.0) - .34 * a * a, chord = a => .50 - .30 * Math.pow(Math.min(a, 1), 1.6)
// the great bird, rising towards you. q.x along the span, q.y from the front edge to the back, q.z thickness. It beats slowly
const BIG = /* glsl */`
  uniform float uBeat; uniform vec3 uLean;
  vec3 big(vec4 q){ vec3 p; if(q.w<.5){
      float s=q.x, a=abs(s), sw=.16*sin(a*3.0)-.34*a*a, ch=.50-.30*pow(min(a,1.),1.6); float y=(.16+.40*sin(uBeat-a*1.05))*a-.09*sin(min(a,1.)*3.1416)*cos(uBeat); p=vec3(s*1.34*(1.-.07*a*(.5+.5*cos(uBeat))),y+q.z*.040*(1.-min(a,1.)*.7),sw-ch*q.y+.12); }
    else p=q.xyz+vec3(0.,.03*sin(uBeat+2.),0.);
    float c=cos(uLean.x), n=sin(uLean.x); p.yz=mat2(c,n,-n,c)*p.yz; c=cos(uLean.z); n=sin(uLean.z); p.xy=mat2(c,n,-n,c)*p.xy; c=cos(uLean.y); n=sin(uLean.y); p.xz=mat2(c,n,-n,c)*p.xz; return p+vec3(0.,${f(Y + .04)},0.); }
`
// the murmuration: a long body that is folded, thinned out and drawn together by slow waves. t: when
const FLOCK = /* glsl */`
  uniform vec3 uFalcon; uniform float uFear;
  vec3 flock(vec3 h,float t){ float s=h.x*2.-1.; s+=.16*sin(s*5.-t*.55)+.07*sin(s*11.+t*.8); float long1=.98+.26*sin(t*.23), end=sqrt(max(1.-s*s*.72,0.));
    vec3 c=vec3(s*long1+.16*sin(t*.31),${f(Y)}+.34*sin(s*2.3+t*.42)+.15*sin(s*4.6-t*.63),.42*sin(s*1.9-t*.37)); float w=(.13+.30*pow(.5+.5*sin(s*3.4+t*.51),1.6)+.07*sin(s*7.-t*.9))*end;
    float r=sqrt(h.z), a=h.y*6.2832, tw=s*1.9+t*.29; vec2 d=vec2(cos(a),sin(a)*.40)*r*w; float q=cos(tw), n=sin(tw); d=mat2(q,n,-n,q)*d; c.y+=d.x; c.z+=d.y*1.3; c.x+=.35*d.y+.10*sin(d.x*7.+t*.9)*end;
    vec3 e=c-uFalcon; float l=length(e); return c+e/(l+.06)*uFear*.62*exp(-l*l*3.4); }
`
export async function build({ N, S, u, world, fig }) {
  const [A, B] = pair(N), birds = Math.floor(N * .90 / PER), beat = V(0), lean = V(new THREE.Vector3()), falcon = V(new THREE.Vector3(9, 9, 9)), fear = V(0), un = { uBeat: beat, uLean: lean, uFalcon: falcon, uFear: fear }
  // a place in the great bird for each of the small ones
  const spot = () => {
    const k = Math.random(), side = Math.random() < .5 ? -1 : 1
    if (k < .24) { // the outermost feathers, spread like fingers
      const j = Math.random() * 7 | 0, a0 = .80, t = Math.pow(Math.random(), .8), an = .30 - j * .245, len = (.36 - .012 * j * j) * t, x = a0 - .035 * j + Math.cos(an) * len * .80, z = sweep(a0) - .035 * j + Math.sin(an) * len + gauss() * .007; return [side * x, (sweep(x) - z) / chord(x), gauss() * .4, 0]
    }
    if (k < .78) { const a = Math.pow(Math.random(), .85) * .84, m = Math.random(), c = m < .16 ? Math.random() * .10 : m < .62 ? (() => { const v = .42 + .58 * Math.random(); return v })() : Math.random() * .6; return [side * (m >= .16 && m < .62 ? (Math.round(a * 19) + gauss() * .13) / 19 : a), c, gauss() * .8, 0] } // the long feathers lie in rows
    if (k < .88) { const d = ball(), r = Math.random() < .7 ? 1 : Math.random(), z = d[2] * r; return [d[0] * .105 * r, d[1] * .095 * r, .04 + z * .34, 1] }
    if (k < .93) { const d = ball(); if (Math.random() < .2) { const t = Math.random(); return [gauss() * .010 * (1 - t), .035 + gauss() * .008 * (1 - t), .49 + .11 * t, 1] } return [d[0] * .066, .045 + d[1] * .060, .41 + d[2] * .080, 1] }
    const t = Math.pow(Math.random(), .7), j = Math.random() * 7 | 0, w = (j - 3) / 3 * .42 + gauss() * .012; return [Math.sin(w) * .56 * t, gauss() * .008, -.24 - Math.cos(w) * .56 * t, 1]
  }
  for (let b = 0, i = 0; b < birds; b++) {
    if (!(b & 511)) await breathe(); const q = spot(), h = b + 1
    for (let j = 0; j < PER; j++, i++) { set(A, i, ...q); set(B, i, h, j / (PER - 1), Math.random(), 0) }
  }
  for (let i = birds * PER; i < N; i++) { set(A, i, gauss() * 3, Math.random() * 4.6 - 1.3, gauss() * 2.4 - .6, 0); set(B, i, Math.random(), Math.random(), Math.random(), 1) }
  // ---- the threads: a few neighbours each
  const L = 2600, near = new Float32Array(L * 2 * 4); for (let i = 0; i < L; i++) { const a = [Math.random(), Math.random(), Math.random()], e = [0, 1, 2].map(() => (Math.random() - .5) * .12), s = Math.random(); near.set([...a, s], i * 8); near.set([Math.max(0, Math.min(1, a[0] + e[0] * .55)), a[1] + e[1], Math.max(0, Math.min(1, a[2] + e[2] * 1.6)), s], i * 8 + 4) }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(L * 6), 3)); lg.setAttribute('aH', new THREE.BufferAttribute(near, 4))
  const threads = new THREE.LineSegments(lg, new Shader({
    uniforms: { uTime: S.uTime, uPres: u.uPres, uOpen: u.uOpen, uDoubt: u.uDoubt, uAtt: u.uAtt, ...un }, ...LIGHT,
    vertexShader: FLOCK + /* glsl */`attribute vec4 aH; uniform float uTime; varying float vS; void main(){ vS=aH.w; gl_Position=projectionMatrix*viewMatrix*vec4(flock(aH.xyz,uTime),1.); }`,
    fragmentShader: /* glsl */`uniform float uTime,uPres,uOpen,uDoubt; varying float vS; void main(){ float tw=pow(.5+.5*sin(uTime*(.7+vS)+vS*70.),3.); gl_FragColor=vec4(mix(vec3(1.,.72,.50),vec3(.70,.78,1.),fract(vS*7.))*tw*(.95*uDoubt+.05*(1.-uOpen))*uPres,0.); }`
  })); threads.frustumCulled = false; threads.renderOrder = 4
  // somebody small stands by the water and looks up, or the size of it would not show
  const you = makeYou(fig.geo, S, u), U = you.u, glow = makeGlow(u, S), group = new THREE.Group(), s0 = .20; you.scale.setScalar(s0); you.position.set(0, SEA_Y + .93 * s0, .55); you.rotation.y = Math.PI * .92; U.uBody.value.set('#1c1830'); U.uRim.value.set('#ffc8a0'); U.uIn.value.set(0, SEA_Y + 1.05 * s0, .55, .07); glow.position.set(0, SEA_Y + 1.05 * s0, .55); glow.scale.setScalar(.42); group.add(threads, you, glow)
  const d = new THREE.Vector3(), goal = new THREE.Vector3(); let wild = 0
  return {
    A, B, group, turn: 0, quiet: 1, wind: 0, uniforms: un, enter() { fear.value = 0 },
    glsl: BIG + FLOCK + /* glsl */`
      void scene(){ S=.0072; K=.5; M=.5;
        if(aB.w<.5){ vec3 h=hash31(aB.x*1.37+3.); float st=fract(aB.x*.6180339), j=aB.y*2.-1.; // j: from wing tip to wing tip
          float o=smoothstep(st*.45,st*.45+.55,uOpen*(1.-uDoubt)); o=o*o*(3.-2.*o); vec3 a=flock(h,uTime), a2=flock(h,uTime+.06); vec3 b=big(aA)+(h-.5)*.030+wob(aA.xyz*2.+h,uTime*.5)*.05; vec3 c=mix(a,b,o); c+=wob(c*1.4,uTime*.3)*o*(1.-o)*1.6;
          vec3 v=normalize(mix(a2-a,vec3(sign(aA.x)*.35,.9,.5)*.012,o)+1e-5), side=normalize(cross(v,vec3(0.,1.,0.))+1e-4); float fl=sin(uTime*(11.+5.*h.x)+h.y*40.); float span=mix(.024,.0165,o)*(.8+.5*h.z), w=abs(j);
          P=c+side*j*span+vec3(0.,1.,0.)*w*span*(.15+.75*fl)-v*w*w*span*.7; vec3 V=normalize(cameraPosition-c); // dark against the light, and with the evening sun on them when they turn
          float turn=pow(max(dot(normalize(v+vec3(0.,.4,0.)),normalize(uKey+V)),0.),4.); float edge=aA.w<.5?smoothstep(.86,1.,aA.y)+smoothstep(.08,0.,aA.y):.35; vec3 sun=mix(vec3(1.,.55,.34),vec3(1.,.86,.66),h.z);
          float wave=pow(.5+.5*sin(uTime*1.5-c.x*4.2+c.y*2.+.8*sin(uTime*.4)),7.); // a turn runs through them faster than any of them can fly
          vec3 dusk=vec3(.034,.018,.044), lit=mix(vec3(1.,.42,.16),vec3(1.,.70,.42),h.z)*(.26*turn+.24*wave); float up=smoothstep(${f(Y - .5)},${f(Y + .6)},c.y); vec3 gold=mix(vec3(1.,.40,.14),vec3(1.,.72,.40),h.z)*(.125+.26*edge+.12*wave)*(.55+.9*h.y); C=mix(dusk+lit*(.5+.8*h.x)+vec3(.16,.10,.16)*.35*up,gold,o)*(1.-.35*w); C=mix(C,vec3(.085,.070,.14)*(.4+1.2*h.x),uDoubt*.85); O=mix(.62,.30,o); if(fract(aB.x*.7548)<uDoubt*.55){ C*=0.; O=0.; } S=mix(.0088,.0076,o); }
        else { float tw=pow(.5+.5*sin(uTime*(.4+aB.x)+aB.y*70.),6.); P=aA.xyz+wob(aA.xyz,uTime*.2)*.22; C=mix(vec3(1.,.72,.56),vec3(.80,.74,1.),aB.z)*(.010+.24*tw); }
        if(P.y<${f(SEA_Y + .004)}){ C*=0.; O=0.; } }`,
    update(t, dt, s) {
      const o = s.o, p = world.ptr, on = p.down || (p.seen && !world.mobile)
      if (on) { d.set(p.x, p.y, .5).unproject(world.cam).sub(world.cam.position).normalize(); goal.copy(world.cam.position).addScaledVector(d, -world.cam.position.z / d.z); if (fear.value < .02) falcon.value.copy(goal); else falcon.value.lerp(goal, 1 - Math.exp(-dt * 7)) }
      fear.value += ((on ? 1 : 0) * (1 - .9 * o) - fear.value) * (1 - Math.exp(-dt * 3)); beat.value += dt * 1.9; lean.value.set(-.98 + .06 * Math.sin(t * .5), .22 * Math.sin(t * .23), .10 * Math.sin(t * .31))
      wild += ((.02 + .05 * fear.value + .03 * o * Math.max(0, Math.cos(beat.value))) - wild) * (1 - Math.exp(-dt * 3)); this.wind = wild * s.pres
      const w = .9 + .1 * Math.sin(t * 1.3); U.uInC.value.set(1, .62, .34).multiplyScalar((.8 + .7 * o) * w); U.uOut.value.set(0, Y, .3); U.uOutC.value.set(1, .70, .45).multiplyScalar(.5 * o); glow.u.uA.value = (.10 + .10 * o) * w
    }
  }
}
