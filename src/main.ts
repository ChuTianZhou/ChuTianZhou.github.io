import './style.css';
import { initShader } from './shader';
import { initParticles } from './particles';

const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel);
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<T>(sel));
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ---------------- toast ---------------- */
const toastEl = $('.toast')!;
let toastTimer = 0;
const toast = (msg: string) => {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove('show'), 2200);
};

/* ---------------- WebGL background ---------------- */
const shader = initShader($<HTMLCanvasElement>('#gl')!, reduced);

/* ---------------- preloader ---------------- */
const withTimeout = <T,>(p: Promise<T>, ms: number) =>
  Promise.race([p, new Promise<void>(r => setTimeout(r, ms))]);

const assetsReady = Promise.all([
  withTimeout(
    Promise.all([
      document.fonts.load('700 200px "Space Grotesk"'),
      document.fonts.load('900 40px "Noto Sans SC"', '周楚天'),
    ]).then(() => document.fonts.ready),
    2800,
  ),
  withTimeout(
    new Promise<void>(resolve => {
      const img = new Image();
      img.onload = img.onerror = () => resolve();
      img.src = '/images/zhouchutian.jpg';
    }),
    2800,
  ),
]);

const runLoader = () =>
  new Promise<void>(resolve => {
    const num = $('#loader-num')!;
    const bar = $<HTMLElement>('.loader-bar span')!;
    const minDuration = reduced ? 200 : 1500;
    const t0 = performance.now();
    let ready = false;
    let shown = 0;
    assetsReady.then(() => (ready = true));
    const tick = (now: number) => {
      const timeP = clamp((now - t0) / minDuration);
      // creep to 90% while waiting, finish once assets are ready
      const target = ready ? timeP : Math.min(timeP, 0.9);
      shown = lerp(shown, target, 0.12);
      if (ready && timeP >= 1 && shown > 0.995) shown = 1;
      num.textContent = String(Math.round(shown * 100)).padStart(3, '0');
      bar.style.setProperty('--p', shown.toFixed(3));
      if (shown >= 1) resolve();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

/* ---------------- custom cursor ---------------- */
const initCursor = () => {
  if (!finePointer || reduced) return;
  document.body.classList.add('has-cursor');
  const cursor = $('.cursor')!;
  const dot = $<HTMLElement>('.cursor-dot')!;
  const ring = $<HTMLElement>('.cursor-ring')!;
  const label = $('.cursor-label')!;
  const pos = { x: innerWidth / 2, y: innerHeight / 2 };
  const ringPos = { ...pos };

  window.addEventListener(
    'pointermove',
    e => {
      pos.x = e.clientX;
      pos.y = e.clientY;
    },
    { passive: true },
  );
  window.addEventListener('pointerdown', () => cursor.classList.add('is-down'));
  window.addEventListener('pointerup', () => cursor.classList.remove('is-down'));
  document.addEventListener('pointerover', e => {
    const target = (e.target as HTMLElement).closest<HTMLElement>('a, button, [data-cursor]');
    const text = target?.dataset.cursor ?? '';
    cursor.classList.toggle('is-hover', !!target);
    cursor.classList.toggle('is-label', !!text);
    label.textContent = text;
  });
  document.addEventListener('pointerleave', () => {
    dot.style.opacity = ring.style.opacity = '0';
  });
  document.addEventListener('pointerenter', () => {
    dot.style.opacity = ring.style.opacity = '1';
  });

  const loop = () => {
    ringPos.x = lerp(ringPos.x, pos.x, 0.16);
    ringPos.y = lerp(ringPos.y, pos.y, 0.16);
    dot.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
    ring.style.transform = `translate3d(${ringPos.x}px, ${ringPos.y}px, 0)`;
    requestAnimationFrame(loop);
  };
  loop();
};

/* ---------------- magnetic elements ---------------- */
const initMagnetic = () => {
  if (!finePointer || reduced) return;
  $$('.magnetic').forEach(el => {
    const strength = el.classList.contains('big-link') ? 0.12 : 0.35;
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - (r.left + r.width / 2)) * strength;
      const y = (e.clientY - (r.top + r.height / 2)) * strength;
      el.style.transition = 'translate 0.15s linear';
      el.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
    });
    el.addEventListener('pointerleave', () => {
      el.style.transition = 'translate 0.7s cubic-bezier(0.16, 1, 0.3, 1)';
      el.style.translate = '0px 0px';
    });
  });
};

