import * as THREE from 'three'
import { pair, set, gauss, ball, breathe, rng, wing, torso, makeYou, mesh, OVER, NOISE, Shader, V, SEA_Y, TAU, blades } from '../kit.js'

// Jakob von Uexküll: blow, in fancy, a soap bubble around every creature in the meadow. Step into one, and the whole meadow is changed.
// The bee has only flowers, the tick only warmth, the bat only echoes. Hold, and see each of them from inside.
//            x      y     z    size  kind: 0 you, 1 butterfly, 2 bee, 3 tick, 4 snail, 5 bat
const B0 = [[.02, -.52, -.25, .98, 0], [-1.22, .42, .10, .47, 1], [1.20, -.62, .72, .44, 2], [-1.05, -.92, 1.05, .38, 3], [.35, -1.02, 1.55, .30, 4], [1.12, .72, -.35, .46, 5]]
export async function build({ N, S, u, fig }) {
  const [A, B] = pair(N), R = rng(3), K = B0.length, group = new THREE.Group(), G = blades(1500, () => { const a = Math.random() * TAU, r = 2.9 * Math.sqrt(Math.random()); return [Math.cos(a) * r, Math.sin(a) * r * .85, 1.15] })
  const FL = Array.from({ length: 74 }, () => { const a = R() * TAU, r = .35 + 2.3 * Math.sqrt(R()); return [Math.cos(a) * r, .16 + .34 * R(), Math.sin(a) * r * .85, 5 + (R() * 4 | 0), .035 + .035 * R(), R()] })
  // the same small meadow stands in every bubble, blade for blade
  const mini = blades(150, () => { const a = R() * TAU, r = .74 * Math.sqrt(R()); return [Math.cos(a) * r, Math.sin(a) * r, 1.5] }), buds = Array.from({ length: 22 }, () => { const a = R() * TAU, r = .70 * Math.sqrt(R()); return [Math.cos(a) * r, .28 + .42 * R(), Math.sin(a) * r, 5 + (R() * 4 | 0), .075 + .05 * R(), R()] })
  // the little creatures, drawn in points around their own middle
  const beast = k => {
    const q = Math.random(), a = Math.random() * TAU, d = ball()
    if (k === 1) { if (Math.random() < .16) { const [x, y, z, w] = torso(); return [x * .30, y * .30, z * .30, 5, w] } const [x, y, w, p] = wing(), s = Math.random() < .5 ? -1 : 1; return [s * (x + .03) * .27, y * .27, 0, 1, w * (p === 0 ? .8 : 1)] }
    if (k === 2) { if (q < .40) return [d[0] * .050, d[1] * .050 - .01, d[2] * .085 - .085, 5, Math.sin(d[2] * 9) > 0 ? 1 : .12]; if (q < .58) return [d[0] * .046, d[1] * .046, d[2] * .046 + .03, 5, .8]; if (q < .68) return [d[0] * .030, d[1] * .030, d[2] * .026 + .095, 5, .6]; const s = Math.random() < .5 ? -1 : 1, t = Math.random(), e = Math.random() < .5 ? 1 : 0; return [s * (.03 + .16 * t), .04, .01 - .07 * t * t + Math.sin(t * Math.PI) * .045 * (e ? 1 : -1) * (Math.random() < .7 ? 1 : Math.random()), 2, .7] }
    if (k === 3) { if (q < .62) return [d[0] * .070, d[1] * .032 + .02, d[2] * .092, 5, .3 + .7 * Math.abs(d[1])]; if (q < .70) return [d[0] * .02, .02, .105 + d[2] * .02, 5, 1]; const j = Math.random() * 8 | 0, s = j & 1 ? 1 : -1, t = Math.random(), z = .055 - .035 * (j >> 1); return [s * (.05 + .13 * t), .02 + .075 * Math.sin(t * Math.PI * .8) - .035 * t, z + (z - .01) * t * 1.1, 3, .8] }
    if (k === 4) { if (q < .62) { const t = Math.pow(Math.random(), .7) * 2.6, r = .10 * Math.pow(t / 2.6, 1.5), w = r * .42; return [Math.sin(a) * w * .8, .10 + Math.cos(t * TAU) * r + Math.cos(a) * w * .5, -.01 + Math.sin(t * TAU) * r, 5, .35 + .65 * Math.abs(Math.cos(a))] } if (q < .88) { const t = Math.random(); return [d[0] * .030 * (1 - .3 * t), .012 + Math.abs(d[1]) * .026 + (t > .75 ? (t - .75) * .22 : 0), -.13 + .29 * t, 5, .55] } const s = Math.random() < .5 ? -1 : 1, t = Math.random(); return [s * (.010 + .022 * t), .075 + .075 * t, .155 + .035 * t, 5, t > .88 ? 1.4 : .6] }
    if (q < .20) return [d[0] * .035, d[1] * .055, d[2] * .035, 5, .8]; if (q < .26) { const s = Math.random() < .5 ? -1 : 1, t = Math.random(); return [s * (.018 + .010 * t), .05 + .045 * t, 0, 5, 1] } const s = Math.random() < .5 ? -1 : 1, x = Math.random(), top = .07 * Math.sin(x * 2.6) + .02, bot = -.07 + .055 * Math.abs(Math.sin(x * Math.PI * 2.5)) - .02 * x, e = Math.random(), y = e < .35 ? top : e < .65 ? bot : bot + (top - bot) * Math.random(); return [s * (.03 + .27 * x), y, 0, 1, e < .65 ? 1 : .3]
  }
  for (let i = 0; i < N; i++) {
    if (!(i & 2047)) await breathe(); const k = Math.random()
    if (k < .40) { // in the bubbles
      const j = Math.random() < .3 ? 0 : 1 + (Math.random() * 5 | 0), q = Math.random(), t = Math.random()
      if (q < .55) { const b = mini[Math.random() * mini.length | 0]; set(A, i, b[0], t, b[1], 5 + j * .1 + .02); set(B, i, b[2], b[3], b[4], 0) }
      else { const f = buds[Math.random() * buds.length | 0]; if (q < .64) { set(A, i, f[0], t * f[1], f[2], 7 + j * .1 + .02); set(B, i, 0, 0, f[5], t) } else { const a = Math.random() * TAU, m = Math.sqrt(Math.random()), c = Math.random() < .2, r = c ? .3 * m : (.45 + .55 * Math.abs(Math.cos(a * f[3] / 2))) * (Math.random() < .5 ? 1 : m); set(A, i, f[0], f[1], f[2], 6 + j * .1 + .02); set(B, i, Math.cos(a) * r * f[4], Math.sin(a) * r * f[4], f[5], c ? 1 : 0) } }
    } else if (k < .60) { const b = G[Math.random() * G.length | 0], t = Math.random(); set(A, i, b[0], t, b[1], 0); set(B, i, b[2] * 1.25, b[3], b[4], 0) }
    else if (k < .70) { const f = FL[Math.random() * FL.length | 0], a = Math.random() * TAU, t = Math.sqrt(Math.random()), c = Math.random() < .2; const r = c ? .3 * t : (.45 + .55 * Math.abs(Math.cos(a * f[3] / 2))) * (Math.random() < .5 ? 1 : t); set(A, i, f[0], f[1], f[2], 1); set(B, i, Math.cos(a) * r * f[4], Math.sin(a) * r * f[4], f[5], c ? 1 : 0) }
    else if (k < .73) { const f = FL[Math.random() * FL.length | 0]; set(A, i, f[0], Math.random() * f[1], f[2], 2); set(B, i, 0, 0, f[5], 0) }
    else if (k < .94) { const j = 1 + (Math.random() * 5 | 0), [x, y, z, w, b] = beast(j); set(A, i, x, y, z, 3 + j * .1 + .02); set(B, i, w, b, Math.random(), j) }
    else { set(A, i, gauss() * 2, SEA_Y + .1 + Math.random() * 3, gauss() * 1.3, 4); set(B, i, Math.random(), Math.random(), Math.random(), 0) }
  }
  const bub = V(B0.map(b => new THREE.Vector4(...b.slice(0, 4))))
  const film = mesh(new THREE.SphereGeometry(1, 56, 40), new Shader({
    uniforms: { uTime: S.uTime, uPres: u.uPres, uOpen: u.uOpen, uKey: S.uKey }, ...OVER,
    vertexShader: NOISE + /* glsl */`uniform float uTime,uPres; varying vec3 vW,vN,vO; void main(){ vec3 c=instanceMatrix[3].xyz; float s=length(instanceMatrix[0].xyz), k=c.x*3.; vec3 n=position; float w=sin(n.y*3.+uTime*1.1+k)*.012+sin(n.x*4.-uTime*.9+k)*.010; vec3 p=c+n*s*(1.+w)*smoothstep(.2,1.,uPres)+vec3(0.,.02*sin(uTime*.6+k),0.); vO=n; vW=p; vN=n; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: NOISE + /* glsl */`varying vec3 vW,vN,vO; uniform float uTime,uPres,uOpen; uniform vec3 uKey; void main(){ if(vW.y<${(SEA_Y + .01).toFixed(2)}) discard; vec3 V=normalize(cameraPosition-vW), N=normalize(vN); float nv=max(dot(N,V),0.), fr=pow(1.-nv,2.8);
      float th=.6+.55*vnoise(vec3(vO.x*2.,vO.y*3.5-uTime*.12,vO.z*2.)+vnoise(vO*3.+uTime*.1)*1.2)+.5*vO.y; vec3 film=.5+.5*cos(6.2832*(th*1.6/(.35+nv*.65)+vec3(0.,.33,.66))); vec3 R=reflect(-V,N); float win=smoothstep(.93,.985,dot(R,normalize(vec3(-.5,.75,.55))))+.5*smoothstep(.96,.99,dot(R,normalize(vec3(.6,-.5,.6))));
      vec3 c=film*(fr*.62+.012)+vec3(1.)*(win*.45+pow(1.-nv,9.)*.4); gl_FragColor=vec4(c*smoothstep(.3,1.,uPres),fr*.12); }`
  }), 6), inst = new THREE.InstancedMesh(film.geometry, film.material, K), m4 = new THREE.Matrix4(); inst.frustumCulled = false; inst.renderOrder = 6; B0.forEach(([x, y, z, s], i) => inst.setMatrixAt(i, m4.makeScale(s, s, s).setPosition(x, y, z)))
  const you = makeYou(fig.geo, S, u), U = you.u; you.scale.setScalar(.66); you.position.set(.02, SEA_Y + .62, -.25); U.uRim.value.set('#ffdcb0'); group.add(you, inst)
  return {
    A, B, group, turn: 0, uniforms: { uBub: bub },
    glsl: /* glsl */`
      uniform vec4 uBub[${K}];
      int inside(vec3 p){ for(int i=1;i<${K};i++){ vec3 d=p-uBub[i].xyz; if(dot(d,d)<uBub[i].w*uBub[i].w) return i; } vec3 d=p-uBub[0].xyz; return dot(d,d)<uBub[0].w*uBub[0].w?0:-1; }
      // how the meadow looks to each of them. a: how much of a blade, f: how much of a flower
      vec3 world(int k,vec3 p,float t,float f,float h){
        if(k==0) return mix(vec3(.20,.62,.28),vec3(1.,.70,.52),f)*(.25+.75*t);
        if(k==1) return mix(vec3(.10,.16,.42),mix(vec3(1.,.30,.78),vec3(.40,.60,1.),h),f)*(.25+1.0*f);
        if(k==2) return mix(vec3(.04,.05,.16),vec3(.62,.30,1.)+vec3(.5,.5,0.)*step(.6,h),f)*(.18+1.6*f); // only flowers, and in colours we do not have
        if(k==3){ float w=exp(-fract(length(p-uBub[3].xyz)*3.-uTime*.5)*3.); return vec3(1.,.16,.05)*(.05+.75*w)*(1.-.7*f); } // warmth, and nothing else
        if(k==4) return vec3(.34,.80,.72)*(.07+.55*pow(vnoise(p*13.+vec3(0.,uTime*.06,0.)),2.));
        float r=length(p-uBub[5].xyz), e=exp(-sq(fract(r*3.2-uTime*.9)-.5)*60.); return vec3(.62,.86,1.)*(.03+.95*e); } // echoes
      void scene(){ float k=aA.w; S=.0082; K=.25; vec3 grey=vec3(.34,.42,.44); float y0=${SEA_Y.toFixed(2)}, up=smoothstep(.1,1.,uPres), o=smoothstep(.05,.85,uOpen);
        if(k>4.9){ // one meadow, six worlds
          float q=floor(k), t=aA.y, f=q>5.5&&q<6.5?1.:0., h=aB.z; int j=int((k-q)*10.+.05); vec4 c=uBub[j]; float w=c.w; vec3 p=vec3(aA.x,-.50,aA.z);
          if(q<5.5){ float l=aB.x*t; p.y+=l; p.xz+=(vec2(cos(aB.y),sin(aB.y))*.5+vec2(sin(uTime*.8+aA.x*4.),cos(uTime*.6+aA.z*4.))*.12)*l*t; } else { p.y+=t; p.xz+=vec2(sin(uTime*.7+aA.x*4.),cos(uTime*.6+aA.z*4.))*.05*t; }
          P=c.xyz+p*w+vec3(0.,.02*sin(uTime*.6+c.x*3.),0.); if(f>.5){ vec3 V=normalize(cameraPosition-P), X=normalize(cross(vec3(0.,1.,0.),V)), Y=cross(V,X); P+=(X*aB.x+(Y*.8+V*.3)*aB.y)*w; } if(q>6.5) t=aB.w; 
          vec3 plain=mix(grey,vec3(.75,.68,.64),f)*(f>.5?.34:.05+.28*t*t); C=mix(plain,world(j,P,t,f,h)*(f>.5?1.25:.85*(.35+t)),mix(.10,1.,o)); if(f>.5&&aB.w>.5) C=mix(C*1.5,vec3(1.,.82,.45)*.7,.35*step(float(j),2.5)); S=.0086; if(uMirror>.5&&P.y<y0) C*=0.; return; }
        if(k<2.5){ float t=aA.y, f=0., h=aB.z; 
          if(k<.5){ float l=aB.x*t; P=vec3(aA.x,y0+l*(1.-.25*t)*up,aA.z); P.xz+=(vec2(cos(aB.y),sin(aB.y))*.4+vec2(sin(uTime*.8+aA.x*1.6),cos(uTime*.6+aA.z*1.7))*.09)*l*t; }
          else { vec2 sw=vec2(sin(uTime*.7+aA.x*2.),cos(uTime*.6+aA.z*2.))*.05*t*2.; P=vec3(aA.x+sw.x,y0+t*up,aA.z+sw.y); if(k<1.5){ f=1.; vec3 V=normalize(cameraPosition-P), X=normalize(cross(vec3(0.,1.,0.),V)), Y=cross(V,X); P+=X*aB.x+(Y*.8+V*.3)*aB.y; } else { f=0.; t=.6; } }
          int b=inside(P); float shade=f>.5?.55:(.12+.60*t*t); vec3 plain=mix(grey,mix(grey,vec3(.9,.7,.6),.25),f)*shade*(k<.5?.45+h*.5:.8)*.95; vec3 own=b<0?plain:world(b,P,t,f,h)*(f>.5?.85:.65); C=mix(plain*(b<0?1.-.45*o:1.),own,b<0?0.:mix(.14,1.,o)); if(f>.5&&aB.w>.5) C=mix(C*1.4,vec3(1.,.8,.4)*.6*(b<0?.3:1.),.4); }
        else if(k<3.9){ int j=int(aB.w+.5); vec4 c=uBub[j]; vec3 q=aA.xyz*1.25; float b=aB.y; float fl=float(j)*2.; 
          if(j==1){ float f=.55+.5*sin(uTime*3.+aA.x*sign(aA.x)*3.); if(aB.x<4.) q=vec3(q.x*cos(f),q.y,abs(q.x)*sin(f)); q.yz=rot2(.35)*q.yz; q.xz=rot2(.25*sin(uTime*.4))*q.xz; q=q*1.05+vec3(0.,.10,.05); }
          else if(j==2){ if(aB.x<4.) q.y+=abs(q.x)*.7*sin(uTime*42.+aB.z*2.); q.xz=rot2(.9+.4*sin(uTime*.5))*q.xz; q.y+=.02*sin(uTime*2.3); }
          else if(j==3){ q.xz=rot2(-.7)*q.xz; q.y-=.05; } else if(j==4){ q.xz=rot2(-1.25)*q.xz; q.y-=.10; } else { if(aB.x<4.){ float f=.7*sin(uTime*6.); q=vec3(q.x*cos(f*.5),q.y+abs(q.x)*sin(f)*.8,abs(q.x)*.3); } q*=.92; q.y+=.10; q.xz=rot2(-.4)*q.xz; }
          P=c.xyz+q*(c.w/.42)+vec3(0.,.02*sin(uTime*.6+c.x*3.),0.); vec3 hue=j==1?mix(vec3(1.,.50,.75),vec3(.5,.65,1.),smoothstep(0.,.3,length(aA.xy))):j==2?vec3(1.,.74,.26):j==3?vec3(1.,.40,.24):j==4?vec3(.62,.95,.82):vec3(.68,.84,1.); C=hue*b*(.22+.38*aB.z)*(.6+.55*o)*1.1; S=.0080; }
        else { float tw=pow(.5+.5*sin(uTime*(.4+aB.x)+aB.y*70.),6.); P=aA.xyz+wob(aA.xyz,uTime*.2)*.25; C=vec3(1.,.90,.72)*(.02+.35*tw); }
        if(uMirror>.5&&P.y<y0) C*=0.; }`,
    update(t, dt, s) { U.uIn.value.set(.02, SEA_Y + .78, -.2, .22); U.uInC.value.set(1, .58, .32).multiplyScalar(.45 + .5 * s.o) }
  }
}
