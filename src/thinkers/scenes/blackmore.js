import * as THREE from 'three'
import { pair, set, gauss, breathe, makeYou, makeGlow, mesh, OVER, LIGHT, NOISE, GATHER, Shader, V, SEA_Y } from '../kit.js'

// Susan Blackmore: is the light in the fridge always on? You open the door to find out, and it is. It is on every time you check.
// Ask if you are conscious now, and the answer is always yes. Hold to look inside. Let go, and nobody can say.
const W = 1.50, H = 2.55, D = 1.05, T = .11, Z = .30, Y0 = SEA_Y + .02
const round = (P, w, h, r) => { const x = w / 2, y = h / 2; P.moveTo(-x + r, -y); P.lineTo(x - r, -y); P.quadraticCurveTo(x, -y, x, -y + r); P.lineTo(x, y - r); P.quadraticCurveTo(x, y, x - r, y); P.lineTo(-x + r, y); P.quadraticCurveTo(-x, y, -x, y - r); P.lineTo(-x, -y + r); P.quadraticCurveTo(-x, -y, -x + r, -y); return P }
export async function build({ N, S, u, fig }) {
  const lamp = new THREE.Vector3(0, Y0 + H - T - .10, Z - D * .45), un = { uTime: S.uTime, uPres: u.uPres, uKey: S.uKey, uKeyCol: S.uKeyCol, uLamp: V(lamp), uOn: V(0), uDoor: V(0) }
  // does the light get from the lamp to a place? It has to pass the opening, and it has to pass the door
  const BEAM = /* glsl */`uniform vec3 uLamp; uniform float uOn,uDoor;
    float beam(vec3 p){ vec3 d=p-uLamp; float k=(${Z.toFixed(2)}-uLamp.z)/max(d.z,1e-3); vec3 q=uLamp+d*k; float b=.025+.10*max(p.z-${Z.toFixed(2)},0.), x=${(W / 2 - T).toFixed(3)};
      vec2 h=vec2(${(-W / 2).toFixed(3)},${Z.toFixed(2)}), dir=vec2(cos(uDoor),sin(uDoor)), v=d.xz; float den=v.x*dir.y-v.y*dir.x; vec2 o=h-uLamp.xz; float s=(o.x*dir.y-o.y*dir.x)/(abs(den)<1e-4?1e-4:den), r=(o.x*v.y-o.y*v.x)/(abs(den)<1e-4?1e-4:den);
      float door=(s>0.&&s<1.)?smoothstep(${W.toFixed(2)}-b,${W.toFixed(2)}+b,r)+step(r,0.):1.;
      return smoothstep(-x-b,-x+b,q.x)*smoothstep(x+b,x-b,q.x)*smoothstep(${Y0.toFixed(2)}+.02,${Y0.toFixed(2)}+.16,q.y)*smoothstep(${(Y0 + H - T).toFixed(2)}+b,${(Y0 + H - T).toFixed(2)}-b,q.y)*step(${Z.toFixed(2)},p.z)*min(door,1.); }`
  const mat = o => new Shader({
    uniforms: un, ...OVER, depthWrite: true, side: THREE.DoubleSide, vertexShader: 'varying vec3 vW,vN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: NOISE + BEAM + /* glsl */`varying vec3 vW,vN; uniform float uTime,uPres; uniform vec3 uKey,uKeyCol;` + GATHER + /* glsl */`
      void main(){ float edge, x=gather(vW*.6,edge); if(x<0.) discard; vec3 V=normalize(cameraPosition-vW), N=normalize(vN); if(dot(N,V)<0.) N=-N; float nv=max(dot(N,V),0.), fr=pow(1.-nv,3.);
        vec3 c=vec3(.030,.048,.078)*(.5+.5*N.y+.6*max(dot(N,uKey),0.))+vec3(.42,.62,.85)*fr*.42; vec3 R=normalize(uKey+V); c+=uKeyCol*(pow(max(dot(N,R),0.),46.)*.32+pow(max(dot(N,R),0.),7.)*.05);
        // enamel, lit by the lamp when it is lit
        vec3 L=uLamp-vW; float l=length(L), in1=${o.door ? 'smoothstep(.05,.35,uDoor)' : '1.'}; float la=max(dot(N,L/l),0.); vec3 H=normalize(L/l+V); c+=vec3(1.,.90,.74)*uOn*in1*(la*.44/(.16+l*l*.60)+pow(max(dot(N,H),0.),40.)*.5*la+.06*la);
        ${o.glass ? 'float a=.10+.5*fr; c=c*.35+vec3(.7,.9,1.)*uOn*(.05+fr*.5);' : 'float a=1.;'}
        c+=vec3(1.,.8,.5)*edge*edge*1.4; gl_FragColor=vec4(c,a); }`
  })
  const shell = mat({}), group = new THREE.Group(), add = (g, m, x, y, z, order = 1, to = group) => { const q = mesh(g, m, order); q.position.set(x, y, z); to.add(q); return q }
  const bev = { bevelEnabled: true, bevelSize: .022, bevelThickness: .022, bevelSegments: 3, curveSegments: 10 }, frame = round(new THREE.Shape(), W, H, .17); frame.holes.push(round(new THREE.Path(), W - 2 * T, H - 2 * T, .10))
  add(new THREE.ExtrudeGeometry(frame, { depth: D, ...bev }), shell, 0, Y0 + H / 2, Z - D); add(new THREE.ExtrudeGeometry(round(new THREE.Shape(), W, H, .17), { depth: .05, ...bev }), shell, 0, Y0 + H / 2, Z - D - .06)
  const glass = mat({ glass: 1 }); glass.depthWrite = false; for (const y of [.46, 1.92]) add(new THREE.BoxGeometry(W - 2 * T, .022, D * .80), glass, 0, Y0 + y, Z - D * .5, 4)
  const door = new THREE.Group(); door.position.set(-W / 2, Y0 + H / 2, Z + .035); group.add(door); const dm = mat({ door: 1 })
  add(new THREE.ExtrudeGeometry(round(new THREE.Shape(), W, H, .17), { depth: .10, ...bev }), dm, W / 2, 0, 0, 1, door)
  const grip = new THREE.CapsuleGeometry(.024, .62, 6, 14); add(grip, dm, W - .13, .16, .20, 1, door); for (const y of [-.12, .44]) { const p = add(new THREE.CylinderGeometry(.016, .016, .10, 8), dm, W - .13, y, .16, 1, door); p.rotation.x = Math.PI / 2 }
  for (const y of [-.55, .30]) add(new THREE.BoxGeometry(W * .74, .16, .13), dm, W / 2, y, -.075, 1, door) // the racks inside the door
  // the light on the water: just as wide as the opening lets it be
  const spill = add(new THREE.PlaneGeometry(9, 7).rotateX(-Math.PI / 2), new Shader({
    uniforms: un, ...LIGHT, vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: NOISE + BEAM + `varying vec3 vW; uniform float uTime,uPres; void main(){ vec3 d=vW-uLamp; float l=dot(d,d), w=vnoise(vec3(vW.xz*vec2(5.,9.),uTime*.6)); float b=beam(vW); gl_FragColor=vec4(vec3(1.,.84,.62)*b*uOn*uPres*(.42+.75*pow(w,3.))*1.7/(1.+l*.30)*smoothstep(4.4,1.5,length(vW.xz)),0.); }`
  }), 0, SEA_Y + .035, Z + 3.4, 2); spill.material.depthTest = true
  const you = makeYou(fig.geo, S, u), U = you.u; you.scale.setScalar(.64); you.position.set(0, Y0 + .47 + .60, Z - D * .46); group.add(you)
  const glow = makeGlow(u, S, { rays: .2 }); glow.position.copy(lamp); glow.scale.setScalar(.85); glow.material.depthTest = true; glow.u.uC.value.set('#ffe6c0'); group.add(glow)
  const [A, B] = pair(N)
  for (let i = 0; i < N; i++) { // dust and cold air: unseen until there is a light to see it by
    if (!(i & 4095)) await breathe()
    if (i % 5) { const z = Z + 4.2 * Math.pow(Math.random(), 1.5), s = .7 + (z - Z) * .55; set(A, i, (Math.random() * 2 - 1) * s, SEA_Y + .03 + Math.random() * 2.6, z, Math.random()); set(B, i, 0, Math.random(), Math.random(), 0) }
    else if (i % 10) { set(A, i, (Math.random() - .5) * (W - .1), Y0 + .05, Z + .05, Math.random()); set(B, i, Math.random(), Math.random(), Math.random(), 1) } // cold, pouring out over the sill
    else { set(A, i, gauss() * 2.6, Math.random() * 3.6 + SEA_Y, gauss() * 1.6 - 1, Math.random()); set(B, i, 0, Math.random(), Math.random(), 2) }
  }
  return {
    A, B, group, turn: 0, uniforms: { uLamp: un.uLamp, uOn: un.uOn, uDoor: un.uDoor },
    glsl: BEAM + /* glsl */`
      void scene(){
        P=aA.xyz; float k=aB.w; S=.0078; K=.2;
        if(k<.5){ P+=wob(P*.9,uTime*.22)*.22; float l=length(P-uLamp); float b=beam(P)*uOn; C=vec3(1.,.88,.68)*b*(.10+1.1*pow(aSeed.w,7.))*1.5/(.5+l*l*.5); }
        else if(k<1.5){ float t=fract(aB.x+uTime*(.10+.08*aB.y)), o=smoothstep(.1,.9,uOpen); P.z+=t*(.5+1.5*aB.z)*o; P.y+=.42*(1.-t)*aB.z*o*exp(-t*2.); P.x+=(aB.z-.5)*t*.9; P+=wob(P*2.,uTime*.4)*.10*t; P.y=max(P.y,${(SEA_Y + .02).toFixed(2)}); C=vec3(.70,.88,1.)*.17*o*(1.-t)*t*4.*(.4+beam(P)); S=.013; }
        else { float tw=pow(.5+.5*sin(uTime*(.3+aB.y)+aB.y*50.),6.); C=vec3(.55,.75,1.)*(.015+.22*tw); }
      }`,
    update(t, dt, s) {
      const a = 2.05 * s.o; door.rotation.y = -a; un.uDoor.value = a; const on = THREE.MathUtils.smoothstep(a, .015, .09); un.uOn.value = on * (1 + .015 * Math.sin(t * 40))
      you.visible = a > .004; glow.visible = a > .02; glow.u.uA.value = .55 * on
      U.uOut.value.copy(lamp); U.uOutC.value.set(1, .88, .7).multiplyScalar(1.25 * on); U.uIn.value.set(0, Y0 + 1.25, Z - D * .4, .16); U.uInC.value.set(1, .56, .30).multiplyScalar(1.1 * on * s.o); U.uBody.value.set('#2a3450').multiplyScalar(.2 + .8 * on)
    }
  }
}
