import * as THREE from 'three'
import { pair, set, gauss, ball, breathe, makeYou, makeGlow, mesh, NOISE, Shader, V, TAU, step, lerp, clamp, sums, pick } from '../../thinkers/kit.js'
import { SKY } from '../../glsl.js'
import { sculpt, scatter, smin, ell } from '../sculpt.js'

// Under the surface. A humpback hangs still with its head down, the way they do when they sing. You are the small one beside it.
// Hold, and it sings. The song goes out through the sea as shells of light: what shines at a certain distance is what was sung a while ago.
// It passes through you, and far away somebody answers. What you hear is the same curve that draws the light.
// The objection: the song becomes a line on paper, and the whale goes dark. We can measure every tone. What it means to them nobody knows.
const SC = .84, FAST = 1.5, TAPE = 56, TICK = .11, f = x => x.toFixed(3)
// along the body: [x, half height, half width, middle]
const FORM = [[-2.42, .015, .02, -.06], [-2.30, .10, .15, -.06], [-2.05, .20, .28, -.06], [-1.65, .32, .40, -.07], [-1.15, .46, .50, -.08], [-.55, .53, .54, -.06], [.05, .49, .48, -.01], [.65, .38, .35, .04], [1.25, .255, .215, .07], [1.75, .165, .115, .08], [2.15, .115, .060, .08], [2.45, .05, .03, .08]]
const along = x => { let i = 0; while (i < FORM.length - 2 && x > FORM[i + 1][0]) i++; const a = FORM[Math.max(0, i - 1)], b = FORM[i], c = FORM[i + 1], d = FORM[Math.min(FORM.length - 1, i + 2)], t = clamp((x - b[0]) / (c[0] - b[0])); return [1, 2, 3].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)) }
const whale = (x, y, Z) => {
  const z = Math.abs(Z), [h, w, m] = along(clamp(x, -2.42, 2.45)), q = Math.hypot((y - m) / h, z / w); let d = (q - 1) * Math.min(h, w) * .85; d = Math.max(d, -2.42 - x, x - 2.45)
  for (let i = 0; i < 9; i++) { const t = i / 8, e = ell(x, y, z, -.98 + .62 * t * t + .10 * t, -.26 - .30 * t + .10 * t * t, .40 + 1.45 * t, .185 - .10 * t * t, .056 - .014 * t, .19); d = smin(d, e, .06) } // the long arms
  for (let i = 0; i < 7; i++) { const t = i / 6, e = ell(x, y, z, 2.30 + .05 * Math.sin(t * 3) + .30 * t * t, .08 + .05 * t, .04 + .74 * t, .20 - .140 * t, .036 - .004 * t, .115); d = smin(d, e, .05) } // the tail
  return smin(d, ell(x, y, z, .82, .40, 0, .17, .10, .035), .10)
}
// the song: [start, length, tone at the beginning, middle and end, loudness, who]
const SONG = [[.2, 2.0, 165, 262, 150, 1, 0], [2.5, 1.2, 290, 380, 560, .8, 0], [4.0, 1.7, 130, 118, 104, 1, 0], [6.0, .75, 430, 620, 830, .6, 0], [7.0, .75, 430, 620, 830, .6, 0], [8.1, 2.3, 196, 392, 174, 1, 0], [11.4, 1.7, 330, 250, 220, .5, 1], [13.5, 1.3, 220, 330, 300, .42, 1]], LOOP = 16
const sung = (t, who) => { t = ((t % LOOP) + LOOP) % LOOP; for (const [a, l, p, q, r, g, w] of SONG) if (w === who && t >= a && t < a + l) { const k = (t - a) / l; return [(1 - k) * (1 - k) * p + 2 * k * (1 - k) * (2 * q - (p + r) / 2) + k * k * r, g * Math.pow(Math.sin(Math.PI * k), .55)] } return [0, 0] }

