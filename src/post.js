import * as THREE from 'three'
import { NOISE } from './glsl.js'

// HDR pipeline: scene -> progressive bloom -> focus blur, grading, grain.
const VS = /* glsl */`out vec2 vUv; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1., gl_VertexID==2?3.:-1.); vUv=p*.5+.5; gl_Position=vec4(p,0.,1.); }`
const mat = (fs, uniforms) => new THREE.RawShaderMaterial({
  glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms,
  vertexShader: 'precision highp float;\n' + VS,
  fragmentShader: 'precision highp float; in vec2 vUv; out vec4 o;\n' + fs
})
const LEVELS = 6

export class Post {
  constructor(renderer, samples) {
    this.r = renderer
    this.samples = samples
    this.cam = new THREE.Camera()
    this.scene = new THREE.Scene()
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3))
    this.quad = new THREE.Mesh(g); this.quad.frustumCulled = false
    this.scene.add(this.quad)

    this.down = mat(/* glsl */`uniform sampler2D t; uniform vec2 px; uniform float first;
      vec3 S(float x,float y){ vec3 c=texture(t,vUv+vec2(x,y)*px).rgb; return c.r+c.g+c.b<1e5?clamp(c,vec3(0.),vec3(40.)):vec3(0.); }
      float K(vec3 c){ return 1./(1.+max(c.r,max(c.g,c.b))*first); }
      void main(){
        vec3 a=S(-2.,2.),b=S(0.,2.),c=S(2.,2.),d=S(-2.,0.),e=S(0.,0.),f=S(2.,0.),g=S(-2.,-2.),h=S(0.,-2.),i=S(2.,-2.);
        vec3 j=S(-1.,1.),k=S(1.,1.),l=S(-1.,-1.),m=S(1.,-1.);
        vec3 q0=(j+k+l+m)*.25,q1=(a+b+d+e)*.25,q2=(b+c+e+f)*.25,q3=(d+e+g+h)*.25,q4=(e+f+h+i)*.25;
        float w0=.5*K(q0),w1=.125*K(q1),w2=.125*K(q2),w3=.125*K(q3),w4=.125*K(q4);
        o=vec4((q0*w0+q1*w1+q2*w2+q3*w3+q4*w4)/(w0+w1+w2+w3+w4),1.);
      }`, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } })
    this.up = mat(/* glsl */`uniform sampler2D t,base; uniform vec2 px; uniform float mixv;
      void main(){
        vec3 s=texture(t,vUv).rgb*4.;
        s+=(texture(t,vUv+px*vec2(1,0)).rgb+texture(t,vUv-px*vec2(1,0)).rgb+texture(t,vUv+px*vec2(0,1)).rgb+texture(t,vUv-px*vec2(0,1)).rgb)*2.;
        s+=texture(t,vUv+px).rgb+texture(t,vUv-px).rgb+texture(t,vUv+px*vec2(1,-1)).rgb+texture(t,vUv+px*vec2(-1,1)).rgb;
        o=vec4(mix(texture(base,vUv).rgb,s/16.,mixv),1.);
      }`, { t: { value: null }, base: { value: null }, px: { value: new THREE.Vector2() }, mixv: { value: .7 } })
    this.final = mat(NOISE + /* glsl */`
      uniform sampler2D t,b0,d0,d1; uniform vec2 res,focus; uniform float bloom,blur,time,fade,expo,aspect,lift; uniform vec4 hue; // hue: where colour begins, how far it has reached, and whether it is missing at all
      vec3 tone(vec3 x){ // filmic with soft highlight desaturation
        float m=max(x.r,max(x.g,x.b)); x=mix(x,vec3(m),smoothstep(1.2,9.,m)*.75);
        return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);
      }
      void main(){
        vec2 q=(vUv-focus)*vec2(aspect,1.); float r=length(q)/max(aspect,1.)*(aspect<1.?1.15:1.35);
        vec2 ca=(vUv-.5)*.0022*smoothstep(.2,.9,r);
        vec3 c=vec3(texture(t,vUv+ca).r,texture(t,vUv).g,texture(t,vUv-ca).b);
        float k=smoothstep(.36,1.05,r)*blur;
        vec3 s=mix(texture(d0,vUv).rgb,texture(d1,vUv).rgb,smoothstep(.35,.9,k));
        c=mix(c,s,smoothstep(0.,.4,k));
        c=mix(c,texture(b0,vUv).rgb,bloom);
        c*=expo*(1.-.42*smoothstep(.45,1.25,length((vUv-.5)*vec2(min(aspect,1.),1.)*1.5)));
        c=tone(c+lift);
        if(hue.w>.001){ vec2 w=(vUv-hue.xy)*vec2(aspect,1.); float g=dot(c,vec3(.25,.62,.13)), e=length(w)+.05*sin(atan(w.y,w.x)*5.+time*.6)*min(hue.z,1.); c=mix(c,mix(c,vec3(g),smoothstep(hue.z-.22,hue.z+.05,e)),hue.w); }
        c=pow(c,vec3(1./2.2));
        float n=hash12(gl_FragCoord.xy+fract(time*7.13)*vec2(613.,411.))+hash12(gl_FragCoord.yx+fract(time*5.7)*vec2(211.,97.))-1.;
        c+=n*(.012+.012*(1.-c));
        o=vec4(c*fade,1.);
      }`, {
      t: { value: null }, b0: { value: null }, d0: { value: null }, d1: { value: null }, res: { value: new THREE.Vector2() },
      focus: { value: new THREE.Vector2(.5, .58) }, bloom: { value: .16 }, blur: { value: 1 }, time: { value: 0 }, fade: { value: 0 },
      expo: { value: 1 }, aspect: { value: 1 }, lift: { value: 0 }, hue: { value: new THREE.Vector4(0, 0, 9, 0) }
    })
  }
  setSize(w, h) {
    this.main?.dispose(); this.d?.forEach(t => t.dispose()); this.u?.forEach(t => t.dispose())
    const o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }
    this.main = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: true, samples: this.samples })
    this.d = []; this.u = []
    for (let i = 0; i < LEVELS; i++) {
      const s = 2 << i, a = Math.max(2, Math.round(w / s)), b = Math.max(2, Math.round(h / s))
      this.d.push(new THREE.WebGLRenderTarget(a, b, o)); this.u.push(new THREE.WebGLRenderTarget(a, b, o))
    }
    this.final.uniforms.res.value.set(w, h)
    this.final.uniforms.aspect.value = w / h
  }
  pass(m, target) { this.quad.material = m; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam) }
  render(time) {
    const { d, u, down, up, final } = this
    let src = this.main
    for (let i = 0; i < LEVELS; i++) {
      down.uniforms.t.value = src.texture; down.uniforms.px.value.set(1 / src.width, 1 / src.height); down.uniforms.first.value = i ? 0 : 1
      this.pass(down, d[i]); src = d[i]
    }
    let prev = d[LEVELS - 1]
    for (let i = LEVELS - 2; i >= 0; i--) {
      up.uniforms.t.value = prev.texture; up.uniforms.base.value = d[i].texture; up.uniforms.px.value.set(1 / prev.width, 1 / prev.height)
      up.uniforms.mixv.value = .72
      this.pass(up, u[i]); prev = u[i]
    }
    const f = final.uniforms
    f.t.value = this.main.texture; f.b0.value = u[0].texture; f.d0.value = d[0].texture; f.d1.value = d[1].texture; f.time.value = time
    this.pass(final, null)
  }
}
