/**
 * Interactive particle typography: the name is sampled from an offscreen
 * canvas into thousands of spring-driven particles that fly in on load,
 * shimmer subtly, flee the pointer/touch, explode on click and re-assemble.
 */

type P = {
  x: number;
  y: number;
  hx: number;
  hy: number;
  vx: number;
  vy: number;
  s: number;
  phase: number;
};

export type ParticleHandle = {
  start: () => void;
  rebuild: () => void;
  explode: (x?: number, y?: number, power?: number) => void;
  setRainbow: (on: boolean) => void;
};

const BUCKETS = 24;

export function initParticles(canvas: HTMLCanvasElement, host: HTMLElement, reduced: boolean): ParticleHandle {
  const ctx = canvas.getContext('2d')!;
  let w = 0;
  let h = 0;
  let dpr = 1;
  let buckets: P[][] = [];
  let colors: string[] = [];
  let started = false;
  let visible = true;
  let rainbow = false;
  let hueShift = 0;
  let time = 0;
  const mouse = { x: -9999, y: -9999, active: false };

  const makeColors = () => {
    colors = Array.from({ length: BUCKETS }, (_, i) => {
      const t = i / (BUCKETS - 1);
      // cyan (190) → violet (255) → pink (325)
      const hue = rainbow ? (t * 360 + hueShift) % 360 : 190 + t * 135;
      const light = 62 + Math.sin(t * Math.PI) * 8;
      return `hsl(${hue.toFixed(0)} 95% ${light.toFixed(0)}%)`;
    });
  };

  const build = (preservePositions = false) => {
    const rect = host.getBoundingClientRect();
    w = rect.width || window.innerWidth;
    h = rect.height || window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const off = document.createElement('canvas');
    off.width = Math.ceil(w);
    off.height = Math.ceil(h);
    const o = off.getContext('2d', { willReadFrequently: true })!;

    const lines = ['CHUTIAN', 'ZHOU'];
    const family = '"Space Grotesk", "Arial Black", sans-serif';
    let size = Math.min(h / 3.1, 340);
    o.font = `700 ${size}px ${family}`;
    const maxW = w * (w < 640 ? 0.9 : 0.84);
    const measured = o.measureText(lines[0]).width;
    if (measured > maxW) size *= maxW / measured;
    o.font = `700 ${size}px ${family}`;
    o.textBaseline = 'middle';
    o.fillStyle = '#fff';

    const lineH = size * 0.92;
    const centerY = h * 0.5 - (w < 640 ? h * 0.04 : 0);
    const startY = centerY - ((lines.length - 1) * lineH) / 2;
    const left = (w - o.measureText(lines[0]).width) / 2;
    lines.forEach((line, i) => {
      // left-align both lines on the same edge for an editorial look
      const x = i === 0 ? left : left + size * 0.02;
      o.fillText(line, x, startY + i * lineH);
    });

    const data = o.getImageData(0, 0, off.width, off.height).data;
    const maxCount = w < 640 ? 2600 : 7000;
    let gap = Math.max(3, Math.round(size / 70));
    let pts: [number, number][] = [];
    for (;;) {
      pts = [];
      for (let y = 0; y < off.height; y += gap) {
        for (let x = 0; x < off.width; x += gap) {
          if (data[(y * off.width + x) * 4 + 3] > 128) pts.push([x, y]);
        }
      }
      if (pts.length <= maxCount) break;
      gap += 1;
    }

    const oldFlat = preservePositions ? buckets.flat() : [];
    buckets = Array.from({ length: BUCKETS }, () => []);
    for (let idx = 0; idx < pts.length; idx++) {
      const [hx, hy] = pts[idx];
      const prev = oldFlat.length ? oldFlat[idx % oldFlat.length] : null;
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.max(w, h) * (0.55 + Math.random() * 0.65);
      const p: P = {
        hx,
        hy,
        x: prev ? prev.x : started || reduced ? hx : w / 2 + Math.cos(angle) * dist,
        y: prev ? prev.y : started || reduced ? hy : h / 2 + Math.sin(angle) * dist,
        vx: prev ? prev.vx : 0,
        vy: prev ? prev.vy : 0,
        s: gap * (0.42 + Math.random() * 0.3),
        phase: Math.random() * Math.PI * 2,
      };
      const b = Math.min(BUCKETS - 1, Math.floor((hx / w + (hy / h) * 0.25) * BUCKETS * 0.85));
      buckets[Math.max(0, b)].push(p);
    }
    makeColors();
    if (reduced) draw();
  };

  const step = () => {
    time += 0.03;
    const R = Math.min(165, w * 0.14);
    const R2 = R * R;
    for (const bucket of buckets) {
      for (const p of bucket) {
        if (mouse.active) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < R2 && d2 > 0.01) {
            const d = Math.sqrt(d2);
            const f = (1 - d / R) * 5.0;
            p.vx += (dx / d) * f;
            p.vy += (dy / d) * f;
          }
        }
        const tx = p.hx + Math.cos(time + p.phase) * 0.65;
        const ty = p.hy + Math.sin(time * 0.9 + p.phase) * 0.65;
        p.vx += (tx - p.x) * 0.022;
        p.vy += (ty - p.y) * 0.022;
        p.vx *= 0.86;
        p.vy *= 0.86;
        p.x += p.vx;
        p.y += p.vy;
      }
    }
  };

  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < BUCKETS; i++) {
      ctx.fillStyle = colors[i];
      for (const p of buckets[i]) {
        // particles stretch slightly along their velocity → motion streaks
        const sp = Math.abs(p.vx) + Math.abs(p.vy);
        const s = p.s + Math.min(sp * 0.16, 3.2);
        ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  };

  const loop = () => {
    if (visible && !document.hidden) {
      if (rainbow) {
        hueShift = (hueShift + 1.5) % 360;
        makeColors();
      }
      step();
      draw();
    }
    requestAnimationFrame(loop);
  };

  const updatePointer = (clientX: number, clientY: number) => {
    const r = host.getBoundingClientRect();
    const x = clientX - r.left;
    const y = clientY - r.top;
    if (x >= -40 && x <= r.width + 40 && y >= -40 && y <= r.height + 40) {
      mouse.x = x;
      mouse.y = y;
      mouse.active = true;
    } else {
      mouse.active = false;
    }
  };

  // Listen on window so pointer movement over nav or fast sweeps always repel particles
  window.addEventListener(
    'pointermove',
    e => updatePointer(e.clientX, e.clientY),
    { passive: true },
  );
  window.addEventListener('pointerleave', () => {
    mouse.active = false;
  });
  host.addEventListener(
    'touchmove',
    e => {
      const t = e.touches[0];
      if (t) updatePointer(t.clientX, t.clientY);
    },
    { passive: true },
  );
  host.addEventListener('touchend', () => {
    mouse.active = false;
  });

  const explode = (x = w / 2, y = h / 2, power = 1) => {
    for (const bucket of buckets) {
      for (const p of bucket) {
        const dx = p.x - x;
        const dy = p.y - y;
        const d = Math.sqrt(dx * dx + dy * dy) + 0.001;
        const f = (Math.max(0, 1 - d / (Math.max(w, h) * 0.7)) * 38 + Math.random() * 6) * power;
        p.vx += (dx / d) * f;
        p.vy += (dy / d) * f;
      }
    }
  };

  host.addEventListener('click', e => {
    if ((e.target as HTMLElement).closest('a,button')) return;
    const r = host.getBoundingClientRect();
    explode(e.clientX - r.left, e.clientY - r.top, 0.85);
  });

  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
  }).observe(host);

  let resizeTimer = 0;
  let lastW = window.innerWidth;
  window.addEventListener('resize', () => {
    // ignore mobile URL-bar height jitter
    if (Math.abs(window.innerWidth - lastW) < 2 && started) return;
    lastW = window.innerWidth;
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => build(true), 180);
  });

  build(false);

  return {
    start: () => {
      if (started) return;
      started = true;
      if (!reduced) requestAnimationFrame(loop);
    },
    rebuild: () => build(true),
    explode,
    setRainbow: on => {
      rainbow = on;
      makeColors();
    },
  };
}
