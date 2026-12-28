import * as THREE from 'three'
import { pair, set, gauss, breathe, makeYou, makeGlow, mesh, OVER, NOISE, Shader, SEA_Y, TAU } from '../kit.js'

// Fazang, it is told, set up mirrors on all sides, above and below, for the Empress Wu, with a Buddha and a lamp in the middle.
// Every mirror held the lamp, and every other mirror with the lamp in it. Hold, and the reflections begin to find each other.
// The light really is followed from mirror to mirror here, up to seven times.
const RAD = 1.62, LOW = SEA_Y + .03, TOP = 2.0, C0 = [0, .02, 0]
export async function build({ N, S, u, fig, world }) {
  const un = { uTime: S.uTime, uPres: u.uPres, uOpen: u.uOpen, uMirror: world.parts.u.uMirror }
  const hall = mesh(new THREE.CylinderGeometry(RAD / Math.cos(Math.PI / 8), RAD / Math.cos(Math.PI / 8), TOP - LOW, 8, 1).rotateY(Math.PI / 8), new Shader({
    uniforms: un, ...OVER, side: THREE.BackSide, vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: NOISE + /* glsl */`varying vec3 vW; uniform float uTime,uPres,uOpen,uMirror;
      const float R=${RAD.toFixed(3)}, LO=${LOW.toFixed(3)}, HI=${TOP.toFixed(3)}; const vec3 L=vec3(${C0.map(x => x.toFixed(2))});
      // the one in the middle, simply: a head, a trunk and folded legs
      float ell(vec3 o,vec3 d,vec3 c,vec3 r,out vec3 n){ vec3 p=(o-c)/r, q=d/r; float a=dot(q,q), b=dot(p,q), e=b*b-a*(dot(p,p)-1.); if(e<0.) return -1.; float t=(-b-sqrt(e))/a; n=normalize((p+q*t)/r); return t; }
      float body(vec3 o,vec3 d,out vec3 n){ float t=1e3; vec3 m; float x=ell(o,d,L+vec3(0.,.62,0.),vec3(.100,.140,.115),m); if(x>.01&&x<t){ t=x; n=m; } x=ell(o,d,L+vec3(0.,.80,-.02),vec3(.05),m); if(x>.01&&x<t){ t=x; n=m; } x=ell(o,d,L+vec3(0.,.10,-.02),vec3(.165,.40,.13),m); if(x>.01&&x<t){ t=x; n=m; } x=ell(o,d,L+vec3(0.,.37,-.02),vec3(.285,.085,.10),m); if(x>.01&&x<t){ t=x; n=m; } x=ell(o,d,L+vec3(.30,.08,.0),vec3(.058,.32,.07),m); if(x>.01&&x<t){ t=x; n=m; } x=ell(o,d,L+vec3(-.30,.08,.0),vec3(.058,.32,.07),m); if(x>.01&&x<t){ t=x; n=m; } x=ell(o,d,L+vec3(0.,-.36,.10),vec3(.56,.105,.34),m); if(x>.01&&x<t){ t=x; n=m; } return t<1e2?t:-1.; }
      void main(){
        vec3 o=cameraPosition, d=normalize(vW-o); vec3 c=vec3(0.), att=vec3(1.); float t=length(vW-o); vec3 p=vW; float open=uOpen*6.4+.55, a=0.;
        // enter through the near side
        for(int b=0;b<8;b++){
          // which mirror was struck, and how near its frame
          float best=0.; vec3 n=vec3(0.); float an=atan(p.x,p.z), k=floor(an/.785398+.5), th=k*.785398; vec3 wn=vec3(sin(th),0.,cos(th)); float side=dot(p,wn), lx=dot(p,vec3(wn.z,0.,-wn.x)), hw=R*.41421; bool wall=side>R-.004&&p.y>LO+.003&&p.y<HI-.003;
          n=wall?-wn:vec3(0.,p.y>0.?-1.:1.,0.); float e=wall?min(hw-abs(lx),min(p.y-LO,HI-p.y)):R-side;
          float fog=exp(-length(p-o)*.05), frame=smoothstep(.030,.022,e), bev=exp(-sq((e-.045)*110.))*.6, far=float(b);
          vec3 tl=normalize(L+vec3(0.,.3,0.)-p); float lam=max(dot(n,tl),0.); vec3 gold=vec3(1.,.66,.30)*(.05+.40*lam*(.5+uOpen))*(.7+.6*vnoise(p*9.)); float w=clamp(open-far,0.,1.); if(b==0) w=1.;
          c+=att*w*(gold*frame/(1.+far*.55)+vec3(1.,.85,.6)*bev*.16*(.4+lam)+vec3(.02,.016,.03)*(1.-frame)*(b==0?1.:.3));
          att*=(1.-frame)*vec3(.86,.80,.74); if(b==0) a=.93; if(max(att.x,att.z)<.02||far+1.>open||uMirror>.5&&b>2) break;
          // on to the next one
          d=reflect(d,n); o=p+n*.002; float s=1e3; for(int j=0;j<8;j++){ float q=float(j)*.785398; vec3 m=vec3(sin(q),0.,cos(q)); float v=dot(d,m); if(v>1e-4){ float x=(R-dot(o,m))/v; if(x>0.&&x<s) s=x; } } if(abs(d.y)>1e-4){ float x=((d.y>0.?HI:LO)-o.y)/d.y; if(x>0.&&x<s) s=x; }
          float w2=clamp(open-far-.0,0.,1.); vec3 m; float hit=body(o,d,m); bool on=hit>0.&&hit<s;
          // the lamp, as glow along the way
          vec3 lamp=L+vec3(0.,.12,.0); float near=dot(lamp-o,d); near=clamp(near,0.,on?hit:s); float dd=length(o+d*near-lamp); c+=att*w2*vec3(1.,.70,.36)*(.0065/(dd*dd+.012)+.018/(dd+.25))*(.45+.55*uOpen)*(.92+.08*sin(uTime*7.+far));
          if(on){ float nv=max(-dot(m,d),0.); vec3 h=o+d*hit; c+=att*w2*(vec3(1.,.55,.24)*(.10+1.25*exp(-distance(h,lamp)*4.2)+.20*nv)*(.5+.7*uOpen)+vec3(1.,.8,.5)*pow(1.-nv,3.)*.5); break; }
          p=o+d*s;
        }
        float in1=smoothstep(.2,1.,uPres-.35*vnoise(vW*3.)); gl_FragColor=vec4(c*in1,a*in1); }`
  }), 1); hall.position.y = (TOP + LOW) / 2
  const group = new THREE.Group(), you = makeYou(fig.geo, S, u), U = you.u, glow = makeGlow(u, S, { rays: .25 }); you.scale.setScalar(.80); you.position.y = C0[1] + .10; U.uRim.value.set('#ffc484'); U.uBody.value.set('#2a1a12'); glow.position.set(0, C0[1] + .10, .14); glow.scale.setScalar(1.1)
  // the frames of the near mirrors, that we look in through
  const bar = [], edge = RAD / Math.cos(Math.PI / 8); for (let j = 0; j < 8; j++) { const a = (j + .5) / 8 * TAU, b = (j + 1.5) / 8 * TAU, p = (q, y) => new THREE.Vector3(Math.sin(q) * edge, y, Math.cos(q) * edge); bar.push([p(a, LOW), p(a, TOP)], [p(a, TOP), p(b, TOP)], [p(a, LOW), p(b, LOW)]) }
  const rod = new THREE.CylinderGeometry(.017, .017, 1, 8), rods = makeYou(rod, S, u, { instances: bar.length }), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0)
  bar.forEach(([a, b], i) => { const d = b.clone().sub(a), l = d.length(); rods.setMatrixAt(i, m4.compose(a.clone().add(b).multiplyScalar(.5), q4.setFromUnitVectors(up, d.normalize()), new THREE.Vector3(1, l + .03, 1))) }); rods.u.uBody.value.set('#5a3a1c'); rods.u.uRim.value.set('#ffc880')
  group.add(hall, you, rods, glow)
  const [A, B] = pair(N)
  for (let i = 0; i < N; i++) { if (!(i & 4095)) await breathe(); const a = Math.random() * TAU, r = i % 3 ? RAD * Math.sqrt(Math.random()) * .95 : 1.9 + Math.abs(gauss()) * 1.4; set(A, i, Math.cos(a) * r, LOW + Math.random() * (TOP - LOW), Math.sin(a) * r, i % 3 ? 0 : 1); set(B, i, Math.random(), Math.random(), Math.random(), 0) }
  return {
    A, B, group, turn: 0,
    glsl: /* glsl */`
      void scene(){ P=aA.xyz; P.y=${LOW.toFixed(2)}+mod(P.y-(${LOW.toFixed(2)})+uTime*.02*(.3+aB.x),${(TOP - LOW).toFixed(2)}); P+=wob(P*1.1,uTime*.2)*.16; float d=length(P-vec3(0.,.15,.1)), tw=pow(aSeed.w,6.);
        C=vec3(1.,.72,.42)*(aA.w<.5?(.012+.42*tw)*(.4+.6*uOpen)/(.35+d*d):.02+.30*tw*pow(.5+.5*sin(uTime*(.3+aB.y)+aB.z*50.),3.)); S=.0076; K=.2; }`,
    update(t, dt, s) { const f = 1 + .05 * Math.sin(t * 7) * Math.sin(t * 3.1); U.uIn.value.set(0, C0[1] + .06, .06, .26 + .08 * s.o); U.uInC.value.set(1, .58, .26).multiplyScalar((1.2 + 1.0 * s.o) * f); glow.u.uA.value = (.16 + .16 * s.o) * f; rods.u.uOut.value.set(0, .4, 0); rods.u.uOutC.value.set(1, .7, .4).multiplyScalar(1.4 + 1.8 * s.o) }
  }
}
