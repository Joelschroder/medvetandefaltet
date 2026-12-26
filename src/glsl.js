import { ShaderMaterial } from 'three'

// pow() of a value a hair below zero is NaN on Apple GPUs, and one NaN pixel blooms into a black square.
const SAFE = `
float sq(float x){ return x*x; }
float spow(float x,float k){ return pow(max(x,1e-6),k); }
vec3 spow(vec3 x,vec3 k){ return pow(max(x,vec3(1e-6)),k); }
`
const safe = s => SAFE + s.replace(/\bpow\(/g, 'spow(')
export class Shader extends ShaderMaterial {
  constructor(o) { super({ ...o, vertexShader: safe(o.vertexShader), fragmentShader: safe(o.fragmentShader) }) }
}

// Shared GLSL chunks.
export const NOISE = /* glsl */`
float hash11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
vec3 hash31(float p){ vec3 q=fract(vec3(p)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
float hash13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float hash12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vnoise(vec3 x){
  vec3 i=floor(x), f=fract(x); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(mix(hash13(i),hash13(i+vec3(1,0,0)),f.x),mix(hash13(i+vec3(0,1,0)),hash13(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash13(i+vec3(0,0,1)),hash13(i+vec3(1,0,1)),f.x),mix(hash13(i+vec3(0,1,1)),hash13(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float vnoise2(vec2 x){
  vec2 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(hash12(i),hash12(i+vec2(1,0)),f.x),mix(hash12(i+vec2(0,1)),hash12(i+vec2(1,1)),f.x),f.y);
}
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=p*2.03+vec3(7.1,3.7,1.3); a*=.5; } return s; }
`

// Sky as a function of direction. The sea reflects the very same function.
export const SKY = /* glsl */`
uniform vec3 uSkyTop, uSkyMid, uHorizon, uSunDir;
uniform float uGlow, uTime;
vec3 skyBase(vec3 d){
  float y=max(d.y,0.);
  vec3 c=mix(uSkyTop,uSkyMid,exp(-y*3.2));
  float az=max(dot(normalize(d.xz+1e-5),uSunDir.xz),0.);
  float a2=az*az, a8=a2*a2*a2*a2;
  c+=uHorizon*uGlow*(exp(-y*42.)*(.015+.05*a2+.34*a8)+exp(-y*9.)*(.006+.02*a2+.085*a8)+exp(-y*2.6)*.018*a2);
  return c;
}
`

// Swell of the field. Returns height, writes gradient. Same code on CPU-free vertex and fragment side.
export const SEA = /* glsl */`
uniform float uSwell;
uniform vec4 uRip[10];
float ripples(vec2 p, float t, out vec2 g){
  float h=0.; g=vec2(0);
  for(int i=0;i<10;i++){
    vec4 r=uRip[i]; float age=t-r.z;
    if(r.w<=0.||age<0.||age>7.) continue;
    vec2 d=p-r.xy; float l=length(d)+1e-4;
    float front=age*1.15, x=l-front;
    float env=exp(-x*x*3.2)*exp(-age*.55)*r.w/(1.+l*.35)*smoothstep(0.,.25,age);
    float ph=x*13.;
    h+=sin(ph)*env; g+=d/l*cos(ph)*13.*env;
  }
  return h;
}
float swell(vec2 p, float t, out vec2 g){
  float h=0.; g=vec2(0); float f=.42, a=.5; vec2 w=vec2(0);
  for(int i=0;i<5;i++){
    float an=float(i)*2.13+.6; vec2 d=vec2(cos(an),sin(an));
    float ph=dot(p+w,d)*f+t*(.34+.16*float(i));
    float s=sin(ph), c=cos(ph);
    h+=a*s; g+=d*f*a*c; w+=d*c*a*.9;
    f*=1.72; a*=.56;
  }
  h*=uSwell; g*=uSwell; return h;
}
`
