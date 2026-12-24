// The start screen's thumbprint: 70,000 points that can also be a portal, a progress ring or nothing at all.
const VERT = `#version 300 es
precision highp float;
uniform float t,m,seen,prog,bad,glow,px; uniform vec2 R; uniform vec2 a,z; uniform vec3 ca,cz; out vec3 C;
// a and z are (shape, how flat the ring lies), ca and cz are (middle x, middle y, size), all for the old and the new shape
float hh(float n){return fract(sin(n*12.9898)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
mat2 rot(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
float r1,r2,r3,r4;
// xyz and brightness
vec4 finger(){
  float J=25.,j=floor(sqrt(r1)*J),r=(j+.5+(r3-.5)*.42)/J,an=r2*6.2832; vec2 d=vec2(sin(an),cos(an));
  r+=(.016*sin(an*3.+1.3)+.022*sin(an*2.-j*.16))*smoothstep(.1,.6,r);
  vec2 q=vec2(d.x*r*.735,d.y*r); q.y-=(1.-r)*(1.-r)*.16; if(q.y<0.)q.y*=.9;
  float skin=smoothstep(.22,.40,ns(vec2(j*3.7,an*r*7.)))*(.55+.45*smoothstep(.3,.7,ns(q*34.)));
  float wave=sin(r*15.-t*1.9+1.3*sin(an*2.+t*.4)),dome=sqrt(max(0.,1.-r*r));
  vec3 P=vec3(q,.44*dome-.2+.045*wave);
  float light=.38+.95*pow(max(0.,.5+.5*wave),2.); light*=.62+.85*pow(max(0.,.5+.5*sin(an+t*.7)),2.);
  P.xz*=rot(.38*sin(t*.42)); P.yz*=rot(-.22+.14*sin(t*.31));
  return vec4(P*.92,skin*light*(.5+.6*smoothstep(-.35,.35,P.z)));
}
vec4 ring(float lie){
  float w=pow(max(0.,r3),2.2),r=.70+.42*w,an=r2*6.2832,go=an+t*(.95-.6*w)+3.*w; vec3 P=vec3(cos(go)*r,(r4-.5)*.03+.05*w*sin(go*3.+t),sin(go)*r);
  float arm=pow(max(0.,.5+.5*cos(3.*go-t*1.4+7.*w)),1.8),l=(1.-w)*(.35+1.1*arm);
  float at=fract(.25-atan(-P.z,P.x)/6.2832); l*=mix(1.,at<prog?1.9:.16,step(0.,prog));
  P.yz*=rot(lie); return vec4(P,l);
}
vec4 shape(vec2 s){return s.x<.5?finger():s.x<1.5?ring(s.y):vec4((vec3(r1,r2,r3)-.5)*.02,.4);}
void main(){
  float id=float(gl_VertexID); r1=hh(id+.11); r2=hh(id+.37); r3=hh(id+.71); r4=hh(id+.93);
  float k=clamp(m*1.5-r4*.5,0.,1.); k=k*k*k*(k*(k*6.-15.)+10.); float mid=k*(1.-k)*4.;
  vec4 A=shape(a),Z=shape(z),P=mix(A,Z,k); P.xy*=rot(mid*.8*(r3-.3)); P.xyz*=1.+mid*.35*(r1-.4);
  vec3 c=mix(ca,cz,smoothstep(0.,1.,m)); float mn=min(R.x,R.y),per=1./(1.-P.z*.38);
  P.x+=bad*.05*sin(t*46.+P.y*3.); vec2 s=(P.xy*per*c.z*mn+c.xy*R)/(.5*R);
  float l=P.w*seen*(1.+2.6*smoothstep(.4,.95,c.z)); vec3 col=mix(vec3(.16,.12,.85),vec3(.42,.66,1.),smoothstep(.12,.55,P.w)); col=mix(col,vec3(1.,.80,.52),smoothstep(.62,1.15,P.w));
  col=mix(col,vec3(1.,.30,.22)*(.5+P.w),min(1.,bad*1.4));
  float edge=smoothstep(-.02,.16,s.y*.5+.5); gl_Position=vec4(s,0,1);
  C=col*l*edge*mix(.62,.020,glow); gl_PointSize=mix(px*(1.05+1.1*r4*r4)*per,px*44.,glow);
}`;
const FRAG = `#version 300 es
precision highp float; in vec3 C; out vec4 O; void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);O=vec4(C*max(0.,exp(-d*2.4)-.09),1);}`;
const AT = { print: [0, 0, 0, .2, .295], portal: [1, .42, 0, .19, .30], ring: [1, 1.42, 0, .19, .27], big: [0, 0, 0, 0, .95], away: [2, 0, 0, .19, .1] };

export const print = (canvas, calm) => {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false }); if (!gl) return null;
  const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(o)); return null; } gl.attachShader(pr, o); }
  gl.linkProgram(pr); gl.useProgram(pr); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  const U = Object.fromEntries("t m seen prog bad glow px R a z ca cz".split(" ").map(k => [k, gl.getUniformLocation(pr, k)])), many = Math.min(innerWidth, innerHeight) < 600 ? 45000 : 70000;
  let from = "away", to = "away", at = -9e9, bad = -9e9, want = 0, prog = 0, on = true, born = performance.now(), last = born;
  const draw = now => {
    if (!on) return; const k = Math.min(2, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * k), h = Math.round(canvas.clientHeight * k); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const s = (now - born) / 1000, m = calm ? 1 : Math.min(1, (now - at) / 1500), mix = (c, x) => { gl.uniform2f(U[c], x[0], x[1]); gl.uniform3f(U["c" + c], x[2], x[3], x[4]); };
    prog += (want - prog) * (1 - Math.exp(-(now - last) / 260)); last = now;
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(U.R, w, h); gl.uniform1f(U.t, calm ? 2 : s + 2); gl.uniform1f(U.m, m); gl.uniform1f(U.px, Math.max(1.2, Math.min(w, h) / 640)); gl.uniform1f(U.prog, to === "ring" || (from === "ring" && m < 1) ? prog : -1);
    gl.uniform1f(U.seen, (to === "away" ? 1 - m : 1) * Math.min(1, s / .8)); gl.uniform1f(U.bad, calm ? 0 : Math.exp(-(now - bad) / 420) * (now > bad)); mix("a", AT[from]); mix("z", AT[to]);
    gl.uniform1f(U.glow, 0); gl.drawArrays(gl.POINTS, 0, many); gl.uniform1f(U.glow, 1); gl.drawArrays(gl.POINTS, 0, 1800); requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
  return { to(s, wrong) { if (wrong) bad = performance.now(); if (s === to) return; const now = performance.now(), left = 1 - Math.min(1, (now - at) / 1500); at = s === from ? now - left * 1500 : now; from = to; to = s; if (s === "ring") prog = want = 0; }, progress(x) { want = x; }, stop() { on = false; } };
};
