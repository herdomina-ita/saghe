/* L'illustrazione della pagina iniziale in movimento: la stessa immagine, deformata dolcemente dalla scheda grafica. */
const FR = `precision highp float;varying vec2 v;uniform sampler2D im;uniform float t;
#define N 17
uniform vec4 o[N];
float h(float n){return fract(sin(n*127.1)*43758.5453);}
float ell(vec2 p,vec2 c,vec2 r){vec2 d=(p-c)/r;return 1.-smoothstep(.55,1.,dot(d,d));}
void main(){
 vec2 p=v*900.,d=vec2(0.);
 for(int i=0;i<N;i++){vec4 q=o[i];vec2 e=p-q.xy;float l=length(e),w=1.-smoothstep(q.z,q.z*1.55,l);
  if(w>0.){float f=float(i),s=t*(.55+h(f)*.5)+h(f+9.)*6.28,a=sin(s*.8)*.07*q.w;vec2 m=vec2(cos(s*.6)*.35,sin(s))*q.w*9.;d+=w*(m+vec2(-e.y,e.x)*a*-1.);}}
 // capelli: ondeggiano verso le punte, il viso resta fermo
 float viso=ell(p,vec2(448.,150.),vec2(92.,120.)),cap=max(ell(p,vec2(338.,180.),vec2(125.,165.)),ell(p,vec2(540.,160.),vec2(110.,135.)))*(1.-viso);
 d+=cap*vec2(sin(t*1.1+p.y*.022)*4.2+sin(t*1.9+p.y*.05+p.x*.03)*1.6,sin(t*.9+p.x*.025)*2.4);
 // mantello e veste
 float ms=ell(p,vec2(780.,760.),vec2(190.,230.)),mz=ell(p,vec2(225.,800.),vec2(130.,200.)),ve=ell(p,vec2(500.,830.),vec2(230.,210.));
 d+=(ms*8.+mz*6.)*vec2(sin(t*1.15+p.y*.014+p.x*.008),sin(t*.9+p.x*.016)*.55)+ve*3.2*vec2(sin(t*.95+p.y*.012),0.);
 // respiro
 float re=ell(p,vec2(410.,300.),vec2(190.,170.));d+=re*(p-vec2(410.,330.))*.006*sin(t*1.25);
 vec3 c=texture2D(im,clamp((p-d)/900.,.001,.999)).rgb;
 // luce che corre lungo i cerchi dorati
 float y=max(c.r,c.g),oro=smoothstep(.72,.95,y)*smoothstep(.28,.48,c.r-c.b)*smoothstep(.0,.2,c.g-c.b);
 vec2 k=(p-vec2(455.,400.))/vec2(1.,.85);float an=atan(k.y,k.x),gi=pow(.5+.5*cos(an-t*.9),10.)+.6*pow(.5+.5*cos(an-t*.9+3.14),14.);
 c+=oro*smoothstep(230.,330.,length(k))*vec3(1.,.82,.4)*(gi*.6+.06*sin(t*2.));
 // cristallo in cima al bastone
 vec2 g=p-vec2(752.,95.);float gl=exp(-dot(g,g)/5200.),pu=.55+.45*sin(t*1.7);c+=vec3(1.,.78,.42)*gl*(.2+.34*pu);
 float ra=max(0.,1.-length(g)/190.);c+=vec3(1.,.8,.5)*ra*ra*.22*pu*pow(abs(sin(atan(g.y,g.x)*4.+t*.35)),6.);
 // pulviscolo nella luce
 for(int i=0;i<22;i++){float f=float(i),s=.018+h(f+3.)*.03;vec2 q=vec2(h(f)*900.+sin(t*.5+f*2.1)*26.,900.-mod(h(f+50.)*900.+t*s*900.,940.)+20.);float r=1.4+h(f+7.)*2.2,l=length(p-q);c+=vec3(1.,.86,.52)*exp(-l*l/(r*r*2.2))*(.45+.45*sin(t*2.+f*3.));}
 gl_FragColor=vec4(c,1.);}`;
// libri e pietre sospesi: centro, raggio, quanto si muovono
const O = [[145, 187, 66, 1.1], [122, 378, 68, 1], [826, 487, 46, .45], [216, 105, 27, 1], [629, 75, 48, .9], [813, 205, 19, .9], [743, 318, 42, .9], [685, 370, 15, .8], [789, 363, 17, .8], [765, 425, 40, .9], [155, 276, 20, .9], [203, 316, 31, 1], [206, 403, 9, .7], [62, 454, 13, .8], [79, 505, 14, .8], [828, 592, 24, 1], [725, 717, 40, 1.1]].flat();
let ferma = null;
export const anima = (fig, src) => {
  if (ferma) ferma(); if (!fig || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const c = document.createElement('canvas'), g = c.getContext('webgl', {antialias: false, alpha: false, powerPreference: 'low-power'}); if (!g) return; c.setAttribute('aria-hidden', 'true');
  let vivo = true, vista = true, id = 0, ult = 0; const oss = new IntersectionObserver(e => { vista = e[0].isIntersecting; if (vista) va(); }), t0 = performance.now(), vis = () => { if (!document.hidden) va(); };
  ferma = () => { vivo = false; cancelAnimationFrame(id); oss.disconnect(); document.removeEventListener('visibilitychange', vis); const e = g.getExtension('WEBGL_lose_context'); e && e.loseContext(); ferma = null; };
  let U; const giro = n => { id = 0; if (!vivo) return; if (!c.isConnected) { ferma && ferma(); return; } if (!vista || document.hidden) return; if (n - ult > 30) { ult = n; g.uniform1f(U, (n - t0) / 1000); g.drawArrays(g.TRIANGLES, 0, 3); } id = requestAnimationFrame(giro); }, va = () => { if (!id && vivo && U) id = requestAnimationFrame(giro); };
  const im = new Image(); im.onload = () => { if (!vivo) return; const s = Math.min(900, Math.max(320, Math.round(fig.clientWidth * .62 * Math.min(2, devicePixelRatio || 1)))); c.width = c.height = s; g.viewport(0, 0, s, s);
    const P = g.createProgram(); for (const [t, x] of [[g.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}'], [g.FRAGMENT_SHADER, FR]]) { const h = g.createShader(t); g.shaderSource(h, x); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) { console.warn(g.getShaderInfoLog(h)); return; } g.attachShader(P, h); } g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) return; g.useProgram(P);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const a = g.getAttribLocation(P, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
    g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, im); for (const [k, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v);
    g.uniform4fv(g.getUniformLocation(P, 'o'), new Float32Array(O)); U = g.getUniformLocation(P, 't'); g.uniform1f(U, 0); g.drawArrays(g.TRIANGLES, 0, 3); fig.append(c); oss.observe(c); va(); };
  document.addEventListener('visibilitychange', vis); im.src = src; return () => ferma && ferma();
};
