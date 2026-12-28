import { pair, set, gauss, breathe } from './kit.js'

// It is there when everything belongs together. A hundred and twenty points in four dimensions, dark as long as each keeps to itself.
// Hold, and they reach for each other until seven hundred and twenty threads close: the 600-cell, the most tightly knit body there is of its kind.
// The objection is a plain grid. By the same reckoning it would be more awake than you.
export async function build({ N }) {
  const [A, B] = pair(N), F = (1 + Math.sqrt(5)) / 2, V = []
  for (let i = 0; i < 4; i++) for (const s of [1, -1]) { const v = [0, 0, 0, 0]; v[i] = s; V.push(v) }
  for (let m = 0; m < 16; m++) V.push([0, 1, 2, 3].map(i => m >> i & 1 ? .5 : -.5))
  const even = [[0, 1, 2, 3], [0, 2, 3, 1], [0, 3, 1, 2], [1, 0, 3, 2], [1, 2, 0, 3], [1, 3, 2, 0], [2, 0, 1, 3], [2, 1, 3, 0], [2, 3, 0, 1], [3, 0, 2, 1], [3, 1, 0, 2], [3, 2, 1, 0]]
  for (const p of even) for (let m = 0; m < 8; m++) { const b = [F / 2 * (m & 1 ? 1 : -1), .5 * (m & 2 ? 1 : -1), .5 / F * (m & 4 ? 1 : -1), 0], v = []; p.forEach((q, i) => v[q] = b[i]); V.push(v) }
  const E = []; V.forEach((a, i) => V.forEach((b, j) => { if (j !== i && Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] - F / 2) < 1e-6) E.push([a, b]) }))
  for (let i = 0; i < N; i++) { if (!(i & 1023)) await breathe(); const [a, b] = E[i % E.length]; set(A, i, ...a); set(B, i, ...b) }
  return {
    A, B, spin: .05,
    glsl: /* glsl */`
      vec4 loose(vec4 v,float k){ // before they belong together, every point wanders by itself
        float h=dot(v,vec4(3.1,7.7,1.9,5.3)); return v+vec4(sin(uTime*.5+h*9.),cos(uTime*.43+h*5.),sin(uTime*.37+h*13.),cos(uTime*.3+h*7.))*.26*k; }
      void scene(){
        float o=uOpen, h=hash11(dot(aA+aB,vec4(1.3,2.7,.9,4.1))*17.), node=step(aSeed.x,.07);
        float reach=mix(.13,.5,smoothstep(h*.35,.65+h*.35,o)), t=aSeed.y*reach*(1.-node); // a thread grows from both its ends, and meets in the middle
        vec4 a=loose(aA,1.-o), b=loose(aB,1.-o), q=mix(a,b,t);
        float w=uTime*.13; q.xw=rot2(w)*q.xw; q.yz=rot2(w*.62)*q.yz; q.zw=rot2(.6+w*.31)*q.zw;
        float s=1.62/(1.72-q.w*.86); P=uRot*(q.xyz*s*1.04);
        float met=smoothstep(.47,.5,reach);
        vec3 fz=(vec3(aSeed.z,aSeed.w,fract(aSeed.x*91.))-.5); P+=fz*(.007+.030*node);
        float near=.5+.5*q.w, pulse=exp(-sq(fract(t+h*3.-uTime*.22)-.5)*220.)+exp(-sq(fract(1.-t+h*5.-uTime*.17)-.5)*220.);
        vec3 cool=mix(vec3(.16,.16,.62),vec3(.42,.40,1.),near), warm=mix(vec3(.62,.36,1.),vec3(1.,.70,.40),smoothstep(.15,.8,near));
        float all=met*smoothstep(.55,1.,o)*(.85+.15*sin(uTime*1.2-length(P)*4.));
        C=cool*(.20+.35*(1.-t/reach)+node*.8)*(.35+.65*near);
        C=mix(C,warm*(.16+.75*near*near+1.7*pulse*near+node*2.6*near),all);
        S=.0078+.004*node; K=.2;
        // the grid: nothing but rows and columns, and very bright
        if(uDoubt>.001){
          float g=smoothstep(h*.5,h*.5+.5,uDoubt), n=22., line=floor(aSeed.z*(n+1.))/n*2.-1., along=aSeed.w*2.-1.;
          float dotted=step(aSeed.x,.30); along=mix(along,floor(along*n*.5+.5)/n*2.,dotted);
          vec3 r=aSeed.y<.5?vec3(line,along,0.):vec3(along,line,0.); r.xy+=fz.xy*mix(.003,.026,dotted); r*=1.02; r.xz=rot2(.42)*r.xz; r.yz=rot2(.16)*r.yz;
          float blink=step(.5,hash12(floor(r.xy*11.+.5)+floor(uTime*3.)));
          P=mix(P,r+vec3(0.,.02,0.),g); C=mix(C,vec3(.72,.84,1.)*mix(.20,.30+1.5*blink,dotted),g);
        }
      }`
  }
}
