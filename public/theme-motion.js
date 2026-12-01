// Full-document reveal with no fake state: commit is called once, only after authorization.
//
// Two ways in:
//  - transitionTheme(commit, origin)                      the quiet circular palette reveal
//  - transitionTheme(commit, origin, { effect: 'fire' })  Dark mode: a wall of fire sweeps the whole page
//  - transitionTheme(commit, origin, { effect: 'sun' })   leaving Dark mode: a golden dawn
//
// The page itself is revealed by the browser's View Transition (a growing circle that starts at
// the button). The fire is a canvas that rides the same transition as its own named layer, so it
// paints ABOVE the snapshots (a plain element would sit underneath them), and it reads the
// circle's real progress from the animation so the burning edge is always exactly where the new
// page begins. No fire runs under reduced motion or Save-Data: the quiet path is used instead.
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

export function revealGeometry(x, y, width, height) {
  x = clamp(x, 0, width);
  y = clamp(y, 0, height);
  return { x, y, radius: Math.ceil(Math.hypot(Math.max(x, width - x), Math.max(y, height - y))) + 2 };
}

const PALETTE = {
  fire: {
    core: '255,244,190', mid: '255,160,48', edge: '232,62,20',
    sparks: ['255,226,128', '255,150,52', '255,96,34', '255,255,230'], rise: -1, flash: '255,170,60',
  },
  sun: {
    core: '255,255,250', mid: '255,226,150', edge: '245,200,96',
    sparks: ['255,255,255', '255,240,196', '245,221,145', '255,205,110'], rise: 1, flash: '255,236,170',
  },
};

/* ── the canvas has to exist BEFORE the transition starts, or it is not captured as a layer ── */
function makeCanvas() {
  const cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  cv.className = 'fx-canvas';
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = innerWidth, H = innerHeight;
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  cv.style.cssText = `position:fixed;inset:0;width:${W}px;height:${H}px;pointer-events:none;z-index:2147483000;view-transition-name:fx-fire`;
  document.body.append(cv);
  return cv;
}

