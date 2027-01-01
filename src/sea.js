import * as THREE from 'three'
import { NOISE, SKY, SEA, Shader } from './glsl.js'

export const SEA_Y = -1.42

export function makeSky(shared) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(80, 48, 24), new Shader({
    side: THREE.BackSide, depthWrite: false, uniforms: { ...shared.sky, uTime: shared.uTime, uStars: shared.uStars },
    vertexShader: /* glsl */`varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); }`,
    fragmentShader: NOISE + SKY + /* glsl */`varying vec3 vD; uniform float uStars;
      void main(){
        vec3 d=normalize(vD); vec3 c=skyBase(d);
        float n=fbm(d*3.1+vec3(0.,uTime*.012,uTime*.008)); float n2=fbm(d*6.3-vec3(uTime*.01,0.,0.)+n*1.6);
        float neb=smoothstep(.42,.86,n*.62+n2*.5);
        c+=(uSkyMid*1.7+uHorizon*.05*uGlow)*neb*(.35+.65*exp(-max(d.y,0.)*1.7));
        if(uStars>.001){
          vec3 q=d*95.; vec3 i=floor(q); float h=hash13(i); vec3 f=fract(q)-.5;
          float s=step(.972,h)*exp(-dot(f,f)*46.)*(.6+.4*sin(uTime*(.6+h*2.)+h*90.));
          c+=vec3(.8,.88,1.)*s*uStars*smoothstep(-.02,.3,d.y)*1.6;
        }
        gl_FragColor=vec4(c,1.);
      }`
  }))
  m.frustumCulled = false; m.renderOrder = -10
  return m
}

