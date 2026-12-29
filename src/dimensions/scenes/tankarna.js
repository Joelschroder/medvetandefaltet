import * as THREE from 'three'
import { pair, set, gauss, ball, breathe, makeYou, makeGlow, V, SEA_Y, lerp, step } from '../../thinkers/kit.js'

// Thoughts, as they come: out of the head, up in the air, and gone before you have finished reading.
// Hold, and they come undone. What was words becomes stars, and the sea lies still. Somebody notices that it is quiet.
// The objection: that somebody is a thought as well. Look, and the stars gather into a word.
const SZ = .80, HEAD = [0, SEA_Y + 1.62 * SZ, .02], LIFE = 13, f = x => x.toFixed(3)
const WORDS = ['köpa mjölk', 'vad menade de', 'inte nu', 'jag borde', 'hann inte', 'tänk om', 'klockan', 'varför sa jag så', 'måste sova', 'den där låten', 'glömde jag något', 'sen']
// where they may appear, from the head: sideways, upwards, and a little nearer or further away
const SLOTS = [[-.80, .28, .1], [.62, .52, .2], [.94, .10, .1], [-.28, .64, .2], [-.88, .94, -.1], [.26, .96, .1], [1.0, .84, 0], [-.38, 1.26, .1], [.74, 1.24, -.1], [.28, 1.56, 0], [-.66, 1.62, -.1], [-1.0, -.04, .1]]

const BIG = [1.05, .95, 1.2, 1.15, 1, 1.15, 1.1, .92, 1, .95, .88, 1.35]

// the shape of a word, as points to stand on: [x, y] with the middle in the middle, one unit high
async function ink(words) {
  try { await document.fonts.load('500 120px "Ysabeau Variable"', words.join('')) } catch {}
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), H = 180
  return words.map(w => {
    const font = '500 120px "Ysabeau Variable", "Segoe UI", sans-serif'; x.font = font; const W = c.width = Math.ceil(x.measureText(w).width) + 20; c.height = H; x.font = font; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(w, 10, H / 2)
    const d = x.getImageData(0, 0, W, H).data, at = []; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (d[(j * W + i) * 4 + 3] > 120) at.push((i - W / 2) / 120, (H / 2 - j) / 120)
    return { at, w: W / 120, pick() { const k = Math.random() * at.length / 2 | 0; return [at[k * 2] + (Math.random() - .5) / 120, at[k * 2 + 1] + (Math.random() - .5) / 120] } }
  })
}

