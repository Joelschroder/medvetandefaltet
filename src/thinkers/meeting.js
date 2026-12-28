import * as THREE from 'three'
import { lighter } from '../answers/you.js'
import { pair, set, gauss, breathe, makeGlow, mesh, OVER, NOISE, Shader, V, SEA_Y, TAU } from './kit.js'
import { THINKERS, THREADS, SIDES } from './list.js'

// The conversation that never took place. All twenty-four sit round one light, in the order they lived, the oldest beside the youngest.
// Between them run threads: whole ones from someone to the one who read them, dotted ones where the same thought came twice, with nothing in between.
// Go near one of them, and you see who they are talking with.
const ORDER = ['zhuangzi', 'nagasena', 'fazang', 'shankara', 'avicenna', 'hildegard', 'ibnarabi', 'eckhart', 'teresa', 'blake', 'schopenhauer', 'fechner', 'dickinson', 'james', 'cajal', 'tagore', 'uexkull', 'jung', 'schrodinger', 'bohm', 'penrose', 'sagan', 'blackmore', 'massimini']
const RX = 1.72, RZ = 1.98, SZ = .235, n = ORDER.length, HEAD = SEA_Y + 1.62 * SZ, FIRE = [0, SEA_Y + .34, 0]
export async function build({ N, S, u, fig, world }) {
  const folk = ORDER.map((id, i) => { const t = THINKERS.find(x => x.id === id), a = -.55 + (i + .5) / n * TAU, c = new THREE.Color(SIDES[t.side][1]).lerp(new THREE.Color(t.pal.acc), .25); return { id, x: Math.sin(a) * RX, z: -Math.cos(a) * RZ, a, c } }), at = id => ORDER.indexOf(id)
  const links = THREADS.map(([a, b, kind]) => [at(a), at(b), kind === 'read' ? 0 : 1]), lit = V(new Float32Array(n)), who = V(folk.map(f => new THREE.Vector4(f.x, HEAD, f.z, 0))), hue = V(folk.map(f => new THREE.Vector3(f.c.r, f.c.g, f.c.b))), dim = V(0)
  await breathe()
  const g = lighter(fig.geo, .050), ig = new THREE.InstancedBufferGeometry(); ig.index = g.index; for (const k of ['position', 'normal']) ig.setAttribute(k, g.attributes[k]); ig.setAttribute('iAt', new THREE.InstancedBufferAttribute(new Float32Array(folk.flatMap((f, i) => [f.x, f.z, Math.PI - f.a + Math.PI, i])), 4)); ig.instanceCount = n
  const crowd = mesh(ig, new Shader({
    uniforms: { uTime: S.uTime, uPres: u.uPres, uKey: S.uKey, uKeyCol: S.uKeyCol, uLit: lit, uHue: hue, uDim: dim }, ...OVER, depthWrite: true,
    vertexShader: `attribute vec4 iAt; uniform float uLit[${n}]; uniform vec3 uHue[${n}]; varying vec3 vW,vN,vO,vH; varying float vL,vI; void main(){ int i=int(iAt.w+.5); vL=uLit[i]; vH=uHue[i]; vI=iAt.w; vO=position; float c=cos(iAt.z),s=sin(iAt.z); mat3 T=mat3(c,0.,-s,0.,1.,0.,s,0.,c); vec3 p=T*position*${SZ.toFixed(3)}*(1.+.10*vL)+vec3(iAt.x,${(SEA_Y + .93 * SZ).toFixed(3)}+.02*vL,iAt.y); vN=T*normal; vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: NOISE + /* glsl */`varying vec3 vW,vN,vO,vH; varying float vL,vI; uniform float uTime,uPres,uDim; uniform vec3 uKey,uKeyCol;
      void main(){ float x=smoothstep(.1,.9,uPres*1.5-vI*.018)*1.25-vnoise(vO*7.)*.9-.12; if(x<0.||vW.y<${(SEA_Y - .03).toFixed(2)}) discard; float edge=1.-smoothstep(0.,.14,x); vec3 V=normalize(cameraPosition-vW), N=normalize(vN); float nv=abs(dot(N,V)), fr=pow(1.-nv,2.6);
        vec3 l=vec3(${FIRE.map(v => v.toFixed(2)).join(',')})-vW; float d=length(l), f=max(dot(N,l/d)*.7+.3,0.)*(.92+.08*sin(uTime*5.+vI)); vec3 c=vec3(.016,.020,.044)*(.5+.5*N.y)+vH*fr*.42+vec3(1.,.62,.32)*f*f*(.62-.22*uDim)/(.4+d*d*.35);
        vec3 h=vO-vec3(0.,.10,.05); float heart=exp(-dot(h,h)*5.); c+=vH*vec3(1.,.86,.74)*(heart*(.10+1.5*vL)+vL*(.16+.7*fr)); c*=1.-.45*uDim*(1.-min(vL*1.4,1.)); c+=vec3(1.,.8,.5)*edge*edge*1.6; gl_FragColor=vec4(c,1.); }`
  }), 3)
  const glow = makeGlow(u, S, { rays: .35 }), group = new THREE.Group(); glow.position.set(...FIRE); glow.scale.setScalar(1.9); glow.u.uC.value.set('#ffc890'); group.add(crowd, glow)
  const [A, B] = pair(N), m = links.length
  for (let i = 0; i < N; i++) {
    if (!(i & 4095)) await breathe(); const k = Math.random()
    if (k < .52) { const j = Math.random() * m | 0; set(A, i, links[j][0], links[j][1], Math.random(), links[j][2]); set(B, i, gauss(), gauss(), Math.random(), 0) }
    else if (k < .70) { set(A, i, Math.random(), Math.random(), Math.random(), 0); set(B, i, gauss(), gauss(), gauss(), 1) } // the fire
    else if (k < .82) { const a = Math.random() * TAU, r = 1 + gauss() * .015 + (Math.random() < .3 ? .22 : 0); set(A, i, a, r, Math.random(), 0); set(B, i, 0, 0, 0, 2) } // the ring on the water
    else if (k < .88) { const j = Math.random() * n | 0; set(A, i, j, Math.random(), Math.random(), 0); set(B, i, gauss(), gauss(), gauss(), 3) }
    else { set(A, i, gauss() * 3.2, Math.random() * 4.2 - 1.2, gauss() * 2.6, 0); set(B, i, Math.random(), Math.random(), Math.random(), 4) }
  }
  const v = new THREE.Vector3(); let near = -1, tour = 0, chosen = -1
  const hit = (x, y) => { let best = .17, b = -1; folk.forEach((q, i) => { v.set(q.x, HEAD - .10, q.z).project(world.cam); const d = Math.hypot((v.x - x) * world.cam.aspect, v.y - y); if (d < best) { best = d; b = i } }); return b }
  const scene = {
    A, B, group, turn: 0, uniforms: { uWho: who, uHue: hue }, near: null, enter() { near = chosen = -1; tour = 0; scene.near = null },
    choose(x, y) { chosen = hit(x, y); return folk[chosen]?.id },
    glsl: /* glsl */`
      uniform vec4 uWho[${n}]; uniform vec3 uHue[${n}];
      void scene(){ float k=aB.w; S=.0080; K=.24;
        if(k<.5){ // a thread: it leaves a head, goes up over the fire, and comes down in another. .w says how lit it is: one end must be the one you look at
          vec4 a=uWho[int(aA.x+.5)], b=uWho[int(aA.y+.5)]; float dots=aA.w, t=dots>.5?(floor(aA.z*34.)+.5+(aB.z-.5)*.24)/34.:aA.z; float d=distance(a.xyz,b.xyz), on=max(max(a.w,b.w)-.36,0.)/.64;
          vec3 mid=mix(a.xyz,b.xyz,.5)*vec3(.72,1.,.72)+vec3(0.,.34+.42*d,0.); P=mix(mix(a.xyz,mid,t),mix(mid,b.xyz,t),t); float w=sin(t*3.1416); P+=vec3(aB.x,aB.y,-aB.x)*(dots>.5?.0045:.004+.010*w*aSeed.x);
          vec3 c=mix(uHue[int(aA.x+.5)],uHue[int(aA.y+.5)],smoothstep(.2,.8,t)); float run=exp(-sq(fract(t+uTime*.16+aA.x*.37+aA.y*.11)-.5)*110.); // from the one who wrote to the one who read
          C=c*(.085+.10*run)+c*on*(.42+1.3*run)*(.5+aSeed.w); C*=.30+.70*w; S=.0076+.0020*on; }
        else if(k<1.5){ float t=fract(aA.x+uTime*(.16+.22*aA.y)), r=(.13*(1.-t*.55)+.05*t)*pow(aA.z,.5); P=vec3(aB.x*.5,0.,aB.y*.5)*r*1.8; P.y=t*(.35+.75*aA.y*aA.y); P+=wob(vec3(P.x*4.,P.y*3.-uTime*1.2,P.z*4.),uTime)*.10*t; P+=vec3(${FIRE[0].toFixed(2)},${(SEA_Y + .05).toFixed(2)},${FIRE[2].toFixed(2)}); C=mix(vec3(1.,.84,.52),vec3(1.,.34,.12),t)*(1.-t)*(.12+.75*pow(aSeed.w,3.)); S=.0095; }
        else if(k<2.5){ float a=aA.x+uTime*.03; P=vec3(sin(a)*${RX.toFixed(2)}*aA.y,${(SEA_Y + .025).toFixed(3)}+.02*sin(a*8.+uTime),-cos(a)*${RZ.toFixed(2)}*aA.y); C=vec3(1.,.74,.48)*(.03+.16*pow(.5+.5*sin(a*3.-uTime*.5),4.))*(.4+aA.z); if(uMirror>.5) C*=0.; }
        else if(k<3.5){ vec4 q=uWho[int(aA.x+.5)]; float t=fract(aA.y+uTime*(.08+.08*aA.z)); P=q.xyz+aB.xyz*(.02+.05*t)+vec3(0.,t*.34,0.); C=uHue[int(aA.x+.5)]*q.w*(1.-t)*(.15+.9*pow(aSeed.w,3.)); }
        else { float tw=pow(.5+.5*sin(uTime*(.4+aB.x)+aB.y*70.),6.); P=aA.xyz+wob(aA.xyz,uTime*.2)*.2; C=mix(vec3(.7,.78,1.),vec3(1.,.82,.6),aB.z)*(.02+.4*tw); } }`,
    update(t, dt, s) {
      const p = world.ptr
      if (s.pres > .55 && world.ch.ask) { const here = p.down || (p.seen && !world.mobile && world.t - p.t < 6); if (chosen >= 0) near = chosen; else if (here) { near = hit(p.x, p.y); tour = 0 } else { tour += dt; near = tour > 4.5 ? [18, 7, 13, 2, 16, 5, 10, 21, 0, 9, 15, 3][Math.floor((tour - 4.5) / 4.2) % 12] : -1 } } else near = -1
      const id = near < 0 ? null : ORDER[near]; if (id !== scene.near) { scene.near = id; world.on.near?.(id) }
      // the one you look at is lit, and those it talks with a little less
      const friends = near < 0 ? [] : links.flatMap(([a, b]) => a === near ? b : b === near ? a : []), k = 1 - Math.exp(-dt * 3.6)
      for (let i = 0; i < n; i++) { const to = i === near ? 1 : friends.includes(i) ? .55 : 0; lit.value[i] += (to - lit.value[i]) * k; who.value[i].w += ((i === near ? 1 : friends.includes(i) ? .30 : 0) - who.value[i].w) * k }
      dim.value += ((near < 0 ? 0 : 1) - dim.value) * k; glow.u.uA.value = (.30 - .12 * dim.value) * (1 + .07 * Math.sin(t * 5.3) * Math.sin(t * 2.1))
    }
  }
  return scene
}
