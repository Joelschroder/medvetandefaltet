import * as THREE from 'three'
import { pair, set, gauss, noise, clamp, breathe, makeYou, makeGlow, mesh, OVER, NOISE, Shader, V, SEA_Y, TAU } from '../kit.js'

// Erwin Schrödinger told of two peaks, each with a name, each seen from its own valley. They were one and the same mountain, seen from two sides.
// So it is with us, he thought: many who look, and only one that sees. Hold, and walk around it.
// The two mountains here are the very same stone, turned a third of the way round.
const RAD = 1.75, TURN = [.35, 2.75], MEET = 1.55, Z = -1.5
export async function build({ N, S, u, fig }) {
  const G = 200, pos = new Float32Array(G * G * 3), idx = [], [A, B] = pair(N)
  const ridge = (x, z) => { let s = 0, a = .5, k = 1; for (let i = 0; i < 6; i++) { const v = 1 - Math.abs(noise(x + 13.7 * i, z + 7.1 * i, 3) * 2 - 1); s += a * v * v * k; k = clamp(v * 1.6); x *= 2.07; z *= 2.07; a *= .5 } return s }
  // three arms running up to one summit
  const high = (x, z) => { const wx = x + (noise(x * 2, z * 2, 1) - .5) * .35, wz = z + (noise(x * 2 + 7, z * 2, 5) - .5) * .35, r = Math.hypot(wx, wz) / RAD, a = Math.atan2(wz, wx), arm = .5 + .5 * Math.cos(a * 3 + r * 1.4), e = Math.max(0, 1 - Math.pow(r, .82) * (1.22 - .30 * arm)), fall = clamp((1 - Math.hypot(x, z) / RAD) / .16); return (2.05 * Math.pow(e, 1.25) + .85 * (ridge(x * 1.5 + 5, z * 1.5 + 2) - .28) * Math.pow(e, .55) * (.35 + .65 * clamp(r * 3.2))) * fall - .06 }
  for (let j = 0; j < G; j++) { await breathe(); for (let i = 0; i < G; i++) { const x = (i / (G - 1) * 2 - 1) * RAD, z = (j / (G - 1) * 2 - 1) * RAD, k = j * G + i; pos.set([x, high(x, z), z], k * 3); if (i < G - 1 && j < G - 1) idx.push(k, k + G, k + 1, k + 1, k + G, k + G + 1) } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals()
  let peak = [0, 0, 0]; for (let k = 0; k < G * G; k++) if (pos[k * 3 + 1] > peak[1]) peak = [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]]
  const join = V(0), group = new THREE.Group(), rock = side => { const m = mesh(g, new Shader({
    uniforms: { uTime: S.uTime, uPres: u.uPres, uJoin: join, uSide: V(side) }, ...OVER, depthWrite: true,
    vertexShader: 'varying vec3 vW,vN,vO; void main(){ vO=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: NOISE + /* glsl */`varying vec3 vW,vN,vO; uniform float uTime,uPres,uJoin,uSide;
      void main(){ if(vW.y<${(SEA_Y - .05).toFixed(2)}||length(vO.xz)>${(RAD * .985).toFixed(3)}) discard; if(uSide>0.&&uJoin>.985) discard;
        float n=fbm(vO*9.); vec3 q=vO*22.; float r0=vnoise(q); vec3 N=normalize(normalize(vN)-.30*vec3(vnoise(q+vec3(.3,0.,0.))-r0,0.,vnoise(q+vec3(0.,0.,.3))-r0)*3.), V=normalize(cameraPosition-vW); float h=vO.y, snow=smoothstep(.45,.80,N.y+.30*(n-.5)+.16*smoothstep(.5,1.8,h));
        // each valley has its own light. When they meet, one flank keeps the evening and the other the morning
        vec3 cold=vec3(.36,.52,1.), warm=vec3(1.,.46,.34), La=normalize(vec3(-.85,.42,.25)), Lb=normalize(vec3(.85,.42,.25)); float a=max(dot(N,La),0.), b=max(dot(N,Lb),0.);
        float ka=uSide<0.?1.:uJoin, kb=uSide>0.?1.:uJoin; vec3 lit=cold*a*ka*1.05+warm*b*kb*1.15; vec3 alb=mix(vec3(.10,.095,.12),vec3(.86,.88,.95),snow);
        vec3 c=alb*(lit*(.75+.25*uJoin)+vec3(.022,.026,.050)); float f=fwidth(h*11.)+1e-4, l=abs(fract(h*11.-.5)-.5)/f; c+=mix(uSide<0.?cold:warm,vec3(1.,.8,.6),uJoin)*(1.-smoothstep(.3,1.3,l))*.018;
        c+=vec3(1.,.80,.55)*exp(-distance(vO,vec3(${peak.map(x => x.toFixed(3)).join(',')}))*5.)*uJoin*.9; float fr=pow(1.-max(dot(N,V),0.),3.); c+=(uSide<0.?cold:warm)*fr*.10;
        float mist=smoothstep(.55,.0,h+.22*(vnoise(vec3(vO.xz*2.6,uTime*.12))-.5)); c=mix(c,mix(uSide<0.?cold:warm,vec3(.8,.62,.72),uJoin)*.14,mist*.8);
        float in1=smoothstep(.15,.9,uPres*1.3-.3*(h/2.)-.2*vnoise(vO*5.)); gl_FragColor=vec4(c*in1,in1); }`
  }), 1); m.position.set(side * 1.25, SEA_Y + .02, Z); m.scale.setScalar(.92); group.add(m); return m }, L = rock(-1), Q = rock(1)
  // one who looks in each valley
  const who = [-1, 1].map(s => { const y = makeYou(fig.crowd, S, u); y.scale.setScalar(.44); y.position.set(s * 1.18, SEA_Y + .42, 1.15); y.rotation.y = Math.PI + s * .12; y.u.uRim.value.set(s < 0 ? '#7fa8ff' : '#ff9a80'); y.u.uBody.value.set(s < 0 ? '#101a38' : '#2c1420'); group.add(y); return y })
  const glow = makeGlow(u, S, { rays: .7 }); glow.scale.setScalar(2.6); glow.u.uC.value.set('#ffd8a8'); group.add(glow); glow.renderOrder = 0
  for (let i = 0; i < N; i++) {
    if (!(i & 4095)) await breathe(); const k = Math.random(), s = Math.random() < .5 ? -1 : 1
    if (k < .5) { const a = Math.random() * TAU, r = .55 + 1.35 * Math.sqrt(Math.random()); set(A, i, Math.cos(a) * r, .04 + .5 * Math.pow(Math.random(), 2.2), Math.sin(a) * r, s); set(B, i, Math.random(), Math.random(), Math.random(), 0) } // mist round the foot
    else if (k < .72) { const t = Math.random(); set(A, i, t, gauss() * .5, gauss() * .5, s); set(B, i, Math.random(), Math.random(), Math.random(), 1) } // what each of them sees, on its way
    else { set(A, i, gauss() * 3.2, SEA_Y + .4 + Math.random() * 4, gauss() * 1.6 - 1.4, 0); set(B, i, Math.random(), Math.random(), Math.random(), 2) }
  }
  const top = V(new THREE.Vector3())
  return {
    A, B, group, turn: 0, uniforms: { uJoin: join, uTop: top },
    glsl: /* glsl */`
      uniform float uJoin; uniform vec3 uTop;
      void scene(){ float k=aB.w, s=aA.w; vec3 own=s<0.?vec3(.42,.58,1.):vec3(1.,.52,.42); S=.0084; K=.2;
        if(k<.5){ float a=uTime*.05*(.5+aB.x); vec2 q=rot2(a)*aA.xz; P=vec3(q.x+s*1.25*(1.-uJoin),${SEA_Y.toFixed(2)}+aA.y+.04*sin(uTime*.5+aB.y*9.),q.y+${Z.toFixed(2)}); C=mix(own,vec3(1.,.74,.66),uJoin*.6)*(.05+.16*aB.z)*(.6+.8*vnoise(vec3(P.xz*2.,uTime*.2))); S=.012; }
        else if(k<1.5){ float t=fract(aA.x-uTime*(.05+.05*aB.x)); vec3 a=vec3(s*1.18,${(SEA_Y + .74).toFixed(2)},1.15), b=mix(vec3(uTop.x+s*1.25*(1.-uJoin),uTop.y,uTop.z),uTop,uJoin); P=mix(a,b,t); P.y+=sin(t*3.1416)*.10; P+=vec3(aA.y,aA.z,0.)*.10*sin(t*3.1416)*(1.-.6*uJoin); C=mix(own,vec3(1.,.82,.58),uJoin*t)*sin(t*3.1416)*(.03+.55*pow(aSeed.w,3.))*(.45+.9*uOpen); S=.0080; }
        else { float tw=pow(.5+.5*sin(uTime*(.4+aB.x)+aB.y*70.),5.); P=aA.xyz; C=vec3(.85,.86,1.)*(.03+.5*tw*aB.z); } }`,
    update(t, dt, s) {
      const o = s.o; join.value = o; L.position.x = -1.25 * (1 - o); Q.position.x = 1.25 * (1 - o); L.rotation.y = TURN[0] + (MEET - TURN[0]) * o; Q.rotation.y = TURN[1] + (MEET - TURN[1]) * o; L.position.z = Q.position.z = Z; Q.visible = o < .985; Q.position.z -= .004
      top.value.set(peak[0], peak[1], peak[2]).multiplyScalar(.92).applyAxisAngle(new THREE.Vector3(0, 1, 0), MEET).add(new THREE.Vector3(0, SEA_Y + .02, Z)); glow.position.copy(top.value).y += .02; glow.position.z -= .1; glow.u.uA.value = .5 * THREE.MathUtils.smoothstep(o, .55, 1) * (1 + .05 * Math.sin(t))
      who.forEach((y, i) => { const w = i ? 1 : -1; y.rotation.y = Math.PI + w * (.12 - .42 * o); y.u.uOut.value.copy(top.value); y.u.uOutC.value.set(1, .72, .5).multiplyScalar(4.2 * o); y.u.uIn.value.set(w * 1.18, SEA_Y + .5, 1.15, .14); y.u.uInC.value.set(w < 0 ? .5 : 1, .55, w < 0 ? 1 : .4).multiplyScalar(.4 + .3 * o) })
    }
  }
}
