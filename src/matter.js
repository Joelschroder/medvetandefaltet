import * as THREE from 'three'
import { NOISE } from './glsl.js'
import { HALF } from './awareness.js'

// Matter only renders where the consciousness volume says it is noticed. The rim of that region burns with light.
export const AWARE_FRAG = /* glsl */`
  precision highp sampler3D;
  uniform sampler3D uAware; uniform vec3 uEdge; uniform float uTime; varying vec3 vRoot;
  float awareCut(out float edge){
    float a=texture(uAware,vRoot/(2.*${HALF.toFixed(2)})+.5).r;
    float n=vnoise(vRoot*7.+vec3(0.,-uTime*.25,0.))*.55+vnoise(vRoot*21.)*.25+vnoise(vRoot*55.)*.2;
    float x=a*1.32-.18-n*.72; edge=1.-smoothstep(0.,.17,x); return x;
  }`

export function awaken(mat, shared, { emissive = '', edge = 1 } = {}) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uAware: shared.uAware, uRootInv: shared.uRootInv, uEdge: shared.uEdge, uTime: shared.uTime, uLevel: shared.uLevel })
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRoot; uniform mat4 uRootInv;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 q=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          q=instanceMatrix*q;
        #endif
        vRoot=(uRootInv*modelMatrix*q).xyz; }`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLevel;\n' + NOISE + AWARE_FRAG)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        float aEdge; if(awareCut(aEdge)<0.) discard;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        ${emissive}
        totalEmissiveRadiance+=uEdge*(aEdge*aEdge*5.+pow(aEdge,8.)*14.)*${edge.toFixed(2)};`)
  }
  mat.customProgramCacheKey = () => emissive + edge
  return mat
}

// A quiet studio: warm softbox above, cool strips at the sides, glow from the sea below.
export function makeEnv(renderer) {
  const s = new THREE.Scene()
  const add = (w, h, pos, col, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide }))
    m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m)
  }
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 d; void main(){ float y=normalize(d).y; vec3 c=mix(vec3(.012,.02,.045),vec3(.05,.075,.13),exp(-abs(y)*3.)); c+=vec3(.05,.08,.12)*smoothstep(-.1,-1.,y); gl_FragColor=vec4(c,1.); }'
  })))
  add(7, 4, [4, 9, 5], '#ffe2bd', 7)
  add(1.2, 9, [-10, 2, 3], '#8fc4ff', 7)
  add(1, 8, [10, 1, -5], '#a9b8ff', 6)
  add(9, 1, [0, 3, -11], '#ffd9c2', 4)
  add(3, 3, [-5, 7, -6], '#cfe6ff', 3)
  const p = new THREE.PMREMGenerator(renderer)
  const t = p.fromScene(s, .015).texture
  p.dispose()
  return t
}
