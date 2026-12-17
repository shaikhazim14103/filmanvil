// The joins between two shots. Each one is the body of `vec3 go(vec2 u, float p)`: u is the place in the frame (0–1, y down), p runs 0→1.
// a(u) is the shot that leaves, b(u) the one that arrives; both mirror at their edges, so a push or a spin never drags a smeared border.
// asp = width/height, dir = the direction of travel, hue = the accent colour, seed = this join's own number.
export const COMMON = `
float h1(float n){return fract(sin(n*127.1+311.7)*43758.5453);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float v=0.,k=.5;for(int i=0;i<5;i++){v+=k*ns(p);p=mat2(.8,.6,-.6,.8)*p*2.03+7.1;k*=.5;}return v;}
float hump(float p){return 4.*p*(1.-p);}
float io(float p){return p<.5?4.*p*p*p:1.-pow(-2.*p+2.,3.)*.5;}
mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
`;
export const T = {
  dissolve: { dur: .6, glsl: `return mix(a(u),b(u),smoothstep(0.,1.,p));` },
  push: { dur: .6, glsl: `float e=io(p);vec2 d=dir*e;vec2 q=u+d;bool n=any(lessThan(q,vec2(0)))||any(greaterThan(q,vec2(1)));return n?b(q-dir):a(q);` },
  wipe: { dur: .6, glsl: `float e=io(p)*1.04-.02;float x=dot(u-.5,dir)+.5;x=1.-x;float k=smoothstep(e+.004,e-.004,x);
    vec3 c=mix(a(u),b(u),k);return c+hue*exp(-abs(x-e)*90.)*hump(p)*.9;` },
  whip: { dur: .45, glsl: `float e=io(p),v=hump(p)*hump(p);vec3 c=vec3(0);for(int i=0;i<24;i++){float f=(float(i)+h2(u*911.+seed))/24.-.5;
    vec2 q=u+dir*(e*2.+f*v*.55);c+=e<.5?a(q):b(q-dir*2.);}return c/24.;` },
  zoom: { dur: .5, glsl: `float e=io(p),v=hump(p);vec3 c=vec3(0);float za=1.+e*3.,zb=.4+.6*e;for(int i=0;i<20;i++){float f=1.+((float(i)+h2(u*733.+seed))/20.-.5)*v*.5;
    vec2 q=(u-.5)*f;c+=p<.5?a(q/za+.5):b(q/zb+.5);}return c/20.*(1.+.35*pow(v,6.));` },
  spin: { dur: .55, glsl: `float e=io(p),v=hump(p);vec3 c=vec3(0);vec2 q=(u-.5)*vec2(asp,1.);for(int i=0;i<20;i++){float f=((float(i)+h2(u*577.+seed))/20.-.5)*v*.5;
    vec2 m=rot(3.14159*(p<.5?e:e-1.)+f)*q*(1.-.35*v)/vec2(asp,1.)+.5;c+=p<.5?a(m):b(m);}return c/20.;` },
  flash: { dur: .4, glsl: `float k=smoothstep(0.,.42,p)*(1.-smoothstep(.45,1.,p));vec3 c=p<.44?a((u-.5)*(1.-.04*p)+.5):b((u-.5)*(.96+.04*p)+.5);return c*(1.+k*2.5)+k*k*1.1;` },
  glitch: { dur: .45, glsl: `float v=hump(p),k=floor(p*14.)+seed;float line=floor(u.y*46.);float s=(h2(vec2(line,k))-.5)*step(.55,h2(vec2(floor(u.y*9.),k+3.)))*.3*v;
    vec2 bl=floor(u*vec2(10.*asp,10.));float on=step(1.-.3*v,h2(bl+k*1.7));vec2 q=u+vec2(s,0)+on*(vec2(h2(bl+k),h2(bl+k+9.))-.5)*.25;float r=.02*v+.03*on*v;
    bool n=h2(bl*.37+k*.11)<smoothstep(.25,.75,p);vec3 c=n?vec3(b(q+vec2(r,0)).r,b(q).g,b(q-vec2(r,0)).b):vec3(a(q+vec2(r,0)).r,a(q).g,a(q-vec2(r,0)).b);
    return c*(1.-.12*v*step(.5,fract(u.y*180.)));` },
  split: { dur: .5, glsl: `float v=hump(p),k=smoothstep(.3,.7,p);vec2 d=(u-.5)*.16*v;vec3 c;for(int i=0;i<3;i++){vec2 q=u+d*float(i-1);vec3 m=mix(a(q),b(q),k);c[i]=m[i];}return c*(1.+.25*v);` },
  burn: { dur: .9, glsl: `float n=fb(u*vec2(asp,1.)*3.2+seed)*.75+ns(u*vec2(asp,1.)*38.)*.08+.1;float e=mix(-.12,1.02,p);float k=n-e;vec3 A=a(u),B=b(u);
    float ch=smoothstep(.12,.0,k);A*=1.-.9*ch;float rim=exp(-abs(k)*55.);vec3 fire=mix(vec3(1.,.22,.03),vec3(1.,.85,.45),rim);
    return mix(B,A,step(0.,k))+fire*rim*1.9+vec3(1.,.4,.1)*exp(-abs(k)*14.)*.35*step(0.,k);` },
  warp: { dur: .8, glsl: `vec2 w=vec2(fb(u*3.+seed),fb(u*3.+seed+5.3))-.5;float n=fb(u*vec2(asp,1.)*2.6+w*2.2+seed)*1.15-.07;float e=smoothstep(0.,1.,p);
    float k=smoothstep(e-.1,e+.1,n);k=mix(k,0.,smoothstep(.92,1.,p));k=mix(k,1.,1.-smoothstep(0.,.08,p));return mix(b(u-w*.5*(1.-e)),a(u+w*.5*e),k);` },
  iris: { dur: .7, glsl: `vec2 q=(u-.5)*vec2(asp,1.);float R=length(vec2(asp,1.))*.5,d=length(q),r=io(p)*(R+.06)-.03;float k=smoothstep(r+.003,r-.003,d);
    vec3 A=a(u+normalize(q+1e-5)*exp(-abs(d-r)*16.)*-.04*hump(p));return mix(A,b((u-.5)*mix(.8,1.,p)+.5),k)+hue*(exp(-abs(d-r)*70.)+.3*exp(-abs(d-r)*16.))*min(1.,hump(p)*2.);` },
  ripple: { dur: .8, glsl: `vec2 q=(u-.5)*vec2(asp,1.);float d=length(q),f=io(p)*1.5;float w=sin((d-f)*46.)*exp(-abs(d-f)*7.)*hump(p);vec2 o=normalize(q+1e-5)*w*.045/vec2(asp,1.);
    return mix(a(u+o),b(u+o),smoothstep(f+.08,f-.12,d)*step(.001,p))+max(0.,w)*.16;` },
  leak: { dur: .9, glsl: `float v=pow(hump(p),1.2);vec2 c=mix(vec2(-.35,.2),vec2(1.35,.75),p);float g=exp(-length((u-c)*vec2(asp*.55,1.))*2.1)*v;float s=exp(-abs(dot(u-c,vec2(.35,1.)))*5.)*v*.5*(.6+.4*fb(u*2.+p+seed));
    vec3 m=mix(a(u),b(u),smoothstep(.25,.75,p));return 1.-(1.-clamp(m,0.,1.))*(1.-clamp(vec3(1.,.5,.17)*g*1.5+vec3(1.,.22,.3)*s,0.,1.));` },
  dip: { dur: 1, glsl: `return p<.5?a(u)*(1.-smoothstep(0.,.4,p)):b(u)*smoothstep(.6,1.,p);` },
  pass: { dur: .6, glsl: `float x=.5-dot(u-.5,dir);float q=p*2.3-.65;float y=dot(u,abs(dir.yx));float bend=.09*sin(y*3.1+seed)+.05*fb(vec2(y*2.5,seed));float d=x-q-bend;
    float k=smoothstep(.62,.4,abs(d));vec3 c=d>0.?a(u):b(u);vec3 body=vec3(.035,.028,.028)+.05*hue*smoothstep(.1,.5,abs(d))+.02*fb(u*3.+seed);return mix(c,body,k);` },
  pixels: { dur: .6, glsl: `float v=hump(p);float n=exp2(floor(mix(8.6,3.6,pow(v,.7))));vec2 g=vec2(n*asp,n);if(v<.06)return p<.5?a(u):b(u);vec2 c=floor(u*g);vec3 s=vec3(0);for(int i=0;i<25;i++){vec2 q=(c+(vec2(i%5,i/5)+.5)/5.)/g;s+=mix(a(q),b(q),smoothstep(.35,.65,p));}return s/25.*(1.+.12*v*(h2(c)-.5));` },
  tiles: { dur: .9, glsl: `vec2 g=vec2(floor(6.*asp+.5),6.),c=floor(u*g),f=fract(u*g)-.5;float del=(dot((c+.5)/g-.5,dir)*-.5+.5)*.5+h2(c+seed)*.12;float e=io(clamp((p*1.12-del)/.5,0.,1.));
    float th=e*3.14159,cs=cos(th);vec2 q=f;q.x/=max(abs(cs),.001);if(abs(q.x)>.5)return vec3(.015);vec2 m=(c+.5+q)/g;vec3 col=cs>0.?a(m):b(m);return col*(.45+.55*abs(cs))+pow(1.-abs(cs),3.)*.12*step(.02,e)*step(e,.98);` },
};
// "look": the colours of one shot. l.x = its number (0 = none), l.y = how bright a camera flash is right now.
export const LOOKS = ['red', 'bw', 'warm', 'cold', 'night', 'film'];
export const LOOK = `
vec3 look(vec3 c,vec2 l,vec2 v){float y=dot(c,vec3(.299,.587,.114));vec2 q=v-.5;float vg=1.-dot(q,q)*.9;
 if(l.x>.5&&l.x<1.5){float k=smoothstep(.12,.62,y);c=vec3(1.,.02,.015)*k*1.05*vg+vec3(.6,.5,.42)*smoothstep(.5,.95,y)*.8;}
 else if(l.x>1.5&&l.x<2.5){y=mix(y,smoothstep(.02,.96,y),.7);c=vec3(y)*vg;}
 else if(l.x>2.5&&l.x<3.5){c=mix(vec3(y),c,1.1)*vec3(1.09,1.,.84);c=mix(c,smoothstep(0.,1.,c),.4)*vg+vec3(.02,.008,0.);}
 else if(l.x>3.5&&l.x<4.5){c=mix(vec3(y),c,.82)*vec3(.88,1.,1.14);c=mix(c,smoothstep(0.,1.,c),.45)*vg;}
 else if(l.x>4.5&&l.x<5.5){c=mix(vec3(y),c,.5)*vec3(.34,.48,.8);c=mix(c,c*c*1.5,.35)*vg;}
 else if(l.x>5.5){c=mix(c,smoothstep(0.,1.,c),.6);c=mix(vec3(y),c,.92);c+=mix(vec3(-.012,.012,.028),vec3(.035,.012,-.03),smoothstep(.15,.8,y));c*=vg;}
 return c+l.y*(.55+c*1.6);}`;
export const DIR = { left: [1, 0], right: [-1, 0], up: [0, 1], down: [0, -1] };   // the way the picture travels
