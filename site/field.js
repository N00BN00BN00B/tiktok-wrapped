// The glowing contour field behind every story. One shader, nine shapes, morphing between them and pulsing on the beat.
const hex = c => [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16)), K = "#171717";
export const PAL = {
  iris: [[0, K], [.2, "#1d1833"], [.33, "#4d39ae"], [.45, "#86b8f5"], [.55, "#d9f6f0"], [.65, "#5f8d1c"], [.75, "#d2f0dc"], [.87, "#ffc763"], [1, "#ffd07a"]],
  coral: [[0, K], [.2, "#3b4a19"], [.31, "#6f7f2c"], [.43, "#fb6a60"], [.57, "#9a90ff"], [.72, "#d5fbfb"], [.88, "#4ccbce"], [1, "#3fbfc4"]],
  acid: [[0, K], [.18, "#3a1c1f"], [.33, "#a84a48"], [.45, "#22d45e"], [.58, "#4f8cf0"], [.74, "#b5f0fa"], [.9, "#b3abf5"], [1, "#c7c1ff"]],
  night: [[0, K], [.25, "#221c46"], [.42, "#4f3fc4"], [.58, "#8f86ff"], [.72, "#a9dcff"], [.86, "#e6fbff"], [1, "#ffd07a"]],
};
export const ORDER = Object.keys(PAL);
const LUT = Object.fromEntries(ORDER.map(k => { const s = PAL[k], a = new Uint8Array(1024); for (let i = 0; i < 256; i++) { const x = i / 255; let j = 1; while (j < s.length - 1 && s[j][0] < x) j++; const [x0, c0] = s[j - 1], [x1, c1] = s[j], f = Math.min(1, Math.max(0, (x - x0) / (x1 - x0))), e = f * f * (3 - 2 * f), A = hex(c0), B = hex(c1); for (let q = 0; q < 3; q++) a[i * 4 + q] = A[q] + (B[q] - A[q]) * e; a[i * 4 + 3] = 255; } return [k, a]; }));

