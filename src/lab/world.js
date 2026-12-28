import { gauss, ball, noise, clamp, lerp, step, TAU, set } from '../answers/kit.js'

// The world somebody has around them, small enough to fit under a dome: hills, trees, a house, birds and a sun.
// Every grain knows two places, one when the picture is sharp and one when it is dreamt. A tree is also a jellyfish, a bird is also a fish.
const SUN = [.50, .70, -.50], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], RAD = 1.22
const hill = (x, z) => { const r = Math.hypot(x, z), back = clamp(.5 - z * .62), edge = step(.50, .80, r) * step(RAD, 1.02, r); return edge * (.035 + back * back * (.13 + .52 * Math.pow(noise(x * 2.6 + 4, z * 2.6 + 9), 1.4))) }
const TREES = [[-.40, .92, .40], [-.98, .86, .50], [-1.45, .98, .34], [.50, .98, .30], [1.02, .84, .46], [1.52, .97, .36], [.08, .80, .30], [-2.02, .95, .28], [2.06, .92, .27]].map(([a, r, h]) => { const x = Math.sin(a) * r, z = -Math.cos(a) * r; return { x, z, y: hill(x, z), h } })
const HOUSE = { x: -.72, z: .40, s: .15 }, BIRDS = Array.from({ length: 10 }, (_, i) => ({ a: i / 10 * TAU + noise(i, 3) * 1.2, r: .40 + .50 * noise(i, 7), y: .70 + .26 * noise(i, 11) }))
const spin = ([x, y, z], a) => [x * Math.cos(a) - z * Math.sin(a), y, x * Math.sin(a) + z * Math.cos(a)]

