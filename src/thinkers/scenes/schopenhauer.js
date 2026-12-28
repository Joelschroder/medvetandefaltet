import * as THREE from 'three'
import { pair, body, set, gauss, breathe, mesh, LIGHT, NOISE, Shader, SEA_Y } from '../kit.js'

// Arthur Schopenhauer: the single things are like the drops in a waterfall, always changing, never at rest. What we see when we only look is like the rainbow, standing quite still in them.
// Hold, and the sun comes out. The bow stands still, and so does someone else in there, though no drop stays.
const BOW = [0, -.78, 1.60, .29], Z = -1.5, FY = SEA_Y + .97
const HUES = /* glsl */`vec3 bow(vec2 p,out float a){ float x=(length(p-vec2(${BOW[0].toFixed(2)},${BOW[1].toFixed(2)}))-${BOW[2].toFixed(2)})/${BOW[3].toFixed(2)}+.5; a=smoothstep(-.02,.14,x)*smoothstep(1.02,.86,x); x=clamp(x,0.,1.); vec3 c=vec3(exp(-sq((x-.95)*3.0))+.42*exp(-sq((x-.02)*7.)),exp(-sq((x-.56)*3.9)),exp(-sq((x-.20)*4.2))); return c*vec3(1.,.86,1.15); }`
export async function build({ N, S, u, fig }) {
  const [A, B] = pair(N), group = new THREE.Group(), un = { uTime: S.uTime, uPres: u.uPres, uOpen: u.uOpen }
  const VS = 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }'
  // the fall itself: sheets of water, each with its own speed
  const fall = mesh(new THREE.PlaneGeometry(15, 7.4), new Shader({
    uniforms: un, ...LIGHT, vertexShader: VS, fragmentShader: NOISE + HUES + /* glsl */`varying vec3 vW; uniform float uTime,uPres,uOpen;
      void main(){ vec2 p=vW.xy; float h=5.2-p.y, v=0., tm=uTime; // it falls faster further down
        float s=sqrt(max(h,0.))*2.3; vec2 q=vec2(p.x+.10*sin(p.y*.7+p.x),s); float a=vnoise(vec3(q.x*5.5,q.y*1.3-tm*1.5,1.)), b=vnoise(vec3(q.x*17.,q.y*1.7-tm*2.1,4.)), c=vnoise(vec3(q.x*46.,q.y*2.1-tm*2.6,8.)); v=a*.45+b*.35+c*.25; float str=pow(v,3.2)*2.5;
        float col=.45+.55*vnoise(vec3(p.x*1.1,2.,uTime*.05)); float edge=exp(-pow(abs(p.x)/3.9,4.)), foam=exp(-(p.y-(${SEA_Y.toFixed(2)}))*1.7);
        vec3 k=mix(vec3(.16,.34,.60),vec3(.72,.86,1.),str)*str*col*(.34+.22*uOpen)*edge; k+=vec3(.55,.72,.92)*foam*(.10+.20*fbm(vec3(p.x*2.,p.y*3.-uTime*.4,uTime*.2)))*edge;
        float al; vec3 r=bow(p,al); k+=r*al*uOpen*(.16+.55*str+.10*c); k+=vec3(1.,.9,.72)*uOpen*.06*exp(-dot(p-vec2(0.,.2),p-vec2(0.,.2))*.35);
        gl_FragColor=vec4(k*smoothstep(.1,.9,uPres),0.); }` }), 1); fall.position.set(0, SEA_Y + 3.7, Z)
  // mist in front of it, where the bow is seen best
  const mist = mesh(new THREE.PlaneGeometry(9, 5), new Shader({
    uniforms: un, ...LIGHT, vertexShader: VS, fragmentShader: NOISE + HUES + /* glsl */`varying vec3 vW; uniform float uTime,uPres,uOpen;
      void main(){ vec2 p=vW.xy; float n=fbm(vec3(p*vec2(1.2,1.6)-vec2(0.,uTime*.10),uTime*.09)), low=exp(-max(p.y+1.0,0.)*1.5); float al; vec3 r=bow(p,al); vec3 k=vec3(.42,.56,.76)*n*low*.34*exp(-p.x*p.x*.10); float ends=smoothstep(${SEA_Y.toFixed(2)},-.95,p.y);
        k+=r*al*uOpen*ends*(.34+.42*n); gl_FragColor=vec4(k*smoothstep(.2,1.,uPres),0.); }` }), 2); mist.position.set(0, SEA_Y + 2.5, -.75); group.add(fall, mist)
  for (let i = 0; i < N; i++) {
    if (!(i & 4095)) await breathe(); const k = Math.random()
    if (k < .46) body(A, B, i, fig, 0, Math.random())
    else if (k < .84) { set(A, i, gauss() * 1.9, Math.random(), Z + .1 + 1.3 * Math.random(), 2); set(B, i, Math.random(), Math.random(), Math.random(), 2) }
    else { const a = Math.random(), r = Math.random(); set(A, i, gauss() * 1.7, Math.random(), Z + .3 + gauss() * .35, 3); set(B, i, a, r, Math.random(), 3) }
  }
  return {
    A, B, group, turn: 0,
    glsl: HUES + /* glsl */`
      void scene(){ float k=aB.w, al; S=.0084; K=.3;
        if(k<1.5){ // someone, seen only in the drops that happen to pass
          vec3 q=aA.xyz*.98+vec3(0.,${FY.toFixed(2)},.15); float f=fract(aA.w+uTime*(.42+.25*aSeed.x)), dy=(.5-f)*.62; P=q+vec3(0.,dy,0.); float here=exp(-sq(dy*13.)), nv=abs(dot(aB.xyz,normalize(cameraPosition-q)));
          vec3 c=mix(vec3(.55,.78,1.),vec3(1.,.86,.62),uOpen*clamp(1.2-length(q-vec3(0.,${(FY + .1).toFixed(2)},.2))*1.1,0.,1.)); C=1.7*c*here*(.16+.75*pow(1.-nv,1.5)+.35*max(dot(aB.xyz,uKey),0.))*(.55+1.05*uOpen)+vec3(.5,.7,1.)*.035; if(P.y<${(SEA_Y + .01).toFixed(2)}) C*=0.; S=.0090; }
        else if(k<2.5){ float v=.20+.16*aB.x, t=fract(aA.y+uTime*v), h=4.9*t*(.35+.65*t); P=vec3(aA.x+.05*sin(aB.y*40.+t*5.),3.45-h,aA.z+.3*t*aB.z); vec3 r=bow(P.xy,al); float w=pow(aSeed.w,3.); C=vec3(.50,.70,.95)*(.05+.42*w)*exp(-P.x*P.x*.05); C=C*(1.-.4*al*uOpen)+r*al*uOpen*(.30+1.7*w); S=.0082; if(P.y<${SEA_Y.toFixed(2)}) C*=0.; }
        else { float t=fract(aA.y+uTime*(.16+.12*aB.x)), y=t*(1.-t)*4.*(.25+.75*aB.y*aB.y); P=vec3(aA.x+(aB.z-.5)*t*1.1,${(SEA_Y + .02).toFixed(2)}+y*.8,aA.z+t*.6); vec3 r=bow(P.xy,al); C=vec3(.62,.78,1.)*(.05+.35*aSeed.w*aSeed.w)*(1.-t)+r*al*uOpen*.5; S=.0095; } }`,
    update() {}
  }
}
