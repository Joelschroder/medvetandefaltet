import * as THREE from 'three'
import { onMesh, pair, body, set, gauss, breathe, makeYou, makeGlow, mesh, LIGHT, NOISE, Shader, V, SEA_Y, TAU, step, lerp } from '../../thinkers/kit.js'

// A life, seen from outside time. You sit there, in the one moment you are in.
// Hold, and all the others unfold from you, both ways: down to the child that came out of the sea, and up to the old one who becomes stars.
// The threads are what physicists call world lines: the same hand, the same knee, followed through every moment.
// The objection: only one of them is lit at a time, and that one moves.
const NOW = .40, SZ = .62, K = 30, C = [0, SEA_Y + .93 * SZ, 0]
// where the moment m stands, 0 to 1, and how big somebody is by then. The same rule here and on the graphics card.
const way = m => { const a = -2.75 + m * 5.7, r = 1.02 + .20 * Math.sin(m * 3.1416); return [Math.sin(a) * r, SEA_Y + .10 + 3.15 * Math.pow(m, 1.12), Math.cos(a) * r * .92, a] }
const grown = m => .13 + .33 * step(-.04, .36, m) - .03 * step(.75, 1, m)
const WAY = /* glsl */`
  vec4 way(float m){ float a=-2.75+m*5.7, r=1.02+.20*sin(m*3.1416); return vec4(sin(a)*r,${(SEA_Y + .10).toFixed(3)}+3.15*pow(m,1.12),cos(a)*r*.92,a); }
  float grown(float m){ return .13+.33*smoothstep(-.04,.36,m)-.03*smoothstep(.75,1.,m); }
  // p: a place on the body, m: the moment. o: how far life has unfolded from now
  vec3 lived(vec3 p,float m,float o,out float s,out mat3 T){
    float w=mix(${NOW.toFixed(2)},m,o), child=1.-smoothstep(.02,.34,w); vec4 q=way(w); float k=smoothstep(0.,.55,o); s=mix(${SZ.toFixed(2)},grown(w),k); float a=q.w*k; float c=cos(a),n=sin(a); T=mat3(c,0.,-n,0.,1.,0.,n,0.,c);
    float head=smoothstep(.36,.56,p.y); p=mix(p,vec3(0.,.42,0.)+(p-vec3(0.,.42,0.))*1.42,head*child*k); // a child is mostly head
    return mix(vec3(${C.map(v => v.toFixed(3)).join(',')}),q.xyz+vec3(0.,s*.93,0.),k)+T*p*s; }
  vec3 ages(float m){ vec3 c=mix(vec3(1.,.50,.52),vec3(1.,.74,.36),smoothstep(.0,.30,m)); c=mix(c,vec3(.62,.72,1.),smoothstep(.38,.72,m)); return mix(c,vec3(.94,.90,1.),smoothstep(.76,1.,m)); }
`
export async function build({ N, S, u, fig }) {
  fig = onMesh(fig)
  const [A, B] = pair(N), n = fig.pos.length / 3, now = V(NOW), group = new THREE.Group()
  // two hundred places on the body, each followed through the whole life
  const spots = Array.from({ length: 170 }, () => Math.random() * n | 0)
  for (let i = 0; i < N; i++) {
    if (!(i & 4095)) await breathe(); const k = Math.random()
    if (k < .40) body(A, B, i, fig, 0, Math.random(), Math.random() * n | 0)
    else if (k < .76) { const j = spots[Math.random() * spots.length | 0]; body(A, B, i, fig, 1, Math.random(), j) }
    else if (k < .84) { set(A, i, gauss() * .16, Math.random(), gauss() * .16, 0); set(B, i, Math.random(), Math.random(), Math.random(), 2) } // out of the sea
    else if (k < .92) { set(A, i, gauss(), gauss(), gauss(), 0); set(B, i, Math.random(), Math.random(), Math.random(), 3) } // and into the stars
    else { set(A, i, gauss() * 3, Math.random() * 5 - 1.35, gauss() * 2.6 - .6, 0); set(B, i, Math.random(), Math.random(), Math.random(), 4) }
  }
  const g = new THREE.InstancedBufferGeometry(); g.index = fig.crowd.index; for (const k of ['position', 'normal']) g.setAttribute(k, fig.crowd.attributes[k]); g.userData.shared = true
  g.setAttribute('iM', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: K }, (_, i) => i / (K - 1))), 1)); g.instanceCount = K
  const all = mesh(g, new Shader({
    uniforms: { uTime: S.uTime, uPres: u.uPres, uOpen: u.uOpen, uDoubt: u.uDoubt, uNow: now }, ...LIGHT,
    vertexShader: `attribute float iM; uniform float uOpen; varying vec3 vW,vN,vO; varying float vM; ${WAY} void main(){ float s; mat3 T; vec3 p=lived(position,iM,uOpen,s,T); vN=T*normal; vW=p; vO=position; vM=mix(${NOW.toFixed(2)},iM,uOpen); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); if(uOpen<.01) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: NOISE + /* glsl */`varying vec3 vW,vN,vO; varying float vM; uniform float uTime,uPres,uOpen,uDoubt,uNow; ${WAY}
      void main(){ if(vW.y<${(SEA_Y).toFixed(2)}) discard; vec3 V=normalize(cameraPosition-vW), N=normalize(vN); float nv=abs(dot(N,V)), fr=pow(1.-nv,2.1); vec3 c=ages(vM);
        float here=exp(-sq((vM-uNow)*16.)), end1=smoothstep(1.02,.80,vM)*smoothstep(-.03,.05,vM); vec3 h=vO-vec3(0.,.10,.04); float heart=exp(-dot(h,h)*7.);
        float k=(.24*fr+.012+heart*.10)*end1*mix(1.,.10,uDoubt)+here*(fr*.35+heart*.5); gl_FragColor=vec4(c*k*smoothstep(0.,.35,uOpen)*uPres,0.); }`
  }), 4)
  const you = makeYou(fig.geo, S, u), U = you.u, glow = makeGlow(u, S, { rays: .4 }); U.uBody.value.set('#1c2148'); U.uRim.value.set('#c0b4ff'); glow.scale.setScalar(1.5); group.add(you, all, glow)
  const c = new THREE.Color(), warm = new THREE.Color(1, .62, .30); let at = NOW, back = 0
  return {
    A, B, group, turn: 0, quiet: 1, uniforms: { uNow: now }, enter() { at = NOW },
    glsl: WAY + /* glsl */`
      uniform float uNow;
      void scene(){ float k=aB.w, m=aA.w, s; mat3 T; S=.0080; K=.24; float o=uOpen, here=exp(-sq((m-uNow)*15.));
        if(k<.5){ P=lived(aA.xyz,m,o,s,T); vec3 n=T*aB.xyz, V=normalize(cameraPosition-P); float nv=abs(dot(n,V)), w=mix(${NOW.toFixed(2)},m,o); float slice=pow(.5+.5*cos(m*${((K - 1) * TAU).toFixed(2)}),3.);
          C=ages(w)*(.03+.42*pow(1.-nv,2.)+.10*max(dot(n,uKey),0.))*(.22+.78*slice)*smoothstep(0.,.3,o)*smoothstep(1.02,.86,m)*(mix(1.,.10,uDoubt)+2.2*here); S=.0072; }
        else if(k<1.5){ float t=fract(m+uTime*.012*(.6+aSeed.x)); P=lived(aA.xyz,t,o,s,T); float run=exp(-sq(fract(t*1.5-uTime*.10+aSeed.y*.06)-.5)*60.); here=exp(-sq((t-uNow)*15.));
          C=ages(t)*(.10+.34*run+.8*pow(aSeed.w,7.))*smoothstep(.04,.4,o)*smoothstep(0.,.06,t)*smoothstep(1.,.86,t)*(mix(1.,.08,uDoubt)+1.6*here); S=.0070; }
        else if(k<2.5){ vec4 q=way(0.); float t=fract(aA.y+uTime*(.10+.10*aB.x)); P=q.xyz+vec3(aA.x,-.10+t*.55*aB.y,aA.z)*(1.-.5*t); C=vec3(1.,.60,.50)*(1.-t)*(.12+.8*pow(aSeed.w,4.))*o*(1.-.8*uDoubt); }
        else if(k<3.5){ vec4 q=way(1.); float t=fract(aB.y+uTime*(.05+.04*aB.x)); P=q.xyz+vec3(0.,.30,0.)+aA.xyz*vec3(.12+.95*t,.10+.62*t,.12+.9*t)+vec3(0.,t*.75,0.); float tw=.4+.6*sin(uTime*(1.+aB.z*2.)+aB.x*50.); C=vec3(.90,.88,1.)*(1.-t)*smoothstep(0.,.1,t)*(.16+1.5*pow(aSeed.w,6.)*tw)*o*(1.-.8*uDoubt); S=.0085; }
        else { float tw=pow(.5+.5*sin(uTime*(.4+aB.x)+aB.y*70.),6.); P=aA.xyz+wob(aA.xyz,uTime*.2)*.2; C=mix(vec3(.66,.70,1.),vec3(1.,.80,.72),aB.z)*(.02+.36*tw); }
        if(P.y<${(SEA_Y - .005).toFixed(3)}) C*=0.; }`,
    update(t, dt, s) {
      // the moment that feels like now goes slowly through all of them, and comes back to you when you let go
      if (s.open > .55) at += dt * .040 * (1 + s.doubt); else at += (NOW - at) * (1 - Math.exp(-dt * 2.2))
      if (at > 1.04) at = -.04; now.value = at
      const o = s.o, k = step(0, .55, o), m = lerp(NOW, at, step(.3, .8, o)), [x, y, z, a] = way(m), size = lerp(SZ, grown(m), k)
      you.position.set(lerp(C[0], x, k), lerp(C[1], y + size * .93, k), lerp(C[2], z, k)); you.rotation.y = a * k; you.scale.setScalar(size)
      back = step(-.04, .05, m) * step(1.03, .90, m); U.uShow.value = back; you.visible = back > .02
      const b = .94 + .06 * Math.sin(t * 1.5), r = size / SZ; U.uIn.value.set(you.position.x, you.position.y + .14 * size, you.position.z + .02, .30 * r); U.uInC.value.set(1, .58, .30).multiplyScalar((.9 + 1.1 * o) * b * back)
      c.copy(warm); U.uOut.value.set(you.position.x, you.position.y + 1.4, you.position.z + .5); U.uOutC.value.set(.8, .74, 1).multiplyScalar(.35)
      glow.position.set(you.position.x, you.position.y + .10 * size, you.position.z); glow.scale.setScalar(1.5 * r); glow.u.uC.value.copy(c); glow.u.uA.value = (.05 + .13 * o) * back * b
    }
  }
}