/* ---------------- split text ---------------- */
const splitText = (root: HTMLElement) => {
  let i = 0;
  const walk = (node: Node, gradient: boolean) => {
    Array.from(node.childNodes).forEach(child => {
      if (child.nodeType === Node.TEXT_NODE) {
        const parts = (child.textContent ?? '').split(/(\s+)/);
        const frag = document.createDocumentFragment();
        parts.forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            frag.appendChild(document.createTextNode(' '));
            return;
          }
          const outer = document.createElement('span');
          outer.className = 'word';
          const inner = document.createElement('span');
          inner.textContent = part;
          inner.style.setProperty('--i', String(i++));
          if (gradient) inner.className = 'grad';
          outer.appendChild(inner);
          frag.appendChild(outer);
        });
        child.replaceWith(frag);
      } else if (child instanceof HTMLElement && child.tagName !== 'BR') {
        const isGrad = child.classList.contains('grad');
        if (isGrad) child.classList.remove('grad');
        walk(child, gradient || isGrad);
      }
    });
  };
  walk(root, false);
};

/* ---------------- scramble text ---------------- */
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+<>/\\=';
const scramble = (el: HTMLElement) => {
  const final = el.dataset.final ?? el.textContent ?? '';
  el.dataset.final = final;
  const queue = Array.from(final).map(ch => ({
    ch,
    start: Math.floor(Math.random() * 18),
    end: 18 + Math.floor(Math.random() * 26),
  }));
  let frame = 0;
  const tick = () => {
    let done = 0;
    el.textContent = queue
      .map(q => {
        if (q.ch === ' ' || frame >= q.end) {
          done++;
          return q.ch;
        }
        if (frame >= q.start) return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        return q.ch === ' ' ? ' ' : '\u00a0';
      })
      .join('');
    frame++;
    if (done < queue.length) requestAnimationFrame(tick);
  };
  tick();
};

/* ---------------- reveal on scroll ---------------- */
const initReveal = () => {
  $$('[data-split]').forEach(splitText);

  const io = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target as HTMLElement;
        el.classList.add('in');
        if (el.hasAttribute('data-scramble') && !reduced) scramble(el);
        io.unobserve(el);
      });
    },
    { threshold: 0.18, rootMargin: '0px 0px -8% 0px' },
  );

  // stagger siblings
  $$('[data-reveal]').forEach(el => {
    const siblings = el.parentElement ? Array.from(el.parentElement.children).filter(c => c.hasAttribute('data-reveal')) : [];
    el.style.setProperty('--d', `${siblings.indexOf(el) * 110}ms`);
    io.observe(el);
  });
  $$('[data-split], [data-scramble]').forEach(el => io.observe(el));
};

/* ---------------- typewriter ---------------- */
const initTyper = () => {
  const el = $('#typer');
  if (!el) return;
  const words = [
    'reinforcement learning',
    'multi-agent cooperation',
    'granular computing',
    'feature selection',
    'hierarchical policies',
  ];
  if (reduced) return;
  let w = 0;
  let c = words[0].length;
  let deleting = true;
  const tick = () => {
    let delay: number;
    if (deleting) {
      c--;
      delay = 32;
      if (c <= 0) {
        deleting = false;
        w = (w + 1) % words.length;
        delay = 320;
      }
    } else {
      c++;
      delay = 70 + Math.random() * 40;
      if (c >= words[w].length) {
        deleting = true;
        delay = 2200;
      }
    }
    el.textContent = words[w].slice(0, Math.max(0, c));
    setTimeout(tick, delay);
  };
  setTimeout(tick, 2600);
};

/* ---------------- holographic card ---------------- */
const initHolo = () => {
  const card = $('#holo');
  if (!card || reduced) return;
  const set = (x: number, y: number, o: number) => {
    card.style.setProperty('--rx', `${((0.5 - y) * 22).toFixed(2)}deg`);
    card.style.setProperty('--ry', `${((x - 0.5) * 26).toFixed(2)}deg`);
    card.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
    card.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
    card.style.setProperty('--o', String(o));
  };
  card.addEventListener('pointermove', e => {
    const r = card.getBoundingClientRect();
    card.classList.add('active');
    set(clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height), 1);
  });
  card.addEventListener('pointerleave', () => {
    card.classList.remove('active');
    set(0.5, 0.5, 0);
  });

  // device tilt on phones (where permitted without a prompt)
  if (!finePointer && 'DeviceOrientationEvent' in window) {
    window.addEventListener(
      'deviceorientation',
      e => {
        if (e.beta == null || e.gamma == null) return;
        set(clamp(0.5 + e.gamma / 60), clamp(0.5 + (e.beta - 45) / 60), 0.6);
      },
      { passive: true },
    );
  }
};

/* ---------------- spotlight + tilt cards ---------------- */
const initSpotlights = () => {
  $$('.r-card, .repo').forEach(el => {
    const tilt = el.classList.contains('repo') && finePointer && !reduced;
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      el.style.setProperty('--sx', `${x * 100}%`);
      el.style.setProperty('--sy', `${y * 100}%`);
      if (tilt) {
        el.style.transition = 'transform 0.1s linear, border-color 0.4s';
        el.style.setProperty('--trx', `${((0.5 - y) * 8).toFixed(2)}deg`);
        el.style.setProperty('--try', `${((x - 0.5) * 10).toFixed(2)}deg`);
      }
    });
    el.addEventListener('pointerleave', () => {
      el.style.transition = '';
      el.style.setProperty('--trx', '0deg');
      el.style.setProperty('--try', '0deg');
    });
  });
};