export async function build({ N, S, u, fig, world }) {
  const [A, B] = pair(N), W = WORDS.length, shapes = await ink([...WORDS, 'jag']), jag = shapes[W], place = V(Array.from({ length: W }, () => new THREE.Vector4(0, 0, 0, -1))), total = shapes.slice(0, W).reduce((a, s) => a + s.at.length, 0)
  const size = world.mobile ? .150 : .165, un = { uW: place }
  for (let i = 0, k = 0, left = 0; i < N; i++) {
    if (!(i & 4095)) await breathe()
    if (i < N * .80) { if (!left) { left = Math.ceil(shapes[k].at.length / total * N * .80); k++ } left--; const j = Math.min(k - 1, W - 1), [x, y] = shapes[j].pick(), [a, b] = jag.pick(); { const z = size * BIG[j]; set(A, i, x * z, y * z, j, Math.random()) }; set(B, i, a, b, Math.random(), 0) }
    else { set(A, i, gauss() * 3, Math.random() * 4.6 - 1.3, gauss() * 2.6 - .8, 0); set(B, i, Math.random(), Math.random(), Math.random(), 1) }
  }
  const you = makeYou(fig.geo, S, u), U = you.u, glow = makeGlow(u, S, { rays: .4 }), group = new THREE.Group(); you.scale.setScalar(SZ); you.position.set(0, SEA_Y + .93 * SZ, 0); U.uBody.value.set('#241c38'); U.uRim.value.set('#e8c0c8'); glow.position.set(0, HEAD[1], .02); group.add(you, glow)
  const at = WORDS.map((_, i) => ({ t: -i / W, slot: SLOTS[i], n: i })); let clock = 0, next = 0
  return {
    A, B, group, turn: 0, quiet: 1, uniforms: un, enter() { at.forEach((a, i) => { a.t = .62 - i / W * 1.0; if (a.t < 0) a.t += 1 }) },
    glsl: /* glsl */`
      uniform vec4 uW[${W}];
      void scene(){ S=.0068; K=.35; vec3 right=normalize(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])), up=vec3(0.,1.,0.), head=vec3(${HEAD.map(f).join(',')}); M=.7;
        // the stars that words are made of, spread through the whole night
        vec3 h=hash31(aSeed.x*811.+aSeed.y*37.); vec3 star=vec3((h.x-.5)*9.,${f(SEA_Y + .1)}+5.2*pow(h.y,1.15),-3.6+5.0*h.z*h.z); star.xz+=normalize(star.xz+1e-3)*.5; float tw=.55+.45*sin(uTime*(.3+.6*h.x)+h.y*60.); vec3 sc=mix(vec3(.72,.80,1.),vec3(1.,.84,.70),h.z*h.z)*(.030+1.1*pow(aSeed.w,16.))*tw;
        if(aB.w<.5){ vec4 w=uW[int(aA.z+.5)]; float st=aA.w, a=clamp((w.w/.26-st*.55)/.45,0.,1.), b=clamp(((w.w-.66)/.34-st*.45)/.55,0.,1.); a=a*a*(3.-2.*a); float gone=b*b;
          vec3 q=w.xyz+right*aA.x+up*aA.y, from=head+(h-.5)*.10; float way=1.-a; vec3 bend=vec3(sin(way*5.+aA.z*2.),0.,cos(way*4.+aA.z))*.16*way*a*2.; P=mix(from,q,a)+bend; P+=(wob(q*1.6+aA.z,uTime*.3)*.9+up*.5+(h-.5)*.6)*gone*.55; P+=wob(q*2.+3.,uTime*.35)*.020;
          float lit=a*a*(1.-b)*step(0.,w.w); C=mix(vec3(1.,.80,.66),vec3(.98,.88,1.),aB.z)*(.030+.080*aSeed.w)*lit; C+=vec3(1.,.62,.36)*.10*a*(1.-a)*4.*(1.-b)*step(0.,w.w)*aSeed.w;
          float o=smoothstep(st*.55,st*.55+.45,uOpen); o=o*o*(3.-2.*o); P=mix(P,star,o)+wob(P*1.5,uTime*.2)*o*(1.-o)*1.4; C=mix(C,sc,o)+vec3(1.,.74,.56)*o*(1.-o)*.06; S=mix(.0068,.0082,o);
          // the word that all the others hang from
          float mine=step(aB.z,.40), d=smoothstep(st*.5,st*.5+.5,uDoubt)*mine; d=d*d*(3.-2.*d); vec3 j=head+up*.72+right*aB.x*.62+up*aB.y*.62; j+=wob(j*3.+h,uTime*.4)*.014; P=mix(P,j,d)+wob(P*2.,uTime*.3)*d*(1.-d)*1.2; C=mix(C,mix(vec3(1.,.70,.46),vec3(1.,.90,.80),aSeed.w)*(.022+.075*aSeed.w*aSeed.w),d); C*=mix(1.,.55,uDoubt*(1.-mine)); }
        else { float tw2=pow(.5+.5*sin(uTime*(.4+aB.x)+aB.y*70.),6.); P=mix(aA.xyz+wob(aA.xyz,uTime*.3)*.3,star,uOpen); C=mix(mix(vec3(1.,.74,.76),vec3(.80,.70,1.),aB.z)*(.012+.30*tw2),sc,uOpen); }
        if(P.y<${f(SEA_Y)}) C*=0.; }`,
    update(t, dt, s) {
      const o = s.o
      at.forEach((a, i) => { // they do not ask. Only when it is quiet do they stay away
        a.t += dt / LIFE * (1 + .25 * Math.sin(i * 2.4)); if (a.t > 1) { a.t = 0 }
        const [x, y, z] = a.slot, k = .74 + .26 * step(0, .4, a.t); place.value[i].set(HEAD[0] + x * k + .03 * Math.sin(t * .3 + i), HEAD[1] + y * k + .10 * a.t, z, a.t)
      })
      const b = .5 + .5 * Math.sin(t * lerp(3.1, .9, o)), w = .92 + .08 * b
      U.uIn.value.set(0, lerp(HEAD[1], SEA_Y + 1.06 * SZ, o), .02, lerp(.15, .34, o)); U.uInC.value.set(1, lerp(.56, .66, o), lerp(.36, .40, o)).multiplyScalar(lerp(1.5, 1.35, o) * w); U.uOut.value.set(.2, 1.5, .8); U.uOutC.value.set(lerp(1, .6, o), lerp(.72, .72, o), lerp(.76, 1, o)).multiplyScalar(.45)
      glow.position.y = lerp(HEAD[1], SEA_Y + 1.1 * SZ, o); glow.scale.setScalar(1.1 + 1.1 * o); glow.u.uA.value = (.10 + .04 * o) * w
    }
  }
}
