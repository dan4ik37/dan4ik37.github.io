// 🪐 Шар настоящей планеты для меню (js/features/entry.js): карту считает сам движок (js/globe — crates/d37-globe, real-moon-18 8b1012aa),
// здесь она только натянута на шар: свет, вода, облака, воздух. Игра для этого не загружается.
//   const b = await D37PlanetBall(canvas); b.show('cold', 4242) → card (profile — по нему и открывать мир, иначе планета будет другая); b.stop()
(() => {
  'use strict';
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;varying vec2 v;uniform sampler2D g,m;uniform float a,tilt,cover,haze;uniform vec3 air;
const float PI=3.14159265;
void main(){
  vec2 q=v*1.14;float d=length(q);vec3 L=normalize(vec3(-.55,.42,.72));
  if(d>1.){float k=exp(-(d-1.)*24.)*clamp(.45+dot(normalize(vec3(q,.0)),L),0.,1.)*(1.-smoothstep(1.08,1.14,d));gl_FragColor=vec4(air*k*haze,k*haze);return;}
  vec3 n=vec3(q,sqrt(max(0.,1.-d*d)));float c=cos(tilt),s=sin(tilt);vec3 o=vec3(c*n.x+s*n.y,-s*n.x+c*n.y,n.z);
  vec2 uv=vec2(atan(o.x,o.z)/(2.*PI)+a,acos(clamp(o.y,-1.,1.))/PI);
  vec3 ground=texture2D(g,uv).rgb;ground*=ground;vec4 w=texture2D(m,uv);
  float cloud=smoothstep(.15,.85,texture2D(m,uv+vec2(a*.12,0.)).g)*cover;
  float e=1./256.;vec2 slope=vec2(texture2D(m,uv+vec2(e,0.)).b-texture2D(m,uv-vec2(e,0.)).b,texture2D(m,uv+vec2(0.,e*2.)).b-texture2D(m,uv-vec2(0.,e*2.)).b)*(1.-w.r);
  float day=dot(n,L),lit=clamp(day+dot(slope,vec2(-1.,1.))*1.4*n.z,0.,1.);
  float glint=pow(max(dot(n,normalize(L+vec3(0.,0.,1.))),0.),160.)*w.r*(1.-cloud);
  vec3 col=mix(ground,vec3(.92),cloud)*(lit*1.5+.012)+vec3(1.,.93,.82)*glint*.4;
  float rim=pow(1.-n.z,3.);col=mix(col,air*clamp(day+.25,0.,1.),rim*haze*.8);
  float edge=1.-smoothstep(.992,1.,d);gl_FragColor=vec4(sqrt(col)*edge,edge);
}`;
  let lib = null;
  const load = () => lib || (lib = (async () => {
    if (!window.D37Globe) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = '/js/globe/globe.js'; s.onload = res; s.onerror = rej; document.head.append(s); });
    return D37Globe.open('/js/globe/globe.wasm');
  })().catch(e => { lib = null; throw e; }));
  const rgb = c => { const m = /^#?([0-9a-f]{6})$/i.exec(typeof c === 'string' ? c : ''); if (m) { const n = parseInt(m[1], 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; } return Array.isArray(c) && c.length >= 3 ? c.slice(0, 3).map(x => (x > 1 ? x / 255 : +x || 0)) : [.45, .68, 1]; };
  window.D37PlanetBall = async canvas => {
    const G = await load(), gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) throw new Error('no webgl');
    const pr = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(pr, s); }
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('planet shader: ' + gl.getProgramInfoLog(pr));
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
    const U = n => gl.getUniformLocation(pr, n), u = { a: U('a'), tilt: U('tilt'), cover: U('cover'), haze: U('haze'), air: U('air') };
    gl.uniform1i(U('g'), 0); gl.uniform1i(U('m'), 1);
    const tex = [0, 1].map(i => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; });
    let job = null, ready = false, raf = 0, t0 = performance.now(), dead = false;
    const draw = () => { gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(u.a, .5 + (performance.now() - t0) / 90000); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const tick = () => { raf = 0; if (dead || !canvas.isConnected) { b.stop(); return; } if (ready) draw(); if (document.documentElement.classList.contains('n-can-move')) raf = requestAnimationFrame(tick); };   // без движения — стоит
    const b = {
      show(kind, seed){
        if (job) job.stop();
        job = G.planet_card(kind, seed, { w: 512, onMap(m){
          if (dead) return;
          [m.ground, m.more].forEach((px, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, m.w, m.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(px.buffer)); });
          const c = m.card, air = c.air || null;
          gl.uniform1f(u.tilt, (+c.tilt_deg || 0) * Math.PI / 180); gl.uniform1f(u.cover, 1); gl.uniform1f(u.haze, air ? 1 : 0); gl.uniform3fv(u.air, rgb(air && air.colour));
          ready = true; if (!raf) tick();
        } });
        return job.card;
      },
      get ready(){ return job && job.ready; },
      stop(){ if (dead) return; dead = true; if (job) job.stop(); cancelAnimationFrame(raf); const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
    };
    return b;
  };
})();
