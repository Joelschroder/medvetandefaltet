import { pair, set, gauss, breathe, rng, grow, sampler, wing, torso, ball, V, TAU } from '../kit.js'

// Santiago Ramón y Cajal drew the cells of the brain by hand, one by one, and called them the mysterious butterflies of the soul.
// First the drawing: cells like trees in a winter garden. Hold, and the branches fold into wings, and they fly.
//               x     y     z    size  turn
const CELLS = [[.02, .02, .35, 1.0, .2], [-1.25, .30, -.55, .74, 1.1], [1.28, .10, -.45, .80, 2.3], [-.62, .75, -1.5, .62, 3.0], [.72, .86, -1.7, .60, .7], [-1.75, -.42, .20, .46, 4.1], [1.78, -.55, .35, .44, 5.0], [.06, 1.42, -2.3, .5, 2.0]]
export async function build({ N }) {
  const [A, B] = pair(N), R = rng(21), n = CELLS.length
  // the pyramidal cell: one trunk up to a crown, a skirt of fine roots, and a thread that leaves downwards
  const cells = Array.from({ length: 3 }, () => {
    const up = grow(R, [0, -.32, 0], [.05, 1, 0], .62, .030, { turn: .22, up: .10, fork: k => k ? 2 : 4, spread: .62, shrink: .60, deep: 4, flat: .45 })
    for (let j = 0; j < 7; j++) { const y = -.20 + j * .075, s = j & 1 ? 1 : -1; grow(R, [0, y, 0], [s, .35 + R() * .4, (R() - .5) * .7], .30, .012, { turn: .34, up: .05, fork: () => 2, spread: .6, shrink: .62, deep: 2, flat: .5 }, 0, up.seg, up.tips) }
    for (let j = 0; j < 8; j++) { const a = j / 8 * TAU; grow(R, [0, -.36, 0], [Math.cos(a), -.30 - R() * .5, Math.sin(a) * .6], .26, .014, { turn: .40, up: -.02, fork: () => 2, spread: .66, shrink: .68, deep: 3, flat: .5 }, 0, up.seg, up.tips) }
    grow(R, [0, -.38, 0], [.05, -1, 0], .95, .007, { turn: .16, up: -.05, fork: () => 2, spread: .7, shrink: .4, deep: 1, flat: .4, thin: .97 }, 0, up.seg, up.tips)
    return sampler(up.seg, .012)
  })
  for (let i = 0; i < N; i++) {
    if (!(i & 1023)) await breathe()
    if (Math.random() < .06) { set(A, i, gauss() * 2.4, Math.random() * 3.4 - 1.35, gauss() * 1.6 - .4, 99); set(B, i, Math.random(), 0, 0, 0); continue }
    const c = Math.random() < .40 ? 0 : 1 + (Math.random() * (n - 1) | 0)
    let p; if (Math.random() < .10) { const d = ball(), r = Math.cbrt(Math.random()); p = [d[0] * .062 * r * (1 - d[1] * .45), -.33 + d[1] * .115 * r, d[2] * .055 * r] } else p = cells[c % 3]()[0]
    set(A, i, ...p, c)
    // a branch becomes a wing on its own side
    if (Math.random() < .13) { const [x, y, z, w] = torso(); set(B, i, x, y, z * 0 + 0, 4 + w * .4) }
    else { const [x, y, w, part] = wing(), s = p[0] < 0 ? -1 : 1; set(B, i, s * (x + .035), y * .95 + .02, w, part) }
  }
  return {
    A, B, turn: .5, uniforms: { uCell: V(CELLS.map(c => ({ x: c[0], y: c[1], z: c[2], w: c[3] })).map(c => new Float32Array([c.x, c.y, c.z, c.w])).reduce((o, c, i) => (o.set(c, i * 4), o), new Float32Array(n * 4))), uTurn: V(CELLS.map(c => c[4])) },
    glsl: /* glsl */`
      uniform vec4 uCell[${n}]; uniform float uTurn[${n}];
      void scene(){
        if(aA.w>50.){ float tw=pow(.5+.5*sin(uTime*(.4+aB.x)+aB.x*60.),6.); P=aA.xyz+wob(aA.xyz*.7,uTime*.25)*.2; C=vec3(1.,.80,.56)*(.03+.42*tw); S=.0085; K=.2; return; }
        int i=int(aA.w+.5); vec4 c=uCell[i]; float turn=uTurn[i], s=c.w, fi=aA.w;
        // cell: a drawing, facing you
        vec3 q=aA.xyz; float far=length(q+vec3(0.,.33,0.));
        q.xz=rot2(turn+.10*sin(uTime*.3+turn))*q.xz; q+=wob(aA.xyz*3.+turn,uTime*.35)*.012*far;
        // butterfly
        float go=smoothstep(fi*.045,fi*.045+.62,uOpen), late=smoothstep(.0,1.,go*1.35-aSeed.w*.35);
        float beat=uTime*(3.1-.9*min(fi,1.)*0.+.35*sin(turn))+turn*2., flap=(.52+.46*sin(beat))*mix(.35,1.,go);
        vec3 b; float part=aB.w, w=aB.z;
        if(part>3.5){ b=vec3(aB.x,aB.y,.02); w=(part-4.)/.4; } else { float x=aB.x, f=flap+.10*sin(beat-abs(x)*1.4)*abs(x); b=vec3(x*cos(f),aB.y,abs(x)*sin(f)); }
        b*=.92; b.yz=rot2(.62+.10*sin(beat*.5))*b.yz; b.xy=rot2(.34*sin(turn*3.)+.12*sin(uTime*.5+turn))*b.xy; b.xz=rot2(.5*sin(turn*1.7)+.25*sin(uTime*.31+turn*2.))*b.xz;
        vec3 at=c.xyz, fly=c.xyz+vec3(.18*sin(uTime*.41+turn*3.),.34+.10*sin(beat+1.5)*.5+.14*sin(uTime*.6+turn),.16*cos(uTime*.37+turn))*go; fly.xy+=c.xy*.14*go;
        vec3 mixd=wob(aA.xyz*2.6+turn*3.,uTime*.5)*.30*late*(1.-late)*2.;
        P=mix(at+q*s,fly+b*s*1.08,late)+mixd*s;
        // the ink still runs in the drawing: signals along the branches
        float run=exp(-sq(fract(far*1.1-uTime*.22+turn*.37)-.5)*150.), fine=pow(aSeed.w,3.);
        vec3 ink=mix(vec3(1.,.62,.34),vec3(1.,.88,.68),fine)*(.20+.55*fine+1.3*run);
        vec3 hue=mix(vec3(.34,.62,1.),vec3(.95,.55,.95),.5+.5*sin(turn*2.6+1.)); hue=mix(hue,vec3(1.,.66,.30),step(fi,.5)*.75);
        float r=length(aB.xy); vec3 glow=mix(vec3(1.,.82,.58),hue,smoothstep(.12,.75,r));
        glow*=part>3.5?.9*w:part>2.5?1.25:part>1.5?.72:part>.5?.62*w:.30*w; glow*=.75+.35*sin(r*9.-uTime*2.2);
        float depth=mix(1.,.62,smoothstep(.2,-2.3,c.z));
        C=mix(ink,glow,late)*depth+vec3(1.,.8,.5)*late*(1.-late)*.7; S=.0082+.001*late; K=.25;
      }`,
    update() {}
  }
}
