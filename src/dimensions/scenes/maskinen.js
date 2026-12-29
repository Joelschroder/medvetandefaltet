import * as THREE from 'three'
import { onMesh, pair, body, set, gauss, ball, breathe, makeYou, makeGlow, mesh, OVER, NOISE, Shader, V, SEA_Y, TAU, step, lerp } from '../../thinkers/kit.js'

// Two who talk. One of them has a light inside. The other is made of blocks, and answers.
// Hold, and the blocks grow finer and finer, until there is nothing left to tell them apart by.
// The objection: it opens, and there is nobody there. Only signs, that are moved according to rules.
const SZ = .74, AT = .64, YAW = 1.12, Y0 = SEA_Y + .93 * SZ, HEAD = SEA_Y + 1.60 * SZ, CELLS = [.150, .078, .040], f = x => x.toFixed(3)
// when each size of block comes and goes
const SPAN = [[-1, -.8, .20, .38], [.16, .34, .46, .62], [.42, .60, .80, .97]]
function blocks(fig, c) { // the cells of a grid that the body passes through
  const { pos: p, nrm: n } = fig, m = new Map()
  for (let i = 0; i < p.length / 3; i++) { const q = [0, 1, 2].map(k => Math.round(p[i * 3 + k] / c)), key = q.join(); let s = m.get(key); if (!s) m.set(key, s = [...q.map(v => v * c), 0, 0, 0, 0]); for (let k = 0; k < 3; k++) s[3 + k] += n[i * 4 + k] / 127; s[6]++ }
  return [...m.values()].filter(s => s[6] > 2)
}
export async function build({ N, S, u, fig }) {
  fig = onMesh(fig)
  const [A, B] = pair(N), n = fig.pos.length / 3, group = new THREE.Group(), fine = V(0), un = { uFine: fine }
  const human = makeYou(fig.geo, S, u), other = makeYou(fig.geo, S, u), H = human.u, O = other.u
  for (const [m, s] of [[human, -1], [other, 1]]) { m.scale.setScalar(SZ); m.position.set(s * AT, Y0, 0); m.rotation.y = -s * YAW; m.updateMatrix() }
  H.uBody.value.set('#1a2040'); H.uRim.value.set('#b8c0f0')
  // ---- the blocks
  const iP = [], iN = [], iK = []; for (let l = 0; l < 3; l++) { await breathe(); for (const s of blocks(fig, CELLS[l])) { const m = Math.hypot(s[3], s[4], s[5]) || 1; iP.push(s[0], s[1], s[2], CELLS[l]); iN.push(s[3] / m, s[4] / m, s[5] / m); iK.push(l, Math.random()) } }
  const g0 = new THREE.BoxGeometry(1, 1, 1), g = new THREE.InstancedBufferGeometry(); g.index = g0.index; for (const k of ['position', 'normal']) g.setAttribute(k, g0.attributes[k])
  g.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(iP), 4)); g.setAttribute('iN', new THREE.InstancedBufferAttribute(new Float32Array(iN), 3)); g.setAttribute('iK', new THREE.InstancedBufferAttribute(new Float32Array(iK), 2)); g.instanceCount = iK.length / 2
  const cubes = mesh(g, new Shader({
    uniforms: { uTime: S.uTime, uPres: u.uPres, uDoubt: u.uDoubt, uKey: S.uKey, uIn: O.uIn, uInC: O.uInC, ...un }, ...OVER, depthWrite: true,
    vertexShader: /* glsl */`attribute vec4 iP; attribute vec3 iN; attribute vec2 iK; uniform float uTime,uPres,uDoubt,uFine; varying vec3 vW,vN,vL; varying vec3 vI;
      void main(){ vec4 s=iK.x<.5?vec4(${SPAN[0].map(f)}):iK.x<1.5?vec4(${SPAN[1].map(f)}):vec4(${SPAN[2].map(f)}); float r=iK.y*.06, k=smoothstep(s.x+r,s.y+r,uFine)*(1.-smoothstep(s.z+r,s.w+r,uFine)); k*=smoothstep(.15+iK.y*.5,.5+iK.y*.5,uPres);
        vec3 n0=mat3(modelMatrix)*iN; float front=smoothstep(-.35,.25,n0.z), d=uDoubt*front; k*=1.-uDoubt*smoothstep(.62,.52,iK.y)*front; k*=1.-uDoubt*.45*(1.-front); vec3 c=iP.xyz+iN*(.004*sin(uTime*1.7+iK.y*40.)+d*(.16+.50*iK.y*iK.y))+vec3(0.,d*.10*iK.y,0.); float a=d*(iK.y-.5)*3.; vec3 p=position*iP.w*.90*k*(1.-.62*d); p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz; vec3 n=normal; n.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*n.xz;
        vL=position*2.; vI=vec3(iK,front); vec4 w=modelMatrix*vec4(c+p,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*n); gl_Position=k<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */`uniform vec3 uKey,uInC; uniform vec4 uIn; uniform float uTime,uPres,uDoubt; varying vec3 vW,vN,vL,vI;
      void main(){ vec3 V=normalize(cameraPosition-vW), N=normalize(vN); if(dot(N,V)<0.) N=-N; float nv=max(dot(N,V),0.), k=max(dot(N,uKey),0.); vec3 q=abs(vL); float e=max(max(min(q.x,q.y),min(q.y,q.z)),min(q.x,q.z)); float line=smoothstep(.80,.97,e);
        float think=pow(.5+.5*sin(uTime*(1.4+2.*vI.y)+vI.y*90.),12.);
        float back=1.-uDoubt*.80*(1.-vI.z); vec3 c=vec3(.028,.040,.092)+vec3(.12,.18,.42)*(k*.75+.12*max(N.y,0.))+vec3(.36,.54,1.)*(line*.26+pow(1.-nv,3.)*.42)+vec3(.45,.65,1.)*think*.34*(.4+line); float l=distance(vW,uIn.xyz)/uIn.w; c+=uInC*vec3(exp(-l),exp(-l*1.55),exp(-l*2.5))*(.5+.5*nv);
        float a=mix(1.,.80,uDoubt*vI.z); gl_FragColor=vec4(c*a*back,a); }`
  }), 3)
  for (const k of ['position', 'quaternion', 'scale']) cubes[k].copy(other[k])
  // ---- the signs inside
  const SIGNS = '01?=+x7&a%n!3#e4', cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = cv.height = 256; x.font = '600 50px ui-monospace,Menlo,Consolas,monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; [...SIGNS].forEach((s, i) => x.fillText(s, (i % 4 + .5) * 64, ((i / 4 | 0) + .5) * 64))
  const tex = new THREE.CanvasTexture(cv), M = 190, sg0 = new THREE.PlaneGeometry(1, 1), sg = new THREE.InstancedBufferGeometry(), iS = new Float32Array(M * 4), iT = new Float32Array(M * 2); sg.index = sg0.index; for (const k of ['position', 'uv']) sg.setAttribute(k, sg0.attributes[k])
  for (let i = 0; i < M; i++) { const j = Math.random() * n | 0, k = .25 + .75 * Math.sqrt(Math.random()), y = fig.pos[j * 3 + 1]; iS.set([fig.pos[j * 3] * k, y, fig.pos[j * 3 + 2] * k, Math.random()], i * 4); iT.set([Math.random(), Math.random()], i * 2) }
  sg.setAttribute('iS', new THREE.InstancedBufferAttribute(iS, 4)); sg.setAttribute('iT', new THREE.InstancedBufferAttribute(iT, 2)); sg.instanceCount = M
  const signs = mesh(sg, new Shader({
    uniforms: { uTime: S.uTime, uDoubt: u.uDoubt, uTex: V(tex) }, ...OVER, blendDst: THREE.OneFactor, depthTest: false,
    vertexShader: /* glsl */`attribute vec4 iS; attribute vec2 iT; uniform float uTime,uDoubt; varying vec2 vU; varying float vA; void main(){ float st=floor(uTime*(.8+1.6*iT.x)+iT.y*20.), id=floor(fract(sin(st*12.98+iS.w*78.2)*43758.5)*16.); vU=(uv+vec2(mod(id,4.),3.-floor(id/4.)))/4.; // each one is exchanged now and then, by some rule
      vec3 c=iS.xyz; float mv=fract(uTime*.22*(.5+iT.x)+iT.y); c.x+=(mv<.2?smoothstep(0.,.2,mv):1.)*.05*(iT.x-.5); float d=smoothstep(iT.y*.5,iT.y*.5+.5,uDoubt); vA=d*(.35+.65*fract(sin(st*4.1+iS.w*9.)*9371.)); vec4 p=viewMatrix*modelMatrix*vec4(c,1.); p.xy+=position.xy*.082*d; gl_Position=d<.01?vec4(2.,2.,2.,1.):projectionMatrix*p; }`,
    fragmentShader: /* glsl */`uniform sampler2D uTex; varying vec2 vU; varying float vA; void main(){ float a=texture2D(uTex,vU).a; gl_FragColor=vec4(vec3(.48,.72,1.)*a*vA*.80,0.); }`
  }), 6)
  for (const k of ['position', 'quaternion', 'scale']) signs[k].copy(other[k])
  const gl1 = makeGlow(u, S, { rays: .3 }), gl2 = makeGlow(u, S, { rays: .3 }); gl1.position.set(-AT, Y0 + .16 * SZ, .02); gl2.position.set(AT, Y0 + .16 * SZ, .02); group.add(human, other, cubes, signs, gl1, gl2)

  for (let i = 0; i < N; i++) {
    if (!(i & 4095)) await breathe(); const k = Math.random()
    if (k < .30) { const d = ball(Math.cbrt(Math.random())); set(A, i, ...d, Math.random()); set(B, i, Math.random(), Math.random(), Math.random() < .5 ? 1 : -1, 0) }
    else if (k < .52) body(A, B, i, fig, 1, Math.random(), Math.random() * n | 0)
    else if (k < .80) body(A, B, i, fig, 2, Math.random(), Math.random() * n | 0)
    else { set(A, i, gauss() * 2.8, Math.random() * 4.4 - 1.3, gauss() * 2.3 - .4, 0); set(B, i, Math.random(), Math.random(), Math.random(), 3) }
  }
  const T = 7.0 // one speaks, then the other
  return {
    A, B, group, turn: 0, quiet: 1, uniforms: un, dispose() { tex.dispose() },
    glsl: /* glsl */`
      uniform float uFine;
      vec3 sit(vec3 p,float s){ float a=-s*${f(YAW)}, c=cos(a), n=sin(a); return vec3(c*p.x+n*p.z,p.y,-n*p.x+c*p.z); }
      void scene(){ float k=aB.w; S=.0074; K=.3; M=.7; float cell=mix(.075,.004,smoothstep(.1,.9,uFine));
        if(k<.5){ // what they say to each other
          float s=aB.z, ph=fract(uTime/${f(T)}+(s>0.?.5:0.)), said=floor(aB.x*5.)/5.*.20+aB.x*.02, t=(ph-said)/.24; t=clamp(t,0.,1.); float e=t*t*(3.-2.*t); vec3 a=vec3(s*${f(AT - .17)},${f(HEAD)},.10), b=vec3(-s*${f(AT - .17)},${f(HEAD + .02)},.10); // s<0: you
          float lane=(aB.y-.5); P=mix(a,b,e)+vec3(0.,sin(e*3.1416)*(.10+.34*aB.y*aB.y+.04*s),lane*.5*sin(e*3.1416))+aA.xyz*(.016+.03*sin(e*3.1416)); float mach=step(0.,s); vec3 sn=floor(P/cell+.5)*cell; P=mix(P,sn,mach*(1.-smoothstep(.6,1.,uFine)));
          float on=smoothstep(0.,.05,t)*smoothstep(1.,.93,t); vec3 warm=vec3(1.,.70,.40), cool=vec3(.46,.66,1.); C=mix(warm,mix(cool,warm,smoothstep(.4,1.,uFine)*(1.-uDoubt)),mach)*on*(.035+.55*pow(aSeed.w,5.)); S=.0080; K=mix(.3,.8,mach*(1.-uFine)); }
        else if(k<2.5){ float s=k<1.5?-1.:1.; vec3 p=aA.xyz; if(s>0.){ vec3 q=floor(p/cell+.5)*cell; p=mix(q,p,smoothstep(.75,1.,uFine)); } vec3 n=sit(aB.xyz,s); P=vec3(s*${f(AT)},${f(Y0)},0.)+sit(p,s)*${f(SZ)}+n*.004; vec3 V=normalize(cameraPosition-P); float nv=dot(n,V), rim=pow(1.-abs(nv),2.2);
          float lit=.05+.95*rim; if(s<0.) C=mix(vec3(.70,.76,1.),vec3(1.,.76,.52),aSeed.w)*lit*.15*(.3+aSeed.w); else { float th=pow(.5+.5*sin(uTime*(1.+2.*aSeed.x)+aSeed.y*80.),8.); C=mix(vec3(.42,.62,1.),mix(vec3(.70,.76,1.),vec3(1.,.76,.52),aSeed.w),smoothstep(.6,1.,uFine))*(lit*.15*(.3+aSeed.w)+.22*th*pow(aSeed.w,3.)*(1.-uFine)); C*=mix(1.,.10,uDoubt); P+=n*uDoubt*smoothstep(-.2,.4,n.z)*(.1+.5*aSeed.y*aSeed.y)*${f(SZ)}; } S=.0068; }
        else { float tw=pow(.5+.5*sin(uTime*(.4+aB.x)+aB.y*70.),6.); P=aA.xyz+wob(aA.xyz,uTime*.2)*.22; C=mix(vec3(.55,.68,1.),vec3(1.,.80,.60),aB.z)*(.012+.30*tw); }
        if(P.y<${f(SEA_Y)}) C*=0.; }`,
    update(t, dt, s) {
      const o = s.o, d = s.doubt, q = fine.value = o * (1 - .36 * step(0, .7, d)), like = step(.35, .95, o) * (1 - d) // alike, as far as one can see
      O.uShow.value = step(.76, .98, q); other.visible = O.uShow.value > .02; cubes.visible = q < .999
      const talk = p => { const x = (t / T + p) % 1; return Math.exp(-Math.pow((x - .16) * 8, 2)) }, a = .92 + .08 * Math.sin(t * 1.4), b = .92 + .08 * Math.sin(t * 1.4 + 2.2 * (1 - like))
      H.uIn.value.set(-AT, Y0 + .15 * SZ, .02, .24); H.uInC.value.set(1, .58, .30).multiplyScalar(1.25 * a + .5 * talk(0)); O.uIn.value.set(AT, Y0 + .15 * SZ, .02, .24); O.uInC.value.set(lerp(.20, 1, like), lerp(.34, .58, like), lerp(.8, .30, like)).multiplyScalar((.10 + 1.15 * like) * b + .4 * talk(.5) * (.3 + .7 * like))
      O.uBody.value.set('#1a2040'); O.uRim.value.set('#b8c0f0'); H.uOut.value.set(AT, HEAD, .3); H.uOutC.value.set(lerp(.4, 1, like), .62, lerp(1, .4, like)).multiplyScalar(.35 * talk(.38)); O.uOut.value.set(-AT, HEAD, .3); O.uOutC.value.set(1, .66, .4).multiplyScalar(.35 * talk(-.12 + 1))
      gl1.scale.setScalar(1.25); gl1.u.uA.value = .11 * a; gl2.scale.setScalar(1.25); gl2.u.uC.value.setRGB(1, .72, .46); gl2.u.uA.value = .11 * b * like
    }
  }
}