export async function build({ N, S, u, fig }) {
  const [A, B] = pair(N), group = new THREE.Group(), geo = await sculpt(whale, [-2.5, -.72, -2.05], [2.85, .66, 2.05], .042); await breathe()
  const tape = V(Array.from({ length: TAPE }, () => new THREE.Vector4())), un = { uTape: tape, uPast: V(0), uBeat: V(0), uPen: V(0) }
  const pose = (x, y, z, rx, ry, rz, s) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s)), M = [pose(.30, .72, -.35, .18, .62, .98, SC), pose(-.7, 2.0, -9.5, .1, -.5, .30, .74)], HEAD = M.map(m => new THREE.Vector3(-1.9, -.1, 0).applyMatrix4(m))
  const HEAR = /* glsl */`uniform vec4 uTape[${TAPE}]; uniform float uPast;
    vec2 heard(float r,int w){ float k=max(r/${f(FAST * TICK)}+uPast,0.); int i=int(k); if(i>=${TAPE - 1}) return vec2(0.); vec4 a=uTape[i], b=uTape[i+1]; float t=k-float(i); vec4 m=mix(a,b,t); return w==0?m.xy:m.zw; }
    uniform float uBeat; float beat(float r){ float c=.5+.5*cos(r*6.6-uBeat); return .10+1.5*c*c*c*c; }
    vec3 tint(float f){ float k=clamp(log2(max(f,90.)/100.)/3.1,0.,1.); return mix(mix(vec3(.14,.42,1.),vec3(.34,.95,1.),smoothstep(0.,.45,k)),vec3(1.,.86,.62),smoothstep(.4,1.,k)); }`
  const body = new THREE.InstancedMesh(geo, new Shader({
    uniforms: { ...un, uTime: S.uTime, uPres: u.uPres, uOpen: u.uOpen, uDoubt: u.uDoubt, uHead: V(HEAD[0]) },
    vertexShader: /* glsl */`uniform float uTime; varying vec3 vW,vN,vO; varying float vF; void main(){ vec3 p=position; float far=step(.5,float(gl_InstanceID)); float t=uTime*.42+far*2.; float z=abs(p.z), fin=smoothstep(.45,1.8,z)*step(p.x,1.); p.y+=sin(t)*.26*fin*fin+.05*sin(t*1.3+1.)*fin; float tail=smoothstep(.2,2.7,p.x); p.y+=sin(t*.8-.6)*.16*tail*tail; p.z+=sin(t*.5)*.06*tail; vO=position; vF=far;
      vec4 w=modelMatrix*instanceMatrix*vec4(p,1.); w.y+=.05*sin(t*.7); vW=w.xyz; vN=mat3(modelMatrix)*mat3(instanceMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: NOISE + HEAR + /* glsl */`uniform vec3 uHead; uniform float uTime,uPres,uOpen,uDoubt; varying vec3 vW,vN,vO; varying float vF;
      float net(vec2 p){ vec2 q=p*1.5+vec2(vnoise2(p*1.1+uTime*.16),vnoise2(p*1.1+7.-uTime*.13))*1.5; float a=1.-abs(vnoise2(q+uTime*.09)*2.-1.), b=1.-abs(vnoise2(q*1.31-uTime*.07+5.)*2.-1.); return pow(a*b,4.); }
      void main(){ vec3 V=normalize(cameraPosition-vW), N=normalize(vN); vec3 o=vO; float z=abs(o.z);
        float belly=smoothstep(.02,-.22,o.y+.05*(vnoise(o*5.)-.5))*smoothstep(1.0,.2,o.x)*smoothstep(.62,.5,z), arm=smoothstep(.50,.62,z)*step(o.x,1.); float ang=atan(o.z,-(o.y+.02)); float gr=abs(fract(ang*9.5)-.5)*2.; float groove=belly*smoothstep(-2.25,-2.,o.x)*smoothstep(.1,-.25,o.x);
        vec3 bump=vec3(vnoise(o*vec3(5.,9.,9.))-.5,vnoise(o*vec3(5.,9.,9.)+9.)-.5,vnoise(o*vec3(5.,9.,9.)+19.)-.5)*.22; vec3 kn=fract(o*vec3(6.,6.,6.))-.5; float knob=smoothstep(.34,.0,length(kn.xz))*step(.5,hash13(floor(o*6.)))*smoothstep(-1.35,-1.7,o.x)*smoothstep(-.12,.02,o.y); N=normalize(N+bump+knob*.35*vec3(kn.x,0.,kn.z)*2.); N=normalize(N+groove*(gr-.5)*.55*vec3(0.,0.,sign(o.z)));
        float up=max(N.y,0.), nv=max(dot(N,V),0.), fr=pow(1.-nv,3.); vec3 skin=mix(vec3(.018,.030,.042),vec3(.15,.20,.22),max(belly*(.55+.45*gr),arm*.55*smoothstep(.25,.75,vnoise(o*3.+4.)+.25*step(0.,-N.y))));
        vec3 c=skin*(vec3(.30,.62,.76)*(.10+.95*up)+vec3(.10,.22,.30)*.35)+vec3(.35,.85,1.)*up*up*net(vW.xz+vW.y*.3)*.16+vec3(.12,.46,.62)*fr*(.34+.4*up);
        vec2 h=heard(distance(vW,uHead),0); c+=tint(h.x)*h.y*uOpen*(1.-uDoubt)*(.10*exp(-distance(vW,uHead)*.9)+.20*fr); // the song inside it
        float eye=length((o-vec3(-1.52,-.13,.40*sign(o.z)))*vec3(1.,1.3,1.)); c=mix(c,vec3(.002),smoothstep(.050,.036,eye)*(1.-vF)); c+=vec3(.8,.95,1.)*smoothstep(.016,.006,length(o-vec3(-1.535,-.115,.424*sign(o.z))))*.0;
        c*=mix(1.,.16,uDoubt); float fog=1.-exp(-sq(length(cameraPosition-vW)*.085)); c=mix(c,vec3(.006,.052,.072)*(1.+.3*V.y),fog*(.45+.50*vF)); float n=vnoise(o*7.)*.6+vnoise(o*21.)*.4; if(smoothstep(.2,1.,uPres)*1.25-n*.95-.12<0.) discard; gl_FragColor=vec4(c,1.); }`
  }), 2); body.frustumCulled = false; body.renderOrder = 1; M.forEach((m, i) => body.setMatrixAt(i, m)); group.add(body)

  // ---- the sea from inside: a bright window straight up, beams of light, and darkness below
  const deep = mesh(new THREE.SphereGeometry(70, 40, 30), new Shader({
    side: THREE.BackSide, depthWrite: false, uniforms: { ...un, uH0: V(HEAD[0]), uH1: V(HEAD[1]), ...S.sky, uTime: S.uTime, uPres: u.uPres, uDoubt: u.uDoubt, uRefl: V(null), uReflM: V(new THREE.Matrix4()) },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); }',
    fragmentShader: NOISE + SKY + HEAR + /* glsl */`varying vec3 vD; uniform float uPres,uDoubt; uniform vec3 uH0,uH1;
      float net(vec2 p){ vec2 q=p+vec2(vnoise2(p*.8+uTime*.20),vnoise2(p*.8+7.-uTime*.17))*1.4; float a=1.-abs(vnoise2(q+uTime*.11)*2.-1.), b=1.-abs(vnoise2(q*1.31-uTime*.09+5.)*2.-1.); return pow(a*b,3.); }
      void main(){ vec3 d=normalize(vD); float y=d.y; vec3 c=mix(vec3(.0015,.009,.016),vec3(.006,.052,.072),smoothstep(-.55,.10,y)); c=mix(c,vec3(.018,.150,.185),smoothstep(.0,.75,y));
        vec2 p=d.xz/max(y,.04)*3.1+cameraPosition.xz; float far=exp(-length(p)*.085); if(y>.0) c+=vec3(.22,.72,.82)*net(p*1.15)*far*smoothstep(.03,.40,y)*.85+vec3(.5,.95,1.)*smoothstep(.60,.98,y)*.10;
        vec2 s=normalize(d.xz-vec2(.0)+1e-4); vec3 b=normalize(vec3(-.22,1.,-.30)); vec3 t=d-b*dot(d,b); vec3 e1=normalize(cross(b,vec3(0.,0.,1.))), e2=cross(b,e1); float a=atan(dot(t,e1),dot(t,e2)); float ray=vnoise(vec3(cos(a)*7.,sin(a)*7.,uTime*.10))*.6+vnoise(vec3(cos(a)*19.,sin(a)*19.,uTime*.16+4.))*.4; c+=vec3(.05,.24,.29)*pow(ray,3.)*smoothstep(-.35,.55,y)*.80;
        float j=hash12(gl_FragCoord.xy+fract(uTime)*61.); vec3 song=vec3(0.); for(int i=0;i<22;i++){ float s=3.+(float(i)+j)*.46; vec3 q=cameraPosition+d*s; float r=distance(q,uH0); vec2 h=heard(r,0); song+=tint(h.x)*h.y*h.y*beat(r)/(1.+r*r*.22)*.062; r=distance(q,uH1); h=heard(r,1); song+=tint(h.x)*h.y*h.y*beat(r)/(1.+r*r*.20)*.16; } c+=song*(1.-uDoubt); // the song, as shells of light
        c*=mix(1.,.34,uDoubt); gl_FragColor=vec4(mix(skyBase(d),c,smoothstep(.1,.8,uPres)),1.); }`
  }), -5)
  const you = makeYou(fig.geo, S, u), U = you.u, AT = [-1.30, -.12, .85], SZ = .235; you.scale.setScalar(SZ); you.position.set(...AT); you.rotation.y = .95; U.uBody.value.set('#0c2433'); U.uRim.value.set('#7fd8f0'); const heart = makeGlow(u, S, { rays: .2 }); heart.position.set(AT[0], AT[1] + .03, AT[2]); group.add(you, heart)

  const pts = scatter(geo, 16000), LONG = 10.6, ink = Array.from({ length: 900 }, (_, i) => sung((i + .5) / 900 * LONG, 0)), ci = sums(ink.map(q => q[1]))
  for (let i = 0; i < N; i++) {
    if (!(i & 4095)) await breathe(); const k = Math.random()
    if (k < .60) { const d = ball(), r = .6 + 6.6 * Math.cbrt(Math.random()); set(A, i, HEAD[0].x + d[0] * r, HEAD[0].y + .5 + d[1] * r * .62, HEAD[0].z + d[2] * r, 0); set(B, i, Math.random(), Math.random(), Math.random(), 0) }
    else if (k < .70) { const d = ball(), r = .4 + 3.8 * Math.cbrt(Math.random()); set(A, i, HEAD[1].x + d[0] * r, HEAD[1].y + d[1] * r * .7, HEAD[1].z + d[2] * r, 1); set(B, i, Math.random(), Math.random(), Math.random(), 0) }
    else { const j = (Math.random() * 16000 | 0) * 6; const p = new THREE.Vector3(pts[j], pts[j + 1], pts[j + 2]).applyMatrix4(M[0]), n = new THREE.Vector3(pts[j + 3], pts[j + 4], pts[j + 5]).transformDirection(M[0]); set(A, i, p.x + n.x * .02, p.y + n.y * .02, p.z + n.z * .02, Math.random()); if (Math.random() < .86) { const q = pick(ci), [f, g] = ink[q]; set(B, i, (q + Math.random()) / 900, Math.log2(f / 100) * .36 - .34 + gauss() * .006 * (.4 + g), g, 1) } else set(B, i, Math.random(), -.34 + (Math.random() * 5 | 0) * .27, -1, 1) }
  }
  let clock = 0, acc = 0, sing = 0; const mine = Math.hypot(AT[0] - HEAD[0].x, AT[1] - HEAD[0].y, AT[2] - HEAD[0].z) / (FAST * TICK)
  const self = {
    A, B, group, water: deep, dry: 1, turn: 0, quiet: 1, uniforms: { ...un, uH0: V(HEAD[0]), uH1: V(HEAD[1]) }, tone: { kind: 'whale', f: 160, g: 0 }, enter() { clock = 0; sing = 0; tape.value.forEach(v => v.set(0, 0, 0, 0)) },
    glsl: HEAR + /* glsl */`uniform vec3 uH0,uH1; uniform float uPen;
      void scene(){ S=.0070; K=.35; M=.3; vec3 drift=wob(aA.xyz*.7,uTime*.16)*.16+vec3(0.,.05*sin(uTime*.3+aB.x*9.),0.);
        if(aB.w<.5){ P=aA.xyz+drift; bool a=aA.w<.5; vec3 h=a?uH0:uH1; float r=distance(P,h); vec2 s=heard(r,a?0:1); float tw=.35+.65*pow(.5+.5*sin(uTime*(.5+aB.x)+aB.y*70.),3.); float e=s.y*s.y; C=vec3(.16,.50,.60)*(.006+.050*pow(aB.z,8.))*tw; C+=tint(s.x)*e*(a?1.:2.2)*(.06+1.5*aB.z*aB.z*aB.z)/(1.+r*r*.055)*(1.-uDoubt*.85); P+=(P-h)/max(r,.1)*e*.05; S=.0058+.0055*e*aB.z; C*=mix(1.,.5,uDoubt); }
        else { vec2 s=heard(distance(aA.xyz,uH0),0); float gl=pow(.5+.5*sin(uTime*(.6+aB.x)+aB.y*70.),10.); P=aA.xyz+vec3(0.,.05*sin(uTime*.294),0.); C=vec3(.20,.62,.74)*(.003+.06*gl*aSeed.w)+tint(s.x)*s.y*(.02+.16*aSeed.w*aSeed.w); S=.0056;
          // the same song, written down
          float d=smoothstep(aA.w*.5,aA.w*.5+.5,uDoubt); d=d*d*(3.-2.*d); float x=aB.x; vec3 right=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0])); vec3 q=vec3(0.,.78,0.)+right*(2.5*x-1.25)+vec3(0.,aB.y,0.)+cross(right,vec3(0.,1.,0.))*1.7; P=mix(P,q,d)+wob(P*2.,uTime*.3)*d*(1.-d)*.8;
          float since=uPen-x*${f(LONG)}; float wet=step(0.,since)*exp(-max(since,0.)*1.6); vec3 pen=aB.z>=0.?mix(vec3(.62,.90,1.),vec3(1.,.9,.72),clamp((aB.y+.34)/1.05,0.,1.))*(.10+.30*aB.z)*(.45+2.6*wet):vec3(.30,.50,.58)*.075; C=mix(C,pen*(.4+aSeed.w),d); S=mix(S,.0062,d); } }`,
    update(t, dt, s) {
      const on = s.w.doubt ? 1 : Math.max(s.w.st.att, step(.3, .9, s.o)) * (s.pres > .5 ? 1 : 0); if (on > .3 && sing < .02) clock = 0; sing += ((on > .3 ? 1 : 0) - sing) * (1 - Math.exp(-dt * 2.2)); clock += dt
      const a = sung(clock, 0), b = sung(clock, 1); acc += dt; while (acc > TICK) { acc -= TICK; const v = tape.value; for (let i = TAPE - 1; i > 0; i--) v[i].copy(v[i - 1]) } tape.value[0].set(a[0] || tape.value[1].x, a[1] * sing, b[0] || tape.value[1].z, b[1] * sing); un.uPast.value = 1 - acc / TICK; un.uBeat.value = clock * FAST * 6.6; un.uPen.value = clock % LOOP
      const w = a[1] > .01 ? a : b; if (w[1] > .01) self.tone.f = w[0] * 1.12; self.tone.g = w[1] * sing * (w === a ? 1.1 : .42)
      const v = tape.value[Math.min(TAPE - 1, Math.round(mine))], hit = v.y * (1 - s.doubt); U.uIn.value.set(AT[0], AT[1] + .04, AT[2], .085); U.uInC.value.set(1, .62, .34).multiplyScalar(.9 + .8 * hit); U.uOut.value.copy(HEAD[0]); U.uOutC.value.set(.45, .95, 1.15).multiplyScalar(.25 + 2.6 * hit); heart.scale.setScalar(.75); heart.u.uC.value.setRGB(1, .74, .46); heart.u.uA.value = .10 + .22 * hit; you.position.y = AT[1] + .03 * Math.sin(t * .5); you.rotation.z = .04 * Math.sin(t * .37)
    }
  }
  return self
}