// writes one grain. Kinds: 1 hill, 2 leaves, 3 trunk, 4 sun, 5 bird, 6 house, 7 cloud, 8 grass
export function grain(A, B, i) {
  const k = Math.random(), put = (w, q, kind, c) => { set(A, i, w[0], w[1], w[2], kind); set(B, i, q[0], q[1], q[2], c) }
  if (k < .30) { // the hills, lit from the sun's side. Asleep they are a band that winds upwards
    const a = Math.random() * TAU, r = Math.sqrt(lerp(.25, RAD * RAD * .96, Math.random())), x = Math.sin(a) * r, z = Math.cos(a) * r, y = hill(x, z), e = .02, n = [-(hill(x + e, z) - y) / e, 1, -(hill(x, z + e) - y) / e], m = Math.hypot(...n)
    const b = Math.random(), ba = b * TAU * 1.6 + .6, br = .98 - .28 * b + (r - .8) * .28; return put([x, y, z], [Math.sin(ba) * br, .10 + .78 * b + .05 * Math.sin(ba * 5), Math.cos(ba) * br], 1, clamp(.16 + .95 * Math.max(0, dot(n, SUN) / m) * (.55 + .45 * noise(x * 14, z * 14))))
  }
  if (k < .58) { // a tree is also a jellyfish
    const t = TREES[Math.random() * TREES.length | 0], C = [t.x * .86, .50 + .30 * noise(t.x * 9, t.z * 9), t.z * .86], R = t.h * .44
    if (Math.random() < .80) {
      const [ox, oy, s] = [[0, .72, .30], [-.17, .58, .22], [.18, .55, .23], [.02, .95, .19]][Math.random() * 4 | 0], n = ball(), r = s * (.86 + .14 * Math.random()) * (1 + .22 * (noise(n[0] * 4 + t.x * 9, n[1] * 4, n[2] * 4) - .5)), a = Math.random() * TAU, h = Math.pow(Math.random(), .6), rim = Math.random() < .3
      const ph = rim ? 1.45 : Math.acos(1 - h * .92); return put([t.x + (ox + n[0] * r) * t.h, t.y + (oy + n[1] * r) * t.h, t.z + n[2] * r * t.h], [C[0] + Math.sin(ph) * Math.cos(a) * R, C[1] + Math.cos(ph) * R * .8, C[2] + Math.sin(ph) * Math.sin(a) * R], 2, clamp(.10 + .95 * Math.max(0, dot(n, SUN) * .8 + .2)))
    }
    const h = Math.random(), a = Math.random() * TAU, w = .035 * (1 - h * .5), j = Math.floor(Math.random() * 9) / 9 * TAU, l = Math.random(); return put([t.x + Math.cos(a) * w * t.h, t.y + h * .62 * t.h, t.z + Math.sin(a) * w * t.h], [C[0] + Math.cos(j) * R * (.72 - .3 * l), C[1] - l * (.26 + .22 * noise(j * 3, t.x)), C[2] + Math.sin(j) * R * (.72 - .3 * l)], 3, l)
  }
  if (k < .66) { // the sun is also a moon
    const a = Math.random() * TAU, ray = Math.random() < .22, r = ray ? .13 + .07 * Math.random() : .105 * Math.sqrt(Math.random()), b = ray ? Math.round(a / TAU * 14) / 14 * TAU : a; let mx, my; do { const p = Math.random() * TAU, q = Math.sqrt(Math.random()) * .20; mx = Math.cos(p) * q; my = Math.sin(p) * q } while (Math.hypot(mx - .085, my - .05) < .175)
    return put([.50 + Math.cos(b) * r, .80 + Math.sin(b) * r, -.52], [-.46 + mx, .80 + my, -.42], 4, ray ? .4 : 1)
  }
  if (k < .72) { // a bird is also a fish
    const b = BIRDS[Math.random() * BIRDS.length | 0], s = Math.random() * 2 - 1, f = Math.random(), up = Math.random() * 2 - 1, at = [Math.sin(b.a) * b.r, b.y, Math.cos(b.a) * b.r], t = Math.sqrt(Math.random()) * (Math.random() < .5 ? -1 : 1), body = t > -.62, w = body ? .036 * Math.sqrt(Math.max(0, 1 - Math.pow((t - .15) / .82, 2))) : .034 * (-t - .55) * 2.4, L = .115
    return put([at[0] + Math.sin(b.a) * s * .052 + Math.cos(b.a) * gauss() * .004, at[1], at[2] + Math.cos(b.a) * s * .052 - Math.sin(b.a) * gauss() * .004], [at[0] * 1.02 + Math.cos(b.a) * t * L, .20 + .62 * noise(b.a * 5, 2) + up * w * 1.25, at[2] * 1.02 - Math.sin(b.a) * t * L], 5, Math.abs(s) * .5 + (f < .5 ? 0 : .001))
  }
  if (k < .80) { // the house, which in a dream hangs upside down
    const s = HOUSE.s, q = Math.random(), u = Math.random() * 2 - 1, v = Math.random(); let p, c = .30
    if (q < .30) p = [u * s, v * s * 1.1, s * .8]; else if (q < .46) p = [(u < 0 ? -1 : 1) * s, v * s * 1.1, (Math.random() * 2 - 1) * s * .8]; else if (q < .84) { const e = u < 0 ? -1 : 1, t = Math.random(); p = [e * s * 1.14 * (1 - t), s * (1.05 + .85 * t), (Math.random() * 2 - 1) * s * .92]; c = .12 + (e > 0 ? .10 : 0) } else { p = [(Math.random() - .5) * s * .30 + (Math.random() < .5 ? -.45 : .45) * s, s * (.42 + .34 * Math.random()), s * .815]; c = 1 }
    const g = hill(HOUSE.x, HOUSE.z), [x, y, z] = spin(p, -.5); return put([HOUSE.x + x, g + y, HOUSE.z + z], [HOUSE.x * .82 - x, .98 - y * 1.1, HOUSE.z * .4 + z], 6, c)
  }
  if (k < .88) { const j = Math.random() * 3 | 0, [cx, cy, cz, s] = [[-.40, .86, -.55, .20], [.10, 1.00, -.45, .15], [.72, .62, -.40, .13]][j], n = ball(), m = [[-.55, 0, .6], [0, .16, .8], [.6, 0, .55]][Math.random() * 3 | 0], r = m[2] * s * .62; const p = [cx + m[0] * s + n[0] * r, cy + m[1] * s + Math.max(n[1], -.25) * r, cz + n[2] * r * .6]; return put(p, [p[0] * .9 + gauss() * .06, p[1] * .55 + gauss() * .05, p[2] * .6 + .35 + gauss() * .06], 7, clamp(.25 + .7 * n[1])) }
  const a = Math.random() * TAU, r = .56 + .60 * Math.sqrt(Math.random()), x = Math.sin(a) * r, z = Math.cos(a) * r, h = Math.random(); return put([x + gauss() * .006 * h, hill(x, z) + h * (.02 + .045 * noise(x * 20, z * 20)), z], [x * .9, .06 + .9 * Math.random(), z * .9], 8, h)
}