/* ---------------- scroll-driven scenes ---------------- */
const initScrollScenes = () => {
  const nav = $('.nav')!;
  const progress = $('.scroll-progress')!;
  const research = $('#research')!;
  const track = $('#research-track')!;
  const rBar = $('#research-bar')!;
  const rCur = $('#rc-cur')!;
  const timeline = $('#timeline')!;
  const svg = $<SVGSVGElement>('.timeline-svg', timeline)!;
  const base = $<SVGPathElement>('.tl-base', svg)!;
  const draw = $<SVGPathElement>('.tl-draw', svg)!;
  const tlItems = $$('.tl-item', timeline);
  const cssScrollTimeline = CSS.supports('animation-timeline: scroll()');

  let maxX = 0;
  let horizontal = false;
  let pathLen = 0;
  let dotYs: number[] = [];

  const layout = () => {
    // horizontal research rail
    horizontal = window.innerWidth > 1000 && !reduced;
    if (horizontal) {
      maxX = Math.max(0, track.scrollWidth - window.innerWidth);
      research.style.height = `${maxX + window.innerHeight * 1.15}px`;
    } else {
      research.style.height = '';
      track.style.transform = '';
    }

    // timeline wavy path through every dot
    const tr = timeline.getBoundingClientRect();
    const W = tr.width;
    const H = tr.height;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const pts = $$('.tl-dot', timeline).map(d => {
      const r = d.getBoundingClientRect();
      return [r.left + r.width / 2 - tr.left, r.top + r.height / 2 - tr.top] as const;
    });
    dotYs = pts.map(p => p[1]);
    if (pts.length) {
      const sway = window.innerWidth > 1000 ? 70 : 0;
      let d = `M ${pts[0][0]} 0 L ${pts[0][0]} ${pts[0][1]}`;
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1];
        const [x1, y1] = pts[i];
        const s = i % 2 ? sway : -sway;
        const hgt = y1 - y0;
        d += ` C ${x0 + s} ${y0 + hgt * 0.35}, ${x1 - s} ${y1 - hgt * 0.35}, ${x1} ${y1}`;
      }
      d += ` L ${pts[pts.length - 1][0]} ${H}`;
      base.setAttribute('d', d);
      draw.setAttribute('d', d);
      pathLen = draw.getTotalLength();
      draw.style.strokeDasharray = `${pathLen}`;
    }
    update();
  };

  let lastY = window.scrollY;
  const update = () => {
    const y = window.scrollY;
    const docH = document.documentElement.scrollHeight - window.innerHeight;
    if (!cssScrollTimeline) progress.style.setProperty('--progress', String(clamp(y / docH)));

    nav.classList.toggle('scrolled', y > 40);
    if (y > lastY + 4 && y > 300) nav.classList.add('hidden');
    else if (y < lastY - 4) nav.classList.remove('hidden');
    lastY = y;

    if (horizontal) {
      const r = research.getBoundingClientRect();
      const total = research.offsetHeight - window.innerHeight;
      const p = clamp(-r.top / total);
      track.style.transform = `translate3d(${(-p * maxX).toFixed(1)}px, 0, 0)`;
      rBar.style.transform = `scaleX(${p})`;
      rCur.textContent = String(Math.min(4, Math.floor(p * 3.999) + 1)).padStart(2, '0');
    }

    // timeline drawing
    const tr = timeline.getBoundingClientRect();
    const reach = window.innerHeight * 0.62 - tr.top;
    const p = clamp(reach / tr.height);
    draw.style.strokeDashoffset = `${pathLen * (1 - p)}`;
    tlItems.forEach((item, i) => item.classList.toggle('lit', reach > (dotYs[i] ?? Infinity)));
  };

  let ticking = false;
  window.addEventListener(
    'scroll',
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        update();
        ticking = false;
      });
    },
    { passive: true },
  );
  let rt = 0;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = window.setTimeout(layout, 150);
  });
  layout();
  // re-layout once fonts/images settle
  document.fonts.ready.then(layout);
  window.addEventListener('load', layout);

  // active nav link
  const links = $$<HTMLAnchorElement>('[data-nav]');
  const io = new IntersectionObserver(
    entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        const id = (e.target as HTMLElement).id;
        links.forEach(l => l.classList.toggle('active', l.dataset.nav === id));
      });
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  $$('main > section').forEach(s => io.observe(s));
};

