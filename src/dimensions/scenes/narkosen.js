import * as THREE from 'three'
import { pair, set, gauss, breathe, body, onMesh, makeYou, makeGlow, mesh, LIGHT, NOISE, Shader, V, SEA_Y, TAU, step, lerp, clamp } from '../../thinkers/kit.js'

// Night. Hold, and somebody counts for you: ten, nine, eight, seven. Every number sets in the sea like a moon, and every time there is less of you.
// Then a piece is missing. No darkness that lasts, just a cut: it is morning, and the stars have drawn their tracks over the sky. Six hours of them. You were not there.
// The objection: closer, in the middle of that night. Somebody asks, in rings over the water. And one hand answers.
const SZ = 1, GAP = 1.55, CUT = 4 * GAP + .95, BLACK = .6, POLE = new THREE.Vector3(-.16, .58, -1).normalize(), f = x => x.toFixed(3), at = (x, y, z) => [x * SZ, SEA_Y + (.93 + y) * SZ, z * SZ]
const HEAD = at(0, .66, .02), HEART = at(0, .06, .05), HAND = at(.605, -.50, .47)

export async function build({ N, S, u, fig }) {
  const [A, B] = pair(N), group = new THREE.Group(), body0 = onMesh(fig), m = body0.pos.length / 3; try { await document.fonts.load('300 300px Ysabeau') } catch {}
  // ---- the numbers, drawn once
  const c = document.createElement('canvas'); c.width = 2560; c.height = 512; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.font = '300 430px Ysabeau, sans-serif'; x.fontVariantNumeric = 'lining-nums'; try { x.fontVariantCaps = 'normal'; c.style.fontVariantNumeric = 'lining-nums' } catch {}
  ;['10', '9', '8', '7', '6'].forEach((s, i) => { const b = x.measureText(s), h = b.actualBoundingBoxAscent - b.actualBoundingBoxDescent; x.fillText(s, 256 + i * 512, 256 + h / 2) }); await breathe()
  const tex = new THREE.CanvasTexture(c); tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter
  const un = { uNum: V(new THREE.Vector4(0, 0, 0, 0)), uMorn: V(0), uHours: V(.004), uSpin: V(0), uAsk: V(-1), uSelf: V(1) }
  const nums = [0, 1].map(k => { const q = mesh(new THREE.PlaneGeometry(2.3, 2.3), new Shader({
    uniforms: { uT: V(tex), uI: V(0), uA: V(0), uTime: S.uTime }, ...LIGHT,
    vertexShader: 'varying vec2 v; varying float vY; void main(){ v=uv; vec4 w=modelMatrix*vec4(position,1.); vY=w.y; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: NOISE + /* glsl */`uniform sampler2D uT; uniform float uI,uA,uTime; varying vec2 v; varying float vY; float ink(vec2 q,float b){ return texture2D(uT,vec2((clamp(q.x,.01,.99)+uI)/5.,q.y),b).r; }
      void main(){ float wet=exp(-max(vY-(${f(SEA_Y)}),0.)*5.); vec2 q=v; q.x+=sin(vY*34.-uTime*3.)*.010*wet; float a=ink(q,0.), g=ink(q,3.5)*.30+ink(q,5.)*.34+ink(q,6.)*.30; float d=length(v-.5); vec3 c=vec3(1.,.97,.90)*a*(.72+.2*wet)+vec3(.50,.66,1.)*g*.34*smoothstep(.5,.3,d); gl_FragColor=vec4(c*uA,0.); }`
  }), 2); q.position.z = -1.9; group.add(q); return q })
  // ---- the stars, and the way they have gone
  const dome = mesh(new THREE.SphereGeometry(60, 48, 24), new Shader({
    side: THREE.BackSide, uniforms: { ...un, uTime: S.uTime, uPres: u.uPres, uDoubt: u.uDoubt, uPole: V(POLE) }, ...LIGHT,
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); }',
    fragmentShader: NOISE + /* glsl */`varying vec3 vD; uniform vec3 uPole; uniform float uTime,uPres,uMorn,uHours,uSpin,uDoubt;
      void main(){ vec3 d=normalize(vD); float up=smoothstep(.0,.16,d.y); if(up<=0.) discard; vec3 e1=normalize(cross(uPole,vec3(0.,1.,0.))), e2=cross(uPole,e1); float ct=dot(d,uPole), th=acos(clamp(ct,-1.,1.)), ph=atan(dot(d,e2),dot(d,e1))-uSpin; vec3 c=vec3(0.); float px=fwidth(th)*.8+.0006;
        for(int l=0;l<2;l++){ float K=l==0?46.:31.; float R=floor(th*K+float(l)*.5); float cnt=1.+floor(2.+th*3.2); for(int i=0;i<6;i++){ if(float(i)>=cnt) break; vec3 h=vec3(hash12(vec2(R+float(l)*91.,float(i)*7.+1.)),hash12(vec2(R*1.7+3.,float(i)*3.+float(l)*17.)),hash12(vec2(R+40.,float(i)*11.+float(l)*5.))); float t0=(R+.5-float(l)*.5+(h.x-.5)*.6)/K; float p0=h.y*6.2832; float dp=mod(ph-p0+3.1416+uHours*.5,6.2832)-3.1416-uHours*.5; float a=dp<-uHours?dp+uHours:max(dp,0.); float dd=length(vec2(th-t0,a*sin(t0))); float w=px*(.55+1.1*h.z*h.z*h.z); float s=smoothstep(w*1.9,w*.3,dd), halo=exp(-dd*dd/(w*w*16.))*.14*h.z*h.z; float mag=.10+.90*pow(h.z,4.); float tw=mix(.75+.25*sin(uTime*(1.+2.*h.x)+h.y*50.),1.,uMorn); float tail=mix(1.,.30+.70*smoothstep(-uHours,0.,dp),uMorn); c+=mix(vec3(.74,.84,1.),vec3(1.,.88,.72),h.y)*(s+halo)*mag*tw*tail; } }
        gl_FragColor=vec4(c*up*mix(1.,.50,uMorn)*mix(1.,.75,uDoubt)*smoothstep(.2,.9,uPres),0.); }`
  }), -4); group.add(dome)

  const you = makeYou(fig.geo, S, u), U = you.u, self1 = makeGlow(u, S, { rays: .35 }), hand = makeGlow(u, S, { rays: .25 }); you.scale.setScalar(SZ); you.position.set(0, SEA_Y + .93 * SZ, 0); U.uBody.value.set('#141c34'); self1.position.set(...HEAD); hand.position.set(HAND[0], HAND[1] + .03, HAND[2]); group.add(you, self1, hand)

  for (let i = 0; i < N; i++) {
    if (!(i & 4095)) await breathe(); const k = Math.random(), j = Math.random() * m | 0
    if (k < .42) { body(A, B, i, body0, 0, Math.random(), j) }
    else if (k < .62) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()); set(A, i, Math.cos(a) * r, Math.random(), Math.sin(a) * r, Math.random()); set(B, i, Math.random(), Math.random(), Math.random(), 1) } // the trail of light a number leaves on the water
    else if (k < .74) { const a = Math.random() * TAU; set(A, i, Math.cos(a), Math.sin(a), Math.random(), Math.random()); set(B, i, Math.random(), Math.random(), Math.random(), 2) } // the question
    else { set(A, i, gauss() * 2.8, Math.random() * 3.6 - 1.3, gauss() * 2.4 - .4, Math.random()); set(B, i, Math.random(), Math.random(), Math.random(), 3) }
  }
  let count = 0, woke = 0, black = 0, said = -1, ask = 0, asked = 0
  const self = {
    A, B, group, turn: 0, quiet: 1, uniforms: un, shade: 1, mix: 0, cut: false, rang: { n: 0, m: 12, g: 0 }, dispose() { tex.dispose() }, enter() { count = woke = black = 0; said = -1; self.cut = false; self.shade = 1; ask = 0 },
    says: s => s.w.doubt ? '' : woke ? 'Det är morgon. Var tog natten vägen?' : '',
    glsl: /* glsl */`uniform vec4 uNum; uniform float uMorn,uAsk,uSelf;
      void scene(){ S=.0060; K=.45; M=.35; float y0=${f(SEA_Y)};
        if(aB.w<.5){ vec3 n=aB.xyz; P=vec3(aA.x,aA.y,aA.z)*${f(SZ)}+vec3(0.,${f(SEA_Y + .93 * SZ)},0.)+n*.012; float tw=pow(.5+.5*sin(uTime*(.6+aSeed.x)+aA.w*80.),5.); float left=smoothstep(aA.w-.08,aA.w+.02,uSelf); // those of them that are still there
          float gone=1.-left; C=mix(vec3(1.,.72,.44),vec3(1.,.92,.78),aSeed.y)*(.016+.17*tw*aSeed.w*aSeed.w)*left; vec3 sink=vec3(P.x*1.15,y0+.01,P.z*1.15); float q=clamp((aA.w-uSelf)*5.,0.,1.); P=mix(P,sink,q*q); C+=vec3(1.,.78,.50)*.16*aSeed.w*gone*(1.-q)*smoothstep(0.,.1,q); C=mix(C,mix(vec3(1.,.80,.58),vec3(1.),.4)*(.010+.10*tw*aSeed.w*aSeed.w),uMorn*(1.-uDoubt));
          float hd=exp(-dot(P-vec3(${HAND.map(f)}),P-vec3(${HAND.map(f)}))*26.); float ans=uAsk<0.?0.:smoothstep(1.0,1.12,uAsk)*exp(-max(uAsk-1.12,0.)*2.2)*(.65+.35*cos((uAsk-1.12)*15.)); C=mix(C,vec3(1.,.66,.34)*hd*(.05+.8*ans)*(.3+aSeed.w),uDoubt); P+=n*hd*ans*.030*aSeed.w*uDoubt; }
        else if(aB.w<1.5){ float near=mix(-1.9,3.2,aA.y); P=vec3(aA.x*(.34+.10*aA.y)+.05*sin(near*9.+uTime*1.3),y0+.012,near); float gl=pow(.5+.5*sin(near*26.+aB.x*9.-uTime*1.7+sin(aA.x*9.)),6.); C=vec3(.80,.88,1.)*gl*(.03+.30*aSeed.w*aSeed.w)*uNum.w*exp(-aA.y*1.6)*(1.-uMorn); S=.0070; }
        else if(aB.w<2.5){ float w=aA.w; float R=uAsk<0.?9.:mix(4.6,.36,clamp(uAsk,0.,1.)); float r=R+(aA.z-.5)*.05+floor(aB.x*3.)*.30; vec3 h=vec3(${HAND[0]},y0+.014,${HAND[2]}); P=h+vec3(aA.x*r,0.,aA.y*r); P.y+=.010*sin(r*30.); C=vec3(.62,.80,1.)*(.10+.55*aSeed.w*aSeed.w)*uDoubt*(uAsk<0.?0.:smoothstep(0.,.2,uAsk)*smoothstep(1.25,.95,uAsk))*(1.-.28*floor(aB.x*3.))*(.4+.6/(.5+R)); S=.0062; }
        else { float tw=pow(.5+.5*sin(uTime*(.4+aB.x)+aB.y*70.),7.); P=aA.xyz+wob(aA.xyz,uTime*.18)*.3; C=mix(mix(vec3(.60,.72,1.),vec3(.90,.94,1.),aB.z),vec3(1.,.86,.66),uMorn)*(.006+.26*tw*aA.w); if(P.y<y0) C*=0.; }
      }`,
    update(t, dt, s) {
      const d = s.doubt, hold = (s.w.ptr.down || s.w.auto) && s.pres > .6 && !s.w.doubt
      if (black > 0) { black -= dt; self.cut = true; if (black <= 0) { black = 0; woke = 1; self.shade = 1; s.linger = 5 } else { self.shade = 0; self.mix = 1; s.open = s.o = 1 } }
      else { self.cut = self.cut && self.shade < 1; if (!woke) { count = hold ? count + dt : s.w.doubt ? count : Math.max(0, count - dt * 1.6); if (count >= CUT) { black = BLACK; self.shade = 0; self.mix = 1; self.cut = true } } }
      if (!black && woke) self.mix = 1 - d; else if (!black) self.mix = 0
      const k = Math.floor(count / GAP); if (hold && !woke && count > .05 && k !== said) { said = k; self.rang.n++; self.rang.m = [16, 15, 40 / 3, 12, 10][k] ?? 8; self.rang.g = .05 } if (!hold && !woke && count < .1) said = -1
      let glint = 0; nums.forEach((q, i) => { const j = k - (k - i & 1), a = (count - j * GAP) / (GAP * 1.5), on = !woke && j >= 0 && j < 5 && a > 0 && a < 1; q.visible = on; if (on) { q.position.y = lerp(1.02, SEA_Y - 1.0, Math.pow(a, 1.9)); q.position.x = 0; q.material.uniforms.uI.value = j; const v = step(0, .16, a) * (1 - d); q.material.uniforms.uA.value = v; glint = Math.max(glint, v * (1 - step(.75, 1, a))) } }); un.uNum.value.w = glint
      un.uSelf.value = lerp(un.uSelf.value, woke ? 1.1 : clamp(1.1 - Math.max(0, count - .5) / (CUT - .5) * 1.15, 0, 1.1), 1 - Math.exp(-dt * (woke ? 30 : 5))); const me = woke ? 1 : clamp(un.uSelf.value)
      un.uMorn.value = self.mix; un.uHours.value = lerp(.0025, 1.42, self.mix); un.uSpin.value = (woke || black ? 1.42 : 0) + t * .0012
      // the question comes three times as often as the answer is remembered: never
      if (d > .3) { ask += dt / 2.1; if (ask > 2.1) ask = 0; un.uAsk.value = ask; if (ask > 1.1 && asked < 1) { asked = 1; self.rang.n++; self.rang.m = 6; self.rang.g = .05 } if (ask < 1) asked = 0 } else { ask = 0; un.uAsk.value = -1 }
      const ans = ask > 1.05 ? Math.exp(-(ask - 1.05) * 2.2) * (.7 + .3 * Math.cos((ask - 1.05) * 15)) * step(1.03, 1.10, ask) : 0, b = .92 + .08 * Math.sin(t * 1.9)
      if (d < .5) { U.uIn.value.set(...HEAD, .30); U.uInC.value.set(1, .62, .34).multiplyScalar(1.15 * me * b * (1 - 2 * d)) } else { U.uIn.value.set(...HAND, .115); U.uInC.value.set(1.2, .62, .30).multiplyScalar((.22 + 3.4 * ans) * (2 * d - 1)) }
      U.uOut.value.set(...(self.mix > .5 ? [1.6, .4, 1.9] : [0, SEA_Y + .8, -1.5])); U.uOutC.value.set(...(self.mix > .5 ? [1.5, 1.05, .72] : [.35 * glint, .45 * glint, .7 * glint])); U.uBody.value.setRGB(lerp(.010, .085, self.mix), lerp(.016, .075, self.mix), lerp(.040, .085, self.mix)); U.uRim.value.setRGB(lerp(.42, 1, self.mix), lerp(.56, .80, self.mix), lerp(1, .58, self.mix))
      self1.scale.setScalar(1.1); self1.u.uA.value = .10 * me * b * (1 - d) * (1 - .45 * self.mix); hand.scale.setScalar(.8 + .5 * ans); hand.u.uC.value.setRGB(1, .70, .40); hand.u.uA.value = (.04 + .42 * ans) * d
    }
  }
  return self
}