// like: another sea to share uniforms with. more: { uniforms, head, lift, wave, mirror, end } adds to the shaders of a sea that has something of its own in it.
export function makeSea(shared, like, more = {}) {
  // polar grid, dense near the centre
  const R = 130, S = 160, pos = [], idx = []
  for (let r = 0; r <= R; r++) {
    const rad = r === 0 ? 0 : .12 * (Math.pow(1.058, r) - 1) + r * .02
    for (let s = 0; s < S; s++) { const a = (s + (r & 1) * .5) / S * Math.PI * 2; pos.push(Math.cos(a) * rad, 0, Math.sin(a) * rad) }
  }
  for (let r = 0; r < R; r++) for (let s = 0; s < S; s++) {
    const a = r * S + s, b = r * S + (s + 1) % S, c = a + S, d = b + S
    idx.push(a, b, c, b, d, c)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx)
  const u = like ? { ...like.material.uniforms, ...more.uniforms } : {
    ...shared.sky, uTime: shared.uTime, uSwell: shared.uSwell, uRip: shared.uRip,
    uRefl: { value: null }, uReflM: { value: new THREE.Matrix4() },
    uDeep: { value: new THREE.Color() }, uLine: { value: new THREE.Color() }, uLines: { value: 1 },
    uObj: { value: new THREE.Vector4(0, 0, 0, 1) }, uObjCol: { value: new THREE.Color() }, uFog: { value: .045 },
    uSlit: { value: 0 }, uObserve: { value: 0 }, uCam: { value: new THREE.Vector2() }
  }
  const m = new THREE.Mesh(g, new Shader({
    uniforms: u, transparent: !!more.clear, depthWrite: !more.clear,
    vertexShader: NOISE + SEA + /* glsl */`uniform float uTime; ${more.head ?? ''} uniform vec2 uCam; uniform mat4 uReflM; varying vec3 vW; varying vec4 vR;
      void main(){ vec4 w=modelMatrix*vec4(position,1.); w.xz+=uCam; vec2 g,g2; vR=uReflM*w; float l=length(w.xz-cameraPosition.xz);
        w.y+=(swell(w.xz,uTime,g))*exp(-l*.02); ${more.lift ?? ''} vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: NOISE + SKY + SEA + /* glsl */`
      uniform sampler2D uRefl; uniform vec3 uDeep,uLine,uObjCol; uniform vec4 uObj; uniform float uLines,uFog,uSlit,uObserve;
      varying vec3 vW; varying vec4 vR;
      ${more.head ?? ''}
      float isoline(float h,float k,float w){ float x=h*k; float f=fwidth(x)+1e-5; float d=abs(fract(x-.5)-.5)/f; return (1.-smoothstep(w*.5,w*.5+1.1,d))*smoothstep(1.1,.28,f); }
      // two-slit interference on the surface. slits at z=0, source at z=-3
      vec3 slitWave(vec2 p){
        float k=21.,w=uTime*5.; const float s=.7; float amp,h;
        if(p.y<0.){ float r=length(p-vec2(0.,-3.2)); h=cos(k*r-w); amp=.75/(1.+r*.25); float I=1.; amp*=1.-.65*uObserve; return vec3(h*amp,amp*amp*.45,0.); }
        float a=length(p-vec2(s,0.))+.12, b=length(p+vec2(s,0.))+.12;
        float A=1./sqrt(1.+a*2.2), B=1./sqrt(1.+b*2.2);
        float d1=exp(-sq(abs(p.x-s*(1.+p.y*.13))/(.13+p.y*.035))), d2=exp(-sq(abs(p.x+s*(1.+p.y*.13))/(.13+p.y*.035)));
        vec2 z=A*vec2(cos(k*a-w),sin(k*a-w))+B*vec2(cos(k*b-w),sin(k*b-w));
        float wave=z.x, inten=dot(z,z)*.5;
        return vec3(mix(wave,0.,uObserve),mix(inten,(d1+d2)*.42,uObserve),uObserve*(d1+d2));
      }
      void main(){
        vec2 p=vW.xz; vec3 V=cameraPosition-vW; float dist=length(V); V/=dist;
        vec2 g,gr; float h=swell(p,uTime,g); float hr=ripples(p,uTime,gr);
        ${more.wave ?? ''}
        // fine surface texture
        float lod=1./(1.+dist*.16);
        vec2 e=vec2(.03,0.); vec2 q=p*1.7+vec2(uTime*.10,uTime*.07);
        float n0=vnoise2(q), nx=vnoise2(q+e.xy), ny=vnoise2(q+e.yx);
        vec2 q2=p*4.3-vec2(uTime*.16,-uTime*.12); float m0=vnoise2(q2), mx=vnoise2(q2+e.xy), my=vnoise2(q2+e.yx);
        vec2 fine=vec2(nx-n0,ny-n0)/.03*.05+vec2(mx-m0,my-m0)/.03*.018;
        vec3 sl=vec3(0.);
        if(uSlit>.001){ sl=slitWave(p)*uSlit; g*=1.-.8*uSlit; }
        vec3 N=normalize(vec3(-(g+gr*.55+fine*lod*(1.-.7*uSlit)),1.).xzy);
        float nv=max(dot(N,V),0.02); float F=.025+.975*pow(1.-nv,5.);
        vec3 R=reflect(-V,N); R.y=abs(R.y);
        vec3 col=uDeep*(.55+.9*pow(max(N.x*.4+N.z*.6+.5,0.),2.));
        col=mix(col,skyBase(R),F);
        // mirrored matter
        vec2 ruv=vR.xy/vR.w+N.xz*vec2(.16,.22)*(.35+.65*lod);
        vec4 rf=vec4(0.); vec2 st=vec2(.0,.0045);
        rf=(texture2D(uRefl,ruv)*2.+texture2D(uRefl,ruv+st)+texture2D(uRefl,ruv-st)+texture2D(uRefl,ruv+st*2.2)+texture2D(uRefl,ruv-st*2.2))/6.;
        float rF=mix(.34,1.,F)${more.mirror ? '*' + more.mirror : ''}; col=col*(1.-rf.a*rF)+rf.rgb*rF;
        // light sinking into the field below the object
        vec2 od=p-uObj.xy; float ol=dot(od,od); float under=exp(-ol*.55)+.35*exp(-ol*.09);
        vec2 cp=p*3.1+g*2.+vec2(vnoise2(p*2.+uTime*.15),vnoise2(p*2.+7.-uTime*.13))*1.5;
        float c1=1.-abs(vnoise2(cp+uTime*.11)*2.-1.), c2=1.-abs(vnoise2(cp*1.31-uTime*.09+5.)*2.-1.);
        float cau=pow(c1*c2,5.)*2.6*lod*1.5;
        col+=uObjCol*uObj.w*under*(.15+cau);
        // the field itself: fine level lines, brighter where it is stirred
        float H=h+hr*.22+(n0-.5)*.055+(m0-.5)*.012;
        float patchy=smoothstep(.3,.8,vnoise2(p*.21+vec2(uTime*.03,-uTime*.02))*.65+vnoise2(p*.55-uTime*.02)*.4);
        float l1=isoline(H,34.,.7), l2=isoline(H,8.5,1.15);
        float stir=min(length(gr)*.55,1.6);
        float crest=smoothstep(-.35,1.,h/max(uSwell,.02));
        float L=(l1*.30+l2*.62)*(.05+.9*patchy*crest+stir*1.5+under*.35)*uLines*(1.-uSlit);
        float fog=1.-exp(-dist*uFog-pow(dist*uFog*.6,2.));
        col+=uLine*L*(1.-fog)*(.55+.45*smoothstep(0.,3.,dist));
        col+=uLine*stir*.05;
        if(uSlit>.001){
          float zf=exp(-max(p.y-3.4,0.)*2.5)*exp(-max(-p.y-3.,0.)*.8)*exp(-pow(abs(p.x)/(1.6+.55*max(p.y,0.)+(p.y<0.?1.2:0.)),4.));
          float ln=pow(.5+.5*sl.x/max(uSlit,.01),5.);
          vec3 wc=uLine*(ln*sl.y*3.4+sl.y*.35);
          col+=mix(wc,uObjCol*sl.y*1.5,uObserve*step(0.,p.y))*zf;
        }
        vec3 hz=skyBase(normalize(vec3(-V.x,.002+V.y*1.15,-V.z)));
        col=mix(col,hz,fog);
        gl_FragColor=vec4(col,1.);
        ${more.end ?? ''}
      }`
  }))
  m.position.y = SEA_Y; m.frustumCulled = false
  return m
}

// Planar mirror: renders matter (not sky/sea) from below the surface.
export class Mirror {
  constructor() { this.cam = new THREE.PerspectiveCamera(); this.rt = null; this.t = new THREE.Vector3(); this.y = SEA_Y } // y: where the surface is
  setSize(w, h) {
    this.rt?.dispose()
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: true })
  }
  update(cam, uM) {
    const c = this.cam, f = this.t
    cam.getWorldDirection(f)
    c.position.copy(cam.position); c.position.y = 2 * this.y - c.position.y
    c.up.set(0, 1, 0).applyQuaternion(cam.quaternion); c.up.y *= -1
    f.add(cam.position); f.y = 2 * this.y - f.y
    c.lookAt(f); c.updateMatrixWorld()
    c.projectionMatrix.copy(cam.projectionMatrix); c.projectionMatrix.elements[8] *= -1
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
    uM.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse)
  }
}
