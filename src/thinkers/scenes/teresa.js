import * as THREE from 'three'
import { pair, set, gauss, breathe, rng, makeYou, makeGlow, mesh, OVER, NOISE, Shader, TAU, SEA_Y } from '../kit.js'

// Teresa of Ávila: the soul is a castle, made of a single diamond or of very clear crystal, with many rooms.
// There are seven dwellings, one within the other, and in the innermost there is a light. Hold, and the gates open all the way in.
export async function build({ N, S, u, fig }) {
  const R = rng(31), T = []
  for (let k = 1; k < 7; k++) { const n = [0, 6, 9, 12, 16, 20, 25][k], r = .42 + .245 * k, h = 2.42 - .33 * k; for (let j = 0; j < n; j++) { const a = (j + .5 * (k & 1)) / n * TAU, big = j % 3 === 0; T.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, a, k, h: h * (big ? 1.10 : .72 + .16 * R()), w: (big ? .118 : .076) * (1 + .15 * R()) }) } }
  // a spire: six faces, a waist, and a point. Every corner knows where on its face it is, so that the edges can catch the light
  const pos = [], nor = [], fac = [], ins = [], prof = [[1, 0], [1, .66], [1.22, .68], [1.22, .71], [0, 1]]
  for (let j = 0; j < 6; j++) { const a = j / 6 * TAU, b = (j + 1) / 6 * TAU, m = (a + b) / 2; for (let q = 0; q < prof.length - 1; q++) { const [r0, y0] = prof[q], [r1, y1] = prof[q + 1], v = [[Math.cos(a) * r0, y0, Math.sin(a) * r0], [Math.cos(b) * r0, y0, Math.sin(b) * r0], [Math.cos(b) * r1, y1, Math.sin(b) * r1], [Math.cos(a) * r1, y1, Math.sin(a) * r1]], f = [[-1, 0], [1, 0], [1, 1], [-1, 1]], ny = q === 3 ? .30 : 0; for (const t of [0, 1, 2, 0, 2, 3]) { pos.push(...v[t]); nor.push(Math.cos(m), ny, Math.sin(m)); fac.push(...f[t], q) } } }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(fac, 3))
  g.setAttribute('i1', new THREE.InstancedBufferAttribute(new Float32Array(T.flatMap(t => [t.x, t.z, t.h, t.w])), 4)); g.setAttribute('i2', new THREE.InstancedBufferAttribute(new Float32Array(T.flatMap(t => { const front = Math.max(0, Math.cos(t.a - Math.PI / 2 + .62)); return [t.k, R(), Math.pow(front, 1.2) > .80 ? 1 : 0, t.a] })), 4)); g.instanceCount = T.length
  const un = { uTime: S.uTime, uPres: u.uPres, uOpen: u.uOpen, uKey: S.uKey, uKeyCol: S.uKeyCol }
  const castle = mesh(g, new Shader({
    uniforms: un, ...OVER, side: THREE.DoubleSide,
    vertexShader: NOISE + /* glsl */`attribute vec3 aF; attribute vec4 i1,i2; uniform float uTime,uPres,uOpen; varying vec3 vW,vN,vF; varying vec4 vI; varying float vG;
      void main(){ float k=i2.x, up=smoothstep(.0,.55,uPres*1.5-.10*(7.-k)-i2.y*.12); vI=vec4(k,i2.y,i1.zw); vF=aF; float go=i2.z*smoothstep(0.,1.,uOpen*2.1-(6.-k)*.19); vG=go;
        vec3 p=vec3(position.x*i1.w,position.y*i1.z*up*(1.-.93*go),position.z*i1.w); p.xz+=i1.xy; vec4 w=modelMatrix*vec4(p.x,${SEA_Y.toFixed(2)}+p.y,p.z,1.); vW=w.xyz; vN=normal; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: NOISE + /* glsl */`varying vec3 vW,vN,vF; varying vec4 vI; varying float vG; uniform float uTime,uPres,uOpen; uniform vec3 uKey,uKeyCol;
      void main(){ vec3 V=normalize(cameraPosition-vW), N=normalize(vN); if(!gl_FrontFacing) N=-N; float nv=abs(dot(N,V)), fr=pow(1.-nv,2.6);
        float ex=1.-abs(vF.x), fe=fwidth(vF.x)+1e-4, edge=1.-smoothstep(0.,fe*1.5,ex), ey=min(vF.y,1.-vF.y), fy=fwidth(vF.y)+1e-4; edge=max(edge,(1.-smoothstep(0.,fy*1.4,ey))*step(.5,vF.z)*.8);
        // the light in the innermost room, on its way out through wall after wall
        vec3 L=vec3(0.,-.15,0.); vec3 l=L-vW; float d=length(l), k=vI.x, reach=smoothstep(0.,1.,uOpen*2.0-(k-1.)*.17); float thru=max(dot(-V,l/d),0.); float lit=(.35+2.2*pow(thru,6.)+.5*abs(dot(N,l/d)))/(1.+d*d*1.6)*mix(.16,1.,reach);
        // cuts inside the crystal
        vec3 Rf=refract(-V,N,.66); vec3 q=vW*5.+Rf*1.3; float cut=pow(abs(sin(q.x*2.1+q.y*1.3))*abs(sin(q.z*2.3-q.y*.9)),5.); float disp=vnoise(vec3(vW.y*7.,vI.y*30.,dot(Rf,vec3(3.))));
        vec3 pr=.5+.5*cos(6.2832*(disp*.8+vec3(0.,.33,.67))+fr*3.);
        vec3 c=vec3(.30,.40,.95)*(.012+.10*fr)+mix(vec3(.62,.66,1.),vec3(.50,.36,.95),k/6.)*edge*(.050+.060*nv)*(1.15-.10*k)+pr*fr*.10; vec3 H=normalize(uKey+V); c+=uKeyCol*pow(max(dot(N,H),0.),30.)*.40;
        c+=mix(vec3(1.,.60,.38),vec3(1.,.86,.66),reach)*lit*(.10+.50*cut+.55*edge+.40*fr)+pr*cut*lit*.55;
        c*=.55+.45*smoothstep(0.,.3,vF.y+step(.5,vF.z)); float a=clamp(.20+.34*fr+.25*edge,0.,.85); gl_FragColor=vec4(c,a)*smoothstep(.05,.4,uPres); }`
  }), 4)
  const you = makeYou(fig.geo, S, u), U = you.u, glow = makeGlow(u, S, { rays: .5 }), group = new THREE.Group(); you.scale.setScalar(.38); you.position.y = SEA_Y + .98; U.uRim.value.set('#ffd0a0'); glow.position.set(0, SEA_Y + 1.06, 0); glow.scale.setScalar(1.7)
  group.add(you, castle, glow)
  const [A, B] = pair(N)
  for (let i = 0; i < N; i++) {
    if (!(i & 4095)) await breathe(); const k = Math.random()
    if (k < .55) { const t = T[Math.random() * T.length | 0], j = Math.random() * 6 | 0, a = j / 6 * TAU, y = Math.random(), r = y > .7 ? 1.22 * (1 - y) / .3 : 1; set(A, i, t.x + Math.cos(a) * t.w * r, SEA_Y + y * t.h, t.z + Math.sin(a) * t.w * r, 0); set(B, i, t.k, y, t.a, Math.random()) }
    else if (k < .8) { const q = Math.random() * 7 | 0, r = .40 + .245 * q - .12, a = Math.random() * TAU; set(A, i, r, a, SEA_Y + .03 + Math.random() * (.2 + 1.9 * Math.pow(Math.random(), 2)), 1); set(B, i, q, Math.random(), Math.random(), Math.random()) }
    else { set(A, i, gauss() * 2.6, Math.random() * 3.6 + SEA_Y, gauss() * 1.8 - .5, 2); set(B, i, Math.random(), Math.random(), Math.random(), 0) }
  }
  return {
    A, B, group, turn: 0,
    glsl: /* glsl */`
      void scene(){ float k=aA.w; S=.0078; K=.2; P=aA.xyz;
        if(k<.5){ float reach=smoothstep(0.,1.,uOpen*2.-(aB.x-1.)*.17), gl=pow(.5+.5*sin(uTime*(.6+aB.w)+aB.w*80.),10.), front=pow(max(cos(aB.z-1.5708+.62),0.),1.2); C=mix(vec3(.55,.68,1.),vec3(1.,.80,.56),reach)*(.008+.95*gl*gl*(.35+reach))*(1.-step(.80,front)*smoothstep(0.,.4,uOpen)); }
        else if(k<1.5){ float a=aA.y+uTime*(.05+.05*aB.y)*(mod(aB.x,2.)*2.-1.), reach=smoothstep(0.,1.,uOpen*2.-aB.x*.17); P=vec3(cos(a)*aA.x,aA.z+.03*sin(uTime+a*4.),sin(a)*aA.x); C=vec3(1.,.74,.46)*(.03+.95*pow(aSeed.w,5.))*(.12+reach)*.8; }
        else { float tw=pow(.5+.5*sin(uTime*(.4+aB.x)+aB.y*70.),6.); P+=wob(P,uTime*.2)*.2; C=vec3(.7,.8,1.)*(.02+.4*tw); } }`,
    update(t, dt, s) { const b = 1 + .05 * Math.sin(t * 1.1), y = SEA_Y + 1.02; U.uIn.value.set(0, y, .04, .16 + .10 * s.o); U.uInC.value.set(1, .62, .34).multiplyScalar((.9 + 1.5 * s.o) * b); glow.u.uA.value = (.10 + .42 * s.o) * b }
  }
}
