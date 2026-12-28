import * as THREE from 'three'
import { pair, body, gauss, breathe, set, mesh, OVER, NOISE, GATHER, Shader, SEA_Y, TAU } from '../kit.js'

// David Bohm: put a drop of ink in thick syrup between two glass cylinders, and turn. The drop is drawn into a thread and is gone.
// Turn back, and it gathers again. It was never lost, only folded in. Hold, and you turn it back: what was folded in there was somebody.
const R = 1.16, Y = -.40
export async function build({ N, S, u, fig }) {
  const [A, B] = pair(N)
  for (let i = 0; i < N; i++) { if (!(i & 4095)) await breathe(); if (i % 12) body(A, B, i, fig, 0, Math.random()); else { const a = Math.random() * TAU, r = R * .97 * Math.sqrt(Math.random()); set(A, i, Math.cos(a) * r, Math.random() * 2.35 - .98, Math.sin(a) * r, Math.random()); set(B, i, 0, 0, 0, 1) } }
  const un = { uTime: S.uTime, uPres: u.uPres, uOpen: u.uOpen, uKey: S.uKey, uKeyCol: S.uKeyCol, uTurn: { value: 0 } }
  const wall = new THREE.CylinderGeometry(R * 1.05, R * 1.05, 2.62, 96, 1, true), group = new THREE.Group()
  const glass = (r, o) => { const m = mesh(wall, new Shader({
    uniforms: un, ...OVER, side: o ? THREE.FrontSide : THREE.BackSide, vertexShader: 'varying vec3 vW,vN; varying vec2 vU; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: NOISE + /* glsl */`varying vec3 vW,vN; varying vec2 vU; uniform float uTime,uPres,uOpen,uTurn; uniform vec3 uKey,uKeyCol;` + GATHER + /* glsl */`
      void main(){ float edge, x=gather(vW*.7,edge); if(x<0.) discard; vec3 V=normalize(cameraPosition-vW), N=normalize(vN); float nv=abs(dot(N,V)), fr=pow(1.-nv,3.4);
        float rim=exp(-abs(vU.y-1.)*170.)+exp(-abs(vU.y-.992)*600.)*.8+exp(-vU.y*120.)*.7, fill=exp(-sq((vU.y-.925)*150.));
        // fine marks round the glass show how far it has been turned
        float a=atan(vN.z,vN.x)/6.2832+uTurn/6.2832, m=fract(a*48.), mark=smoothstep(.06,.02,abs(m-.5))*smoothstep(.945,.95,vU.y)*smoothstep(.985,.98,vU.y)*(.35+.65*step(.75,fract(floor(a*48.)/4.)));
        vec3 H=normalize(uKey+V); float sp=pow(max(dot(N,H),0.),60.)*.5+pow(max(dot(N,normalize(vec3(-uKey.z,.2,uKey.x)+V)),0.),140.)*.7;
        vec3 c=vec3(.42,.66,.95)*(fr*.62+.012)+vec3(.80,.92,1.)*(rim*.55+fill*.35+mark*.7)+uKeyCol*sp*.6+vec3(1.,.8,.5)*edge*edge*1.2;
        gl_FragColor=vec4(c,clamp(fr*.35+rim*.2,0.,.6)); }`
  }), o ? 7 : 1); m.position.y = -.09; m.scale.set(r, 1, r); return m }
  group.add(glass(1, 0), glass(1, 1))
  return {
    A, B, group, turn: 0, uniforms: { uTurn: un.uTurn },
    glsl: /* glsl */`
      uniform float uTurn;
      void scene(){
        vec3 q=aA.xyz; float r=length(q.xz), a=atan(q.z,q.x);
        if(aB.w>.5){ // small bubbles in the syrup, going round with it
          a+=uTurn*smoothstep(.15,${R.toFixed(2)},r); P=vec3(cos(a)*r,q.y+${Y.toFixed(2)},sin(a)*r); C=vec3(.55,.78,1.)*(.03+.22*pow(aSeed.w,4.)); S=.009; K=.6; return; }
        // the outer glass turns and the inner stands still, so every layer has gone a different way round
        float shear=r/${R.toFixed(2)}, lay=1.-smoothstep(aA.w*.10,1.,uOpen*1.04); lay=max(lay,0.);
        float th=lay*(34.*shear+3.2*(q.y+.9)+5.*sin(q.y*2.2)); a+=th;
        // drawn out along its thread, and a little up and down
        float fold=smoothstep(0.,.35,lay), R1=mix(r,.12+(${R.toFixed(2)}-.16)*sqrt(fract(shear*1.9+aSeed.x*.18)),fold*.72), y=mix(q.y,mix(q.y,-.95+2.25*fract(q.y*.43+.5+aSeed.y*.16),.8),fold*fold);
        // the thread: one long winding, layer upon layer, that is all that is left of anybody
        float lay4=floor(aSeed.x*5.), pitch=.085+.02*lay4, tu=a/6.2832+lay4*.37, yt=(floor(y/pitch-tu)+tu+.5)*pitch, on=fold*fold; R1=mix(R1,${R.toFixed(2)}*(.20+.18*lay4)+.012*sin(y*9.+a*2.+lay4),on); y=mix(y,yt+.016*sin(a*3.+lay4*2.+y*5.),on*.985);
        P=vec3(cos(a)*R1,y+${Y.toFixed(2)},sin(a)*R1);
        vec3 V=normalize(cameraPosition-P), n=aB.xyz; float nv=abs(dot(n,V)), veil=pow(1.-nv,1.8);
        vec3 h=q-vec3(0.,.10,.10); float heart=exp(-dot(h,h)*6.), key=max(dot(n,uKey),0.);
        float vein=pow(.5+.5*sin(th*.9+q.y*30.+aA.w*3.),6.);
        vec3 ink=mix(vec3(.16,.30,.95),vec3(.30,.78,1.),aSeed.y)*(.085+.42*vein*vein+.30*pow(aSeed.w,6.));
        vec3 form=mix(vec3(.30,.60,1.),vec3(1.,.80,.52),clamp(heart*1.6+.15,0.,1.))*(.10+.55*veil+.45*heart+.30*key*key);
        float done=smoothstep(.10,0.,lay); C=mix(ink+vec3(.6,.8,1.)*.22*smoothstep(.45,.05,lay)*(.3+vein),form,done); S=.0088+.0012*done; K=.25; O=.05*done;
      }`,
    update(t, dt, s) { const d = 1 - s.o; un.uTurn.value = 34 * d + .02 * t }
  }
}
