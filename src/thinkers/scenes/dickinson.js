import * as THREE from 'three'
import { pair, set, gauss, ball, breathe, makeYou, mesh, OVER, NOISE, Shader, SEA_Y } from '../kit.js'

// Emily Dickinson: the brain is wider than the sky, for put them side by side, and the one will hold the other with ease, and you beside.
// A head of glass under a sky full of stars. Hold, and the whole sky goes in, with its sea and its sunrise, and it is dark outside.
const H = [0, .72, -.02], SC = 3, UP = .10
export async function build({ N, S, u, fig }) {
  const [A, B] = pair(N)
  for (let i = 0; i < N; i++) {
    if (!(i & 1023)) await breathe()
    const d = ball(), r = 2.1 + 4.4 * Math.cbrt(Math.random()), e = ball(), q = Math.cbrt(Math.random())
    set(A, i, d[0] * r, Math.abs(d[1]) * r * .72 - 1.1 + Math.abs(gauss()) * .1, d[2] * r - .6, Math.random()); set(B, i, e[0] * .40 * q, .10 + e[1] * .36 * q, e[2] * .50 * q, Math.random() < .5 ? 0 : 1)
  }
  const group = new THREE.Group(), you = makeYou(fig.geo, S, u, { solid: 0 }), U = you.u, at = m => { m.scale.setScalar(SC * 1.12); m.position.set(0, -H[1] * SC + UP - .06 * SC, -H[2] * SC); return m }
  U.uRim.value.set('#9fb0f0'); U.uCut.value = SEA_Y - .06; at(you)
  // the head as a window: what you see through it lies far beyond it
  const sky = at(mesh(fig.geo, new Shader({
    uniforms: { uTime: S.uTime, uPres: u.uPres, uOpen: u.uOpen }, ...OVER, depthWrite: true,
    vertexShader: 'varying vec3 vW,vN,vO; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vO=position; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: NOISE + /* glsl */`varying vec3 vW,vN,vO; uniform float uTime,uPres,uOpen;
      void main(){ if(vW.y<${(SEA_Y - .06).toFixed(2)}) discard;
        vec3 E=cameraPosition, F=normalize(vec3(0.,.1,0.)-E), R=normalize(cross(F,vec3(0.,1.,0.))), Q=cross(R,F), D=normalize(vW-E); D/=dot(D,F);
        vec2 p=vec2(dot(D,R),dot(D,Q))*length(E)-vec2(0.,.02); float hz=-.36, y=p.y-hz;
        float rise=smoothstep(.15,1.,uOpen), up=max(y,0.);
        vec3 c=mix(vec3(.030,.040,.16),vec3(.010,.016,.07),smoothstep(.5,1.5,up)); c+=vec3(.36,.20,.42)*exp(-up*2.3)*.55*rise; c+=vec3(1.,.46,.26)*exp(-up*4.6)*.75*rise; c+=vec3(1.,.74,.42)*exp(-up*13.)*.65*rise;
        vec2 sun=p-vec2(.20,hz+.05); c+=vec3(1.,.80,.52)*(exp(-dot(sun,sun)*220.)*3.2+exp(-dot(sun,sun)*9.)*.45)*rise*step(0.,y);
        // clouds, lit from below
        vec2 w=vec2(p.x*1.4/(.35+up*.55)+uTime*.030,up*4.6/(.45+up)); float cl=fbm(vec3(w*vec2(1.,1.9),uTime*.03)); float k=smoothstep(.44,.80,cl)*smoothstep(0.,.10,up);
        c=mix(c,mix(vec3(.95,.46,.36),vec3(.26,.22,.50),smoothstep(.0,.8,up))*(.55+.7*smoothstep(.75,.45,cl))*rise+c*.25,k*.72);
        // stars, before the sun has drowned them
        vec2 g=p*17.; vec2 id=floor(g); float h=hash12(id); vec2 o=fract(g)-.5-(vec2(hash12(id+3.1),hash12(id+7.7))-.5)*.7; c+=vec3(.85,.90,1.)*exp(-dot(o,o)*260.)*step(.62,h)*(.6+1.5*h)*(.7+.3*sin(uTime*(1.+h*2.)+h*40.))*smoothstep(.10,.75,up)*(1.-k);
        // and a sea under it
        if(y<0.){ float z=1./(-y+.018); vec2 s=vec2(p.x*z,z); float wv=vnoise2(s*vec2(3.2,2.2)+vec2(0.,uTime*.7))*.6+vnoise2(s*vec2(7.,4.)-vec2(0.,uTime*1.1))*.4; float path=exp(-sq((p.x-.20)*4.2/(1.-y*2.)));
          c=mix(vec3(.10,.07,.20),vec3(.62,.32,.34),exp(y*7.)*rise); c+=vec3(1.,.72,.42)*path*pow(wv,4.)*2.6*rise; c+=vec3(.30,.34,.70)*pow(wv,6.)*.7; }
        float nv=abs(dot(normalize(vN),normalize(E-vW))), e=smoothstep(.02,.45,nv); c*=.55+.45*e;
        float a=smoothstep(.12,.75,uOpen*1.25-.30*vnoise(vO*7.)-.12*(1.-e))*smoothstep(.5,1.,uPres); a*=smoothstep(.10,.34,vO.y); // it thins away towards the shoulders
        gl_FragColor=vec4(c*a*1.12,a); }`
  }), 2))
  group.add(sky, you)
  return {
    A, B, group, turn: 0,
    glsl: /* glsl */`
      void scene(){
        float h=aA.w, e=smoothstep(h*.42,h*.42+.50,uOpen); e=e*e*(3.-2.*e);
        vec3 a=aA.xyz, b=aB.xyz, m=mix(a,b,.55)+vec3(a.z*.22,.45,-a.x*.22); vec3 x=mix(a,m,e), y=mix(m,b,e); P=mix(x,y,e);
        P.xz=rot2(uTime*.012*(1.-e))*P.xz; P+=wob(P*.8,uTime*.2)*.05;
        float tw=.45+.55*pow(.5+.5*sin(uTime*(.5+aSeed.z*1.4)+aSeed.x*70.),3.), big=pow(aSeed.w,9.);
        vec3 c=mix(vec3(.62,.74,1.),vec3(1.,.84,.70),aSeed.y);
        C=c*(.09+.42*tw*aSeed.x+3.2*big*tw)*(1.-e*.96)+mix(c,vec3(1.,.76,.52),.6)*e*(1.-e)*2.2;
        S=.0088+.010*big*(1.-e); K=.2;
      }`,
    update(t, dt, s) { U.uIn.value.set(0, UP - .12, .1, .5); U.uInC.value.set(1, .56, .36).multiplyScalar(.10 + .55 * s.o); }
  }
}
