import * as THREE from 'three'
import { pair, set, gauss, breathe, mesh, NOISE, Shader, V, SEA_Y, TAU, lerp, clamp, rng, noise, pick, sums } from '../../thinkers/kit.js'
import { makeSea } from '../../sea.js'

// A forest of spruce at dusk, and a small one in the shade of a large one.
// Hold, and you rise above the tops. The ground turns clear, and threads of fungi shine down there like a city at night.
// The objection: the threads go dark. Every spruce stands in a ring of its own and reaches for the light. The small one still stands in the shade.
const W = 9, f = x => x.toFixed(3)

export async function build({ N, S, u, world }) {
  const [A, B] = pair(N), R = rng(23), group = new THREE.Group()
  // ---- who stands where: [x, z, height, width, turn]. The large one first, then the small one.
  const trees = [[0, 0, 3.15, .74, .3], [.60, .78, .74, .30, 1]]
  for (let n = 0; n < 9000 && trees.length < 150; n++) { const a = R() * TAU, r = .9 + 7.6 * Math.sqrt(R()), x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.hypot(x, z) < 1.3 || Math.hypot(x - .6, z - .78) < .8) continue; const open = z > .3 && Math.abs(x - z * .16) < 1.25 + .20 * z, h = open ? .42 + .5 * R() : (1.25 + 1.5 * R()) * (r > 5 ? 1.15 : 1), w = h * (.19 + .05 * R()); if (trees.some(t => Math.hypot(t[0] - x, t[1] - z) < (t[3] + w) * .88)) continue; trees.push([x, z, h, w, R() * TAU]) }
  const T = trees.length
  // one spruce: whorls of branches that hang a little, longest at the bottom
  const pos = [], nrm = [], uv = [], idx = [], tri = (...p) => { const a = pos.length / 3; for (const [q, m, t] of p) { pos.push(...q); nrm.push(...m); uv.push(...t) } for (let i = 2; i < p.length; i++) idx.push(a, a + i - 1, a + i) }
  const LAY = 20; for (let l = 0; l < LAY; l++) { const y = .07 + .93 * Math.pow(l / LAY, .92), r = Math.pow(1 - y, .86) * (1 + .10 * (R() - .5)) + .02, n = Math.round(lerp(17, 6, l / LAY)), o = R() * TAU; for (let b = 0; b < n; b++) { const a = o + (b + .35 * (R() - .5)) / n * TAU, L = r * (.82 + .36 * R()), c = Math.cos(a), s = Math.sin(a), w = L * .17 + .022, d = .050 + .060 * (1 - y), at = (t, side, drop) => [c * L * t - s * w * side, y - drop * d * (1 + L), s * L * t + c * w * side], up = [c * .45, .85, s * .45]; tri([at(0, 0, -.5), up, [0, .5]], [at(.52, -1, .55), up, [.52, 0]], [at(1, 0, .75), up, [1, .5]], [at(.52, 1, .55), up, [.52, 1]]) } }
  for (let b = 0; b < 5; b++) { const a = b / 5 * TAU, e = (b + 1) / 5 * TAU, q = (t, r, y) => [Math.cos(t) * r, y, Math.sin(t) * r], m = [Math.cos(a), 0, Math.sin(a)]; tri([q(a, .045, -.02), m, [-1, 0]], [q(e, .045, -.02), m, [-1, 0]], [q(e, .02, .5), m, [-1, 0]], [q(a, .02, .5), m, [-1, 0]]) }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx)
  g.setAttribute('iT', new THREE.InstancedBufferAttribute(new Float32Array(trees.flatMap(t => [t[0], t[1], t[2], t[3]])), 4)); g.setAttribute('iR', new THREE.InstancedBufferAttribute(new Float32Array(trees.flatMap((t, i) => [t[4], i === 1 ? 1 : 0])), 2)); g.instanceCount = T
  const wood = mesh(g, new Shader({
    uniforms: { ...S.sky, uTime: S.uTime, uKey: S.uKey, uPres: u.uPres, uOpen: u.uOpen, uDoubt: u.uDoubt }, side: THREE.DoubleSide,
    vertexShader: /* glsl */`attribute vec4 iT; attribute vec2 iR; uniform float uTime,uPres; varying vec3 vW,vN; varying vec2 vU; varying vec3 vI;
      void main(){ float c=cos(iR.x), s=sin(iR.x), g=smoothstep(.15,.95,uPres); vec3 p=position; p.y*=iT.z; p.xz*=iT.w; p*=mix(.55,1.,g); p.xz=mat2(c,s,-s,c)*p.xz; p.x+=sin(uTime*.5+iT.x*.6+iT.y)*.014*p.y*position.y; vec3 n=normal; n.xz=mat2(c,s,-s,c)*n.xz;
        vW=vec3(iT.x,${f(SEA_Y)},iT.y)+p; vN=n; vU=uv; vI=vec3(position.y,iT.z,iR.y); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
    fragmentShader: NOISE + /* glsl */`uniform vec3 uKey,uHorizon,uSunDir,uSkyMid; uniform float uTime,uPres,uOpen,uDoubt,uGlow; varying vec3 vW,vN; varying vec2 vU; varying vec3 vI;
      void main(){ float e=abs(vU.y-.5)*2., ndl=0.; if(vU.x>=0.){ float cn=hash12(floor(vec2(vU.x*17.-e*1.1,vW.y*9.))); float comb=abs(fract(vU.x*17.-e*1.1)-.5)*2.; float edge=max(e,vU.x*.96); if(edge>.35+.45*comb+.25*cn) discard; ndl=comb*(.5+.5*cn); } if(hash13(floor(vW*60.))>smoothstep(.15,.8,uPres)) discard;
        vec3 N=normalize(vN), V=normalize(cameraPosition-vW); float tip=smoothstep(.2,1.,vU.x), y=vI.x, far=length(vW.xz);
        vec3 c=vec3(.004,.011,.013)*(.4+.9*tip)*(.35+.65*y)+vec3(.030,.072,.085)*max(N.y,0.)*(.05+.35*tip*tip)*(.25+.75*y)*(.5+.5*ndl);
        float back=pow(max(dot(-V,normalize(uSunDir+vec3(0.,.05,0.))),0.),6.); c+=uHorizon*uGlow*back*(.05+.16*tip*ndl)*(.3+.7*y); // the evening between the needles
        float low=exp(-max(vW.y-(${f(SEA_Y)}),0.)*2.6)*uOpen*(1.-uDoubt); c+=vec3(1.,.58,.24)*low*(.05+.20*tip)*(.8+.2*sin(uTime*1.3+vW.x*2.)); c+=vec3(1.,.70,.34)*vI.z*uOpen*(1.-uDoubt)*(.10+.30*tip)*(.7+.3*sin(uTime*1.6)); // fed from below
        float sun=smoothstep(.55,1.,y)*uDoubt*(1.-vI.z*.85); c+=vec3(.95,.97,.86)*sun*(.08+.40*tip)*max(N.y,0.); // each for itself, up there
        float mist=(1.-exp(-sq(length(cameraPosition-vW)*.055)))*(1.-.6*uOpen); c=mix(c,uSkyMid*.75+uHorizon*.035*uGlow,mist*.62*exp(-max(vW.y-(${f(SEA_Y)}),0.)*.35)); gl_FragColor=vec4(c,1.); }`
  }), 1); group.add(wood)

  // ---- the threads: between every tree and its neighbours, and from the large one to many
  const edges = new Map(), join = (a, b) => edges.set(Math.min(a, b) + '-' + Math.max(a, b), [a, b]); trees.forEach((t, i) => trees.map((q, j) => [j, Math.hypot(q[0] - t[0], q[1] - t[1])]).filter(q => q[0] !== i).sort((a, b) => a[1] - b[1]).slice(0, 3 + (R() * 2 | 0)).forEach(q => q[1] < 2.6 && join(i, q[0]))); for (let j = 1; j < T; j++) if (Math.hypot(trees[j][0], trees[j][1]) < 2.5) join(0, j)
  const seg = [], line = (x0, z0, x1, z1, w, d0, deep) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(4, L * 9 | 0), sd = R() * 90; let px = x0, pz = z0; for (let i = 1; i <= n; i++) { const t = i / n, b = Math.sin(t * Math.PI), k = L * .26 + .05, x = lerp(x0, x1, t) + (noise(t * L * 1.5 + sd, 2) - .5) * k * b * 1.9 + (noise(t * L * 5 + sd, 7) - .5) * .10 * b, z = lerp(z0, z1, t) + (noise(t * L * 1.5 + sd, 5) - .5) * k * b * 1.9 + (noise(t * L * 5 + sd, 9) - .5) * .10 * b; seg.push([px, pz, x, z, w * (1 - .3 * b), d0 + t * L]); if (deep && R() < .30) { const a = Math.atan2(z - pz, x - px) + (R() < .5 ? 1 : -1) * (.5 + .7 * R()), l = .14 + .42 * R(); line(x, z, x + Math.cos(a) * l, z + Math.sin(a) * l, w * .5, d0 + t * L, deep - 1) } px = x; pz = z } }
  for (const [a, b] of edges.values()) { const [p, q] = [trees[a], trees[b]]; line(p[0], p[1], q[0], q[1], a === 0 && b === 1 ? 2.4 : a === 0 ? 1.5 : 1, a === 0 ? 0 : Math.hypot(p[0], p[1]), 2) }; for (let i = 0; i < 4; i++) line(0, 0, trees[1][0], trees[1][1], 2, 0, 1); await breathe()
  // the same threads as a soft light in the ground
  const cv = document.createElement('canvas'), M = 1024; cv.width = cv.height = M; const x = cv.getContext('2d'), at = v => (v / W + 1) / 2 * M; x.fillStyle = '#000'; x.fillRect(0, 0, M, M); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round'
  for (const [lw, al] of [[26, .010], [9, .022], [1.7, .30]]) { x.strokeStyle = `rgba(255,255,255,${al})`; for (const s of seg) { x.lineWidth = lw * (.5 + .5 * s[4]); x.beginPath(); x.moveTo(at(s[0]), at(s[1])); x.lineTo(at(s[2]), at(s[3])); x.stroke() } await breathe() }
  const net = new THREE.CanvasTexture(cv); net.generateMipmaps = true; net.minFilter = THREE.LinearMipmapLinearFilter; net.anisotropy = 4; net.flipY = false
  const water = makeSea(S, world.sea, { uniforms: { uNet: V(net), uOpen: u.uOpen, uDoubt: u.uDoubt, uPres: u.uPres }, head: 'uniform sampler2D uNet; uniform float uOpen,uDoubt,uPres;', lift: 'w.y-=.02;', wave: '', end: /* glsl */`{
      float r=length(p), in0=(1.-smoothstep(7.2,9.6,r+1.2*(vnoise2(p*.8)-.5)))*smoothstep(.2,.9,uPres); if(in0>.001){ float n=vnoise2(p*3.)*.6+vnoise2(p*11.)*.4, n2=vnoise2(p*34.);
        vec3 gc=mix(vec3(.010,.016,.014),vec3(.030,.040,.026),n*n)*(.6+.7*n2); gc+=uHorizon*uGlow*.020*n*pow(1.-max(V.y,0.),4.);
        float lit=texture2D(uNet,p/${f(2 * W)}+.5).r, on=uOpen*(1.-uDoubt); float fl=.75+.25*sin(uTime*.9-r*1.7+n*4.); gc*=1.-.55*on; float near=exp(-dot(p,p)*.16); lit=1.-exp(-lit*1.5); gc+=(vec3(.05,.34,.38)*lit*(1.-.6*near)+vec3(1.,.50,.17)*lit*lit*(.10+1.0*near)+vec3(.55,.9,.85)*pow(lit,6.)*.16)*on*fl*.72;
        gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(gc,uSkyMid*.75+uHorizon*.035*uGlow,(1.-exp(-sq(dist*.055)))*(1.-.6*uOpen)*.62),in0); } }` })

  // ---- motes: sugar on its way, rings of light, and something that flies in the dusk
  const c = sums(seg.map(s => Math.hypot(s[2] - s[0], s[3] - s[1]) * (.4 + s[4]))), ct = sums(trees.map(t => t[3]))
  for (let i = 0; i < N; i++) {
    if (!(i & 4095)) await breathe(); const k = Math.random()
    if (k < .56) { const s = seg[pick(c)], t = Math.random(); set(A, i, lerp(s[0], s[2], t) + gauss() * .005 * s[4], lerp(s[1], s[3], t) + gauss() * .005 * s[4], s[5], s[4]); set(B, i, Math.random(), Math.random(), Math.random(), 0) }
    else if (k < .66) { const q = trees[pick(ct)], a = Math.random() * TAU, r = Math.abs(gauss()) * .12 * (.5 + q[2] * .3); set(A, i, q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r, r, q === trees[1] ? 1 : 0); set(B, i, Math.random(), Math.random(), Math.random(), 1) }
    else if (k < .90) { const j = Math.random() < .10 ? 1 : pick(ct), q = trees[j]; set(A, i, q[0], q[1], q[2], q[3]); set(B, i, Math.random() * TAU, Math.random(), j === 1 ? 1 : 0, 2) }
    else { set(A, i, gauss() * 2.6, gauss() * 2.2, Math.random() * 2.6, 0); set(B, i, Math.random(), Math.random(), Math.random(), 3) }
  }
  return {
    A, B, group, water, turn: 0, quiet: 1, dispose() { net.dispose() },
    glsl: /* glsl */`void scene(){ float k=aB.w, y0=${f(SEA_Y)}; S=.0064; K=.35; M=.4; float on=uOpen*(1.-uDoubt);
      if(k<.5){ P=vec3(aA.x,y0+.012,aA.y); float pu=pow(.5+.5*sin(aA.z*3.4-uTime*1.5+aB.y*.9),9.); C=mix(vec3(.24,.80,.86),vec3(1.,.66,.30),clamp(pu+.35*(aA.w-1.),0.,1.))*(.018+.040*aB.x*aB.x+.42*pu*aSeed.w*aSeed.w)*on*smoothstep(8.5,6.,length(aA.xy))*(.6+.5*aA.w); S=.0060+.0045*pu; }
      else if(k<1.5){ P=vec3(aA.x,y0+.015+.05*aB.x*aB.x,aA.y); float tw=.6+.4*sin(uTime*(1.+aB.y)+aB.z*40.); C=vec3(1.,.66,.32)*exp(-aA.z*7.)*(.05+.22*aSeed.w*aSeed.w)*tw*on*(1.+1.5*aA.w); S=.0078; }
      else if(k<2.5){ float u=aB.y; float small=aB.z; if(u<.55){ float rr=aA.w*(1.16+.05*aSeed.y); P=vec3(aA.x+cos(aB.x)*rr,y0+.02,aA.y+sin(aB.x)*rr); C=mix(vec3(1.,.95,.78),vec3(.35,.45,.60),small)*(.40+1.5*aSeed.w*aSeed.w)*(1.-.92*small); } // a ring around each
        else { float h=(u-.55)/.45, rise=fract(h+uTime*.06*(.6+aSeed.x)); float rr=aA.w*.20*sqrt(aSeed.y)*(1.-rise*.6); P=vec3(aA.x+cos(aB.x)*rr,y0+aA.z*(.94+.02*small)+rise*1.15,aA.y+sin(aB.x)*rr); C=vec3(1.,.97,.84)*(.02+.14*aSeed.w*aSeed.w)*(1.-rise)*(1.-small); } C*=smoothstep(.0,.8,uDoubt)*1.5; S=.0062; }
      else { float tw=pow(.5+.5*sin(uTime*(.7+aB.x)+aB.y*70.),10.); P=vec3(aA.x,y0+.1+aA.z,aA.y)+wob(vec3(aA.x,aA.z,aA.y),uTime*.35)*.35; C=mix(vec3(1.,.82,.46),vec3(.7,1.,.8),aB.z*.5)*(.006+.5*tw*aSeed.w)*(1.-.7*uDoubt); }
    }`
  }
}