// Same colours on the CPU: draw anything in white on black and it comes back glowing.
export const thermal = (w, H, pal, draw, { blur = .03, gain = 1.25, grain = 16 } = {}) => {
  const c = document.createElement("canvas"); c.width = w; c.height = H; const g = c.getContext("2d", { willReadFrequently: true }); g.fillStyle = "#000"; g.fillRect(0, 0, w, H); g.fillStyle = g.strokeStyle = "#fff"; draw(g, w, H);
  const im = g.getImageData(0, 0, w, H), d = im.data, n = w * H; let a = new Float32Array(n), b = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = d[i * 4] / 255;
  const r = Math.max(1, Math.round(blur * w)), pass = (src, dst, len, lines, step, jump) => { for (let l = 0; l < lines; l++) { const o = l * jump; let s = 0; for (let k = -r; k <= r; k++) s += src[o + Math.min(len - 1, Math.max(0, k)) * step]; for (let k = 0; k < len; k++) { dst[o + k * step] = s / (2 * r + 1); s += src[o + Math.min(len - 1, k + r + 1) * step] - src[o + Math.max(0, k - r) * step]; } } };
  for (let k = 0; k < 2; k++) { pass(a, b, w, H, 1, w); pass(b, a, H, w, w, 1); }
  const L = LUT[pal]; for (let i = 0; i < n; i++) { const v = Math.min(255, Math.max(0, a[i] * gain * 255 | 0)) * 4, z = (Math.random() - .5) * grain; d[i * 4] = L[v] + z; d[i * 4 + 1] = L[v + 1] + z; d[i * 4 + 2] = L[v + 2] + z; }
  g.putImageData(im, 0, 0); return c;
};
export const wash = (w, H, pal, seed = 1, { hole = 0 } = {}) => thermal(w, H, pal, (g, w, H) => {
  const s = 4, W = Math.ceil(w / s), h = Math.ceil(H / s), t = document.createElement("canvas"); t.width = W; t.height = h; const q = t.getContext("2d"), im = q.createImageData(W, h), m = Math.min(W, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) { const u = (x - W / 2) / m, v = (y - h / 2) / m, a = u * Math.cos(seed) - v * Math.sin(seed), b = u * Math.sin(seed) + v * Math.cos(seed); let e = .5 + .5 * Math.sin(3.2 * a + 2.1 * Math.sin(2.6 * b + seed * 3) + 1.4 * Math.sin(1.7 * a - 3.1 * b + seed)); if (hole) e *= Math.min(1, Math.max(0, (Math.hypot((x / W - .5) * 2, (y / h - .5) * 2) - .35) / .7)) ** hole; const i = (y * W + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = e * 255; im.data[i + 3] = 255; }
  q.putImageData(im, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(t, 0, 0, w, H);
}, { blur: .012, gain: 1 });

const FRAG = `precision highp float;
uniform vec2 R; uniform float T,B,E,M,O; uniform vec4 A,Z; uniform vec4 X; uniform sampler2D P,D,W;
// A and Z are (shape, palette, hole, value) for the outgoing and incoming story, X is the map box in pixels
vec2 hh(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return -1.+2.*fract(sin(p)*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(dot(hh(i),f),dot(hh(i+vec2(1,0)),f-vec2(1,0)),u.x),mix(dot(hh(i+vec2(0,1)),f-vec2(0,1)),dot(hh(i+vec2(1,1)),f-vec2(1,1)),u.x),u.y);}
float shape(float s,vec2 p,vec2 e,float val){
  if(s<.5){vec2 q=p*1.7;q+=.4*vec2(ns(q*1.1+T*.06),ns(q*1.1+7.3-T*.05));return .46+1.05*ns(q*1.2+vec2(T*.05,-T*.04)+3.);}
  if(s<1.5){float c=cos(.55),k=sin(.55);vec2 q=vec2(c*p.x+k*p.y,-k*p.x+c*p.y);q*=vec2(.72,1.5);q+=.09*vec2(ns(p*2.+T*.1),ns(p*2.+4.-T*.08));float r=length(q);return (.5+.5*sin(r*13.-T*.9-atan(q.y,q.x)))*(1.-smoothstep(.45,1.15,r));}
  if(s<2.5){float d=length(vec2(p.x*.75,(e.y+.1-abs(p.y))*2.));return (.5+.5*sin(d*14.-T*1.2+.6*ns(p*2.+T*.1)))*exp(-d*1.5)*1.7;}
  if(s<3.5){vec2 q=p/.37;float r=dot(q,q);if(r>1.)return .5*exp(-(sqrt(r)-1.)*7.);float z=sqrt(1.-r);vec3 n=vec3(q,z);float c=cos(T*.12),k=sin(T*.12);n=vec3(c*n.x+k*n.z,n.y,-k*n.x+c*n.z);float v=ns(n.xy*1.7+n.z*1.4+2.)+.5*ns(n.yz*3.6+n.x*2.);return smoothstep(-.12,.42,v)*(.45+.5*z)*smoothstep(.0,.75,sqrt(r)+.25)+pow(1.-z,2.5)*.6;}
  if(s<4.5){return .4+1.15*ns(vec2(p.x*4.+.5*ns(p*1.6+T*.05),p.y*.8-O))*smoothstep(1.4,.2,abs(p.y)/e.y*.6);}
  if(s<5.5){float Rr=R.x<R.y?.6:.47;vec2 q=p/vec2(.8,1.04);float r=length(q)/Rr,a=atan(q.x,q.y);r/=1.+.026*sin(2.*a+3.4*r)+.02*sin(3.*a-4.*r+1.);if(r>1.)return 0.;float k=r*(NW-1.),v=texture2D(W,vec2((1.+fract(a/6.2831853)*96.)/98.,k/NW)).r;float g=.5+.5*cos(6.2831853*(k-.5));float w=exp(-pow((r-fract(T*.16)*1.4)*6.,2.));return pow(v,.5)*(.3+.85*g)*(.82+.3*w)*smoothstep(1.,.97,r)*val;}
  if(s<6.5){vec2 q=(p+e)*min(R.x,R.y);q=(q-X.xy)/X.zw;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return 0.;float v=texture2D(D,vec2(q.x,1.-q.y)).r;vec2 k=smoothstep(vec2(0),vec2(.012,.02),q)*smoothstep(vec2(0),vec2(.012,.02),1.-q);return v*k.x*k.y*step(1.-q.y,val*1.05);}
  if(s<7.5){p.y-=.05;float r=length(p),a=fract(atan(p.x,p.y)/6.2831853);float t=abs(r-.275)/.065;float on=smoothstep(.004,-.004,a-val);float c=exp(-t*t*t*1.1);return c*mix(.36,1.,on)+.10*exp(-t*.9);}
  float r=length(p);vec2 u=normalize(p+1e-4);return smoothstep(.02,.55,ns(u*5.+r*.5)+.35*ns(vec2(r*5.-T*1.1,u.x*4.)))*smoothstep(.12,.62,r)*1.1;}
vec3 pal(float s,float h){return texture2D(P,vec2(clamp(h,.002,.998),(s+.5)/4.)).rgb;}
float field(vec4 S,vec2 p,vec2 e){float h=shape(S.x,p,e,S.w);float m=smoothstep(.3,1.1,length(p/e*(R.x<R.y?vec2(.4,1.12):vec2(.95,1.))));return h*mix(1.,m,S.z);}
void main(){float mn=min(R.x,R.y);vec2 p=(gl_FragCoord.xy-.5*R)/mn,e=.5*R/mn;
  float h=mix(field(A,p,e),field(Z,p,e),M);h*=1.+.10*B+.10*E;
  vec3 c=mix(pal(A.y,h),pal(Z.y,h),M);float g=fract(sin(dot(gl_FragCoord.xy+fract(T)*61.,vec2(12.9898,78.233)))*43758.5453)-.5;
  c+=g*(.05+.11*dot(c,vec3(.333)));gl_FragColor=vec4(c,1);}`;

export const mount = (canvas, { days, rows, weeks }) => {
  const ridges = weeks.length / 98;
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "high-performance" }); if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}")); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG.replaceAll("NW", ridges.toFixed(1)))); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, "a"); gl.vertexAttribPointer(gl.getAttribLocation(pr, "a"), 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries("RTBEMOAZXPDW".split("").map(k => [k, gl.getUniformLocation(pr, k)]));
  const tex = (u, loc, w, h, f, data) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, f, w, h, 0, f, gl.UNSIGNED_BYTE, data); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.uniform1i(loc, u); };
  const pal = new Uint8Array(4096); ORDER.forEach((k, i) => pal.set(LUT[k], i * 1024)); tex(0, U.P, 256, 4, gl.RGBA, pal); tex(1, U.D, 96, rows, gl.LUMINANCE, days); tex(2, U.W, 98, ridges, gl.LUMINANCE, weeks);
  let from = [0, 0, 1, 0], to = [0, 0, 1, 0], at = -9;
  return {
    off: 0, box: [0, 0, 1, 1], set val(v) { to[3] = v; },
    go: s => { from = to; to = [s.shape, ORDER.indexOf(s.pal), s.hole ?? 1, s.val ?? 1]; at = performance.now(); },
    draw(t, beat, energy, still) {
      const w = canvas.clientWidth, h = canvas.clientHeight, k = Math.min(1, 1920 / Math.max(w, h)); if (canvas.width !== Math.round(w * k) || canvas.height !== Math.round(h * k)) { canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); }
      gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(U.R, canvas.width, canvas.height); gl.uniform1f(U.T, t); gl.uniform1f(U.B, beat); gl.uniform1f(U.E, energy); gl.uniform1f(U.O, this.off);
      const x = still ? 1 : Math.min(1, (performance.now() - at) / 1100); gl.uniform1f(U.M, x * x * (3 - 2 * x)); gl.uniform4fv(U.A, from); gl.uniform4fv(U.Z, to); const [a, b, c, d] = this.box; gl.uniform4f(U.X, a * k, (h - b - d) * k, c * k, d * k); gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
};
