import './style.css';
import { initShader } from './shader';
import { initParticles } from './particles';
import { BIB, CONTACT, I18N, getInitialLang, saveLang, type Lang } from './i18n';
import { initInteractiveTerminal } from './terminal';

const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel);
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<T>(sel));
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// Always enable motion effects so OS "disable window animations" / RDP / battery saver
// never silently freeze the interactive particle & scroll showcase.
const reduced = false;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

let currentLang: Lang = getInitialLang();

/* ---------------- toast ---------------- */
const toastEl = $('.toast')!;
let toastTimer = 0;
const toast = (msg: string) => {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove('show'), 2400);
};

/* ---------------- WebGL background ---------------- */
const shader = initShader($<HTMLCanvasElement>('#gl')!, reduced);

const withTimeout = <T,>(p: Promise<T>, ms: number) =>
  Promise.race([p, new Promise<void>(r => setTimeout(r, ms))]);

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
    const target = (e.target as HTMLElement).closest<HTMLElement>('a, button, input, [data-cursor]');
    const isSubtle = !target || target.tagName === 'INPUT' || target.matches('.lang-btn, .term-chips button');
    const text = isSubtle ? '' : target?.dataset.cursor ?? '';
    cursor.classList.toggle('is-hover', !isSubtle);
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
    const strength = el.classList.contains('big-link') ? 0.08 : 0.32;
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
        const text = child.textContent ?? '';
        // Split English by words, CJK by characters so Chinese headlines animate crisply too
        const hasCJK = /[\u4e00-\u9fff]/.test(text);
        const parts = hasCJK ? Array.from(text) : text.split(/(\s+)/);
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
const scrambleTokens = new WeakMap<HTMLElement, number>();
const scramble = (el: HTMLElement, targetText?: string) => {
  const final = targetText ?? el.dataset.final ?? el.textContent ?? '';
  el.dataset.final = final;
  const runId = (scrambleTokens.get(el) ?? 0) + 1;
  scrambleTokens.set(el, runId);
  const queue = Array.from(final).map(ch => ({
    ch,
    start: Math.floor(Math.random() * 14),
    end: 14 + Math.floor(Math.random() * 20),
  }));
  let frame = 0;
  const tick = () => {
    if (scrambleTokens.get(el) !== runId) return;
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
  $$('[data-split]').forEach(el => {
    if (!el.querySelector('.word')) splitText(el);
  });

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
    const siblings = el.parentElement
      ? Array.from(el.parentElement.children).filter(c => c.hasAttribute('data-reveal'))
      : [];
    el.style.setProperty('--d', `${siblings.indexOf(el) * 110}ms`);
    io.observe(el);
  });
  $$('[data-split], [data-scramble]').forEach(el => io.observe(el));
};

/* ---------------- typewriter ---------------- */
const createTyper = () => {
  const el = $('#typer');
  let words = I18N[currentLang].hero.typerWords;
  let timer = 0;
  let w = 0;
  let c = words[0].length;
  let deleting = true;

  const tick = () => {
    if (!el) return;
    let delay: number;
    if (deleting) {
      c--;
      delay = 32;
      if (c <= 0) {
        deleting = false;
        w = (w + 1) % words.length;
        delay = 300;
      }
    } else {
      c++;
      delay = 68 + Math.random() * 38;
      if (c >= words[w].length) {
        deleting = true;
        delay = 2200;
      }
    }
    el.textContent = words[w].slice(0, Math.max(0, c));
    timer = window.setTimeout(tick, delay);
  };

  return {
    start: () => {
      if (!el || reduced) return;
      el.textContent = words[0];
      c = words[0].length;
      w = 0;
      deleting = true;
      clearTimeout(timer);
      timer = window.setTimeout(tick, 2200);
    },
    setWords: (next: string[]) => {
      words = next;
      if (!el) return;
      clearTimeout(timer);
      w = 0;
      c = words[0].length;
      deleting = true;
      el.textContent = words[0];
      if (!reduced) timer = window.setTimeout(tick, 1800);
    },
  };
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
    horizontal = window.innerWidth > 1000 && !reduced;
    if (horizontal) {
      maxX = Math.max(0, track.scrollWidth - window.innerWidth);
      research.style.height = `${maxX + window.innerHeight * 1.15}px`;
    } else {
      research.style.height = '';
      track.style.transform = '';
    }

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
  document.fonts.ready.then(layout);
  window.addEventListener('load', layout);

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

  return { relayout: layout };
};

