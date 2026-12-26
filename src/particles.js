import * as THREE from 'three'
import { NOISE, SEA, Shader } from './glsl.js'
import { HALF } from './awareness.js'
import { SEA_Y } from './sea.js'

// One single set of particles plays every part: sea spray, field lines, probability cloud and matter.
export class Particles {
  constructor(N, shared) {
    this.N = N
    const g = this.geo = new THREE.BufferGeometry()
    const seed = new Uint16Array(N * 4)
    for (let i = 0; i < seed.length; i++) seed[i] = Math.random() * 65535
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4, true))
    this.blank = { pos: new Float32Array(N * 3), nrm: new Int8Array(N * 4), col: new Uint8Array(N * 4) }
    for (let i = 0; i < N * 4; i++) this.blank.col[i] = 255
    this.setForm(this.blank)
    this.u = {
      uTime: shared.uTime, uAware: shared.uAware, uRoot: shared.uRoot, uKey: shared.uKey, uKeyCol: shared.uKeyCol, uSwell: shared.uSwell, uRip: shared.uRip,
      uPresence: { value: 0 }, uShare: { value: .6 }, uStay: { value: .12 }, uSea: { value: 1 }, uSolid: { value: 1 }, uGhost: { value: .22 },
      uFieldA: { value: new THREE.Color() }, uFieldB: { value: new THREE.Color() }, uAccent: { value: new THREE.Color() },
      uFieldAmp: { value: 1 }, uScale: { value: 1 }, uDual: { value: 0 }, uTwinkle: { value: 0 }, uFieldScale: { value: 1 }, uMax: { value: 64 },
      uGaze: { value: new THREE.Vector4(0, 0, 0, 0) }, uPulse: { value: 0 }, uFormAmp: { value: 1 }, uPin: { value: 1 }, uMirror: { value: 0 },
      uTunnel: { value: 0 }, uTravel: { value: 0 }, uNear: { value: 0 }
    }
    const m = new Shader({
      uniforms: this.u, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      vertexShader: NOISE + SEA + /* glsl */`
        precision highp sampler3D;
        attribute vec4 aSeed; attribute vec3 aNrm; attribute vec4 aCol; attribute vec3 aPos2;
        uniform sampler3D uAware; uniform mat4 uRoot; uniform vec3 uKey,uKeyCol,uFieldA,uFieldB,uAccent; uniform vec4 uGaze;
        uniform float uTime,uPresence,uShare,uStay,uSea,uSolid,uGhost,uFieldAmp,uScale,uDual,uTwinkle,uFieldScale,uMax,uPulse,uFormAmp,uPin,uMirror,uTunnel,uTravel,uNear;
        varying vec4 vC; varying float vHard;
        const float TAU=6.2831853, LEN=110.;
        vec3 wob(vec3 p,float t){ return vec3(
          sin(p.y*1.9+t*.7+sin(p.z*1.3-t*.4)*1.6), sin(p.z*1.7-t*.6+sin(p.x*1.5+t*.3)*1.6), sin(p.x*2.1+t*.5+sin(p.y*1.2+t*.5)*1.6)); }
        void main(){
          float id=float(gl_VertexID), th=floor(id/LEN), k=fract(id/LEN);
          vec3 h=hash31(th+3.7); float h4=hash11(th*1.37+.5);
          // ---- the field: nested toroidal flow lines
          float r=mix(.16,1.16,pow(h.z,.75)); float sp=.16+.10*h4;
          float ang=h.y*TAU+k*(.9+1.3*h4)+uTime*sp+aSeed.x*.012;
          float phi=h.x*TAU+uTime*.05+ang*.30+.22*sin(ang*2.+h.x*9.+uTime*.2);
          float rho=(r*1.03+.015)+r*cos(ang);
          float br=1.+.05*sin(uTime*.8-r*3.);
          vec3 f=vec3(rho*cos(phi)*.80,r*1.16*sin(ang),rho*sin(phi)*.80)*br;
          f+=wob(f*1.2,uTime*.55)*.055*(.4+r);
          f*=uFieldScale;
          float core=exp(-rho*rho*7.);
          float taper=smoothstep(0.,.35,k)*smoothstep(1.,.8,k);
          vec3 fc=mix(uFieldA,uFieldB,clamp(.5+.5*sin(ang+.6)+(h4-.5)*.5,0.,1.));
          fc=mix(fc,uAccent,core*.65);
          float fb=(.30+2.6*pow(h4,5.)+core*.9)*taper;
          // ---- the form this matter could take
          vec3 form=position;
          float aw=texture(uAware,form/(2.*${HALF.toFixed(2)})+.5).r;
          if(uDual>.5){ float d=smoothstep(aSeed.y*.5,aSeed.y*.5+.5,aw); form=mix(position,aPos2,d*d*(3.-2.*d)); }
          float w=smoothstep(aSeed.x*.5,aSeed.x*.5+.42,aw)*step(aSeed.z,1.-uStay);
          w=w*w*(3.-2.*w);
          float isGhost=step(aSeed.z,uShare);
          float pres=isGhost*smoothstep(aSeed.w*.6,aSeed.w*.6+.4,uPresence); pres=pres*pres*(3.-2.*pres);
          float amp=uGhost*(.35+.9*aSeed.y);
          vec3 gh=form+wob(form*1.5+aSeed.w*.9,uTime*1.1)*amp*.75+aNrm*sin(dot(form,vec3(5.,7.,4.))-uTime*2.4)*amp*.45;
          vec3 p=mix(f,gh,pres);
          vec3 curl=wob(p*2.2+4.,uTime*.8)*.28;
          p=mix(p,form,w)+curl*(w*(1.-w)*1.6+pres*(1.-pres)*1.8);
          vec4 wp=uRoot*vec4(p,1.);
          // ---- resting on the sea
          float sea=smoothstep(aSeed.w*.55,aSeed.w*.55+.45,uSea); sea=sea*sea*(3.-2.*sea);
          if(sea>.0){
            float sr=.05+pow(aSeed.x,1.25)*17., sa=fract(aSeed.y*977.)*TAU+uTime*.012; vec2 sxz=vec2(cos(sa),sin(sa))*sr; vec2 gg,g2;
            float sy=swell(sxz,uTime,gg)+ripples(sxz,uTime,g2)*.35+${SEA_Y.toFixed(2)};
            float lift=pow(aSeed.z,14.)*1.6; 
            sy+=.012+lift*(.6+.4*sin(uTime*.3+aSeed.x*40.))+step(.9945,aSeed.y)*(.12+.5*aSeed.z);
            wp.xyz=mix(wp.xyz,vec3(sxz.x,sy,sxz.y),sea);
            float tw=pow(.5+.5*sin(uTime*(.5+aSeed.z*1.5)+aSeed.w*60.),10.);
            fc=mix(fc,mix(uFieldA,uFieldB,aSeed.y)+uAccent*length(g2)*.6,sea); fb=mix(fb,(.12+2.2*tw+length(g2)*2.2)*(lift>.02?.5:1.),sea);
          }
          vec4 mv=viewMatrix*wp;
          // ---- the passage: the same threads, wrapped around the one who looks
          float tn=smoothstep(aSeed.w*.5,aSeed.w*.5+.5,uTunnel); tn=tn*tn*(3.-2.*tn);
          if(tn>0.){
            float bok0=step(.9945,aSeed.y);
            float tl=mix(2.,11.,h4), tz=mod(h.z*46.+k*tl-uTravel*(.75+.5*h.y),46.);
            float ta=h.x*TAU+tz*.09+uTime*.035+.35*sin(tz*.17+h.y*6.+uTime*.1)+(aSeed.x-.5)*.010;
            float ring=pow(.5+.5*cos(tz*1.05+h4*.9+uTravel*.95),5.);
            float tr=(1.+.42*h.y*h.y*h.y)*(1.+.09*sin(ta*3.+tz*.33-uTime*.3)+.04*sin(ta*7.-tz*.21)-.05*ring);
            tr+=(pow(aSeed.y,12.)-.07)*.4-bok0*.45*aSeed.z;
            float arc=sin(clamp(tz/46.,0.,1.)*3.14159);
            vec3 tp=vec3(cos(ta)*tr,sin(ta)*tr,-tz-.25); tp.xy+=vec2(sin(tz*.12+uTime*.22),cos(tz*.10+uTime*.17))*arc*(1.-.6*uNear);
            mv.xyz=mix(mv.xyz,tp,tn);
            float far=smoothstep(6.,44.,tz);
            fc=mix(fc,mix(mix(uFieldA,uFieldB,.15+.6*h4*h4),uFieldB*1.15,clamp(far*.8+uNear*.45,0.,1.)),tn);
            fb=mix(fb,smoothstep(0.,.3,k)*smoothstep(1.,.75,k)*(.26+1.9*pow(h.y,5.)+.5*pow(aSeed.z,6.)+1.5*ring)*(1.+1.2*far+1.1*uNear)*(1.-.8*bok0)*smoothstep(46.,40.,tz)*(1.-.75*pow(far,3.)),tn);
          }
          gl_Position=projectionMatrix*mv;
          float dist=-mv.z;
          // ---- light
          vec3 N=normalize(mat3(uRoot)*aNrm+1e-5), V=normalize(cameraPosition-wp.xyz);
          float solidish=dot(aNrm,aNrm)>.05?1.:0.;
          float dif=max(dot(N,uKey),0.), rim=pow(1.-abs(dot(N,V)),3.);
          vec3 alb=aCol.rgb*aCol.rgb;
          if(uDual>.5){ vec3 nc=mix(vec3(1.,.42,.16)*1.5,mix(vec3(.30,.42,1.),vec3(.55,.80,1.),aSeed.y),smoothstep(0.,.30,aCol.a)); alb=mix(alb,nc,w); }
          vec3 lit=alb*mix(1.25,.18+1.5*dif,solidish)*uKeyCol+solidish*uFieldB*rim*.5;
          float path=fract(aCol.a-uTime*.16+aSeed.w*.05);
          lit*=1.+uPulse*(5.*exp(-path*path*300.));
          float flick=pow(hash11(floor(uTime*3.+aSeed.x*17.)+aSeed.w*977.),40.);
          lit*=1.+uTwinkle*flick*26.;
          vec3 gc=mix(mix(uFieldA,uFieldB,aSeed.y),alb*1.4+.05,.45)*(.32+.5*aSeed.x);
          float gz=uGaze.w*exp(-dot(wp.xyz-uGaze.xyz,wp.xyz-uGaze.xyz)*5.);
          vec3 c=mix(fc*fb*uFieldAmp,gc*uFormAmp,pres*(1.-sea)); c+=uAccent*gz*.35*(1.-w);
          c=mix(c,lit*uFormAmp,w);
          // freshly condensing matter glows
          c+=uAccent*w*(1.-w)*2.4;
          float gone=uSolid*smoothstep(.72,1.,w)*step(.035,aSeed.y);
          float size=mix(mix(.0105,.0095,pres),.0088*uPin,w)*(.6+.8*aSeed.z);
          float bok=step(.9945,aSeed.y)*(1.-w); 
          size=mix(size,.07+.06*aSeed.x,bok); c*=1.-.93*bok;
          size*=1.-.45*tn*(1.-bok);
          float px=size*uScale/max(dist,.05);
          float a=1.; if(px<1.6){ a=px/1.6; a*=a; px=1.6; }
          a*=smoothstep(.15,1.1,dist)*(1.-gone)*(1.-.8*sea*uMirror);
          if(a<.004){ gl_Position=vec4(2.,2.,2.,1.); }
          gl_PointSize=min(px,uMax);
          vHard=mix(bok*.75,.85,w); vC=vec4(c*a,a*w*.85*(1.-uTwinkle));
        }`,
      fragmentShader: /* glsl */`varying vec4 vC; varying float vHard;
        void main(){ vec2 c=gl_PointCoord-.5; float r=length(c)*2.; if(r>1.) discard;
          float a=mix(exp(-r*r*4.2)-.015,smoothstep(1.,.72,r),vHard); gl_FragColor=vec4(vC.rgb*a,vC.a*a); }`
    })
    this.mesh = new THREE.Points(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5
  }
  setForm(p) {
    const g = this.geo
    const at = (k, n, norm) => {
      const o = p.gpu ??= {}
      const a = o[k] ??= new THREE.BufferAttribute(p[k], n, norm)
      return a
    }
    g.setAttribute('position', at('pos', 3)); g.setAttribute('aNrm', at('nrm', 4, true)); g.setAttribute('aCol', at('col', 4, true))
    g.setAttribute('aPos2', p.pos2 ? at('pos2', 3) : at('pos', 3))
  }
  draw(n) { this.geo.setDrawRange(0, n) }
}
