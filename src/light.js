import * as THREE from 'three'
import { NOISE, Shader } from './glsl.js'

// The light at the end. Fills more of the view the nearer you come. Those who stand in it are only just there.
export function makeLight(shared) {
  const u = { uTime: shared.uTime, uOn: { value: 0 }, uNear: { value: 0 }, uC: { value: new THREE.Vector2() }, uAsp: { value: 1 }, uB: { value: new THREE.Color('#ffd9ae') }, uA: { value: new THREE.Color('#4a5fd8') } }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new Shader({
    uniforms: u, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: NOISE + /* glsl */`varying vec2 v; uniform float uTime,uOn,uNear,uAsp; uniform vec2 uC; uniform vec3 uA,uB;
      // a standing person, feet at y=0, one unit tall, soft at the edges
      float smn(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
      float person(vec2 p,float w,float lean){
        p.x-=lean*p.y*p.y; float x=abs(p.x), y=p.y;
        float head=length((p-vec2(0.,.915))*vec2(1.22,1.))-.064;
        float neck=max(x-.028,abs(y-.84)-.05);
        float hw=mix(.066,.090,smoothstep(.0,.48,y))-.010*smoothstep(.46,.62,y)+.034*smoothstep(.54,.74,y);
        float body=max((x-hw)*.95,(y-(.826-x*x*4.6))*.8);
        float d=smn(smn(head,neck,.04),body,.075);
        return smoothstep(w,-w,d)*smoothstep(-.02,.62,y);
      }
      void main(){
        vec2 q=(v-uC)*vec2(uAsp,1.); float r=length(q)+1e-4; vec2 d=q/r;
        float n=uNear, s=mix(.022,.25,n*n*(1.4-.4*n));
        float ray=vnoise(vec3(d*2.6,uTime*.13))*.65+vnoise(vec3(d*7.,uTime*.21+4.))*.45; ray=pow(ray,2.);
        float core=exp(-pow(r/s,2.));
        float halo=s/(r+s)*exp(-r/(s*2.6+.07));
        float beams=ray*exp(-r/(s*3.2+.06))*(.12+1.1*n);
        vec3 warm=mix(uB,vec3(1.,.60,.30),smoothstep(.05,.75,r));
        vec3 c=vec3(1.,.93,.80)*core*mix(5.,1.9,n)+warm*(halo*1.05+beams*.8)+uA*.045*exp(-r*2.)*(1.-.6*n);
        // some say that somebody was waiting
        float w=smoothstep(.40,.95,n);
        if(w>.001){
          vec2 g=q/mix(.12,.46,n); float a=0., t=uTime*.4;
          if(abs(g.x)<.95&&abs(g.y)<.75){
            a=max(a,person(g-vec2(-.05,-.56),.030,.02*sin(t)));
            a=max(a,person((g-vec2(.165,-.55))/.66,.042,.03*sin(t+1.))*.92);
            a=max(a,person((g-vec2(-.33,-.50))/.93,.044,.02*sin(t+2.))*.74);
            a=max(a,person((g-vec2(.40,-.51))/.95,.044,.02*sin(t+3.))*.78);
            a=max(a,person((g-vec2(-.60,-.42))/.80,.06,.02*sin(t+4.))*.42);
            a=max(a,person((g-vec2(.66,-.44))/.83,.06,.02*sin(t+5.))*.46);
          }
          c=mix(c,vec3(.62,.38,.20)+c*.10,a*w*.86);
        }
        gl_FragColor=vec4(c*uOn,0.);
      }`
  }))
  m.frustumCulled = false; m.renderOrder = 4; m.visible = false
  return { mesh: m, u }
}