/* ── the burning edge ─────────────────────────────────────── */
function burn(anim, g, kind, cv) {
  const pal = PALETTE[kind];
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = innerWidth, H = innerHeight;
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);
  const parts = [];
  const t0 = performance.now();
  let alive = true;
  let raf = 0;
  const wob = (a, t) => Math.sin(a * 7 + t * 0.011) * 4 + Math.sin(a * 13 - t * 0.017) * 3 + Math.sin(a * 23 + t * 0.029) * 2;

  const stop = () => { alive = false; cancelAnimationFrame(raf); cv.remove(); };
  let finishing = false;
  let endAt = 0;
  const end = () => { finishing = true; endAt = performance.now(); };
  anim.finished.then(end, end);

  const draw = (now) => {
    if (!alive) return;
    const t = now - t0;
    const prog = finishing ? 1 : clamp(anim.effect?.getComputedTiming?.().progress ?? 0, 0, 1);
    const r = prog * g.radius;
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';

    /* the spark of the click: a short burst at the button */
    if (t < 380) {
      const k = 1 - t / 380;
      const fl = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, 70 + (1 - k) * 220);
      fl.addColorStop(0, `rgba(${pal.core},${0.95 * k})`);
      fl.addColorStop(0.4, `rgba(${pal.flash},${0.6 * k})`);
      fl.addColorStop(1, `rgba(${pal.edge},0)`);
      ctx.fillStyle = fl;
      ctx.fillRect(0, 0, W, H);
    }

    if (prog > 0 && prog < 1) {
      /* the wall: a wobbling circle stroked three times, wide and faint to thin and white */
      const thick = 46 + 90 * Math.sin(prog * Math.PI);
      const path = new Path2D();
      const N = 120;
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2;
        const rr = r + wob(a, t) * (0.4 + prog);
        const x = g.x + Math.cos(a) * rr, y = g.y + Math.sin(a) * rr;
        if (i) path.lineTo(x, y); else path.moveTo(x, y);
      }
      path.closePath();
      ctx.lineJoin = 'round';
      /* nine strokes from wide and faint to thin and white blend into one soft flame, no blur filter */
      const mix = (a, b, f) => a.map((v, i) => Math.round(v + (b[i] - v) * f));
      const E = pal.edge.split(',').map(Number), M = pal.mid.split(',').map(Number), K = pal.core.split(',').map(Number);
      for (let j = 0; j < 9; j++) {
        const f = j / 8;
        ctx.lineWidth = thick * 1.7 * (1 - f) + 12 * f;
        const rgb = f < 0.55 ? mix(E, M, f / 0.55) : mix(M, K, (f - 0.55) / 0.45);
        ctx.strokeStyle = `rgba(${rgb.join(',')},${(0.09 + 0.1 * f).toFixed(3)})`;
        ctx.stroke(path);
      }
      ctx.lineWidth = 9;
      ctx.strokeStyle = `rgba(${pal.core},0.9)`;
      ctx.stroke(path);
      /* embers leave the wall, mostly upward for fire and downward for the dawn */
      const n = Math.round(5 + 11 * Math.sin(prog * Math.PI));
      for (let i = 0; i < n && parts.length < 240; i++) {
        const a = Math.random() * Math.PI * 2;
        parts.push({
          x: g.x + Math.cos(a) * r, y: g.y + Math.sin(a) * r,
          vx: (Math.random() - 0.5) * 1.3, vy: pal.rise * (0.8 + Math.random() * 2.6),
          life: 0, max: 520 + Math.random() * 800, size: 1 + Math.random() * 2.8,
          rgb: pal.sparks[(Math.random() * pal.sparks.length) | 0], ph: Math.random() * 6.28,
        });
      }
    }

    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life += 16.67;
      if (p.life > p.max) { parts.splice(i, 1); continue; }
      p.x += p.vx + Math.sin(p.ph + p.life * 0.008) * 0.5;
      p.y += p.vy;
      p.vy *= 0.992;
      const k = 1 - p.life / p.max;
      ctx.fillStyle = `rgba(${p.rgb},${(0.9 * k * (0.7 + 0.3 * Math.sin(p.life * 0.04 + p.ph))).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + k), 0, 6.283);
      ctx.fill();
    }

    if (finishing && !parts.length && performance.now() - endAt > 200) { stop(); return; }
    raf = requestAnimationFrame(draw);
  };
  raf = requestAnimationFrame(draw);
  return stop;
}

/* a short shake of the page at the moment of ignition; transform-free for the header */
function shake() {
  const page = document.getElementById('page');
  page?.animate?.(
    [
      { translate: '0 0' }, { translate: '-4px 2px' }, { translate: '4px -2px' },
      { translate: '-3px -1px' }, { translate: '2px 2px' }, { translate: '0 0' },
    ],
    { duration: 300, easing: 'ease-out' },
  );
}

let running = null;
export async function transitionTheme(commit, origin, { effect } = {}) {
  if (running) await running;
  const root = document.documentElement;
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData;
  const r = origin?.getBoundingClientRect();
  const g = revealGeometry(r ? r.left + r.width / 2 : innerWidth / 2, r ? r.top + r.height / 2 : innerHeight / 2, innerWidth, innerHeight);
  let done = false;
  const once = () => { if (!done) { done = true; commit(); } };

  if (!motion) { once(); return; }
  if (!document.startViewTransition) {
    root.classList.add('palette-fade');
    once();
    setTimeout(() => root.classList.remove('palette-fade'), 460);
    return;
  }

  const fx = effect && PALETTE[effect] ? effect : null;
  const cv = fx ? makeCanvas() : null;
  root.classList.add('palette-reveal');
  if (fx) root.dataset.fx = fx;
  let t;
  try { t = document.startViewTransition(once); } catch { root.classList.remove('palette-reveal'); delete root.dataset.fx; cv?.remove(); once(); return; }

  running = (async () => {
    let stop = null;
    try {
      await t.ready;
      const anim = root.animate(
        { clipPath: [`circle(0px at ${g.x}px ${g.y}px)`, `circle(${g.radius}px at ${g.x}px ${g.y}px)`] },
        { duration: fx ? 1250 : 620, easing: fx ? 'cubic-bezier(.55,.05,.25,1)' : 'cubic-bezier(.165,.84,.44,1)', pseudoElement: '::view-transition-new(root)' },
      );
      if (fx) { shake(); stop = burn(anim, g, fx, cv); }
      await t.finished;
    } catch { once(); stop?.(); cv?.remove(); } finally {
      root.classList.remove('palette-reveal');
      delete root.dataset.fx;
      running = null;
    }
  })();
  await running;
}
