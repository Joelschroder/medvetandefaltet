import * as THREE from 'three'
import { NOISE, Shader } from '../glsl.js'

// local: the light within is given in the sculpture's own space, so that a whole group can carry one each.
// You. The same sculpture as in the journey, now as dark glass: a light can live inside it, or fall on it from outside.
const VS = /* glsl */`varying vec3 vN,vW,vO; void main(){ vec4 q=vec4(position,1.); vec3 n=normal;
  #ifdef USE_INSTANCING
    q=instanceMatrix*q; n=mat3(instanceMatrix)*n;
  #endif
  vec4 w=modelMatrix*q; vO=position; vW=w.xyz; vN=mat3(modelMatrix)*n; gl_Position=projectionMatrix*viewMatrix*w; }`

export function makeYou(geo, S, u, { solid = 1, instances = 0, local = 0 } = {}) {
  const v = x => ({ value: x })
  const un = {
    uTime: S.uTime, uKey: S.uKey, uKeyCol: S.uKeyCol, uEdge: S.uEdge, uPres: u.uPres, uSolid: v(solid), uShow: v(1), uCut: v(-99),
    uIn: v(new THREE.Vector4(0, .7, 0, .3)), uInC: v(new THREE.Vector3()), uOut: v(new THREE.Vector3(0, 3, 0)), uOutC: v(new THREE.Vector3()),
    uRim: v(new THREE.Color('#8fb4ff')), uBody: v(new THREE.Color('#1a2440'))
  }
  const m = new Shader({
    uniforms: un, transparent: true, depthWrite: solid > .5, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: VS,
    fragmentShader: NOISE + /* glsl */`varying vec3 vN,vW,vO; uniform float uTime,uPres,uSolid,uShow,uCut; uniform vec3 uKey,uKeyCol,uEdge,uInC,uOut,uOutC,uRim,uBody; uniform vec4 uIn;
      void main(){
        if(vW.y<uCut) discard; // what is under the water stays out of the mirror
        // it gathers out of nothing, with a burning edge
        float n=vnoise(vO*9.)*.6+vnoise(vO*26.)*.4, x=smoothstep(.25,1.,uPres)*uShow*1.25-n*.95-.12; if(x<0.) discard; float edge=1.-smoothstep(0.,.14,x);
        vec3 V=normalize(cameraPosition-vW), N=normalize(vN); float nv=abs(dot(N,V)), fr=pow(1.-nv,3.2);
        float key=max(dot(N,uKey),0.);
        vec3 c=uBody*(.12+.62*key*key+.25*max(N.y,0.))+uRim*(fr*.85+pow(1.-nv,1.5)*.05);
        vec3 H=normalize(uKey+V); c+=uKeyCol*(pow(max(dot(N,H),0.),70.)*.42+pow(max(dot(N,H),0.),12.)*.035);
        // light from within, the way a hand glows around a candle: red travels furthest
        float l=distance(${local ? 'vO' : 'vW'},uIn.xyz)/uIn.w; c+=uInC*vec3(exp(-l),exp(-l*1.55),exp(-l*2.5))*(.5+.5*nv);
        // light from without
        vec3 e=uOut-vW; float le=length(e); c+=uOutC*(pow(max(dot(N,e/le)*.6+.4,0.),2.)+fr*.6)/(1.+le*le*1.3);
        c+=uEdge*edge*edge*2.6;
        float a=mix(clamp(fr*.9+.10+edge*.4,0.,1.),1.,uSolid);
        gl_FragColor=vec4(c*mix(clamp(.35+fr,0.,1.),1.,uSolid),a);
      }`
  })
  const mesh = instances ? new THREE.InstancedMesh(geo, m, instances) : new THREE.Mesh(geo, m)
  mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.u = un
  return mesh
}

// the same sculpture with fewer facets, for a crowd: points that lie close together become one
export function lighter(geo, cell = .022) {
  const P = geo.attributes.position, M = geo.attributes.normal, seen = new Map(), to = new Uint32Array(P.count), sum = [], idx = [], old = geo.index
  for (let i = 0; i < P.count; i++) {
    const key = Math.round(P.getX(i) / cell) * 4e6 + Math.round(P.getY(i) / cell) * 2e3 + Math.round(P.getZ(i) / cell); let k = seen.get(key)
    if (k === undefined) { seen.set(key, k = sum.length); sum.push([0, 0, 0, 0, 0, 0, 0]) }
    const s = sum[k]; to[i] = k; s[0] += P.getX(i); s[1] += P.getY(i); s[2] += P.getZ(i); s[3] += M.getX(i); s[4] += M.getY(i); s[5] += M.getZ(i); s[6]++
  }
  for (let i = 0, n = old ? old.count : P.count; i < n; i += 3) { const [a, b, c] = [0, 1, 2].map(j => to[old ? old.getX(i + j) : i + j]); if (a !== b && b !== c && a !== c) idx.push(a, b, c) }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(sum.flatMap(s => [s[0] / s[6], s[1] / s[6], s[2] / s[6]]), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(sum.flatMap(s => { const l = Math.hypot(s[3], s[4], s[5]) || 1; return [s[3] / l, s[4] / l, s[5] / l] }), 3)); g.setIndex(idx)
  return g
}

// a soft light, always facing the one who looks
export function makeGlow(u, S, { rays = 0 } = {}) {
  const un = { uC: { value: new THREE.Color('#ffcf96') }, uA: { value: 0 }, uTime: S.uTime, uPres: u.uPres, uRays: { value: rays } }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new Shader({
    uniforms: un, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    // the plane turns towards the camera by itself, so it also works in the mirror
    vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.); float s=length(modelMatrix[0].xyz); gl_Position=projectionMatrix*(c+vec4(position.xy*s,0.,0.)); }',
    fragmentShader: NOISE + /* glsl */`varying vec2 v; uniform vec3 uC; uniform float uA,uTime,uPres,uRays;
      void main(){ float r=length(v); if(r>1.) discard; vec2 d=v/(r+1e-4); float f=pow(1.-r,2.);
        float ray=vnoise(vec3(d*3.,uTime*.14))*.6+vnoise(vec3(d*9.,uTime*.2+4.))*.4; ray=pow(ray,2.2);
        float a=exp(-r*r*420.)*7.+exp(-r*18.)*1.5+(.022/(r+.045))*f*.55+ray*uRays*f*.5*exp(-r*2.2);
        gl_FragColor=vec4(mix(uC,vec3(1.,.96,.9),exp(-r*13.))*a*uA*smoothstep(.2,1.,uPres),0.); }`
  }))
  m.renderOrder = 6; m.frustumCulled = false; m.u = un
  return m
}