export const WORLD = /* glsl */`
  // d: where the dome stands and how big it is. m: how dreamt, how open, how broken, how bright
  void place(vec4 d,vec4 m){
    vec3 w=aA.xyz, q=aB.xyz; float k=aA.w, c=aB.w, dr=smoothstep(aSeed.x*.5,aSeed.x*.5+.5,m.x), T=uTime;
    if(k>4.5&&k<5.5){ float a=atan(w.z,w.x)*3.; w.xz=rot2(T*.20)*w.xz; w.y+=c*2.*(.012+.026*sin(T*5.+a*2.)); }
    if(k>6.5&&k<7.5) w.x+=.05*sin(T*.13+w.y*9.);
    if(k>1.5&&k<2.5) w.x+=.010*sin(T*.9+w.x*7.)*smoothstep(.1,.6,w.y);
    q.xz=rot2(-T*(k>4.5&&k<5.5?.16:.05))*q.xz; q.y+=.035*sin(T*.6+q.x*3.+q.z*2.);
    if(k>1.5&&k<2.5) q.y+=.02*sin(T*1.6+q.x*5.); if(k>2.5&&k<3.5) q.xz+=vec2(sin(T*1.5-c*6.+q.x*8.),cos(T*1.3-c*6.+q.z*8.))*.05*c;
    vec3 p=mix(w,q,dr); p+=wob(p*2.+aSeed.x,T*.3)*.30*dr*(1.-dr)+wob(p*3.,T*.35)*.018*m.x;
    vec3 day,night; float s=c;
    if(k<1.5) day=mix(vec3(.05,.20,.24),vec3(.62,.78,.34),s)*(.10+.62*s); else if(k<2.5) day=mix(vec3(.04,.22,.16),vec3(.78,.86,.30),s*s)*(.14+.80*s); else if(k<3.5) day=vec3(.42,.26,.15)*.40; else if(k<4.5) day=vec3(1.,.70,.32)*(.35+.95*s); else if(k<5.5) day=vec3(.95,.93,.88)*.70; else if(k<6.5) day=s>.9?vec3(1.,.70,.30)*1.7:mix(vec3(.60,.22,.14),vec3(.86,.72,.58),step(.25,s))*(.30+s*.8); else if(k<7.5) day=mix(vec3(.30,.36,.56),vec3(1.,.92,.84),s)*(.10+.34*s); else day=mix(vec3(.08,.26,.16),vec3(.70,.86,.36),s)*.42;
    night=mix(vec3(.34,.24,1.),vec3(1.,.42,.86),k<1.5?s:k<3.5?1.-s*.7:.3)*(k<1.5?.16:k<2.5?.20+.35*s:k<3.5?.16*(1.-c*.6):.26); if(k>3.5&&k<4.5) night=vec3(.80,.86,1.)*.62; if(k>4.5&&k<5.5) night=vec3(.36,.92,.95)*.60; if(k>5.5&&k<6.5&&s>.9) night=vec3(1.,.62,.90)*1.2;
    vec3 col=mix(day,night,dr)+vec3(.8,.5,1.)*dr*(1.-dr)*.35; float cover=(k<2.5?.50:k>5.5&&k<6.5?.60:k>6.5?.10:.22)*(1.-.75*dr);
    // open: the picture thins out and becomes the light it was made of
    float op=smoothstep(aSeed.y*.5,aSeed.y*.5+.5,m.y); p=mix(p,p*(1.10+.55*aSeed.w)+vec3(0.,.5*aSeed.x*aSeed.w,0.),op); col=mix(col,vec3(1.,.86,.62)*(.05+.42*pow(aSeed.w,4.)),op*.86); cover*=1.-op;
    // broken: the lines of the picture slip, and snow comes in
    float tick=floor(T*9.), band=floor(p.y*17.), hb=hash12(vec2(band,tick)); p.x+=(hb-.5)*.62*m.z*step(hb,.55*m.z+.05); p.y+=(hash11(tick*.37)-.5)*.05*m.z*m.z; float snow=step(aSeed.x,.52*m.z); if(snow>.5){ vec3 r=hash31(aSeed.y*917.+floor(T*14.+aSeed.w*3.)*7.13); float a=r.x*6.2832, y=r.y; p=mix(p,vec3(cos(a),0.,sin(a))*sqrt(max(1.-y*y,0.))*1.14*sqrt(r.z)+vec3(0.,y*1.14,0.),.92); col=mix(vec3(.62,.70,.86),vec3(1.),aSeed.w)*(.10+.60*step(.72,fract(aSeed.w*37.+T*7.))); cover=0.; }
    col=mix(col,col.gbr,.5*m.z*step(.72,hash12(vec2(band,tick+3.))));
    float up=smoothstep(0.,.25,m.w*1.25-aSeed.y*.25); P=vec3(d.x,${'SEA'},d.y)+p*d.z; C=col*m.w*up; O=cover*up*min(m.w,1.); S=(k>3.5&&k<4.5?.0105:.0118)*mix(1.,.8,op)*sqrt(d.z); K=.42;
  }`
