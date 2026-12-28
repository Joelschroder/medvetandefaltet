import * as THREE from 'three'
import { makeYou, makeGlow } from './you.js'
import { ANSWERS, FAMILIES } from './list.js'
import { pair, set, gauss, breathe, lerp, clamp, TAU } from './kit.js'

// The question. You sit there, unlit. Around you stand twelve stars, one for each answer, in their four families.
// Go near a star and it lights you from where it stands: a thread runs from it into your head.
const CY = -.02, RX = 1.34, RY = 1.56, SZ = .92, OY = -.60
const wrap = x => Math.atan2(Math.sin(x), Math.cos(x))

export async function build({ N, S, u, fig, world }) {
  // clockwise, from low on the left, over the crown, to low on the right, with a pause between the families
  const gap = 1.75, total = ANSWERS.length - 1 + (FAMILIES.length - 1) * (gap - 1), stars = []; let k = 0
  FAMILIES.forEach(([, ids], f) => ids.forEach((id, j) => { if (k || j) stars.length && (k += j ? 1 : gap); const a = lerp(-2.22, 2.22, k / total), c = ANSWERS.find(x => x.id === id).pal; stars.push({ id, f, a, x: Math.sin(a) * RX, y: CY + Math.cos(a) * RY, c: new THREE.Color(c.hor).lerp(new THREE.Color(c.acc), .35) }) }))
  const un = { uStar: { value: stars.map(s => new THREE.Vector4(s.x, s.y, 0, 0)) }, uStarC: { value: stars.map(s => new THREE.Vector3(s.c.r, s.c.g, s.c.b)) }, uHead: { value: new THREE.Vector3(0, OY + .66 * SZ, .06) } }
  const [A, B] = pair(N), n = stars.length
  for (let i = 0; i < N; i++) {
    if (!(i & 1023)) await breathe()
    const r = Math.random(), s = Math.random() * n | 0
    if (r < .30) { set(A, i, s, Math.random() * TAU, Math.random(), Math.random()); set(B, i, gauss(), gauss(), gauss(), 0) } // the stars
    else if (r < .52) { set(A, i, s, Math.random(), Math.random() * TAU, Math.sqrt(Math.random())); set(B, i, gauss(), gauss(), gauss(), 1) } // the threads
    else if (r < .66) { const a = Math.floor(Math.random() * (n - 1)), same = stars[a].f === stars[a + 1].f; set(A, i, same ? a : n - 1, Math.random(), Math.random() * TAU, Math.random()); set(B, i, gauss(), gauss(), gauss(), same ? 2 : 3) } // families hang together
    else { set(A, i, Math.random(), Math.random(), Math.random(), Math.random()); set(B, i, gauss(), gauss(), gauss(), 3) }
  }
  const group = new THREE.Group(), you = makeYou(fig.geo, S, u), U = you.u, glow = makeGlow(u, S, { rays: .5 })
  you.scale.setScalar(1.12 * SZ); you.position.y = OY - .06; U.uBody.value.set('#1a2140'); U.uRim.value.set('#8f9cf0'); glow.scale.setScalar(1.7); group.add(you, glow)
  const v = new THREE.Vector3(), at = new THREE.Vector3(0, 1.4, 0), to = new THREE.Vector3(), col = new THREE.Color('#ffd9b0'), light = n => n >= 0 ? stars[n].c : null, white = new THREE.Color('#ffe2bd')
  let near = -1, tour = 0, lit = 0, chosen = -1
  const hit = (x, y) => { let best = .36, b = -1; stars.forEach((q, i) => { v.set(q.x, q.y, 0).project(world.cam); const d = Math.hypot((v.x - x) * world.cam.aspect, v.y - y); if (d < best) { best = d; b = i } }); return b }
  const scene = {
    A, B, group, turn: 0, uniforms: un, near: null, enter() { near = chosen = -1; tour = 0; scene.near = null; scene.touring = false },
    choose(x, y) { chosen = hit(x, y); return stars[chosen]?.id },
    glsl: /* glsl */`
      uniform vec4 uStar[${n}]; uniform vec3 uStarC[${n}]; uniform vec3 uHead;
      void scene(){
        float ty=aB.w; S=.0092; K=.2;
        if(ty<.5){ vec4 s=uStar[int(aA.x+.5)]; vec3 c=uStarC[int(aA.x+.5)]; float on=s.w, h=aA.x*2.39, beat=.85+.15*sin(uTime*(1.+.2*sin(h))+h*3.); vec3 q;
          if(aA.z<.34){ q=normalize(aB.xyz)*.034*pow(aSeed.w,1.5)*(1.+.9*on); C=mix(c,vec3(1.,.95,.88),.55)*(.55+1.5*on)*beat; }
          else if(aA.z<.80){ float R=(aA.w<.6?.092:.060)*(1.+.55*on), a=aA.y+uTime*(aA.w<.6?.35:-.55); q=vec3(cos(a),sin(a),0.)*R; q.yz=rot2(1.15+h+.12*sin(uTime*.4+h))*q.yz; q.xy=rot2(h*1.7+uTime*.08)*q.xy; q+=aB.xyz*.0012; C=c*(.30+1.0*on)*(.5+.5*sin(a*2.-uTime*1.4)); }
          else { q=aB.xyz*(.06+.05*on); C=c*(.10+.30*on)*aSeed.z; }
          P=s.xyz+q+vec3(0.,.016*sin(uTime*.6+h*2.),0.);
        } else if(ty<1.5){ // the thread from a star to you
          vec4 s=uStar[int(aA.x+.5)]; vec3 c=uStarC[int(aA.x+.5)]; float on=s.w, t=fract(aA.y+uTime*(.10+.05*aSeed.x)), reach=smoothstep(0.,1.,on);
          vec3 mid=mix(s.xyz,uHead,.5)+vec3(-s.x*.16,.34,.30), a=mix(s.xyz,mid,t), b=mix(mid,uHead,t); P=mix(a,b,t);
          float w=.055*sin(t*3.1416)*aA.w+.004, tw=aA.z+t*7.+uTime*.5; P+=vec3(cos(tw),sin(tw),sin(tw*1.3))*w;
          C=mix(c,vec3(1.,.80,.55),t*.7)*(.10+.75*exp(-aA.w*2.6)+.9*pow(aSeed.w,5.))*smoothstep(0.,.06,t)*smoothstep(reach*1.05,reach*1.05-.08,t)*step(.01,on)*reach;
        } else if(ty<2.5){ // stars of one family share a faint arc
          int i=int(aA.x+.5); vec4 a=uStar[i], b=uStar[i+1]; float t=aA.y; vec2 e=vec2(${RX.toFixed(2)},${RY.toFixed(2)}); float p=atan(a.x/e.x,(a.y-(${CY.toFixed(2)}))/e.y), q=atan(b.x/e.x,(b.y-(${CY.toFixed(2)}))/e.y), r=mix(p,q,t);
          P=vec3(sin(r)*e.x,${CY.toFixed(2)}+cos(r)*e.y,0.)+aB.xyz*.004; float mid=smoothstep(0.,.17,t)*smoothstep(1.,.83,t);
          C=mix(uStarC[i],uStarC[i+1],t)*(.13+.5*max(a.w,b.w)*.6+.35*exp(-sq(fract(t-uTime*.11+aA.x*.3)-.5)*90.))*mid; S=.0075;
        } else { // the air around
          float a=aA.x*6.2832+uTime*.02*(1.+aA.z), r=.5+3.4*sqrt(aA.y); P=vec3(cos(a)*r,mix(-1.36,2.3,pow(aA.w,1.4)),sin(a)*r-.8); P+=wob(P*.8,uTime*.3)*.12;
          float tw=pow(.5+.5*sin(uTime*(.3+aSeed.z)+aSeed.x*70.),5.); C=mix(uFieldA,uFieldB,aSeed.w)*(.025+.34*tw)*smoothstep(4.,1.6,r); S=.0085;
        }
      }`,
    update(t, dt, s) {
      const w = world, p = w.ptr
      if (s.pres > .55 && w.ch.ask) {
        // whichever star you are near. Left alone, the light goes round by itself
        const here = p.down || (p.seen && !w.mobile && w.t - p.t < 6)
        scene.touring = !here
        if (chosen >= 0) near = chosen
        else if (here) { near = hit(p.x, p.y); tour = 0 } else { tour += dt; near = tour > 5 ? Math.floor((tour - 5) / 3.4) % (n + 1) : -1; if (near === n) near = -1 }
      } else near = -1
      const id = near < 0 ? null : stars[near].id
      if (id !== scene.near) { scene.near = id; w.on.near?.(id) }
      un.uStar.value.forEach((q, i) => { q.w += ((i === near ? 1 : 0) - q.w) * (1 - Math.exp(-dt * (i === near ? 3.4 : 4.6))) })
      lit += ((near >= 0 ? 1 : 0) - lit) * (1 - Math.exp(-dt * 2.4))
      // the light itself: at the star, or loose in the air around you
      if (near >= 0) to.set(stars[near].x, stars[near].y, .1); else to.set(Math.sin(t * .37) * .95, .55 + .75 * Math.sin(t * .29 + 1), .35 + .5 * Math.cos(t * .37))
      at.lerp(to, 1 - Math.exp(-dt * (near >= 0 ? 5 : .9))); col.lerp(light(near) ?? white, 1 - Math.exp(-dt * 3))
      glow.position.copy(at); glow.u.uC.value.copy(col); glow.u.uA.value = .20 + .12 * lit
      U.uOut.value.copy(at); U.uOutC.value.set(col.r, col.g, col.b).multiplyScalar(2.6 + 1.6 * lit)
      U.uIn.value.set(0, un.uHead.value.y - .10 * lit, .02, .10 + .24 * lit); U.uInC.value.set(1, .62, .34).multiplyScalar(1.5 * lit)
    }
  }
  return scene
}
