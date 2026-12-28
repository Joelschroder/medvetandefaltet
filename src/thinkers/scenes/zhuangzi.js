import { pair, set, gauss, ball, breathe, wing, torso } from '../kit.js'

// Zhuangzi dreamt that he was a butterfly, and woke. Now he did not know: had he dreamt that he was a butterfly, or was a butterfly dreaming that it was he?
// The one who sleeps is large, and what is dreamt is small and floats above. Hold, and they change places.
const FY = -.36, DY = 1.18, BY = .02, SMALL = .155
export async function build({ N, fig }) {
  const [A, B] = pair(N), { pos } = fig
  for (let i = 0; i < N; i++) {
    if (!(i & 2047)) await breathe(); const k = Math.random(), j = Math.random() * N | 0, p = [pos[j * 3], pos[j * 3 + 1], pos[j * 3 + 2]]
    if (k < .90) {
      const big = k < .76 ? 0 : 1; set(A, i, ...p, big)
      if (Math.random() < .10) { const [x, y, , w] = torso(); set(B, i, x, y, 4 + w * .4, Math.random()) } else { const [x, y, w, part] = wing(), s = Math.random() < .12 ? (Math.random() < .5 ? -1 : 1) : p[0] < 0 ? -1 : 1; set(B, i, s * (x + .035), y, part + Math.min(.95, w * .8), Math.random()) }
    } else if (k < .96) { const t = Math.random(); set(A, i, t, gauss(), gauss(), 2); set(B, i, Math.random(), Math.random(), Math.random(), 0) } // the thread of the dream
    else { const d = ball(); set(A, i, d[0] * 2.6, -1.3 + 3.2 * Math.random(), d[2] * 1.8 - .4, 3); set(B, i, Math.random(), Math.random(), Math.random(), 0) }
  }
  return {
    A, B, turn: 0,
    glsl: /* glsl */`
      vec3 fly(vec2 w,float part,float size,float fast){ float beat=uTime*fast, f=.42+.40*sin(beat); vec3 b; if(part>3.5) b=vec3(w,.02); else { float g=f+.11*sin(beat-abs(w.x)*1.5)*abs(w.x); b=vec3(w.x*cos(g),w.y,abs(w.x)*sin(g)); } b.yz=rot2(.52+.07*sin(beat*.5))*b.yz; b.xy=rot2(.10*sin(uTime*.37))*b.xy; b.xz=rot2(.22*sin(uTime*.29))*b.xz; return b*size; }
      void scene(){ float k=aA.w; S=.0084; K=.27;
        if(k<1.5){ float o=uOpen, dream=k, part=floor(aB.z), w=fract(aB.z)/.8; if(part>3.5) w=(aB.z-4.)/.4;
          // the big one: a person who becomes a butterfly. The small one: a butterfly that becomes a person
          float e=dream<.5?o:1.-o, h=aB.w*.45+.25*smoothstep(-1.,1.,aA.y); float t=smoothstep(0.,1.,e*1.70-h); t=t*t*(3.-2.*t);
          float bob=.05*sin(uTime*.9), sz=dream<.5?1.:${SMALL.toFixed(3)}; vec3 at=dream<.5?vec3(0.,mix(${FY.toFixed(2)},${BY.toFixed(2)},o),0.):vec3(.10*sin(uTime*.43)*(1.-o),${DY.toFixed(2)}+bob*.7,0.); 
          vec3 body=aA.xyz*(dream<.5?1.04:1.35), but=fly(aB.xy*vec2(1.18,1.18),part,dream<.5?1.12:1.25,dream<.5?1.9:4.2); vec3 m=mix(body,but,t); float mid=t*(1.-t)*4.; vec3 swirl=wob(aA.xyz*1.7+aSeed.x*1.5,uTime*.35)*.85; m+=swirl*mid*.55; m.xz=rot2(mid*.9*(aSeed.x-.3))*m.xz; P=at+m*sz;
          float r=length(aB.xy); vec3 hue=mix(vec3(1.,.78,.48),mix(vec3(.98,.42,.80),vec3(.38,.56,1.),smoothstep(.55,1.1,r)),smoothstep(.10,.55,r)); float gl=part>3.5?.85*w:part>2.5?1.25:part>1.5?.85:part>.5?.66*w:.34*w; gl*=.72+.40*sin(r*10.-uTime*2.);
          vec3 n=normalize(aA.xyz+vec3(0.,.1,0.)); float shell=.13+.42*pow(aSeed.w,2.)+.22*max(dot(n,uKey),0.); vec3 skin=mix(vec3(.46,.50,1.),vec3(1.,.80,.72),.5+.5*sin(aA.y*3.+aSeed.x))*shell;
          C=mix(skin,hue*gl,t)+vec3(1.,.72,.95)*mid*.10; if(dream>.5){ C*=1.25; S=.0074; } }
        else if(k<2.5){ // the dream hangs together with the one who dreams
          float t=aA.x, y0=mix(${(FY + 1.02).toFixed(2)},${(BY + .42).toFixed(2)},uOpen), w=sin(t*3.1416); t=fract(t+uTime*.06*(uOpen>.5?-1.:1.)); P=vec3(.10*sin(t*7.+uTime*.5)*w+aA.y*.045*w,mix(y0,${(DY - .16).toFixed(2)},t),aA.z*.045*w+.05*cos(t*6.+uTime*.4)); C=mix(vec3(.62,.60,1.),vec3(1.,.72,.88),aB.x)*sin(t*3.1416)*(.05+.55*pow(aSeed.w,3.)); }
        else { float tw=pow(.5+.5*sin(uTime*(.4+aB.x)+aB.y*70.),6.); P=aA.xyz+wob(aA.xyz,uTime*.22)*.3; C=mix(vec3(.7,.72,1.),vec3(1.,.7,.9),aB.z)*(.02+.42*tw); } 
        if(P.y<-1.40) C*=0.; }`,
    update() {}
  }
}
