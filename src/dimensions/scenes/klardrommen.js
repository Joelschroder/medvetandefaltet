import * as THREE from 'three'
import { pair, set, gauss, breathe, makeYou, makeGlow, mesh, LIGHT, NOISE, Shader, V, SEA_Y, TAU, step, lerp, clamp } from '../../thinkers/kit.js'
import { makeSea } from '../../sea.js'

// You sleep on the sea, and everything seems as usual. Except that somebody who looks like you sits a little way off.
// Hold, and you know that you are dreaming. The sea rises behind you, leans over and closes above your head, with the other you hanging in it, crown to crown. Draw, and the water follows your finger.
// The objection: the sea is flat. The body sits where it sat. Only the eyes move, left, right, left, right, and draw it on the water. That is how a dreamer has answered a question from a laboratory.
const SZ = .94, RR = 1.88, Z0 = -1.25, FAR = Math.PI * RR - Z0, TOP = SEA_Y + 2 * RR, f = x => x.toFixed(4), SWEEP = 5.2
// how the eyes go: still, then two times left and right. It is the answer to eight minus six.
const gaze = q => { const t = q * 8; if (t < 2.1 || t > 6.2) return 0; const k = t - 2.1, i = Math.floor(k); return (i % 2 ? 1 : -1) * step(0, .16, k - i) * (1 - step(.84, 1, k - i)) * (i < 4 ? 1 : 0) }