/* ---------------- terminal ---------------- */
type Line = { t: string; cls?: string; typed?: boolean };
const TERM: Line[] = [
  { t: '$ whoami', cls: 'p', typed: true },
  { t: 'chutian_zhou   # 周楚天', cls: '' },
  { t: '$ cat profile.json', cls: 'p', typed: true },
  { t: '{', cls: '' },
  { t: '  "born":      "2002-04-01",', cls: 's' },
  { t: '  "bachelor":  "Hebei Univ. of Science & Technology",', cls: 's' },
  { t: '  "master":    "Hunan University",', cls: 's' },
  { t: '  "phd":       "Hunan University  (in progress)",', cls: 's' },
  { t: '  "group":     "ISGroup @ HNU",', cls: 's' },
  { t: '  "interests": ["MARL", "feature selection", "granular computing"]', cls: 'k' },
  { t: '}', cls: '' },
  { t: '$ python train.py --agent zct --objective impact', cls: 'p', typed: true },
  { t: '[PPO] update 128 · reward ↑ · curiosity: unbounded', cls: 'c' },
];

const initTerminal = () => {
  const el = $('#term');
  if (!el) return;
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const render = (lines: string[], cursor: boolean) => {
    el.innerHTML = lines.join('\n') + (cursor ? '<span class="cur"></span>' : '');
  };
  const play = async () => {
    const done: string[] = [];
    const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
    for (const line of TERM) {
      if (line.typed && !reduced) {
        for (let i = 1; i <= line.t.length; i++) {
          render([...done, `<span class="${line.cls}">${esc(line.t.slice(0, i))}</span>`], true);
          await sleep(28 + Math.random() * 40);
        }
        await sleep(250);
      }
      done.push(`<span class="${line.cls ?? ''}">${esc(line.t)}</span>`);
      render(done, true);
      if (!reduced) await sleep(line.typed ? 120 : 60);
    }
    done.push('<span class="p">$ </span>');
    render(done, true);
  };
  const io = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) {
      io.disconnect();
      play();
    }
  }, { threshold: 0.35 });
  io.observe(el);
};

/* ---------------- BibTeX ---------------- */
const BIB = `@article{cai2026elastic,
  title={Elastic Agents in Cooperative Feature Selection through Multi-Agent Reinforcement Learning},
  author={Cai, Mingjie and Zhou, Chutian and Huang, Chaoqun and Zhan, Jiaxin and Fujita, Hamido},
  journal={Knowledge-Based Systems},
  volume={340},
  pages={115717},
  year={2026},
  publisher={Elsevier},
  doi={10.1016/j.knosys.2026.115717}
}`;

const copyText = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
};

/* ---------------- boot ---------------- */
const boot = async () => {
  initReveal();
  initCursor();
  initMagnetic();
  initHolo();
  initSpotlights();
  initScrollScenes();
  initTerminal();

  $('#copy-bib')?.addEventListener('click', async () => {
    await copyText(BIB);
    toast('BibTeX copied to clipboard');
  });

  // smooth anchor scrolling that respects the fixed nav
  $$<HTMLAnchorElement>('a[href^="#"]').forEach(a =>
    a.addEventListener('click', e => {
      const id = a.getAttribute('href')!.slice(1);
      const target = document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      window.scrollTo({ top: id === 'hero' ? 0 : target.offsetTop, behavior: reduced ? 'auto' : 'smooth' });
    }),
  );

  await runLoader();
  await assetsReady;

  const particles = initParticles($<HTMLCanvasElement>('#particles')!, $('#hero')!, reduced);
  document.body.classList.remove('is-loading');
  document.body.classList.add('loaded');
  particles.start();
  shader?.pulse();
  initTyper();
  setTimeout(() => document.body.classList.add('done'), 1400);

  // easter egg: type "zct"
  let buffer = '';
  let rainbow = false;
  window.addEventListener('keydown', e => {
    if ((e.target as HTMLElement).closest('input, textarea')) return;
    buffer = (buffer + e.key.toLowerCase()).slice(-3);
    if (buffer === 'zct') {
      rainbow = !rainbow;
      document.body.classList.toggle('rainbow', rainbow);
      particles.setRainbow(rainbow);
      particles.explode(undefined, undefined, 1.2);
      shader?.pulse();
      toast(rainbow ? 'Rainbow mode: ON · 彩蛋已开启' : 'Rainbow mode: OFF');
    }
  });

  console.log(
    '%c周楚天 · Chutian Zhou %c Ph.D. @ Hunan University ',
    'background:linear-gradient(90deg,#22d3ee,#7c5cff,#f472b6);color:#fff;padding:6px 10px;border-radius:6px 0 0 6px;font-weight:700',
    'background:#0b0d1d;color:#e8ecff;padding:6px 10px;border-radius:0 6px 6px 0',
  );
};

boot();