/* ---------------- clipboard ---------------- */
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

/* ---------------- i18n applicator ---------------- */
const getPath = (obj: unknown, key: string): string | undefined => {
  let cur: unknown = obj;
  for (const part of key.split('.')) {
    if (cur && typeof cur === 'object' && part in cur) {
      cur = (cur as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return typeof cur === 'string' ? cur : undefined;
};

/* ---------------- boot ---------------- */
const boot = () => {
  // Hydrate anti-scraper email & WeChat displays before reveal
  $$('.email-text').forEach(el => (el.textContent = CONTACT.email));
  $$<HTMLAnchorElement>('.email-mailto').forEach(a => (a.href = `mailto:${CONTACT.email}`));
  $$('.wechat-text').forEach(el => (el.textContent = CONTACT.wechat));

  const typer = createTyper();
  const scrollScene = initScrollScenes();

  const applyLang = (lang: Lang, announce = false) => {
    currentLang = lang;
    saveLang(lang);
    const dict = I18N[lang];
    document.title = dict.title;
    document.documentElement.lang = dict.htmlLang;

    const sw = $('.lang-switch');
    if (sw) sw.setAttribute('data-lang', lang);
    $$<HTMLButtonElement>('[data-set-lang]').forEach(btn => {
      const active = btn.dataset.setLang === lang;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    $$('[data-i18n]').forEach(el => {
      const val = getPath(dict, el.getAttribute('data-i18n')!);
      if (val == null) return;
      if (el.hasAttribute('data-scramble')) {
        el.dataset.final = val;
        if (announce && el.classList.contains('in')) scramble(el, val);
        else el.textContent = val;
      } else {
        el.textContent = val;
      }
    });

    $$('[data-i18n-html]').forEach(el => {
      const val = getPath(dict, el.getAttribute('data-i18n-html')!);
      if (val == null) return;
      el.innerHTML = val;
      if (el.hasAttribute('data-split')) {
        splitText(el);
      }
    });

    // Marquee terms
    const marqueeTrack = $('#marquee-track');
    if (marqueeTrack) {
      const onePass = dict.marquee.map(t => `<span>${t}</span><i>✦</i>`).join('');
      marqueeTrack.innerHTML = onePass + onePass;
    }

    // Research cards
    $$('[data-rcard]').forEach(card => {
      const idx = Number(card.dataset.rcard);
      const data = dict.research.cards[idx];
      if (!data) return;
      const h3 = $('h3', card);
      const p = $('p', card);
      const ul = $('ul.tags', card);
      if (h3) h3.textContent = data.title;
      if (p) p.textContent = data.desc;
      if (ul) ul.innerHTML = data.tags.map(t => `<li>${t}</li>`).join('');
    });

    // Journey items
    $$('[data-jitem]').forEach(item => {
      const idx = Number(item.dataset.jitem);
      const data = dict.journey.items[idx];
      if (!data) return;
      const when = $('.tl-when', item);
      const h3 = $('h3', item);
      const sub = $('.tl-cn', item);
      const desc = $('.tl-desc', item);
      if (when) {
        when.innerHTML = data.badge
          ? `<span class="tl-when-txt">${data.when}</span> <span class="now-badge">${data.badge}</span>`
          : data.when;
      }
      if (h3) h3.textContent = data.title;
      if (sub) sub.textContent = data.sub;
      if (desc) desc.textContent = data.desc;
    });

    const termInput = $<HTMLInputElement>('#term-input');
    if (termInput) termInput.placeholder = dict.contact.termPlaceholder;

    typer.setWords(dict.hero.typerWords);
    requestAnimationFrame(() => scrollScene.relayout());
    if (announce) toast(dict.toast.langSwitched);
  };

  // Apply initial language before reveal initializes splits
  applyLang(currentLang, false);

  initReveal();
  initCursor();
  initMagnetic();
  initHolo();
  initSpotlights();

  // Language switcher buttons
  $$<HTMLButtonElement>('[data-set-lang]').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.setLang as Lang;
      if (target && target !== currentLang) applyLang(target, true);
    });
  });

  // Copy actions (BibTeX, Email, WeChat)
  $('#copy-bib')?.addEventListener('click', async () => {
    await copyText(BIB);
    toast(I18N[currentLang].toast.bib);
  });

  $$('[data-copy-email]').forEach(btn => {
    btn.addEventListener('click', async () => {
      await copyText(CONTACT.email);
      toast(I18N[currentLang].toast.email);
    });
  });

  $$('[data-copy-wechat]').forEach(btn => {
    btn.addEventListener('click', async () => {
      await copyText(CONTACT.wechat);
      toast(I18N[currentLang].toast.wechat);
    });
  });

  // Smooth anchor scrolling
  $$<HTMLAnchorElement>('a[href^="#"]').forEach(a =>
    a.addEventListener('click', e => {
      const href = a.getAttribute('href');
      if (!href || href === '#') return;
      const id = href.slice(1);
      const target = document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      window.scrollTo({ top: id === 'hero' ? 0 : target.offsetTop, behavior: 'smooth' });
    }),
  );

  // Particles
  const particles = initParticles($<HTMLCanvasElement>('#particles')!, $('#hero')!, reduced);
  particles.start();
  shader?.pulse();
  typer.start();

  withTimeout(document.fonts.load('700 200px "Space Grotesk"'), 3000).then(() => {
    particles.rebuild();
  });

  // Rainbow easter egg
  let rainbow = false;
  const toggleRainbow = () => {
    rainbow = !rainbow;
    document.body.classList.toggle('rainbow', rainbow);
    particles.setRainbow(rainbow);
    particles.explode(undefined, undefined, 1.2);
    shader?.pulse();
    toast(rainbow ? I18N[currentLang].toast.rainbowOn : I18N[currentLang].toast.rainbowOff);
  };

  // Interactive terminal
  const termContainer = $('#terminal');
  const termOutput = $('#term-output');
  const termInput = $<HTMLInputElement>('#term-input');
  const termChips = $('#term-chips');
  if (termContainer && termOutput && termInput && termChips) {
    initInteractiveTerminal({
      container: termContainer,
      output: termOutput,
      input: termInput,
      chips: termChips,
      getLang: () => currentLang,
      setLang: lang => applyLang(lang, true),
      copyText,
      toast,
      toggleRainbow,
    });
  }

  // Easter egg keyboard trigger: type "zct" anywhere outside inputs
  let buffer = '';
  window.addEventListener('keydown', e => {
    if ((e.target as HTMLElement).closest('input, textarea')) return;
    buffer = (buffer + e.key.toLowerCase()).slice(-3);
    if (buffer === 'zct') {
      toggleRainbow();
    }
  });

  console.log(
    '%c周楚天 · Chutian Zhou %c Ph.D. @ School of Mathematics, HNU ',
    'background:linear-gradient(90deg,#22d3ee,#7c5cff,#f472b6);color:#fff;padding:6px 10px;border-radius:6px 0 0 6px;font-weight:700',
    'background:#0b0d1d;color:#e8ecff;padding:6px 10px;border-radius:0 6px 6px 0',
  );
};

boot();
