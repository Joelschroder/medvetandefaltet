import { pair, set, noise, breathe } from './kit.js'
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s) }

// It only seems to be there. From one single place in the world, scattered dots line up into somebody with a light inside.
// Hold, and you are taken to the side. There is nobody there, and there never was.
export async function build({ N, fig, world }) {
  const [A, B] = pair(N), { pos, nrm } = fig
  for (let i = 0; i < N; i++) {
    if (!(i & 1023)) await breathe()
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]
    // the picture is cut into shards, as you see it from the front, and every shard hangs at a depth of its own
    const X = x * 2.7 + noise(x * 2.1, y * 2.1, 3) * 1.5, Y = y * 2.7 + noise(x * 2.1, y * 2.1, 8) * 1.5
    let near = 9, cell = 0
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const u = Math.floor(X) + a, v = Math.floor(Y) + b, h = hash(u, v), d = Math.hypot(X - u - h, Y - v - hash(v, u + 9)); if (d < near) { near = d; cell = hash(u * 3 + 1, v * 7 + 2) } }
    set(A, i, x, y, z, (cell * 2 - 1) * 1.55 + (Math.random() < .16 ? (Math.random() - .5) * 1.6 : (Math.random() - .5) * .05))
    set(B, i, nrm[i * 4] / 127, nrm[i * 4 + 1] / 127, nrm[i * 4 + 2] / 127, Math.random())
  }
  // where the picture holds together: exactly where you stand at first
  let eye = null
  return {
    A, B, turn: 0,
    uniforms: {},
    glsl: /* glsl */`
      void scene(){
        vec3 q=aA.xyz, n=aB.xyz, V=normalize(uEye-q);
        // every dot keeps its direction from the eye. Only its distance is wrong
        float deep=1.+aA.w/distance(uEye,q);
        P=uEye+(q-uEye)*deep; 
        float face=dot(n,V), seen=smoothstep(-.02,.12,face);
        float key=max(dot(n,uKey),0.), rim=pow(1.-clamp(face,0.,1.),2.6);
        vec3 h=q-vec3(0.,.10,.10); float heart=exp(-dot(h,h)*9.), core=exp(-dot(h,h)*60.);
        float glow=1.+uDoubt*.9; float beat=.86+.14*sin(uTime*1.3);
        C=vec3(.52,.60,.86)*(.05+.50*key*key+.05*max(n.y,0.))+vec3(.55,.70,1.)*rim*.55;
        C+=vec3(1.,.56,.24)*heart*1.25*beat*glow+vec3(1.,.86,.6)*core*2.2*beat*glow;
        C*=mix(seen,.25+.75*seen,uOpen);
        S=.0125*deep; O=.55*mix(seen,1.,uOpen); K=.6;
        // a few threads of sight, from the eye through each dot
        if(aSeed.z>.94){ float k=fract(aB.w*7.+uTime*.05); P=uEye+(q-uEye)*mix(.55,deep,k); C=vec3(.6,.7,1.)*.10*uOpen*(1.-uDoubt)*step(.0,face); O=0.; S=.006; K=0.; }
      }`,
    update(t, dt, s) {
      // you carry the picture with you a little, and then you leave it behind
      const c = world.cam.position; eye ??= c.clone()
      if (s.open < .02) eye.lerp(c, 1 - Math.exp(-dt * 3))
      s.u.uEye.value.copy(eye)
    }
  }
}
