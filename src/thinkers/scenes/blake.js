import * as THREE from 'three'
import { pair, set, gauss, breathe, makeYou, makeGlow, mesh, OVER, NOISE, Shader, TAU, SEA_Y } from '../kit.js'

// William Blake: man has closed himself up, till he sees all things through narrow chinks of his cavern.
// If the doors of perception were cleansed, everything would appear as it is, infinite. Hold, and the rock lets go.
const SUN = [0, .62, -7]
export async function build({ N, S, u, fig }) {
  const rock = mesh(new THREE.PlaneGeometry(26, 14), new Shader({
    uniforms: { uTime: S.uTime, uPres: u.uPres, uOpen: u.uOpen }, ...OVER, depthWrite: true, vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: NOISE + /* glsl */`varying vec3 vW; uniform float uTime,uPres,uOpen;
      float ridge(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*(1.-abs(vnoise(p)*2.-1.)); p=p*2.1+vec3(3.7,1.3,5.1); a*=.5; } return s; }
      float high(vec2 p){ vec2 w=p+.35*vec2(vnoise2(p*1.3),vnoise2(p*1.3+9.)); return ridge(vec3(w*vec2(1.25,.80),2.))*.75+ridge(vec3(w*vec2(3.6,2.3),7.))*.22; }
      // the chinks: a few tall, crooked slits
      float slit(vec2 p,vec2 c,float l,float s){ p-=c; p.x+=.16*sin(p.y*2.1+s)+.05*sin(p.y*7.3+s*3.)+.02*sin(p.y*19.+s); float t=clamp(1.-sq(p.y/l),0.,1.); return abs(p.x)-.030*t*(.55+.9*vnoise2(vec2(p.y*5.,s)))+.35*max(abs(p.y)-l,0.)+.02*(1.-t); }
      void main(){ vec2 p=vW.xy; float d=min(slit(p,vec2(-.10,.62),1.05,1.),min(slit(p,vec2(-.98,.30),.80,4.),min(slit(p,vec2(.84,.48),.92,7.),min(slit(p,vec2(1.62,.10),.6,2.),slit(p,vec2(-1.70,.55),.55,9.)))));
        float n=fbm(vec3(p*1.5,1.))*.7+vnoise(vec3(p*7.,3.))*.18+vnoise(vec3(p*21.,3.))*.07; float o=pow(uOpen,1.15)*6.2; float m=d+(n-.42)*.95*smoothstep(0.,.35,uOpen)-o; // the rock ends where this is below nothing
        float in1=smoothstep(.2,.9,uPres); if(m<0.) discard;
        float e=.02, h=high(p), hx=high(p+vec2(e,0.))-h, hy=high(p+vec2(0.,e))-h; vec3 N=normalize(vec3(-hx,-hy,e*1.15));
        // light leaks in and slides along the stone
        vec2 g=vec2(dFdx(m),dFdy(m)); float leak=exp(-m*5.5)*.55+exp(-m*1.6)*.10; float rim=exp(-m*42.);
        float gl=max(dot(N,normalize(vec3(-p.x*.5,.35-p.y*.4,.55))),0.); vec3 c=vec3(.030,.027,.038)*(.35+gl)*(.6+h); c+=vec3(1.,.56,.26)*leak*(.18+.95*gl*h)*(1.+uOpen)+vec3(1.,.82,.52)*rim*(1.1+1.8*uOpen); c*=.4+.6*smoothstep(-1.5,-.3,p.y);
        gl_FragColor=vec4(c*in1,in1); }`
  }), 1); rock.position.set(0, 1.2, -1.25)
  const you = makeYou(fig.geo, S, u), U = you.u, sun = makeGlow(u, S, { rays: 1.1 }), core = makeGlow(u, S), group = new THREE.Group(); you.rotation.y = Math.PI; you.scale.setScalar(.98); you.position.y = SEA_Y + .93; U.uBody.value.set('#0c0c14'); U.uRim.value.set('#6a5a68') // turned towards the light
  sun.position.set(...SUN); sun.scale.setScalar(9); sun.u.uC.value.set('#ffc888'); sun.renderOrder = 0; sun.material.depthTest = true; core.position.set(...SUN); core.scale.setScalar(3); core.renderOrder = 0; core.material.depthTest = true; core.u.uC.value.set('#fff0d8'); group.add(rock, you, sun, core)
  // ring within ring within ring, all the way in: every point is a small winged light
  const [A, B] = pair(N)
  for (let i = 0; i < N; i++) {
    if (!(i & 4095)) await breathe(); const k = Math.random()
    if (k < .86) { const j = Math.floor(44 * Math.pow(Math.random(), .62)), a = Math.random() * TAU, n = 26 + j * 5, c = (Math.floor(a / TAU * n) + .5) / n * TAU, t = Math.random() * 2 - 1; set(A, i, c, j, t, 0); set(B, i, Math.random(), Math.random(), (Math.sin(j * 7.7) * .5 + .5), Math.random()) }
    else { set(A, i, gauss() * 2.2, SEA_Y + .1 + Math.random() * 3.2, .3 + gauss() * .8, 1); set(B, i, Math.random(), Math.random(), Math.random(), 0) }
  }
  return {
    A, B, group, turn: 0,
    glsl: /* glsl */`
      void scene(){ K=.25;
        if(aA.w>.5){ float tw=pow(aSeed.w,6.); P=aA.xyz+wob(aA.xyz*.8,uTime*.2)*.25; C=vec3(1.,.72,.42)*(.015+.5*tw*(.3+uOpen)); S=.0076; return; }
        float j=aA.y, f=j/43., a=aA.x+uTime*(.05-.03*f)*(mod(j,2.)*2.-1.)+j*.37; float r=.42+pow(f,1.35)*7.2, z=${SUN[2].toFixed(1)}+f*f*5.6; r+=.05*sin(a*6.+uTime*.8+j)*(.3+f); vec2 d=vec2(cos(a),sin(a)), n=vec2(-d.y,d.x); float t=aA.z, fl=.55+.45*sin(uTime*2.4+aA.x*30.+j*2.), s=.055+.13*f; // two wings and a head
        vec2 w=n*t*s*(1.+.2*fl)+d*(abs(t)*(1.-abs(t))*1.5*fl-t*t*.35+.10*exp(-t*t*90.))*s; P=vec3(d*r+w,z+.2*sin(a*3.+j)); P.y+=${SUN[1].toFixed(2)}; 
        float b=(.62+.38*sin(a*5.-uTime*.9+j*.7)); C=mix(vec3(1.,.84,.58),mix(vec3(1.,.50,.40),vec3(.42,.56,1.),smoothstep(.25,.9,f)),smoothstep(.0,.45,f))*(1.05-.45*f)*b*(.45+1.1*aB.w*aB.w)*(1.1-.5*abs(t)); C*=.35+1.05*smoothstep(0.,.8,uOpen); S=.0165+.004*(1.-f); if(P.y<${(SEA_Y + .03).toFixed(2)}||P.z>-1.32&&uOpen<.5) C*=0.; }`,
    update(t, dt, s) { const b = 1 + .04 * Math.sin(t * .9); sun.u.uA.value = (.55 + .75 * s.o) * b; core.u.uA.value = (.5 + .5 * s.o) * b; U.uOut.value.set(0, .7, -2.2); U.uOutC.value.set(1, .68, .40).multiplyScalar(.7 + 2.6 * s.o); U.uIn.value.set(0, 0, 0, .2); U.uInC.value.set(1, .5, .25).multiplyScalar(.12 + .3 * s.o) }
  }
}