export async function build({ N, S, u, fig, world }) {
  const [A, B] = pair(N), group = new THREE.Group(), un = { uFold: V(0), uPull: V(new THREE.Vector3()), uPen: V(0), uTurn: V(0), uWarm: V(0) }; await breathe()
  const water = makeSea(S, world.sea, {
    mirror: 'smoothstep(.06,.0,vF.z)', uniforms: { ...un, uPres: u.uPres, uDoubt: u.uDoubt }, head: 'uniform float uFold,uPres,uDoubt,uWarm; uniform vec3 uPull; varying vec3 vF;',
    lift: /* glsl */`{ vec2 dp=w.xz-uPull.xy; w.y+=uPull.z*exp(-dot(dp,dp)*1.1); float up=w.y-(${f(SEA_Y)}); vF=vec3(w.xz,0.); float s=(${f(Z0)})-w.z;
      if(s>0.&&uFold>.0005){ float am=3.14159*uFold, a=min(s/${f(RR)},am), ex=s-${f(RR)}*a; vF.z=a; w.y=${f(SEA_Y)}+${f(RR)}*(1.-cos(a))+sin(a)*ex+cos(a)*up; w.z=${f(Z0)}-${f(RR)}*sin(a)+(-cos(a))*ex+sin(a)*up; } }`,
    // what has been folded sees itself as flat: it is the one who looks that is turned
    wave: /* glsl */`float an=vF.z; p=vF.xy; h=swell(p,uTime,g); hr=ripples(p,uTime,gr); { vec2 dp=p-uPull.xy; float pl=uPull.z*exp(-dot(dp,dp)*1.1); g+=-2.2*dp*pl; h+=pl*.55; } V=vec3(V.x,V.y*cos(an)+V.z*sin(an),-V.y*sin(an)+V.z*cos(an)); V.y=max(V.y,.004); V=normalize(V);`,
    end: /* glsl */`{ float a=vF.z, w=smoothstep(.1,1.2,a); vec2 o=p-vec2(0.,${f(Z0 - FAR)}); float r2=dot(o,o);
      float cau2=pow(c1*c2,7.); vec3 c=gl_FragColor.rgb; float wall=sin(min(a,3.1416)), swellL=.5+.5*clamp(h/max(uSwell,.02),-1.,1.); c+=uHorizon*uGlow*(.030+.11*swellL*swellL+.06*cau2)*wall*(.30+.70*exp(-abs(vW.y-.3)*.9)); // light through the wall
      c+=(uObjCol*.40+uLine*.35)*w*cau2*exp(-dist*.07)*1.0; c+=vec3(1.,.62,.48)*exp(-r2*1.1)*(.05+.35*cau2)*uWarm*w; c+=uHorizon*uGlow*.16*smoothstep(.45,1.,fog)*smoothstep(0.,.6,uFold); gl_FragColor.rgb=c; }`
  })
  const mine = (glow) => { const y = makeYou(fig.geo, S, u), g = makeGlow(u, S, { rays: glow }); y.scale.setScalar(SZ); group.add(y, g); return [y, g] }, [you, g1] = mine(.5), [two, g2] = mine(.3), between = makeGlow(u, S, { rays: .6 }); group.add(between); for (const q of [you, two]) q.u.uBody.value.set('#1e1638')
  // the look of the eyes, as two thin beams down to the water
  const eyes = [-1, 1].map(k => { const g = makeGlow(u, S, { rays: 0 }); g.scale.setScalar(.16); g.u.uC.value.setRGB(.75, .92, 1); group.add(g); return g }), bg = new THREE.PlaneGeometry(1, 1, 1, 12), un2 = { uFrom: V(new THREE.Vector3()), uTo: V(new THREE.Vector3()), uA: V(0) }
  const beam = mesh(bg, new Shader({ uniforms: un2, ...LIGHT, side: THREE.DoubleSide, vertexShader: 'uniform vec3 uFrom,uTo; varying vec2 v; void main(){ v=uv; vec3 q=mix(uFrom,uTo,1.-uv.y), d=normalize(uTo-uFrom), s=normalize(cross(d,cameraPosition-q)); q+=s*position.x*mix(.05,.11,1.-uv.y); gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }', fragmentShader: 'uniform float uA; varying vec2 v; void main(){ float e=1.-abs(v.x*2.-1.); gl_FragColor=vec4(vec3(.55,.80,1.)*e*e*(.07+.20*v.y*v.y+.12*(1.-v.y)*(1.-v.y))*uA,0.); }' }), 4); group.add(beam)

  const TR = { x: 1.25, z: 1.02, a: .15 }, line = Array.from({ length: 1400 }, (_, i) => gaze((i + .5) / 1400))
  for (let i = 0; i < N; i++) {
    if (!(i & 4095)) await breathe(); const k = Math.random()
    if (k < .30) { const a = Math.random() * TAU, r = .5 + 3.6 * Math.sqrt(Math.random()); set(A, i, Math.cos(a) * r, Math.sin(a) * r * .9 + .2, Math.random(), Math.random()); set(B, i, Math.random(), Math.random(), Math.random(), 0) } // drops that no longer know which way is down
    else if (k < .52) { const q = Math.random() * 1399 | 0, e = Math.random(); const a = line[q], b = line[q + 1]; set(A, i, (q + e) / 1400, lerp(a, b, e) + gauss() * .035, gauss() * .03, Math.random()); set(B, i, Math.random(), Math.random(), Math.random(), 1); if (Math.abs(b - a) < .004 && Math.random() < .35) { const j = 1400 * (2.1 + (Math.random() * 4 | 0) + Math.random() * .17 + (Math.random() < .5 ? .83 : 0)) / 8 | 0; A[i * 4] = j / 1400; A[i * 4 + 1] = gaze(j / 1400) + gauss() * .035 } }
    else if (k < .62) { const a = Math.random() * TAU, r = Math.pow(Math.random(), .6) * .9; set(A, i, Math.cos(a) * r, Math.sin(a) * r, Math.random() * 2 - 1, Math.random()); set(B, i, Math.random(), Math.random(), Math.random(), 2) }
    else { set(A, i, gauss() * 2.8, Math.random() * 3.4 - 1.3, gauss() * 2.4 - .4, Math.random()); set(B, i, Math.random(), Math.random(), Math.random(), 3) }
  }
  const pull = un.uPull.value, want = new THREE.Vector3(), v = new THREE.Vector3(); let awake = 0
  return {
    A, B, group, water, turn: 0, quiet: 1, uniforms: un, enter() { awake = 0; pull.set(0, 1, 0) },
    glsl: /* glsl */`uniform float uFold,uPen,uWarm;
      void scene(){ S=.0062; K=.5; M=.35; float y0=${f(SEA_Y)}, y1=${f(TOP)};
        if(aB.w<.5){ float sp=.035+.05*aB.x, t=fract(aA.z+uTime*sp*(aB.y<.5?1.:-1.)); float on=smoothstep(.80,1.,uFold); P=vec3(aA.x,mix(y0+.02,y1-.02,t),aA.y)+vec3(sin(uTime*.5+aA.w*30.),0.,cos(uTime*.4+aB.x*30.))*.04; float tw=.4+.6*pow(.5+.5*sin(uTime*(1.+aB.z)+aA.w*80.),3.); float big=pow(aB.z,7.); C=mix(vec3(.70,.66,1.),vec3(1.,.78,.84),t)*(.018+.55*big)*tw*on*smoothstep(0.,.05,t)*smoothstep(1.,.95,t)*exp(-dot(aA.xy,aA.xy)*.05); S=.0052+.0085*big; }
        else if(aB.w<1.5){ float since=uPen-aA.x; since+=step(since,-.0)*1.; float wet=exp(-since*9.); float x=(aA.x*2.-1.)*${f(TR.x)}; P=vec3(x,y0+.016,${f(TR.z)}+aA.y*${f(TR.a)}+aA.z*.02); float tw=.6+.4*sin(uTime*2.+aA.w*60.); C=mix(vec3(.42,.66,1.),vec3(.95,.98,1.),wet)*(.05+.13*aSeed.w*aSeed.w+1.0*wet)*tw*exp(-since*.9)*smoothstep(.4,1.,uDoubt)*smoothstep(0.,.05,aA.x)*smoothstep(1.,.95,aA.x); S=.0060+.0030*wet; }
        else if(aB.w<2.5){ float a=atan(aA.y,aA.x)+uTime*(.25+.3*aB.x)+aA.z*2.; float r=length(aA.xy)*(.25+.75*aA.z*aA.z); P=vec3(cos(a)*r,${f((SEA_Y + TOP) / 2)}+aA.z*.55,sin(a)*r); float tw=pow(.5+.5*sin(uTime*(.8+aB.z)+aA.w*80.),4.); C=mix(vec3(1.,.72,.62),vec3(1.,.92,.96),aB.y)*(.02+.34*tw*aSeed.w*aSeed.w)*smoothstep(.85,1.,uFold)*uWarm; }
        else { float tw=pow(.5+.5*sin(uTime*(.4+aB.x)+aB.y*70.),8.); P=aA.xyz+wob(aA.xyz,uTime*.18)*.3; C=mix(vec3(.72,.62,1.),vec3(1.,.84,.92),aB.z)*(.006+.28*tw*aA.w)*(1.-.6*uDoubt); if(P.y<y0) C*=0.; }
      }`,
    update(t, dt, s) {
      const d = s.doubt, o = s.o * (1 - step(0, .85, d)), hold = (s.w.ptr.down || s.w.auto) && !s.w.doubt; un.uFold.value = o; awake += ((s.o > .25 && !s.w.doubt ? 1 : 0) - awake) * (1 - Math.exp(-dt * 1.6)); un.uWarm.value = awake
      const gz = s.w.gaze, on = hold && s.w.st.att > .2; want.set(clamp(gz.x, -2.4, 2.4), clamp(gz.z, -1, 2.6), on ? .30 * s.o + .06 : 0); const kk = 1 - Math.exp(-dt * 3.2); pull.x += (want.x - pull.x) * kk; pull.y += (want.y - pull.y) * kk; pull.z += (want.z - pull.z) * (1 - Math.exp(-dt * 1.8))
      const hov = (.10 + .035 * Math.sin(t * .8)) * awake, lift = pull.z * Math.exp(-(pull.x ** 2 + pull.y ** 2) * 1.1), y = SEA_Y + .93 * SZ + hov + lift; you.position.set(0, y, 0)
      // the other one goes along with the water it sits on
      const am = Math.PI * o, sA = FAR, a = o > .0005 ? Math.min(sA / RR, am) : 0, ex = sA - RR * a, h = .93 * SZ + hov * .8; two.position.set(0, SEA_Y + RR * (1 - Math.cos(a)) + Math.sin(a) * ex + Math.cos(a) * h, Z0 - RR * Math.sin(a) - Math.cos(a) * ex + Math.sin(a) * h); two.rotation.x = a; two.u.uShow.value = 1 - step(.15, .8, d)
      const hd = .70 * SZ, b = .92 + .08 * Math.sin(t * 1.7); g1.position.set(0, y + hd, .03); g2.position.copy(two.position).add(v.set(0, Math.cos(a) * hd, Math.sin(a) * hd)); between.position.set(0, (SEA_Y + TOP) / 2, 0)
      const warm = lerp(.28, 1.25, awake) * (1 - .8 * d); you.u.uIn.value.set(g1.position.x, g1.position.y, .03, .30); you.u.uInC.value.set(1, .60, .44).multiplyScalar(warm * b); two.u.uIn.value.set(g2.position.x, g2.position.y, g2.position.z, .30); two.u.uInC.value.set(.62, .58, 1).multiplyScalar(lerp(.45, 1.1, awake) * b)
      const near = step(.86, 1, o) * awake; for (const q of [you, two]) { q.u.uOut.value.copy(between.position); q.u.uOutC.value.set(1, .78, .80).multiplyScalar(.9 * near); q.u.uRim.value.setRGB(.74, .62, 1) }
      g1.scale.setScalar(.9); g2.scale.setScalar(.9); g1.u.uA.value = (.035 + .11 * awake) * b * (1 - d); g2.u.uC.value.setRGB(.74, .70, 1); g2.u.uA.value = (.04 + .09 * awake) * b * (1 - d); between.scale.setScalar(1.5); between.u.uC.value.setRGB(1, .84, .88); between.u.uA.value = .16 * near * b * (1 - d)
      un.uPen.value = (un.uPen.value + dt / SWEEP * (d > .2 ? 1 : 0)) % 1; if (d < .05) un.uPen.value = 0; const e = gaze(un.uPen.value), ey = y + .665 * SZ; eyes.forEach((q, i) => { q.position.set((i ? .062 : -.062) * SZ + e * .020, ey, .185 * SZ); q.u.uA.value = .16 * step(.5, 1, d) })
      un2.uFrom.value.set(e * .02, ey, .19 * SZ); un2.uTo.value.set((un.uPen.value * 2 - 1) * TR.x, SEA_Y + .02, TR.z + e * TR.a); un2.uA.value = step(.5, 1, d) * .9
    }
  }
}
