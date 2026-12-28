import * as THREE from 'three'
import { pair, set, gauss, breathe, makeYou, makeGlow, mesh, OVER, NOISE, Shader, V, TAU, SEA_Y } from '../kit.js'

// Ibn Arabi: the whole world was there, but like a mirror that had not been polished. The human being is what makes it clear.
// Hold, and rub it bright. Out of the dull metal comes everything, and in the middle of it a face, and it is yours.
const Y = .30, R = 1.42, Z = -.55
export async function build({ N, S, u, fig }) {
  const clear = V(0), un = { uTime: S.uTime, uPres: u.uPres, uClear: clear, uKey: S.uKey, uKeyCol: S.uKeyCol }, group = new THREE.Group()
  // how far the polishing has come, with the traces of the hand
  const RUB = /* glsl */`uniform float uClear; float rub(vec2 p,out float edge){ float r=length(p), a=atan(p.y,p.x), s=.5+.5*sin(a*2.+r*9.-uClear*9.), n=vnoise(vec3(p*3.2,1.))*.7+vnoise(vec3(r*26.,a*1.6,3.))*.3; float x=uClear*2.35-r*.92-.28*s*.5-n*.42; edge=exp(-sq(x*7.))*step(.004,uClear)*step(uClear,.995); return smoothstep(0.,.16,x); }`
  const plate = mesh(new THREE.CircleGeometry(R, 96), new Shader({
    uniforms: un, ...OVER, vertexShader: 'varying vec2 v; varying vec3 vW; void main(){ v=position.xy; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: NOISE + RUB + /* glsl */`varying vec2 v; varying vec3 vW; uniform float uTime,uPres; uniform vec3 uKey,uKeyCol;
      void main(){ float edge, k=rub(v,edge), r=length(v), a=atan(v.y,v.x); vec3 V=normalize(cameraPosition-vW);
        // old bronze: brushed round and round, stained by time
        vec2 q0=v/(r+1e-3); float br=.5+.5*(vnoise(vec3(r*46.,q0*1.4))*.6+vnoise(vec3(r*110.,q0*2.6+4.))*.4), st=fbm(vec3(v*2.3,2.)), pit=smoothstep(.52,.78,fbm(vec3(v*7.,3.))); vec3 metal=mix(vec3(.105,.080,.058),vec3(.060,.110,.098),smoothstep(.28,.82,st))*(.62+.52*br)*(1.-.3*pit);
        vec2 t=vec2(-v.y,v.x)/(r+1e-3); vec3 H=normalize(uKey+V); float an=dot(H.xy,t); metal+=uKeyCol*(exp(-an*an*22.)*.13*br+.02)*(1.-.6*st); metal*=1.-.35*smoothstep(${(R * .55).toFixed(2)},${R.toFixed(2)},r);
        // what it shows once it is clear: a sky with everything in it, and a light in the middle
        vec2 p=v; float up=v.y+.62; vec3 c=mix(vec3(.050,.055,.16),vec3(.010,.016,.060),smoothstep(-.2,1.9,up)); c+=vec3(1.,.58,.26)*exp(-max(up,0.)*2.6)*.42+vec3(1.,.80,.50)*exp(-dot(v-vec2(0.,.05),v-vec2(0.,.05))*1.7)*.38;
        float neb=fbm(vec3(v*1.8+vec2(uTime*.02,0.),uTime*.03+3.)); c+=mix(vec3(.30,.22,.62),vec3(.85,.42,.34),neb)*smoothstep(.44,.80,neb)*.42; vec2 g=p*19.,id=floor(g); float h=hash12(id); vec2 o=fract(g)-.5-(vec2(hash12(id+3.1),hash12(id+7.7))-.5)*.7; c+=vec3(.92,.94,1.)*exp(-dot(o,o)*240.)*step(.60,h)*(.5+1.7*h)*(.65+.35*sin(uTime*(1.+h*2.)+h*40.))*smoothstep(-.1,.5,up);
        // a star of twelve, drawn in light
        float s=1e3; for(int i=0;i<2;i++){ float n=12., b=6.2832/n, aa=mod(a+uTime*.02*(float(i)*2.-1.)+float(i)*b*.5,b)-b*.5; vec2 q=r*vec2(cos(aa),abs(sin(aa))); s=min(s,abs(q.x-.92-.18*float(i))); s=min(s,abs(dot(q,vec2(cos(.92),sin(.92)))-.70)); } c+=vec3(1.,.76,.42)*(exp(-s*170.)*.55+exp(-s*30.)*.07)*smoothstep(.35,.8,r);
        if(up<0.) c=mix(vec3(.05,.05,.10),c,.35)+vec3(1.,.70,.38)*pow(vnoise2(vec2(v.x*7./(.3-up),1./(.12-up)*3.+uTime*.4)),5.)*.7*exp(-v.x*v.x*3.);
        float fr=pow(1.-abs(V.z),2.); vec3 col=mix(metal,c+vec3(.6,.7,.8)*fr*.05,k)+vec3(1.,.80,.50)*edge*(.35+.9*br); float in1=smoothstep(.2,.95,uPres*1.2-.25*vnoise(vec3(v*5.,1.))); gl_FragColor=vec4(col*in1,in1); }`
  }), 1); plate.position.set(0, Y, Z)
  // the one in the mirror, face to face with you
  const twin = makeYou(fig.geo, S, u), T = twin.u, you = makeYou(fig.geo, S, u), U = you.u; twin.renderOrder = 2; twin.material.depthTest = false; twin.scale.setScalar(.74); twin.position.set(0, Y - .10, Z - .02); T.uRim.value.set('#ffd6a0'); T.uBody.value.set('#2a2030')
  T.uClear = clear; T.uAt = V(new THREE.Vector2(0, Y)); const m = twin.material; m.fragmentShader = m.fragmentShader.replace('void main(){', RUB + 'uniform vec2 uAt; void main(){ float ed; float kk=rub(vW.xy-uAt,ed); if(kk<.02||length(vW.xy-uAt)>' + (R - .03).toFixed(2) + ') discard;').replace('gl_FragColor=vec4(', 'gl_FragColor=kk*vec4(')
  you.scale.setScalar(.60); you.rotation.y = Math.PI; you.position.set(0, SEA_Y + .57, 1.15); U.uRim.value.set('#c8a878'); U.uBody.value.set('#0e1218')
  // the frame, cut with stars
  const ring = mesh(new THREE.TorusGeometry(R + .055, .085, 20, 160), new Shader({
    uniforms: { ...un, uOpen: u.uOpen }, ...OVER, depthWrite: true, vertexShader: 'varying vec3 vW,vN; varying vec2 vU; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: NOISE + /* glsl */`varying vec3 vW,vN; varying vec2 vU; uniform float uTime,uPres,uOpen; uniform vec3 uKey,uKeyCol; void main(){ vec3 V=normalize(cameraPosition-vW), N=normalize(vN); float x=fract(vU.x*48.)-.5, y=(abs(fract(vU.y+.5)-.5)*2.); float s=min(abs(abs(x)*1.25+y*1.1-.42),abs(max(abs(x)*1.7,y*1.5)-.44)); float cut=exp(-s*26.); float key=max(dot(N,uKey),0.); vec3 H=normalize(uKey+V); vec3 g=vec3(.52,.32,.14); vec3 c=g*(.10+.8*key*key+.2*max(N.y,0.))+uKeyCol*g*pow(max(dot(N,H),0.),26.)*1.7+g*pow(1.-max(dot(N,V),0.),3.)*.5; c*=1.-.45*cut; float run=pow(.5+.5*cos(vU.x*6.2832*2.-uTime*.7),6.); c+=vec3(1.,.72,.36)*cut*(.05+(.35+1.*run)*uOpen); gl_FragColor=vec4(c,1.)*smoothstep(.3,.9,uPres); }`
  }), 3); ring.position.copy(plate.position)
  const glow = makeGlow(u, S, { rays: .6 }); glow.position.set(0, Y - .02, Z + .06); glow.scale.setScalar(2.3); group.add(plate, twin, ring, you, glow)
  const [A, B] = pair(N)
  for (let i = 0; i < N; i++) { if (!(i & 4095)) await breathe(); const a = Math.random() * TAU; if (i % 3) { set(A, i, a, R * Math.sqrt(Math.random()) * .97, Math.random(), 0) } else if (i % 2) set(A, i, a, R + .055 + gauss() * .10, gauss() * .1, 1); else set(A, i, gauss() * 2.6, Math.random() * 3.6 - 1.35, gauss() * 1.6, 2); set(B, i, Math.random(), Math.random(), Math.random(), 0) }
  return {
    A, B, group, turn: 0, uniforms: { uClear: clear },
    glsl: RUB + /* glsl */`
      void scene(){ float k=aA.w; S=.0080; K=.24;
        if(k<.5){ // dust that lets go of the metal, and after it the light that comes out
          vec2 p=vec2(cos(aA.x),sin(aA.x))*aA.y; float edge, c=rub(p,edge), t=fract(aA.z+uTime*(.05+.05*aB.x)); P=vec3(p*(1.+.18*t*c),${(Z + .05).toFixed(2)}+t*(.25+2.0*aB.y)*c); P.y+=${Y.toFixed(2)}-.12*t*t; P+=wob(P*1.7,uTime*.3)*.10*t*c; C=vec3(1.,.74,.42)*(edge*.55*aB.z+c*sin(t*3.1416)*(.012+.85*pow(aSeed.w,7.))); }
        else if(k<1.5){ float a=aA.x+uTime*.04*(aB.x-.3); P=vec3(cos(a)*aA.y,sin(a)*aA.y+${Y.toFixed(2)},${Z.toFixed(2)}+aA.z); C=vec3(1.,.76,.44)*(.03+.5*pow(aSeed.w,5.))*(.3+uOpen)*(.5+.5*sin(uTime*(.6+aB.y)+aB.z*40.)); }
        else { float tw=pow(.5+.5*sin(uTime*(.4+aB.x)+aB.y*70.),6.); P=aA.xyz+wob(aA.xyz,uTime*.2)*.2; C=vec3(1.,.88,.68)*(.02+.35*tw); }
        if(P.y<-1.40) C*=0.; }`,
    update(t, dt, s) { const o = s.o, b = 1 + .05 * Math.sin(t * 1.1); clear.value = o; glow.u.uA.value = .16 * THREE.MathUtils.smoothstep(o, .35, 1) * b; T.uIn.value.set(0, Y - .02, Z, .20); T.uInC.value.set(1, .60, .30).multiplyScalar(1.7 * o * b); T.uOut.value.set(0, Y + .4, Z + 1.2); T.uOutC.value.set(1, .78, .54).multiplyScalar(1.1 * o); U.uOut.value.set(0, Y - .1, Z + .1); U.uOutC.value.set(1, .74, .46).multiplyScalar(.25 + 3.2 * o); U.uIn.value.set(0, SEA_Y + .68, 1.15, .16); U.uInC.value.set(1, .55, .28).multiplyScalar(.35 + .8 * o) }
  }
}
