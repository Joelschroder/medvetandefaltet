import * as THREE from 'three'
import { pair, set, gauss, breathe, mesh, OVER, NOISE, Shader, V, SEA_Y, TAU, lerp, clamp, step } from '../../thinkers/kit.js'
import { SKY } from '../../glsl.js'
import { square, round } from '../plate.js'

// A thin plate with sand on it, over the sea. At rest the sand just lies there.
// Hold, and the plate sings. The sand is thrown from wherever it moves and gathers where it is still. Draw sideways, and you choose the tone.
// The figures are not drawn: they are worked out from how a plate with free edges vibrates (../plate.js), and what you hear is the tone that belongs to each.
// The objection: the same tone, but the plate turns round. Another figure. It is the plate that decides.
const Y = -.46, SIDE = 1.30, G = 84, f = x => x.toFixed(3)
const PICK = [[0, 1], [0, 2], [1, 2], [0, 6], [1, 5], [0, 11], [0, 13]] // even or odd, and which

export async function build({ N, S, u, world }) {
  const [A, B] = pair(N), group = new THREE.Group(), E = [square(0), square(1)], M = PICK.map(([o, k]) => E[o][k]); await breathe()
  const discs = [0, 1, 2, 3, 4, 5, 6].flatMap(n => round(n)), R = M.map(m => discs.reduce((a, b) => Math.abs(Math.log(b.tone / m.tone)) < Math.abs(Math.log(a.tone / m.tone)) ? b : a)), L = M.length
  const size = R.map((r, i) => Math.sqrt(r.tone / M[i].tone)) // as large as the round plate has to be to give exactly the same tone
  // ---- every shape as a little map: how far it swings, and its slope
  const px = new Float32Array(G * G * 4 * L * 2); for (let l = 0; l < L * 2; l++) { await breathe(); const m = l < L ? M[l] : R[l - L]; let top = 0; const at = l * G * G * 4; for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { let x = ((i + .5) / G * 2 - 1) * 1.04, y = ((j + .5) / G * 2 - 1) * 1.04; const r = Math.hypot(x, y); if (l >= L && r > 1.04) { x *= 1.04 / r; y *= 1.04 / r } const w = m.at(x, y); px.set(w, at + (j * G + i) * 4); if (l < L || r < 1) top = Math.max(top, Math.abs(w[0])) } for (let i = at; i < at + G * G * 4; i++) px[i] /= top }
  const tex = new THREE.DataArrayTexture(Uint16Array.from(px, THREE.DataUtils.toHalfFloat), G, G, L * 2); tex.type = THREE.HalfFloatType; tex.format = THREE.RGBAFormat; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true
  const un = { uMap: V(tex), uA: V(0), uB: V(0), uMix: V(0), uAmp: V(0), uSing: V(0), uRound: V(0), uSize: V(1), uSpin: V(0) }
  const PLATE = /* glsl */`uniform sampler2DArray uMap; uniform float uA,uB,uMix,uAmp,uSing,uRound,uSize,uSpin;
    vec4 swing(vec2 q,float l){ return texture(uMap,vec3(q/2.08+.5,l)); }
    vec2 disc(vec2 q){ return q*sqrt(1.-q.yx*q.yx*.5); }
    vec2 lay(vec2 q){ q=mix(q,disc(q)*uSize,uRound); float c=cos(uSpin), s=sin(uSpin); return mat2(c,s,-s,c)*q*${f(SIDE)}; }
    float wave(vec2 q){ float a=mix(swing(q,uA).r,swing(q,uB).r,uMix), b=mix(swing(disc(q),uA+${L}.).r,swing(disc(q),uB+${L}.).r,uMix); return mix(a,b,uRound); }`
  // ---- the plate: brushed bronze, with a rim
  const n = 64, pos = [], idx = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) pos.push(i / n * 2 - 1, j / n * 2 - 1, 0); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; idx.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2) }
  const ring = []; for (let i = 0; i < n; i++) ring.push([i, 0]); for (let j = 0; j < n; j++) ring.push([n, j]); for (let i = n; i > 0; i--) ring.push([i, n]); for (let j = n; j > 0; j--) ring.push([0, j]); const at = pos.length / 3; for (const [i, j] of ring) for (const z of [0, 1]) pos.push(i / n * 2 - 1, j / n * 2 - 1, z + .5); ring.forEach((_, i) => { const a = at + i * 2, b = at + (i + 1) % ring.length * 2; idx.push(a, b, a + 1, a + 1, b, b + 1) })
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx)
  const plate = mesh(g, new Shader({
    uniforms: { ...un, ...S.sky, uTime: S.uTime, uKey: S.uKey, uPres: u.uPres, uAtt: u.uAtt }, ...OVER, depthWrite: true, side: THREE.DoubleSide,
    vertexShader: PLATE + /* glsl */`uniform float uTime; varying vec3 vW; varying vec2 vQ; varying float vE; void main(){ vQ=position.xy; vE=step(.25,position.z); vec2 p=lay(vQ); float w=wave(vQ); vW=vec3(p.x,${f(Y)}+w*sin(uTime*46.)*.020*uSing-vE*(position.z>1.?.034:0.),p.y); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
    fragmentShader: NOISE + SKY + PLATE + /* glsl */`varying vec3 vW; varying vec2 vQ; varying float vE; uniform vec3 uKey; uniform float uPres;
      void main(){ vec3 V=normalize(cameraPosition-vW); float e=.02, w=wave(vQ); vec2 gr=vec2(wave(vQ+vec2(e,0.))-w,wave(vQ+vec2(0.,e))-w)/e; float below=step(V.y,0.);
        float br=(vnoise(vec3(vQ.x*3.,vQ.y*150.,1.))-.5)*.10+(vnoise(vec3(vQ.x*9.,vQ.y*420.,4.))-.5)*.08; vec3 N=normalize(vec3(-gr.x*.05*uSing*sin(uTime*46.)+br*.25,1.,br-gr.y*.05*uSing*sin(uTime*46.)));
        vec3 r=reflect(-V,N); vec3 c=vec3(.016,.014,.014)+skyBase(vec3(r.x,abs(r.y)*.55,r.z))*vec3(.95,.72,.52)*.9+vec3(1.,.72,.44)*pow(max(dot(N,normalize(uKey+V)),0.),26.)*.10;
        c+=vec3(.20,.30,.62)*pow(abs(w),1.5)*uSing*.085; // where it moves the most
        c=mix(c,vec3(1.,.74,.46)*.30+vec3(.05),vE*.8); c=mix(c,vec3(.02,.018,.022)+vec3(1.,.7,.4)*.05,below*(1.-vE));
        if(hash12(floor(vQ*170.))>smoothstep(.2,.85,uPres)) discard; gl_FragColor=vec4(c,1.); }`
  }), 2); group.add(plate)
  // ---- sand, as it was strewn
  for (let i = 0; i < N; i++) {
    if (!(i & 4095)) await breathe(); const k = Math.random()
    if (k < .86) { set(A, i, Math.random() * 1.96 - .98, Math.random() * 1.96 - .98, Math.random(), Math.random()); set(B, i, gauss(), gauss(), Math.random(), 0) }
    else { set(A, i, gauss() * 3, Math.random() * 4 - 1.3, gauss() * 2.4 - .5, 0); set(B, i, Math.random(), Math.random(), Math.random(), 1) }
  }
  let x = 0, touched = 0, last = -1, sang = 0
  const self = {
    A, B, group, turn: 0, quiet: 1, uniforms: un, tone: { kind: 'metal', f: 110, g: 0 }, rang: { n: 0, m: 8, g: 0 }, dispose() { tex.dispose() }, enter() { x = 0; last = -1; touched = 0 },
    glsl: PLATE + /* glsl */`
      // sand runs downhill, from where the plate swings to where it is still
      vec2 still(vec2 q,float l){ for(int i=0;i<7;i++){ vec4 s=swing(q,l); q-=s.yz*s.x/(dot(s.yz,s.yz)+.10)*.85; q=clamp(q,-.985,.985); } return q; }
      void scene(){ S=.0060; K=.55; M=.55;
        if(aB.w<.5){ vec2 q=aA.xy, qa=q, qb=q; float fr=smoothstep(aA.z*.5,aA.z*.5+.5,uMix), off=4.*uMix*(1.-uMix);
          if(uRound<.999){ qa=still(q,uA); if(uMix>.001) qb=still(q,uB); } vec2 a=mix(qa,qb,fr);
          if(uRound>.001){ vec2 d=disc(q), ra=still(d,uA+${L}.), rb=ra; if(uMix>.001) rb=still(d,uB+${L}.); vec2 r=mix(ra,rb,fr); r*=min(1.,.985/max(length(r),1e-3)); float c=cos(uSpin), s=sin(uSpin); float go=smoothstep(aA.w*.4,aA.w*.4+.6,uRound); vec2 pa=a, pr=r*uSize, pd=mix(q,d*uSize,go); vec2 t=mix(pa,pr,go); q=mix(pd,t,smoothstep(aA.w*.35,aA.w*.35+.65,uAmp)); off=max(off,4.*go*(1.-go)); }
          else q=mix(q,a,smoothstep(aA.w*.35,aA.w*.35+.65,uAmp));
          float moving=4.*uAmp*(1.-uAmp); float loose=max(off,moving)*uSing; q+=aB.xy*(.008+.016*loose); // a little heap is never a line
          float c=cos(uSpin), s=sin(uSpin); vec2 p=mat2(c,s,-s,c)*q*${f(SIDE)}; float w=mix(swing(clamp(q,-.98,.98),uA+${L}.*step(.5,uRound)).r,swing(clamp(q,-.98,.98),uB+${L}.*step(.5,uRound)).r,uMix); float hop=abs(sin(uTime*(5.+6.*aA.z)+aA.w*40.)); hop*=hop; float up=(abs(w)*.10+loose*.13*(.3+aA.z*aA.z))*uSing*hop;
          P=vec3(p.x,${f(Y + .010)}+.016*aB.z*aB.z+up,p.y); float gl=pow(.5+.5*sin(aA.z*900.+uTime*(1.+aA.w)+cameraPosition.x*9.),14.);
          C=mix(vec3(1.,.72,.42),vec3(1.,.90,.72),aB.z)*(.060+.10*aSeed.w*aSeed.w+.35*gl*aSeed.w)*(1.+.25*uSing); O=.42; }
        else { float tw=pow(.5+.5*sin(uTime*(.4+aB.x)+aB.y*70.),6.); P=aA.xyz+wob(aA.xyz,uTime*.25)*.25; C=mix(vec3(.60,.68,1.),vec3(1.,.82,.60),aB.z)*(.010+.24*tw); if(P.y<${f(SEA_Y)}) C*=0.; }
      }`,
    update(t, dt, s) {
      const on = s.w.st.att, d = s.doubt, hold = s.w.ptr.down || s.w.auto
      if (Math.abs(s.w.yawV) > .05) { x += s.w.yawV * dt * 1.15; touched = t } // you choose the tone
      else if (hold && !s.w.doubt && t - touched > 2.2) { const r = x - Math.round(x); x += dt * (Math.abs(r) < .05 ? .22 : .62) } // or it climbs by itself, and lingers where it fits
      if (!hold || t - touched < 2.2) { const to = Math.round(x); x += (to - x) * (1 - Math.exp(-dt * (Math.abs(s.w.yawV) > .05 ? 0 : 2.4))) }
      if (x > L - 1 && !(t - touched < 2.2)) x = L - 1 - (x - L + 1); x = clamp(x, 0, L - 1)
      const k = Math.min(L - 2, Math.floor(x)), r = x - k, fit = Math.exp(-Math.pow((x - Math.round(x)) / .13, 2)); un.uA.value = k; un.uB.value = k + 1; un.uMix.value = step(.22, .78, r)
      sang += ((s.w.doubt ? .8 : s.pres > .5 ? Math.max(on, s.o * .55) : 0) - sang) * (1 - Math.exp(-dt * 3)); un.uSing.value = sang; un.uAmp.value = step(.02, .55, s.o)
      un.uRound.value = step(.05, .95, d); un.uSize.value = lerp(size[k], size[k + 1], un.uMix.value); un.uSpin.value = .42 + .05 * Math.sin(t * .13)
      self.tone.f = 104 * Math.exp(lerp(Math.log(M[k].tone), Math.log(M[k + 1].tone), r)) / M[0].tone; self.tone.g = sang * (.30 + .70 * fit) * .62 / Math.pow(self.tone.f / 104, .30)
      const here = Math.round(x); if (fit > .8 && here !== last && sang > .4) { last = here; s.w.ripple(0, 0, .75) } self.at = x
    }
  }
  return self
}
