// An eye made of light. v: -1..1 over its plane, look: where it turns, lid: 0 closed .. 1 open, fine: how much there is to see in the iris.
// Needs vnoise2. Gives light in rgb and cover in a.
export const EYE = /* glsl */`
  vec4 eye(vec2 v,vec2 look,float lid,vec3 tint,float fine){
    float bow=1.-v.x*v.x, up=.90*pow(max(bow,0.),1.15)*lid, down=-.74*pow(max(bow,0.),1.35)*mix(.18,1.,lid)-.02*bow; // the upper lid does most of the moving
    up=max(up,down+.012); float d=min(up-v.y,v.y-down), in1=smoothstep(0.,.07,d)*step(0.,bow), aa=fwidth(v.y)*1.2;
    float edge=exp(-pow(abs(d)/(.035+aa),2.))*smoothstep(0.,.22,bow);
    vec2 q=vec2(v.x*1.75,v.y)-look; float r=length(q), a=atan(q.y,q.x), R=.66;
    float fib=vnoise2(vec2(a*7.+sin(a)*2.,r*2.5))*.6+vnoise2(vec2(a*19.+cos(a)*3.,r*5.))*.4; fib=mix(.55,fib,fine);
    float iris=smoothstep(R,R-.06,r)*smoothstep(.16,.27,r), limb=smoothstep(R-.20,R,r);
    vec3 c=tint*.10*smoothstep(1.7,.4,r);
    c+=mix(tint,vec3(1.,.95,.84),smoothstep(.5,.2,r)*.6)*iris*(.30+1.7*fib*fib)*(1.-.75*limb);
    c+=vec3(1.,.94,.82)*exp(-r*r*46.)*2.6; // the light itself, coming out through the pupil
    c*=1.-.55*smoothstep(.35,0.,up-v.y)*lid;
    return vec4(c*in1+tint*edge*(.45+.5*fine),max(in1,edge*.8));
  }`
