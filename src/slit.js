import * as THREE from 'three'
import { Shader } from './glsl.js'
import { SEA_Y } from './sea.js'

// The double slit, standing in the sea. The surface shader draws the waves; this draws wall, screen and hits.
export const SLIT = { s: .7, k: 21, D: 3.2, src: -3.2, gap: .11 }

export function makeSlit(shared) {
  const { s, k, D, src, gap } = SLIT, g = new THREE.Group()
  const dark = new THREE.MeshPhysicalMaterial({ color: '#1a2748', roughness: .18, metalness: .85, clearcoat: 1, clearcoatRoughness: .1 })
  const edge = new THREE.MeshBasicMaterial({ color: new THREE.Color(.9, 1.2, 2).multiplyScalar(.55) })
  const H = .62, wall = (x0, x1) => {
    const w = x1 - x0, m = new THREE.Mesh(new THREE.BoxGeometry(w, H, .05), dark); m.position.set((x0 + x1) / 2, SEA_Y + H / 2 - .04, 0); g.add(m)
    const e = new THREE.Mesh(new THREE.BoxGeometry(w, .006, .006), edge); e.position.set((x0 + x1) / 2, SEA_Y + H - .04, -.024); e.layers.set(1); g.add(e)
  }
  wall(-2.3, -s - gap); wall(-s + gap, s - gap); wall(s + gap, 2.3)
  // pick hit positions from the real two-slit intensity
  const I = x => { const a = Math.hypot(x - s, D), b = Math.hypot(x + s, D); return Math.pow(Math.cos(k * (a - b) / 2), 2) * Math.exp(-x * x / 2.1) }
  const N = 30000, w = new Float32Array(N), t = new Float32Array(N * 3), r = new Float32Array(N * 3)
  for (let i = 0; i < N; i++) {
    let x; do x = (Math.random() * 2 - 1) * 2.25; while (Math.random() > I(x))
    const side = Math.random() < .5 ? -1 : 1, gs = (Math.random() + Math.random() + Math.random() - 1.5) / 1.5
    w[i] = x; t[i * 3] = side * (s * 1.42) + gs * .3; t[i * 3 + 1] = SEA_Y + .12 + Math.random() * 1.55; t[i * 3 + 2] = side
    r[i * 3] = Math.random(); r[i * 3 + 1] = Math.random(); r[i * 3 + 2] = i
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(t, 3)); geo.setAttribute('aX', new THREE.BufferAttribute(w, 1)); geo.setAttribute('aR', new THREE.BufferAttribute(r, 3))
  const u = { uTime: shared.uTime, uObserve: { value: 0 }, uOn: { value: 0 }, uScale: { value: 1 }, uA: { value: new THREE.Color('#9fc4ff') }, uB: { value: new THREE.Color('#ffc27a') } }
  const pts = new THREE.Points(geo, new Shader({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: /* glsl */`attribute float aX; attribute vec3 aR; uniform float uTime,uObserve,uOn,uScale; uniform vec3 uA,uB; varying vec3 vC;
      void main(){
        float o=smoothstep(aR.y*.7,aR.y*.7+.3,uObserve); float life=fract(uTime*(.09+.03*aR.y)+aR.x);
        vec3 p=vec3(mix(aX,position.x,o),position.y,${D.toFixed(2)}); float sz=.017; vec3 col=mix(uA,uB,o)*.95; float a=0.;
        if(aR.z<2600.){ // in flight, only visible when someone looks
          float tr=mod(aR.z,26.), id=floor(aR.z/26.); float h=fract(sin(id*12.99)*43758.5); float q=fract(uTime*.30+fract(h*917.3)-tr*.0032); 
          float side=h>.5?1.:-1.; float hx=side*(${(s * 1.42).toFixed(3)})+(fract(h*77.)-.5)*.4; float sx=side*${s.toFixed(2)}+(fract(h*31.)-.5)*.12; float y0=${(SEA_Y + .22).toFixed(2)}, y1=${SEA_Y.toFixed(2)}+.3+fract(h*13.)*1.2;
          p=q<.45?mix(vec3(0.,y0,${src.toFixed(2)}),vec3(sx,y0,0.),q/.45):mix(vec3(sx,y0,0.),vec3(hx,y1,${D.toFixed(2)}),(q-.45)/.55);
          a=uObserve*(1.-tr/26.)*(tr<1.?2.4:.5); sz=tr<1.?.06:.026*(1.-tr/30.); col=uB*1.6;
        } else { float fl=exp(-life*26.); a=(.42+5.*fl)*smoothstep(1.,.75,life); sz*=1.+1.6*fl; }
        vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; float px=sz*uScale/-mv.z; if(px<1.6){ a*=px*px/2.56; px=1.6; }
        gl_PointSize=px; vC=col*a*uOn;
      }`,
    fragmentShader: /* glsl */`varying vec3 vC; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; gl_FragColor=vec4(vC*(exp(-r*r*3.5)-.03),0.); }`
  }))
  pts.frustumCulled = false; pts.renderOrder = 6; g.add(pts)
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(4.7, 1.95), new Shader({
    uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: /* glsl */`varying vec2 v; uniform float uObserve,uOn; uniform vec3 uA,uB;
      void main(){ float x=(v.x-.5)*4.7; float d=length(vec2(x-${s},${D}))-length(vec2(x+${s},${D})); float I=pow(cos(${k.toFixed(1)}*d*.5),2.)*exp(-x*x/2.1);
        float J=exp(-sq((abs(x)-${(s * 1.42).toFixed(3)})/.19)); vec3 c=mix(uA*I*.30,uB*J*.36,uObserve);
        float m=smoothstep(0.,.10,v.y)*smoothstep(1.,.86,v.y); gl_FragColor=vec4((c*m+vec3(.012,.018,.035)*smoothstep(0.,.05,min(min(v.x,1.-v.x)*2.4,min(v.y,1.-v.y))))*uOn,0.); }`
  }))
  scr.position.set(0, SEA_Y + .95, D + .01); scr.renderOrder = 4; g.add(scr)
  g.visible = false
  return { group: g, u }
}
