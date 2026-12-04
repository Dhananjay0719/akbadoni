// A portrait, first cut as a banknote engraving and then developing into the photograph,
// outwards from the face. Under the pointer it turns back into an engraving. Plain <img> when
// WebGL is unavailable. Works for cut-outs (transparent background) and for full photographs.
import { useEffect, useRef } from 'react';
import { finePointer, gsap, onStage, reducedMotion } from '../lib/motion';

const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FRAG = `
precision highp float;
varying vec2 v;
uniform sampler2D uTex;
uniform vec2 uRes;      // css px
uniform float uDpr;
uniform float uCut;     // 0..1 the burin cutting the plate
uniform float uShow;    // 0..1 photograph developing
uniform vec3 uLens;     // x, y, radius in css px
uniform float uOut;     // 0..1 scrolled away → back to engraving
uniform float uTime;
uniform vec2 uFace;    // where the face is, as a fraction of the picture

float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.6+noise(p*2.3)*.28+noise(p*5.1)*.12;}
float line(float c,float w){float f=abs(fract(c)-.5)*2.;float aa=.22/max(uDpr,1.);return smoothstep(w+aa,w-aa,f);}

void main(){
  vec2 uv=vec2(v.x,1.-v.y);
  vec4 t=texture2D(uTex,uv);
  vec2 px=uv*uRes;
  vec3 c=t.a>.003?t.rgb/t.a:vec3(0.);
  float l=dot(c,vec3(.299,.587,.114));
  float light=smoothstep(.05,.92,l);

  // Engraved lines bend with the tone, as if following the form.
  float bend=(l-.4)*7.;
  float wave=2.4*sin(px.x*.021+uTime*.15)+1.4*sin(px.x*.053);
  float a1=line((px.y+bend+wave)/4.6,pow(light,.72)*.98);
  float a2=line((px.x*.62+px.y*.78+bend*.7)/5.2,max(0.,light-.46)*1.15);
  float a3=line((px.x*.66-px.y*.75)/5.6,max(0.,.16-l)*1.6*step(.02,l));
  float ink=max(max(a1,a2*.75),a3*.4);
  vec3 gold=mix(vec3(.56,.42,.19),vec3(.99,.92,.74),light);
  vec4 plate=vec4(gold*ink,ink)*t.a;

  // the burin travels across the plate
  float front=uCut*1.35-.15;
  float n=fbm(px*.012);
  float cut=smoothstep(front+.02,front-.10,uv.x*.35+uv.y*.65+(n-.5)*.22);
  plate*=cut;

  // photograph develops outwards from the face
  float d=distance(px,uRes*uFace)/uRes.y;
  float dev=smoothstep(uShow*1.35+.02,uShow*1.35-.22,d+(n-.5)*.30);
  float lens=0.;
  float ring=0.;
  if(uLens.z>1.){
    float r=distance(px,uLens.xy)+(n-.5)*10.;
    lens=smoothstep(uLens.z,uLens.z-26.,r);
    ring=smoothstep(2.,0.,abs(distance(px,uLens.xy)-uLens.z))*.6;
  }
  float photo=dev*(1.-lens)*(1.-smoothstep(.0,1.,uOut));
  vec4 col=mix(plate,t,photo);
  // a thread of light at the developing edge
  float edge=smoothstep(.0,.5,dev)*smoothstep(1.,.5,dev);
  col.rgb+=gold*edge*.35*t.a*ink;
  col.rgb+=vec3(.95,.85,.6)*ring*.5; col.a=max(col.a,ring*.5);
  gl_FragColor=col;
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
}

const CUTOUT = {
  src: '/images/portrait/hero-1080.webp',
  srcSet: '/images/portrait/hero-720.webp 720w, /images/portrait/hero-1080.webp 1080w, /images/portrait/hero-1580.webp 1580w',
  sizes: '(min-width: 1024px) 46vw, 92vw',
  width: 1580,
  height: 2030,
  face: [0.44, 0.21],
  fit: 'object-contain object-bottom',
};

export default function EngravedPortrait({ alt, className = '', controls, image = CUTOUT }) {
  const canvasRef = useRef(null);
  const imgRef = useRef(null);
  const [faceX, faceY] = image.face;

  useEffect(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (reducedMotion()) return undefined;
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
    if (!gl) return undefined;
    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return undefined;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return undefined;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = Object.fromEntries(['uRes', 'uDpr', 'uCut', 'uShow', 'uLens', 'uOut', 'uTime', 'uFace'].map((k) => [k, gl.getUniformLocation(prog, k)]));
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const s = { cut: 0, show: 0, out: 0, r: 0, x: 0, y: 0 };
    let w = 0;
    let h = 0;
    let dpr = 1;
    let ready = false;
    let visible = true;
    let raf = 0;
    let dirty = true;
    const t0 = performance.now();

    const size = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      dirty = true;
    };
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const engraved = s.r > 1 || s.show < 1 || s.out > 0.01;
      if (!ready || !visible || !(dirty || engraved)) return;
      dirty = false;
      gl.uniform2f(u.uRes, w, h);
      gl.uniform1f(u.uDpr, dpr);
      gl.uniform1f(u.uCut, s.cut);
      gl.uniform1f(u.uShow, s.show);
      gl.uniform1f(u.uOut, s.out);
      gl.uniform3f(u.uLens, s.x, s.y, s.r);
      gl.uniform1f(u.uTime, (performance.now() - t0) / 1000);
      gl.uniform2f(u.uFace, faceX, faceY);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const ro = new ResizeObserver(size);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      dirty = true;
    });
    io.observe(canvas);

    let off = () => {};
    const tex = gl.createTexture();
    const begin = () => {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      } catch {
        return;
      }
      size();
      ready = true;
      canvas.style.opacity = 1;
      img.style.opacity = 0;
      off = onStage(() => {
        gsap.to(s, { cut: 1, duration: 1.5, ease: 'power2.inOut' });
        gsap.to(s, { show: 1, duration: 1.9, ease: 'power2.inOut', delay: 0.75, onUpdate: () => { dirty = true; } });
      });
    };
    if (img.complete && img.naturalWidth) begin();
    else img.addEventListener('load', begin, { once: true });
    frame();

    if (controls) {
      controls.current = (v) => {
        s.out = v;
        dirty = true;
      };
    }

    // The lens follows the pointer over the picture. It listens on the window, because the hero's
    // text layer lies above the portrait and receives the pointer events.
    let move;
    let leave;
    if (finePointer()) {
      let inside = false;
      leave = () => {
        if (!inside) return;
        inside = false;
        gsap.to(s, { r: 0, duration: 0.6, ease: 'power3.inOut', onUpdate: () => { dirty = true; } });
      };
      move = (e) => {
        const r = canvas.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        if (x < 0 || y < 0 || x > r.width || y > r.height) return leave();
        inside = true;
        gsap.to(s, { x, y, duration: 0.45, ease: 'power3.out', overwrite: 'auto' });
        if (s.show > 0.98) gsap.to(s, { r: Math.min(104, r.width * 0.22), duration: 0.7, ease: 'power3.out', overwrite: false });
      };
      window.addEventListener('pointermove', move, { passive: true });
      document.documentElement.addEventListener('pointerleave', leave);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      off();
      gsap.killTweensOf(s);
      if (move) {
        window.removeEventListener('pointermove', move);
        document.documentElement.removeEventListener('pointerleave', leave);
      }
      img.style.opacity = '';
      gl.deleteTexture(tex);
      gl.deleteProgram(prog);
    };
  }, [controls, faceX, faceY]);

  return (
    <div className={`relative ${className}`}>
      <img
        ref={imgRef}
        src={image.src}
        srcSet={image.srcSet}
        sizes={image.sizes}
        alt={alt}
        width={image.width}
        height={image.height}
        fetchPriority="high"
        decoding="async"
        draggable="false"
        className={`block h-full w-full ${image.fit}`}
      />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full opacity-0" aria-hidden="true" />
    </div>
  );
}
