import * as THREE from 'three'
import { pair, set, gauss, breathe, makeYou, makeGlow, mesh, LIGHT, OVER, NOISE, Shader, V, SEA_Y, TAU, step, lerp, clamp, rng } from '../../thinkers/kit.js'
import { constellation } from '../../map.js'
import { reach } from '../../memory.js'

// The sea from the first step, and over it every star you have lit, as bright as the time you gave it. They stand the way they stand on the map.
// You sit with your back to us. Hold, and a thread runs to you from every star. You follow them, in through the back of the head. Dark. Then the eyes open.
// From behind you the map is bent out of shape. Only from where you sit does every star fall into its place.
// The objection: seen from the side there is no map at all. Each star stands by itself, on a line of its own down to the sea, and knows nothing of the others.
const SZ = .92, HEAD = new THREE.Vector3(0, SEA_Y + 1.62 * SZ, 0), f = x => x.toFixed(4)

export async function build({ N, S, u, fig, world }) {
  const [A, B] = pair(N), R = rng(77), group = new THREE.Group(), C = constellation(), given = world.given ?? {}, n = C.stars.length; await breathe()
  const mean = C.stars.reduce((s, q) => s + (given[q.id] ?? 0), 0) / n || 1, far = Object.fromEntries(C.stars.map(q => [q.id, 7 + 46 * Math.pow(R(), 1.5)])), of = Object.fromEntries(C.stars.map((q, k) => [q.id, k / n]))
  const bright = id => given[id] ? reach(given[id], mean) : .3
  const un = { uHead: V(HEAD), uSpan: V(new THREE.Vector3(.8, .07, .62)), uLit: V(0), uThread: V(0), uNear: V(0), uLid: V(0), uCover: V(0), uMirror: world.parts.u.uMirror }
  const SKY = /* glsl */`uniform vec3 uHead,uSpan; uniform float uLit,uThread,uNear;
    vec3 toward(vec2 q){ float az=q.x*uSpan.x, el=mix(uSpan.y,uSpan.z,q.y); return vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el)); }
    float away(float z,float no){ return mix(z,1.6+z*.22,no); }`
  // ---- the stars
  const quad = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(2, 2)); quad.instanceCount = n
  quad.setAttribute('iS', new THREE.InstancedBufferAttribute(new Float32Array(C.stars.flatMap(q => [...q.at, far[q.id], of[q.id]])), 4)); quad.setAttribute('iC', new THREE.InstancedBufferAttribute(new Float32Array(C.stars.flatMap(q => [...q.color.map(c => Math.pow(c / 255, 2.2)), bright(q.id) * q.big])), 4))
  const stars = mesh(quad, new Shader({
    uniforms: { ...un, uTime: S.uTime, uPres: u.uPres, uDoubt: u.uDoubt }, ...LIGHT,
    vertexShader: SKY + /* glsl */`attribute vec4 iS,iC; uniform float uTime,uDoubt; varying vec2 v; varying vec4 vC; varying float vI; void main(){ v=position.xy; vec3 p=uHead+toward(iS.xy)*away(iS.z,uDoubt); vec4 m=viewMatrix*vec4(p,1.); float d=-m.z; float born=uLit*1.12-iS.w; vI=smoothstep(0.,.07,born)+2.2*smoothstep(0.,.02,born)*exp(-max(born,0.)*26.); vI*=.86+.14*sin(uTime*(.7+fract(iS.w*37.))+iS.w*90.); vC=iC; m.xy+=position.xy*d*(.014+.030*iC.w)*mix(1.,1.35,uNear); gl_Position=projectionMatrix*m; }`,
    fragmentShader: /* glsl */`varying vec2 v; varying vec4 vC; varying float vI; uniform float uPres; void main(){ float r=length(v); if(r>1.) discard; float edge=1.-r; edge*=edge; vec2 a=abs(v); float cross=exp(-min(a.x,a.y)*60.)*pow(edge,1.5)*.5; float core=exp(-r*r*260.)*3., halo=(.020/(r*r+.016))*edge*.42; vec3 c=mix(vC.rgb,vec3(1.,.97,.92),clamp(core,0.,1.))*(core+halo+cross)*(.35+.9*vC.w)*vI; gl_FragColor=vec4(c*smoothstep(.2,.9,uPres),0.); }`
  }), 2); group.add(stars)

  // ---- you, and the star that was you all along
  const you = makeYou(fig.geo, S, u), U = you.u, star = makeGlow(u, S, { rays: .8 }); you.scale.setScalar(SZ); you.rotation.y = Math.PI; you.position.set(0, SEA_Y + .93 * SZ, 0); star.position.copy(HEAD); group.add(you, star); U.uBody.value.set('#101a34'); U.uRim.value.set('#a9c4ff')
  // ---- the eyelids, seen from the inside
  const lids = mesh(new THREE.PlaneGeometry(2, 2), new Shader({
    uniforms: { uLid: un.uLid, uCover: un.uCover, uMirror: un.uMirror, uTime: S.uTime }, ...OVER, depthTest: false,
    vertexShader: 'varying vec2 v; uniform float uMirror,uCover; void main(){ v=position.xy; gl_Position=uMirror>.5||uCover<.002?vec4(2.,2.,2.,1.):vec4(position.xy,0.,1.); }',
    fragmentShader: NOISE + /* glsl */`varying vec2 v; uniform float uLid,uCover,uTime; void main(){ float x=v.x*.92, x2=x*x, up=mix(-.34+.06*x2,1.72-.62*x2,uLid), lo=mix(-.30-.06*x2,-1.66+.50*x2,uLid); float soft=mix(.05,.55,uLid); float a=max(smoothstep(up-soft,up+.02,v.y),smoothstep(-lo-soft,-lo+.02,-v.y)); float n=.5+.28*sin(v.x*2.3+uTime*.21+1.4*sin(v.y*1.7+uTime*.13))+.22*sin(v.y*3.1-uTime*.17+1.1*sin(v.x*2.9-uTime*.11));
      float line=(exp(-abs(v.y-up+soft*.4)*9.)+exp(-abs(v.y-lo-soft*.4)*9.))*uLid*(1.-uLid); vec3 c=vec3(.046,.0115,.006)*(.45+.8*n)*(1.-uLid)+vec3(1.,.46,.20)*line*.10; a*=uCover; gl_FragColor=vec4(c*a,a); }`
  }), 40); group.add(lids)

  // ---- motes: along the lines of the map, and along the threads
  const len = C.lines.map(l => { const d = [0]; l.pts.forEach((p, i) => i && d.push(d[i - 1] + Math.hypot((p[0] - l.pts[i - 1][0]) * 1.6, p[1] - l.pts[i - 1][1]))); return d }), sum = []; len.reduce((s, d, i) => sum[i] = s + d.at(-1), 0)
  for (let i = 0; i < N; i++) {
    if (!(i & 4095)) await breathe(); const k = Math.random()
    if (k < .46) { const x = Math.random() * sum.at(-1); let l = 0; while (sum[l] < x) l++; const L = C.lines[l], d = len[l], s = Math.random() * d.at(-1); let j = 1; while (d[j] < s && j < d.length - 1) j++; const t = (s - d[j - 1]) / (d[j] - d[j - 1] || 1), [a, b] = [L.pts[j - 1], L.pts[j]], e = (j - 1 + t) / (L.pts.length - 1), w = .0032 + .006 * Math.pow(Math.random(), 4); set(A, i, lerp(a[0], b[0], t) + gauss() * w * .62, lerp(a[1], b[1], t) + gauss() * w, lerp(far[L.ids[0]], far[L.ids[1]], e), Math.max(of[L.ids[0]], of[L.ids[1]]) * .98); set(B, i, ...L.c.map(c => Math.pow(c / 255, 2.2)), Math.random() * .98) }
    else if (k < .82) { const q = C.stars[Math.random() * n | 0]; set(A, i, q.at[0], q.at[1], far[q.id], of[q.id] * .98); set(B, i, ...q.color.map(c => Math.pow(c / 255, 2.2)), 1 + Math.random() * .98) }
    else { set(A, i, gauss() * 2.8, Math.random() * 3.4 - 1.3, gauss() * 2.4 - .6, Math.random()); set(B, i, Math.random(), Math.random(), Math.random(), 2.5) }
  }
  let lid = 0, open = 0, blink = 4, chime = 0
  const self = {
    A, B, group, turn: 0, quiet: 1, uniforms: un, mix: 0, rang: { n: 0, m: 8, g: 0 }, enter() { un.uLit.value = 0; lid = open = 0; blink = 4; chime = 0 },
    says: s => s.w.doubt ? '' : lid > .25 ? s.w.ch.text2 : '',
    glsl: SKY + /* glsl */`
      void scene(){ S=.0060; K=.45; M=.35; vec3 cam=cameraPosition;
        if(aB.w<1.){ vec3 d=toward(aA.xy); P=uHead+d*away(aA.z,uDoubt); float born=smoothstep(aA.w,aA.w+.08,uLit*1.12-.02); float tw=pow(.5+.5*sin(uTime*(.5+aSeed.x*1.5)+aB.w*90.),3.); float big=pow(aSeed.w,5.); C=aB.rgb*(.055+.13*tw+.55*big*tw)*born*mix(.75,1.2,uNear)*(1.-smoothstep(0.,.75,uDoubt)); float dist=length(P-cam); S=dist*(.00105+.0009*big); }
        else if(aB.w<2.){ float w=fract(aB.w-uTime*(.05+.05*aSeed.y)); vec3 d=toward(aA.xy); float r=.10+(aA.z-.10)*pow(w,2.3); float s=sin(w*3.1416); P=uHead+d*r+vec3(d.z,.35,-d.x)*s*.02*r*sin(w*9.+aA.w*50.+uTime*.4)+vec3(0.,.05*s*r*(aA.w-.5),0.); P+=(aSeed.xyz-.5)*.012*(1.+r*.25);
          float grown=smoothstep(1.-uThread*1.15,1.-uThread*1.15+.12,w); float dist=length(P-cam); float head=exp(-sq((w-1.+uThread*1.15-.06)*18.))*step(uThread,.97); C=mix(aB.rgb,vec3(1.,.90,.74),.35)*(.030+.16*pow(aSeed.w,4.)+.5*head)*grown*(1.-uNear)*(1.-smoothstep(0.,.5,uDoubt))*smoothstep(.02,.10,w)*smoothstep(.25,1.1,dist); S=dist*.00125;
          float no=smoothstep(.45,1.,uDoubt); if(no>0.){ vec3 q=uHead+d*away(aA.z,uDoubt); float e=fract(aB.w*7.13), rim=step(.72,aSeed.x), a=e*TAU; vec3 foot=vec3(q.x,mix(q.y,-(1.42),e),q.z); if(rim>.5) foot=vec3(q.x+cos(a)*.16,-1.415,q.z+sin(a)*.16); else foot.xz+=(aSeed.yz-.5)*.012;
            P=foot; dist=length(P-cam); S=dist*.00105; C=mix(aB.rgb,vec3(.8,.88,1.),.4)*(rim>.5?.16:.05+.14*pow(aSeed.w,5.)+.16*exp(-e*9.))*no; } }
        else { float tw=pow(.5+.5*sin(uTime*(.4+aB.x)+aB.y*70.),7.); P=aA.xyz+wob(aA.xyz,uTime*.18)*.3; C=mix(vec3(.62,.74,1.),vec3(1.,.88,.70),aB.z)*(.005+.22*tw*aA.w)*smoothstep(.4,1.6,length(P-cam)); if(P.y<${f(SEA_Y)}) C*=0.; }
      }`,
    update(t, dt, s) {
      const d = s.doubt, c = s.w.cam, wide = clamp((c.aspect - .6) / .8), dist = c.position.distanceTo(HEAD); un.uSpan.value.set(lerp(.56, .92, wide), lerp(.085, .075, wide), lerp(.84, .60, wide))
      if (s.pres > .5) un.uLit.value = Math.min(1, un.uLit.value + dt / 5.5)
      un.uThread.value = step(.04, .62, s.open) * 1.0; self.mix = s.o * (1 - d)
      // near the head it grows dark. Once inside, the eyes open.
      HEAD.z = 4.4 * step(0, 1, d); you.position.z = star.position.z = HEAD.z // in the objection you move aside, so that both you and the stars have room
      const inside = dist < .19 && !s.w.doubt; un.uCover.value = 1 - step(.28, .95, dist); open = inside ? Math.min(1, open + dt / 2.6) : Math.max(0, open - dt / .32); lid = step(0, 1, open)
      if (inside && open === 1 && !s.w.still) { blink -= dt; if (blink < 0) blink = 5 + Math.random() * 5 } const b = blink < .24 ? Math.sin(blink / .24 * Math.PI) : 0; un.uLid.value = lid * (1 - b); un.uNear.value = 1 - step(.1, .7, dist)
      if (open > .05 && chime < 4 && open > .05 + chime * .12) { self.rang.m = [8, 10, 12, 16][chime]; self.rang.g = .05; self.rang.n++; chime++ } if (open === 0) chime = 0
      const near = step(.25, 1.6, dist), beat = .93 + .07 * Math.sin(t * 1.25), warm = .75 + .6 * un.uThread.value; U.uIn.value.set(HEAD.x, HEAD.y, HEAD.z, .30); U.uInC.value.set(1, .64, .36).multiplyScalar(1.25 * warm * beat); U.uOut.value.set(0, 1.6, -2.6); U.uOutC.value.set(.55, .68, 1).multiplyScalar(.9 * un.uLit.value)
      star.scale.setScalar(1.25 + .5 * un.uThread.value); star.u.uC.value.setRGB(1, .83, .60); star.u.uA.value = (.10 + .09 * un.uThread.value) * beat * near; you.visible = dist > .2 || d > .1
    }
  }
  return self
}
