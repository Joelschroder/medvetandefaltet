import * as THREE from 'three'
import { NOISE, Shader } from '../glsl.js'
import { SIDES } from './list.js'

// The fork. From the heart of an answer two trails of light grow outwards, and each ends in a star: a person who went that way.
// They are drawn on the glass, not in the room, so that the stars always stand where a thumb can reach them.
const M = 5200, damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt)
export class Paths {
  constructor(w) {
    this.w = w; this.show = false; this.on = [0, 0]; this.to = [[-.64, .46], [.64, .46]]; this.live = [false, false]; this.hot = -1
    const v = x => ({ value: x }), a = new Float32Array(M * 4), b = new Float32Array(M * 4)
    for (let i = 0; i < M; i++) { const g = () => Math.random() + Math.random() + Math.random() - 1.5; a.set([i & 1, Math.random(), Math.random(), Math.random()], i * 4); b.set([g(), g(), g(), Math.random() < .62 ? 0 : Math.random() < .55 ? 1 : 2], i * 4) }
    const g = new THREE.BufferGeometry(); g.setAttribute('aA', new THREE.BufferAttribute(a, 4)); g.setAttribute('aB', new THREE.BufferAttribute(b, 4)); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(M * 3), 3))
    const c = k => { const x = new THREE.Color(SIDES[k][1]); return new THREE.Vector3(x.r, x.g, x.b) }
    this.u = { uTime: w.shared.uTime, uMirror: w.parts.u.uMirror, uFrom: v(new THREE.Vector2()), uTo: v([new THREE.Vector2(), new THREE.Vector2()]), uCol: v([c('ut'), c('in')]), uOn: v([0, 0]), uHot: v([0, 0]), uAsp: v(1), uH: v(800) }
    this.mesh = new THREE.Points(g, new Shader({
      uniforms: this.u, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      vertexShader: NOISE + /* glsl */`attribute vec4 aA,aB; uniform vec2 uFrom,uTo[2]; uniform vec3 uCol[2]; uniform float uOn[2],uHot[2],uTime,uMirror,uAsp,uH; varying vec3 vC;
        void main(){
          int k=int(aA.x+.5); vec2 to=uTo[k]*vec2(uAsp,1.), from=uFrom*vec2(uAsp,1.); float on=uOn[k], hot=uHot[k], s=sign(to.x-from.x), px=1.5; vec3 c=uCol[k]; vec2 p;
          if(aB.w<.5){ // the trail: many fine strands that leave together and arrive together
            float t=fract(aA.y+uTime*(.045+.04*aA.z)), u=1.-t; vec2 d=to-from;
            vec2 a=from+vec2(d.x*.42,-.10+aB.x*.05), b=to+vec2(-d.x*.10,-.34+aB.y*.06);
            p=u*u*u*from+3.*u*u*t*a+3.*u*t*t*b+t*t*t*to;
            float w=sin(t*3.1416); p+=vec2(aB.y,-aB.x)*.030*w+vec2(sin(t*9.+aA.w*9.+uTime*.6),cos(t*8.+aA.w*7.+uTime*.5))*.008*w;
            float grow=smoothstep(on*1.25,on*1.25-.12,t), head=exp(-sq((t-on*1.2)*16.))*smoothstep(.01,.08,on)*(1.-smoothstep(.8,1.,on));
            c*=(.16+.5*pow(aA.w,4.)+.5*hot)*smoothstep(.10,.42,t)*grow+head*1.4; px=1.3+1.1*aA.w; 
          } else { // the star: a core, and a ring that leans
            float in1=smoothstep(.72,1.,on), beat=.86+.14*sin(uTime*1.3+float(k)*2.);
            if(aB.w<1.5){ float a=aA.y*6.2832+uTime*.4*s; vec2 q=vec2(cos(a),sin(a)*.42)*(.046+.012*hot); float r=.5*s; p=to+mat2(cos(r),-sin(r),sin(r),cos(r))*q; c*=(.42+.6*hot)*(.5+.5*sin(a*2.-uTime*1.2)); px=1.4; }
            else { p=to+aB.xy*.0105*aA.z*(1.+.6*hot); c=mix(c,vec3(1.,.97,.92),.6)*(.55+.6*hot)*beat; px=2.2; }
            c*=in1; }
          gl_Position=vec4(p/vec2(uAsp,1.),0.,1.); if(uMirror>.5||dot(c,c)<1e-6) gl_Position=vec4(2.,2.,2.,1.);
          gl_PointSize=px*max(uH/900.,1.); vC=c; }`,
      fragmentShader: 'varying vec3 vC; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; gl_FragColor=vec4(vC*exp(-r*r*2.4),0.); }'
    }))
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 9; this.mesh.visible = false; w.scene.add(this.mesh)
  }
  // live: which of the two roads are there to take
  set(live) { this.live = live; this.show = false; this.hot = -1 }
  update(dt) {
    const w = this.w, u = this.u, asp = w.cam.aspect, wide = Math.min(1, Math.max(0, (asp - .9) / .6)), hx = -w.shift[0] * 2, hy = w.shift[1] * 2
    for (const k of [0, 1]) {
      const s = k ? 1 : -1, on = this.show && this.live[k]
      this.on[k] = on ? Math.min(1, this.on[k] + dt / 2.6) : damp(this.on[k], 0, 3.2, dt); if (this.on[k] < .004) this.on[k] = 0
      this.to[k][0] = s * Math.min(.66, 1 - 136 / innerWidth) * (1 - wide) + wide * Math.min(.9, hx + s * .92 / asp); this.to[k][1] = .70 - .16 * wide
      const e = this.on[k]; u.uOn.value[k] = e * e * (3 - 2 * e); u.uHot.value[k] = damp(u.uHot.value[k], this.hot === k ? 1 : 0, 6, dt); u.uTo.value[k].set(...this.to[k])
    }
    u.uFrom.value.set(hx, hy); u.uAsp.value = asp; u.uH.value = w.H; this.mesh.visible = this.on[0] + this.on[1] > .003
  }
}
