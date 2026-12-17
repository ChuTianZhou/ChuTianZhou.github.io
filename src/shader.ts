/**
 * Full-screen WebGL2 shader background:
 * domain-warped fractal noise "aurora" that reacts to the pointer and scroll.
 * Rendered at reduced resolution for performance, paused when tab hidden.
 */

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uScroll;
uniform float uDim;
uniform float uBoost;
out vec4 outColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = m * p; a *= 0.5; }
  return v;
}

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  float t = uTime * 0.05;
  vec2 m = (uMouse - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  p.y += uScroll * 0.35;

  // pointer gravity well — warps the field around the cursor
  vec2 dm = p - m;
  float well = exp(-dot(dm, dm) * 5.0);
  p -= dm * well * (0.25 + uBoost * 0.4);

  vec2 q = vec2(fbm(p * 1.3 + t), fbm(p * 1.3 + vec2(5.2, 1.3) - t));
  vec2 r = vec2(fbm(p * 1.5 + 3.0 * q + vec2(1.7, 9.2) + t * 1.3),
                fbm(p * 1.5 + 3.0 * q + vec2(8.3, 2.8) - t * 1.1));
  float f = fbm(p * 1.2 + 3.5 * r);

  vec3 base   = vec3(0.016, 0.02, 0.055);
  vec3 violet = vec3(0.32, 0.20, 0.95);
  vec3 cyan   = vec3(0.07, 0.70, 0.90);
  vec3 pink   = vec3(0.92, 0.28, 0.62);

  vec3 col = mix(base, violet, smoothstep(0.38, 0.95, f));
  col = mix(col, cyan, smoothstep(0.6, 1.05, length(q)) * 0.6);
  col = mix(col, pink, smoothstep(0.62, 1.1, r.x) * 0.4);
  col += well * 0.12 * mix(cyan, pink, 0.5 + 0.5 * sin(uTime * 0.7));

  // vignette & global dimming (dimmer once you scroll past the hero)
  col *= 0.5 + 0.5 * smoothstep(1.5, 0.1, length(p - vec2(0.0, uScroll * 0.35)));
  col *= uDim;

  // twinkling star dust
  vec2 sp = floor(gl_FragCoord.xy / 1.5);
  float s = hash(sp);
  col += step(0.9982, s) * (0.5 + 0.5 * sin(uTime * 2.5 + s * 300.0)) * 0.7;

  // ordered-ish dithering to avoid gradient banding
  col += (hash(gl_FragCoord.xy + uTime) - 0.5) / 255.0;

  outColor = vec4(col, 1.0);
}`;

export type ShaderHandle = {
  setBoost: (v: number) => void;
  pulse: () => void;
};

export function initShader(canvas: HTMLCanvasElement, reduced: boolean): ShaderHandle | null {
  const gl = canvas.getContext('webgl2', {
    antialias: false,
    alpha: false,
    depth: false,
    powerPreference: 'high-performance',
  });
  if (!gl) return null;

  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.warn(gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  };
  const vs = compile(gl.VERTEX_SHADER, VERT);
  const fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;

  const prog = gl.createProgram()!;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  // one oversized triangle covering the viewport
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const u = {
    res: gl.getUniformLocation(prog, 'uRes'),
    time: gl.getUniformLocation(prog, 'uTime'),
    mouse: gl.getUniformLocation(prog, 'uMouse'),
    scroll: gl.getUniformLocation(prog, 'uScroll'),
    dim: gl.getUniformLocation(prog, 'uDim'),
    boost: gl.getUniformLocation(prog, 'uBoost'),
  };

  const scale = Math.min(window.devicePixelRatio || 1, 1.5) * 0.55;
  const resize = () => {
    canvas.width = Math.max(1, Math.floor(window.innerWidth * scale));
    canvas.height = Math.max(1, Math.floor(window.innerHeight * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  resize();
  window.addEventListener('resize', resize);

  const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
  window.addEventListener(
    'pointermove',
    e => {
      mouse.tx = e.clientX / window.innerWidth;
      mouse.ty = 1 - e.clientY / window.innerHeight;
    },
    { passive: true },
  );

  let boost = 0;
  let boostTarget = 0;
  let scroll = 0;
  let running = !document.hidden;
  const start = performance.now();

  const frame = (now: number) => {
    const t = (now - start) / 1000;
    mouse.x += (mouse.tx - mouse.x) * 0.05;
    mouse.y += (mouse.ty - mouse.y) * 0.05;
    const targetScroll = window.scrollY / window.innerHeight;
    scroll += (targetScroll - scroll) * 0.08;
    boost += (boostTarget - boost) * 0.06;
    boostTarget *= 0.96;
    const dim = 1 - Math.min(scroll, 1) * 0.4;

    gl.uniform2f(u.res, canvas.width, canvas.height);
    gl.uniform1f(u.time, reduced ? 12 : t);
    gl.uniform2f(u.mouse, mouse.x, mouse.y);
    gl.uniform1f(u.scroll, scroll);
    gl.uniform1f(u.dim, dim);
    gl.uniform1f(u.boost, boost);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    if (running && !reduced) requestAnimationFrame(frame);
  };

  document.addEventListener('visibilitychange', () => {
    const wasRunning = running;
    running = !document.hidden;
    if (running && !wasRunning && !reduced) requestAnimationFrame(frame);
  });
  if (reduced) {
    window.addEventListener('scroll', () => requestAnimationFrame(frame), { passive: true });
  }
  requestAnimationFrame(frame);

  return {
    setBoost: v => (boostTarget = v),
    pulse: () => (boostTarget = 1.5),
  };
}
