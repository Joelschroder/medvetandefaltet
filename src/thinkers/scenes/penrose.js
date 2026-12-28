import * as THREE from 'three'
import { pair, set, breathe, makeYou, mesh, OVER, NOISE, Shader, V, SEA_Y, TAU } from '../kit.js'

// Roger Penrose found two tiles that can cover a floor without end, and never in an even beat.
// Hold, and the floor grows out from you, tile by tile. No simple rule sees all of it, and yet you understand.
const PHI = (1 + Math.sqrt(5)) / 2
export async function build({ N, S, u, fig }) {
  // start from a wheel of ten slim triangles, and divide them again and again
  const at = (r, a) => [r * Math.cos(a), r * Math.sin(a)], mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; let T = []
  for (let i = 0; i < 10; i++) { const b = at(11.5, (2 * i - 1) * Math.PI / 10), c = at(11.5, (2 * i + 1) * Math.PI / 10); T.push(i & 1 ? [0, [0, 0], b, c] : [0, [0, 0], c, b]) }
  for (let n = 0; n < 7; n++) { const O = []; for (const [k, a, b, c] of T) if (!k) { const p = mix(a, b, 1 / PHI); O.push([0, c, p, b], [1, p, c, a]) } else { const q = mix(b, a, 1 / PHI), r = mix(b, c, 1 / PHI); O.push([1, r, c, a], [1, q, r, b], [0, r, q, a]) } T = O; await breathe() }
  // two halves make a tile. aT: distance to the three sides that are real edges, aC: middle of the tile and which of the two it is
  const n = T.length, pos = new Float32Array(n * 9), side = new Float32Array(n * 9), mid = new Float32Array(n * 12)
  T.forEach(([k, a, b, c], i) => {
    const m = mix(b, c, .5), area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])), ab = Math.hypot(a[0] - b[0], a[1] - b[1]), ac = Math.hypot(a[0] - c[0], a[1] - c[1]), tone = Math.abs(Math.sin(m[0] * 91.7 + m[1] * 47.3))
    ;[a, b, c].forEach((p, j) => { pos.set([p[0], 0, p[1]], i * 9 + j * 3); side.set([j === 2 ? area / ab : 0, j === 1 ? area / ac : 0, Math.hypot(p[0] - m[0], p[1] - m[1])], i * 9 + j * 3); mid.set([m[0], m[1], k, tone], i * 12 + j * 4) })
  })
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aT', new THREE.BufferAttribute(side, 3)); g.setAttribute('aC', new THREE.BufferAttribute(mid, 4))
  const un = { uTime: S.uTime, uPres: u.uPres, uOpen: u.uOpen, uGrow: V(0), uKey: S.uKey, uKeyCol: S.uKeyCol }
  const floor = mesh(g, new Shader({
    uniforms: un, ...OVER, side: THREE.DoubleSide, extensions: {},
    vertexShader: /* glsl */`attribute vec3 aT; attribute vec4 aC; varying vec3 vT,vW; varying vec4 vC; varying float vS,vE; uniform float uTime,uGrow,uOpen;
      void main(){ vT=aT; vC=aC; float d=length(aC.xy), s=smoothstep(d-.9,d,uGrow-aC.w*.35); vS=s; vE=s*(1.-s)*4.;
        vec3 p=position; p.xz=mix(aC.xy,p.xz,s); // every tile unfolds where it belongs
        float rise=(1.-s)*(1.-s)*(.9+aC.w*.6)*step(.001,s); p.y=rise+.018*sin(d*1.9-uTime*1.1)*smoothstep(6.,1.,d)+(aC.z<.5?.022:0.)*uOpen; float a=(1.-s)*2.4; vec2 q=p.xz-aC.xy; p.xz=aC.xy+mat2(cos(a),-sin(a),sin(a),cos(a))*q;
        vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: NOISE + /* glsl */`varying vec3 vT,vW; varying vec4 vC; varying float vS,vE; uniform float uTime,uPres,uOpen; uniform vec3 uKey,uKeyCol;
      void main(){ if(vS<.002) discard; float d=length(vC.xy), e=min(vT.x,vT.y), f=fwidth(e)+1e-4, line=1.-smoothstep(.006,.006+f*1.4,e), soft=exp(-e*30.), thin=1.-step(.5,vC.z);
        vec3 V=normalize(cameraPosition-vW); float fr=pow(1.-max(V.y,0.),4.);
        float ring=pow(.5+.5*sin(d*2.3-uTime*1.25),5.), pulse=pow(.5+.5*sin(uTime*(.4+vC.w)+vC.w*50.),6.);
        vec3 blue=vec3(.16,.24,.80), gold=vec3(1.,.60,.24), c=mix(blue,gold,thin);
        float lit=.055+.07*vC.w+.10*pulse+(.13+.30*thin)*ring*uOpen; vec3 col=c*lit*(.6+.8*thin*uOpen);
        col+=mix(vec3(.55,.66,1.),vec3(1.,.82,.56),thin*.7)*(line*(.34+.55*ring*uOpen)+soft*.055);
        col+=uKeyCol*pow(max(dot(reflect(-V,vec3(0.,1.,0.)),uKey),0.),40.)*.14;
        col+=vec3(1.,.8,.5)*vE*.5; float fog=exp(-d*d*.018); col+=vec3(1.,.62,.30)*exp(-d*d*1.3)*.30*uOpen;
        float a=(.62+.25*fr)*smoothstep(.3,.8,uPres)*fog; gl_FragColor=vec4(col*fog*smoothstep(.3,.8,uPres),a*vS); }`
  }), 2); floor.position.y = SEA_Y + .05
  const you = makeYou(fig.geo, S, u), U = you.u, group = new THREE.Group(); you.scale.setScalar(.92); you.position.y = SEA_Y + .05 + .84; U.uBody.value.set('#161d3c'); U.uRim.value.set('#8f9cff'); group.add(floor, you)
  const [A, B] = pair(N)
  for (let i = 0; i < N; i++) { if (!(i & 4095)) await breathe(); const t = T[Math.random() * n | 0], e = Math.random() < .5 ? 2 : 3, k = Math.random(), p = mix(t[1], t[e], k); set(A, i, p[0], p[1], Math.random(), Math.random()); set(B, i, t[0], Math.random(), Math.random(), Math.random() < .8 ? 0 : 1) }
  return {
    A, B, group, turn: 0, uniforms: { uGrow: un.uGrow },
    glsl: /* glsl */`
      uniform float uGrow;
      void scene(){
        float d=length(aA.xy), on=smoothstep(d-.2,d+.5,uGrow);
        if(aB.w<.5){ // sparks rising off the edges
          float t=fract(aB.y+uTime*(.05+.07*aB.z)), y=t*(.25+1.5*aA.z*aA.z)*(.35+.65*uOpen); P=vec3(aA.x,${(SEA_Y + .06).toFixed(2)}+y,aA.y); P.xz+=vec2(sin(t*6.+aA.w*40.),cos(t*5.+aA.w*30.))*.05*t;
          C=mix(vec3(.40,.52,1.),vec3(1.,.74,.40),aB.x<.5?1.:.12)*(.05+.75*pow(aSeed.w,5.)+.20*uOpen*aA.z)*(1.-t)*on*exp(-d*.24); S=.0085; K=.2;
        } else { float t=fract(aB.y+uTime*.03), a=aA.w*TAU+t*3., r=.25+1.8*aA.z; P=vec3(cos(a)*r,${SEA_Y.toFixed(2)}+t*3.6,sin(a)*r); C=vec3(1.,.80,.52)*.4*pow(aSeed.w,4.)*sin(t*3.1416)*(.2+uOpen); S=.0085; K=.2; }
      }`,
    update(t, dt, s) {
      const p = Math.max(0, (s.pres - .35) / .65); un.uGrow.value = 2.1 * p * p + 11.5 * Math.pow(s.o, 1.35)
      U.uIn.value.set(0, SEA_Y + 1.5, .06, .20 + .22 * s.o); U.uInC.value.set(1, .62, .32).multiplyScalar(.35 + 1.5 * s.o)
    }
  }
}
