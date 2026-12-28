import * as THREE from 'three'
import { SEA_Y, makeSea } from '../sea.js'
import { Shader } from '../glsl.js'
import { makeYou } from './you.js'
import { pair, set, breathe, TAU } from './kit.js'

// Bernardo Kastrup: there is one stream, and you are a whirlpool in it. Everything about you is water, and yet there you are.
// Hold, and the whirl comes to rest. Nothing has left; it is only no longer somebody.
// The objection: if it is one water, why is every whirl shut to the others? A glass closes over each.
//              x     z    size
const WHIRLS = [[0, 0, 1], [-2.7, -2.1, .72], [2.75, -2.7, .74], [-.7, -5.4, .7], [5.2, -5.8, .66], [-5.4, -5.6, .66]]

export async function build({ N, S, u, fig, world }) {
  const [A, B] = pair(N), { pos, nrm } = fig
  for (let i = 0; i < N; i++) {
    if (!(i & 1023)) await breathe()
    const k = Math.random()
    if (k < .72) { const w = k < .46 ? 0 : 1 + (Math.random() * 5 | 0), j = Math.random() * N | 0; set(A, i, pos[j * 3], pos[j * 3 + 1], pos[j * 3 + 2], w); set(B, i, nrm[j * 4] / 127, nrm[j * 4 + 1] / 127, nrm[j * 4 + 2] / 127, 1) }
    else { set(A, i, Math.random(), Math.random(), Math.random(), Math.random() < .4 ? 0 : 1 + (Math.random() * 5 | 0)); set(B, i, 0, 0, 0, 0) }
  }
  const un = { uV: { value: WHIRLS.map(([x, z, s]) => new THREE.Vector3(x, z, s)) }, uCalm: { value: 0 }, uPres: u.uPres, uOpen: u.uOpen }
  const OWN = `uniform vec3 uV[${WHIRLS.length}]; uniform float uCalm;`, HEAD = OWN + 'uniform float uPres,uOpen;'
  const water = makeSea(S, world.sea, {
    uniforms: un,
    head: HEAD + /* glsl */`
      float whirls(vec2 p,out vec2 g,out float arms){
        float h=0.; g=vec2(0.); arms=0.; float on=smoothstep(.1,1.,uPres)*(1.-uCalm);
        for(int i=0;i<${WHIRLS.length};i++){
          vec2 d=p-uV[i].xy; float s=uV[i].z, r=length(d)+1e-3, x=r/(s*.62), q=1./(1.+x*x); 
          h-=.40*s*q*on; g+=d/r*(.40*s*2.*x*q*q/(s*.62))*on;
          float a=atan(d.y,d.x), turn=a*3.+log(r/s+.04)*7.5+uTime*(1.5-.1*float(i)), fade=exp(-x*x*.16)*smoothstep(.05,.5,x);
          arms+=(pow(.5+.5*sin(turn),7.)+.45*pow(.5+.5*sin(turn*2.+1.3),10.))*fade*on;
          h+=.016*s*sin(turn)*fade*on; 
        }
        return h; }`,
    lift: 'vec2 wg; float wa; w.y+=whirls(w.xz,wg,wa);',
    wave: 'vec2 wg; float arms; float wh=whirls(p,wg,arms); g=(g*(1.-.55*uCalm))+wg; hr+=wh*.9; gr*=1.-.6*uCalm;',
    end: /* glsl */`
      // what you were is a glitter on the water now, and it reaches all the way out
      vec2 s1=p*2.2+vec2(vnoise2(p*1.1+uTime*.13),vnoise2(p*1.1+7.-uTime*.11))*2.; float w1=1.-abs(vnoise2(s1+uTime*.12)*2.-1.), w2=1.-abs(vnoise2(s1*1.37-uTime*.1+5.)*2.-1.);
      float web=pow(w1*w2,7.)*lod*2.2+pow(w1,26.)*.22*lod, far2=dot(p,p), reach=smoothstep(0.,1.,uCalm*1.5-sqrt(far2)*.05);
      col+=(uLine*arms*(.55+.5*F)+mix(vec3(1.,.70,.36),vec3(.62,.93,1.),smoothstep(1.,7.,sqrt(far2)))*reach*(web*1.3*smoothstep(1.,8.,dist)+.085*exp(-far2*.10)))*(1.-fog); gl_FragColor=vec4(col,1.);`
  })
  const group = new THREE.Group(), m = new THREE.Matrix4(), at = i => { const [x, z, s] = WHIRLS[i]; return [x, SEA_Y - .06 * s + .87 * s, z, s] }
  const folk = makeYou(fig.crowd, S, u, { solid: 0, instances: WHIRLS.length, local: 1 }), U = folk.u
  WHIRLS.forEach((_, i) => { const [x, y, z, s] = at(i); folk.setMatrixAt(i, m.makeScale(s * 1.12, s * 1.12, s * 1.12).setPosition(x, y - .05 * s, z)) })
  U.uRim.value.set('#8fe6ff'); U.uBody.value.set('#0c3c58'); U.uIn.value.set(0, .1, .05, .5)
  // the glass that closes over each
  const bell = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 48, 32), new Shader({
    uniforms: { uDoubt: u.uDoubt, uPres: u.uPres, uTime: S.uTime }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec3 vN,vW; void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; vN=normal; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 vN,vW; uniform float uDoubt,uPres,uTime; void main(){ if(vW.y<${(SEA_Y - .1).toFixed(2)}) discard; vec3 V=normalize(cameraPosition-vW), N=normalize(vN); float f=pow(1.-abs(dot(N,V)),3.); float sp=pow(max(dot(N,normalize(vec3(.5,.7,.5)+V)),0.),90.); float ring=exp(-abs(vW.y-(${SEA_Y.toFixed(2)}))*26.);
      vec3 c=vec3(.55,.80,1.)*(f*.85+.018+ring*.7)+vec3(1.,.95,.85)*sp*1.2; float a=uDoubt*uPres; gl_FragColor=vec4(c*a,(.10+.5*f)*a); }`
  }), WHIRLS.length)
  WHIRLS.forEach((_, i) => { const [x, y, z, s] = at(i); bell.setMatrixAt(i, m.makeScale(s * 1.06, s * 1.22, s * 1.06).setPosition(x, y - .12 * s, z)) }); bell.frustumCulled = false; bell.renderOrder = 7
  group.add(folk, bell)
  return {
    A, B, group, water, turn: 0, uniforms: un,
    glsl: OWN + /* glsl */`
      void scene(){
        vec3 w=uV[int(aA.w+.5)]; float s=w.z; vec3 base=vec3(w.x,${SEA_Y.toFixed(2)},w.y);
        if(aB.w>.5){
          vec3 q=aA.xyz, n=aB.xyz; float up=(q.y+.97)/1.94; // it lets go from the ground and up, and turns as it goes
          float e=smoothstep(up*.45+aSeed.w*.12,up*.45+.42+aSeed.w*.12,uCalm); 
          float r=length(q.xz), a=atan(q.z,q.x), far=(.3+6.5*sqrt(aSeed.x))*(.6+.4*s);
          float R=mix(r,far,e*e), sink=smoothstep(0.,.75,e); a+=e*(5.+4.*aSeed.y)/(.6+R*.5)+.05*sin(uTime*.8+q.y*4.)*(1.-e);
          vec3 st=vec3(cos(a)*R,mix((q.y+.87)*1.,.02+.05*aSeed.z*sin(uTime+aSeed.x*30.),sink),sin(a)*R);
          P=base+st*vec3(mix(s,1.,e),mix(s,1.,sink),mix(s,1.,e)); P.y-=.06*s*(1.-sink);
          P+=n*(.010+.016*sin(q.y*22.-uTime*3.+a*3.))*(1.-e);
          vec3 V=normalize(cameraPosition-P); float nv=abs(dot(n,V)), edge=pow(1.-nv,2.);
          float run=pow(.5+.5*sin(q.y*16.+a*2.+uTime*2.4),4.); // the water it is made of keeps running
          vec3 h=q-vec3(0.,.1,.08); float heart=exp(-dot(h,h)*7.);
          float tw=pow(.5+.5*sin(uTime*(.6+aSeed.z*1.6)+aSeed.w*60.),6.);
          C=mix(vec3(.22,.62,.95),vec3(.75,.96,1.),run)*(.07+.42*edge+.34*run)*(1.-e)+vec3(1.,.72,.40)*heart*.75*(1.-e);
          C+=mix(vec3(1.,.70,.36),vec3(.7,.95,1.),aSeed.y)*(.06+1.5*tw)*e*smoothstep(8.,1.,R)*(1.-.85*uMirror);
          S=.0095+.003*e; K=.25;
        } else { // drawn in along the arms
          float t=fract(aA.x+uTime*(.035+.03*aA.y)), r=s*(.12+3.0*pow(1.-t,1.4)), arm=floor(aA.z*3.)/3.*TAU;
          float a=arm-log(r/s+.04)*2.5-uTime*.5+(aA.y-.5)*.9; r*=mix(1.,1.6,uCalm);
          float x=r/(s*.62); P=base+vec3(cos(a)*r,.03-.40*s/(1.+x*x)*(1.-uCalm),sin(a)*r);
          float tw=pow(.5+.5*sin(uTime*(.6+aSeed.z*1.6)+aSeed.w*60.),4.);
          C=mix(vec3(.25,.62,.95),vec3(.9,1.,1.),t)*(.12+.9*tw)*smoothstep(0.,.2,t)*mix(1.,.5,uCalm); S=.0095; K=.2;
        }
      }`,
    update(t, dt, s) {
      const o = s.o * (1 - s.doubt); un.uCalm.value = o
      U.uShow.value = 1 - 1.35 * o; U.uInC.value.set(1, .62, .32).multiplyScalar(.75 * (1 - o))
    }
  }
}
