import * as THREE from 'three'
import { pair, set, ball, gauss, noise, breathe, rng, mesh, OVER, NOISE, GATHER, Shader, V, SEA_Y, TAU, lerp, step } from '../kit.js'

// An old Indian image, told in the verses that Shankara explained: the space inside a pot seems to be the pot's own.
// Hold, and the pot breaks. Nothing happens to the space. It was never in there, it was only seen from there.
//             x     z     size  delay
const POTS = [[0, 0, 1, 0], [-1.62, -1.25, .52, .16], [1.55, -1.0, .46, .24], [-1.05, 1.05, .30, .32], [1.30, .95, .34, .10], [.45, -2.6, .55, .3]]
// the outline of a water pot, from the foot to the lip
const LINE = [[.0, 0], [.24, 0], [.30, .02], [.56, .22], [.76, .50], [.80, .74], [.70, .98], [.48, 1.16], [.34, 1.24], [.31, 1.32], [.36, 1.42], [.46, 1.47], [.47, 1.50]]
export async function build({ N, S, u }) {
  const R = rng(9), curve = new THREE.CatmullRomCurve3(LINE.map(([r, y]) => new THREE.Vector3(r, y, 0))), pts = curve.getPoints(64).map(p => new THREE.Vector2(Math.max(p.x, .0005), p.y)), lathe = new THREE.LatheGeometry(pts, 132).toNonIndexed(), P = lathe.attributes.position, n = P.count
  // which shard every small piece belongs to
  const seeds = Array.from({ length: 46 }, () => { const p = pts[4 + R() * 60 | 0], a = R() * TAU; return [Math.cos(a) * p.x, p.y, Math.sin(a) * p.x] }), mid = new Float32Array(n * 4), gap = new Float32Array(n)
  for (let i = 0; i < n; i += 3) {
    if (!(i % 3072)) await breathe()
    const c = [0, 1, 2].map(q => (P.array[i * 3 + q] + P.array[i * 3 + 3 + q] + P.array[i * 3 + 6 + q]) / 3), w = [noise(c[0] * 7, c[1] * 7, c[2] * 7) - .5, noise(c[0] * 7 + 9, c[1] * 7, c[2] * 7) - .5, noise(c[0] * 7, c[1] * 7 + 9, c[2] * 7) - .5], q = c.map((x, k) => x + w[k] * .26); let a = 9, b = 9, s = 0
    seeds.forEach((e, k) => { const d = Math.hypot(e[0] - q[0], e[1] - q[1], e[2] - q[2]); if (d < a) { b = a; a = d; s = k } else if (d < b) b = d })
    for (let k = 0; k < 3; k++) { mid.set([...seeds[s], (Math.sin(s * 12.9898) * 43758.5453 % 1 + 1) % 1], (i + k) * 4); gap[i + k] = b - a }
  }
  const g = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'normal']) g.setAttribute(k, lathe.attributes[k]); g.setAttribute('aMid', new THREE.BufferAttribute(mid, 4)); g.setAttribute('aGap', new THREE.BufferAttribute(gap, 1))
  g.setAttribute('iPot', new THREE.InstancedBufferAttribute(new Float32Array(POTS.flat()), 4)); g.instanceCount = POTS.length
  const pots = mesh(g, new Shader({
    uniforms: { uTime: S.uTime, uPres: u.uPres, uOpen: u.uOpen, uKey: S.uKey, uKeyCol: S.uKeyCol }, ...OVER, depthWrite: true, side: THREE.DoubleSide,
    vertexShader: NOISE + /* glsl */`attribute vec4 aMid,iPot; attribute float aGap; uniform float uTime,uOpen; varying vec3 vW,vN,vO; varying float vG,vB,vI;
      mat3 turn(vec3 a,float t){ float c=cos(t),s=sin(t),o=1.-c; return mat3(o*a.x*a.x+c,o*a.x*a.y+a.z*s,o*a.z*a.x-a.y*s,o*a.x*a.y-a.z*s,o*a.y*a.y+c,o*a.y*a.z+a.x*s,o*a.z*a.x+a.y*s,o*a.y*a.z-a.x*s,o*a.z*a.z+c); }
      void main(){ float b=smoothstep(0.,1.,(uOpen-.24-iPot.w*.5)*1.75-aMid.w*.10); vO=position; vG=aGap; vB=b; vI=iPot.w; vec3 h=hash31(aMid.w*91.+3.)-.5, out1=normalize(vec3(aMid.x,(aMid.y-.72)*.8+.15,aMid.z)); float go=1.-pow(1.-b,2.4);
        mat3 T=turn(normalize(h+.01),go*(2.2+3.*aMid.w)+b*.25*sin(uTime*.4+aMid.w*20.)); vec3 p=T*(position-aMid.xyz)*(1.-.12*b)+aMid.xyz+out1*go*(.62+.95*aMid.w)+vec3(0.,go*.22+.03*b*sin(uTime*.7+aMid.w*30.),0.); vN=T*normal;
        vec4 w=modelMatrix*vec4(p*iPot.z+vec3(iPot.x,${(SEA_Y + .0).toFixed(2)}+.012*sin(uTime*.8+iPot.x*3.),iPot.y),1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: NOISE + /* glsl */`varying vec3 vW,vN,vO; varying float vG,vB,vI; uniform float uTime,uPres,uOpen; uniform vec3 uKey,uKeyCol;` + GATHER + /* glsl */`
      void main(){ float edge, x=gather(vO,edge); if(x<0.||vW.y<${(SEA_Y - .06).toFixed(2)}) discard; vec3 V=normalize(cameraPosition-vW), N=normalize(vN); float inn=dot(N,V)<0.?1.:0.; N=inn>.5?-N:N; float nv=max(dot(N,V),0.), fr=pow(1.-nv,3.);
        float ring=.5+.5*sin(vO.y*120.+vnoise(vO*3.)*3.), cl=fbm(vO*7.), a=atan(vO.z,vO.x), y=vO.y; vec3 clay=mix(vec3(.20,.075,.040),vec3(.34,.15,.080),cl)*(.86+.14*ring);
        // a painted band, thinned by many hands
        float band=smoothstep(.012,.0,abs(y-.90))+smoothstep(.012,.0,abs(y-.66))+smoothstep(.02,.0,abs(y-.78-.055*cos(a*14.)))*.9; clay=mix(clay,vec3(.70,.50,.30),clamp(band,0.,1.)*(.35+.4*cl)*(1.-inn));
        float key=max(dot(N,uKey),0.); vec3 c=clay*(.10+1.15*key+.22*max(N.y,0.))+vec3(1.,.62,.42)*fr*.14; vec3 H=normalize(uKey+V); c+=uKeyCol*pow(max(dot(N,H),0.),22.)*.10;
        c=mix(c,clay*.30+vec3(.10,.09,.28)*(.18+.35*fr),inn); // inside, lit by the stars that are there
        float open=smoothstep(.02+vI*.4,.30+vI*.4,uOpen), crack=(1.-smoothstep(.0,.030,vG))*open; c+=mix(vec3(1.,.80,.52),vec3(.70,.72,1.),.35)*crack*(1.-.62*vB)*1.6; c+=vec3(1.,.8,.5)*edge*edge*1.4; gl_FragColor=vec4(c,1.); }`
  }), 3), group = new THREE.Group(); group.add(pots)
  // stars in the pot, and stars around it. They were never two kinds
  const [A, B] = pair(N), wide = y => { let i = 1; while (i < LINE.length - 1 && LINE[i][1] < y) i++; const [r0, y0] = LINE[i - 1], [r1, y1] = LINE[i]; return lerp(r0, r1, Math.min(1, (y - y0) / (y1 - y0 + 1e-4))) }
  for (let i = 0; i < N; i++) {
    if (!(i & 2047)) await breathe(); const d = ball(), r = 1.2 + 5.6 * Math.cbrt(Math.random()), far = [d[0] * r, SEA_Y + .05 + Math.abs(d[1]) * r * .72, d[2] * r - .8]
    if (Math.random() < .56) { const k = Math.random() < .62 ? 0 : 1 + (Math.random() * 5 | 0), [px, pz, s] = POTS[k], y = .06 + 1.40 * Math.random(), a = Math.random() * TAU, q = wide(y) * .93 * Math.sqrt(Math.random()); set(A, i, px + Math.cos(a) * q * s, SEA_Y + y * s, pz + Math.sin(a) * q * s, POTS[k][3]); set(B, i, ...far, 1) }
    else { set(A, i, ...far, 0); set(B, i, 0, 0, 0, 0) }
  }
  return {
    A, B, group, turn: 0,
    glsl: /* glsl */`
      void scene(){ S=.0082; K=.22; float big=pow(aSeed.w,10.), tw=.45+.55*pow(.5+.5*sin(uTime*(.5+aSeed.z*1.3)+aSeed.x*70.),3.); vec3 c=mix(vec3(.55,.64,1.),vec3(1.,.80,.62),aSeed.y);
        if(aB.w>.5){ float b=smoothstep(0.,1.,(uOpen-.26-aA.w*.5)*1.55-aSeed.x*.25); vec3 q=aA.xyz; q.xz=rot2(.0)*q.xz; q+=wob(q*2.2,uTime*.25)*.05; float neb=smoothstep(.40,.75,fbm(aA.xyz*2.6+vec3(0.,uTime*.05,0.))); P=mix(q,aB.xyz,b*b*(3.-2.*b)*.92); P.xz=mix(P.xz,rot2(1.4*(1.-b))*P.xz,b*(1.-b)); C=c*mix(.05+.42*neb*tw+2.4*big*tw,.07+.36*tw*aSeed.x+3.*big*tw,b); C*=mix(vec3(.85,.80,1.),vec3(1.),b); }
        else { P=aA.xyz; P.xz=rot2(uTime*.006)*P.xz; P+=wob(P*.7,uTime*.2)*.05; C=c*(.07+.36*tw*aSeed.x+3.*big*tw)*(.55+.45*uOpen); }
        S+=.008*big; }`,
    update() {}
  }
}
