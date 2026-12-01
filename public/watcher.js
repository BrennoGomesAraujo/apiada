import {calm} from './motion-pref.js';
/* ══ Apiada mascot — the smile ═════════════════════════════
   The smile from the home ticket: a ring, two short eyes, one curve. Simple on purpose.
   Built on Bencho's MIT-licensed Eye tracker (https://bencho.dev/blocks/eye-tracker),
   rewritten as native SVG + DOM — no React, no runtime dependency. The reasoning in the
   comments below is Bencho's; it is kept because the numbers are what they are for it.

   ── THE FEATURES ARE ON THE BALL, NOT IN FRONT OF IT ───────
   The easy version slides two shapes toward the pointer and reads as stickers on a disc.
   Here the eyes and the mouth are points on a sphere that sits inside the ring. Looking
   left turns the sphere, so a feature travels along the curve, and the one heading for the
   rim moves less and narrows as it turns away from you while the other swings wide. That
   foreshortening is the whole trick — it is what makes a flat face read as something round.

   One turn (yaw and pitch) is the state, sprung toward where the pointer is. Eyes and
   mouth are both read off it, so they can never disagree. It relaxes back to facing you
   when the pointer leaves the window, and it blinks on its own now and then.

   ── FRAMES, NOT MILLISECONDS ───────────────────────────────
   `dt` is expressed in sixtieths of a second and the damping is RAISED to it rather than
   multiplied by it, so a dropped frame decays the same amount of energy as the two frames
   it replaced. Multiplying is the version that makes a spring behave differently on a busy
   page, which is the hardest kind of bug to see.

   ── WRITTEN STRAIGHT TO THE DOM, NEVER THROUGH STATE ───────
   A pointer move is not a render. One loop for every mascot on the page; it parks itself the
   moment everything has settled, stops when the tab is hidden, and skips any mascot that is
   off screen. */

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

/* a feature at (x, y) on the unit sphere, turned by yaw and pitch, as a point in the 100-unit
   box. `scale` is the foreshortening: 1 facing you, 0.35 at the rim. */
export function projectFace(x, y, yaw, pitch, R = 42) {
  const z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
  const x1 = x * Math.cos(yaw) + z * Math.sin(yaw);
  const z1 = -x * Math.sin(yaw) + z * Math.cos(yaw);
  const y2 = y * Math.cos(pitch) - z1 * Math.sin(pitch);
  const z2 = y * Math.sin(pitch) + z1 * Math.cos(pitch);
  return { x: 50 + x1 * R, y: 50 + y2 * R, depth: z2, scale: 0.35 + 0.65 * clamp(z2, 0, 1) };
}

/* a preference, not a live input */
const reduced = () =>
  calm();

/* ── the face, in the ticket's own 150-unit box ─────────────
   ring r=58; eyes are two short strokes at (±27, 64); the mouth is the ticket's curve
   M48 88 c12 25 42 25 54 0. Everything is stored as a fraction of the ring's radius so the
   sphere maths does not care how big the mascot is drawn. */
const BOX = 150;
const C = 75;
const R = 58;
const EYE = { x: 27 / R, y: -11 / R, w: 9, h: 17 };
const MOUTH = [[48, 88], [60, 113], [90, 113], [102, 88]];
const STEPS = 14;

function mouthPoint(t, deep) {
  const u = 1 - t;
  const [a, b, c, d] = MOUTH;
  const bx = u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0];
  const by = u * u * u * a[1] + 3 * u * u * t * (b[1] + deep) + 3 * u * t * t * (c[1] + deep) + t * t * t * d[1];
  return [(bx - C) / R, (by - C) / R];
}

const LINES = [
  'Oi, eu vi você!',
  'Uma risada por dia!',
  'Boa escolha!',
  'Psiu… tem piada nova!',
  'Você me achou!',
  'Hoje vai ser leve.',
  'Cócegas! Hihi.',
  'Me conta uma?',
];
const REACTIONS = {
  like: ['Essa foi boa!', 'Gostou, né?', 'Boa! Curtiu.'],
  copy: ['Copiado! Manda pra alguém.'],
  save: ['Guardei pra você.'],
};
const DIZZY = 'Calma! Fiquei tonta.';
const KEY_MS = 36;
const HOLD_MS = 1400;

const pets = new Set();
let serial = 0;
let frame = 0;
let last = 0;
let blinkTimer = 0;
let installed = false;
let pointer = null;

/* ── one frame of one mascot ────────────────────────────────── */
function paint(p, now) {
  const { eyes, mouth, svg, state: s } = p;
  const yaw = Math.asin(clamp(s.x, -0.5, 0.5));
  const pitch = -Math.asin(clamp(s.y, -0.45, 0.45));
  /* a blink is 170ms down and up, as a squash on each eye; a wink is the same on one side */
  const since = now - p.blinkAt;
  const blink = since >= 0 && since < 170 ? 1 - 0.93 * Math.sin((since / 170) * Math.PI) : 1;
  const wsince = now - p.winkAt;
  const wink = wsince >= 0 && wsince < 520 ? 1 - 0.93 * Math.sin((wsince / 520) * Math.PI) : 1;
  /* the pair leans with a diagonal look and stands level on the axes */
  const tilt = s.x * s.y * 40;

  eyes.forEach((eye, i) => {
    const v = projectFace(i ? EYE.x : -EYE.x, EYE.y, yaw, pitch, R);
    const k = 0.5 + 0.5 * clamp(v.depth, 0, 1);
    const lid = blink * (i === p.winkSide ? wink : 1);
    /* the size is written as a size, never as a scale: a scale stretches the corner with the
       shape, and an eye narrowed for depth gets elliptical corners */
    const w = EYE.w * v.scale;
    const h = Math.max(0.8, EYE.h * k * lid);
    /* an eye is a stroked segment, exactly like the mouth and the ring: the same primitive, written as a path
       with absolute coordinates (no transform attribute, no rect), so no stylesheet or engine quirk can shift it */
    const cx = v.x + C - 50, cy = v.y + C - 50, a = (tilt * Math.PI) / 180;
    let d, sw;
    if (h >= w) { const half = (h - w) / 2; d = `M${(cx - Math.sin(a) * half).toFixed(2)} ${(cy - Math.cos(a) * half).toFixed(2)}L${(cx + Math.sin(a) * half).toFixed(2)} ${(cy + Math.cos(a) * half).toFixed(2)}`; sw = w; }
    else { const half = (w - h) / 2; d = `M${(cx - Math.cos(a) * half).toFixed(2)} ${(cy + Math.sin(a) * half).toFixed(2)}L${(cx + Math.cos(a) * half).toFixed(2)} ${(cy - Math.sin(a) * half).toFixed(2)}`; sw = Math.max(0.8, h); }
    eye.setAttribute('d', d);
    eye.setAttribute('stroke-width', sw.toFixed(2));
    eye.style.opacity = v.depth < 0.05 ? '0' : '1';
  });

  /* the mouth is sampled along its curve and every sample sits on the same sphere, so it
     bends with the turn instead of sliding. It deepens when she is happy. */
  let d = '';
  for (let k = 0; k <= STEPS; k++) {
    const [x, y] = mouthPoint(k / STEPS, s.smile * 9);
    const v = projectFace(x, y, yaw, pitch, R);
    d += `${k ? 'L' : 'M'}${(v.x + C - 50).toFixed(2)} ${(v.y + C - 50).toFixed(2)}`;
  }
  mouth.setAttribute('d', d);

  /* a reaction is a little hop and wobble of the whole face */
  svg.style.transform = s.hop || s.hv ? `translateY(${(-s.hop * 0.7).toFixed(2)}%) rotate(${(s.hv * 1.1).toFixed(2)}deg)` : '';
}

function prune() {
  for (const p of pets) {
    if (!p.face.isConnected) {
      p.observer?.disconnect();
      clearTimeout(p.talkTimer);
      clearTimeout(p.glanceTimer);
      p.turn++;
      pets.delete(p);
    }
  }
}

/* where she looks: your pointer, or — with no pointer (touch, or a pointer that left the
   window) — a glance she took on her own */
function target(p) {
  if (!p.visible || reduced()) { p.tx = p.ty = 0; return; }
  if (!pointer) { p.tx = p.glance.x; p.ty = p.glance.y; return; }
  const r = p.face.getBoundingClientRect();
  if (!r.width || !r.height) { p.tx = p.ty = 0; return; }
  const dx = pointer.x - r.left - r.width / 2;
  const dy = pointer.y - r.top - r.height / 2;
  const d = Math.hypot(dx, dy) || 1;
  /* the reach is the page's, so the eyes arrive at the rim as you arrive at the edge */
  const reach = Math.max(100, Math.min(innerWidth, innerHeight) * 0.23);
  const far = Math.min(0.46, Math.tanh(d / reach) * (p.follow / 100) * 0.95);
  p.tx = (dx / d) * far;
  p.ty = (dy / d) * far;
}

function tick(now) {
  frame = 0;
  if (document.hidden) return;
  prune();
  const dt = last ? clamp((now - last) / 16.67, 0.15, 2) : 1;
  last = now;
  let busy = false;
  for (const p of pets) {
    if (!p.visible) continue;
    target(p);
    const s = p.state;
    if (reduced()) {
      Object.assign(s, { x: 0, y: 0, vx: 0, vy: 0, smile: 0, hop: 0, hv: 0 });
      paint(p, now);
      continue;
    }
    /* one spring per axis; Bounce loosens the damping */
    for (const axis of ['x', 'y']) {
      const v = 'v' + axis;
      const t = p['t' + axis];
      s[v] = (s[v] + (t - s[axis]) * 0.105 * dt) * Math.pow(0.73 + p.bounce * 0.0015, dt);
      s[axis] = clamp(s[axis] + s[v] * dt, -0.7, 0.7);
      if (Math.abs(t - s[axis]) + Math.abs(s[v]) < 0.0015) { s[axis] = t; s[v] = 0; } else busy = true;
    }
    /* the hop is a spring toward the ground, a little under-damped so she lands and settles */
    s.hv = (s.hv - s.hop * 0.2 * dt) * Math.pow(0.88, dt);
    s.hop = Math.max(-2, s.hop + s.hv * dt);
    if (Math.abs(s.hop) + Math.abs(s.hv) < 0.02) { s.hop = 0; s.hv = 0; } else busy = true;
    /* the smile eases; it should not overshoot */
    const want = p.laughUntil > now ? 1 : p.hover || p.talking ? 0.6 : 0;
    s.smile += (want - s.smile) * (1 - Math.pow(0.76, dt));
    if (Math.abs(want - s.smile) > 0.008) busy = true; else s.smile = want;
    if (now - p.blinkAt < 170 || now - p.winkAt < 520 || p.laughUntil > now) busy = true;
    paint(p, now);
  }
  if (busy) frame = requestAnimationFrame(tick); else last = 0;
}

function wake() {
  if (!frame && !document.hidden && !reduced()) frame = requestAnimationFrame(tick);
}

/* ── alive without being poked ──────────────────────────────── */
function scheduleBlink() {
  clearTimeout(blinkTimer);
  if (document.hidden || reduced()) return;
  blinkTimer = setTimeout(() => {
    prune();
    if (!pets.size) return;
    for (const p of pets) {
      if (!p.visible) continue;
      p.blinkAt = performance.now();
      /* a glance every so often, when nothing is steering her */
      if (!pointer && Math.random() < 0.55) {
        const a = Math.random() * Math.PI * 2;
        const far = 0.25 + Math.random() * 0.25;
        p.glance = { x: Math.cos(a) * far, y: Math.sin(a) * far * 0.7 };
        clearTimeout(p.glanceTimer);
        p.glanceTimer = setTimeout(() => { p.glance = { x: 0, y: 0 }; wake(); }, 900);
      }
    }
    wake();
    scheduleBlink();
  }, 2800 + Math.random() * 3000);
}

/* ── she talks back ─────────────────────────────────────────
   One short line typed a letter at a time, held to be read, then folded away. Never the same
   line twice running. The typed span is hidden from screen readers (it would announce every
   letter); a visually hidden copy carries the whole line. */
async function say(p, text) {
  if (!p.bubble) return;
  const mine = ++p.turn;
  const wait = (ms) => new Promise((r) => (p.talkTimer = setTimeout(r, ms)));
  p.talking = true;
  p.bubble.classList.add('on');
  p.bubbleFull.textContent = text;
  p.bubbleTyped.textContent = '';
  wake();
  if (reduced()) p.bubbleTyped.textContent = text;
  else {
    for (let k = 1; k <= text.length; k++) {
      await wait(KEY_MS + Math.random() * 28);
      if (mine !== p.turn) return;
      p.bubbleTyped.textContent = text.slice(0, k);
    }
  }
  await wait(HOLD_MS + text.length * 18);
  if (mine !== p.turn) return;
  p.talking = false;
  p.bubble.classList.remove('on');
  wake();
}

function pick(list, p) {
  let i = Math.floor(Math.random() * list.length);
  if (list.length > 1 && list[i] === p.lastLine) i = (i + 1) % list.length;
  return (p.lastLine = list[i]);
}

function react(p, kind) {
  if (!p.visible) return;
  const now = performance.now();
  if (kind === 'nav') { p.blinkAt = now; wake(); return; }
  if (reduced()) { if (REACTIONS[kind]) say(p, pick(REACTIONS[kind], p)); return; }
  if (kind === 'copy') { p.winkAt = now; p.winkSide = 1; } else p.laughUntil = now + 900;
  p.state.hv = kind === 'like' ? 3.4 : 2.4;
  if (REACTIONS[kind]) say(p, pick(REACTIONS[kind], p));
  wake();
}

function install() {
  if (installed) return;
  installed = true;
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    pointer = { x: e.clientX, y: e.clientY };
    wake();
  }, { passive: true });
  const rest = () => { pointer = null; wake(); };
  document.documentElement.addEventListener('pointerleave', rest);
  window.addEventListener('blur', rest);
  window.addEventListener('resize', wake, { passive: true });
  document.addEventListener('apiada:react', (e) => { for (const p of pets) react(p, e.detail?.kind); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(frame); frame = last = 0; clearTimeout(blinkTimer); pointer = null; }
    else { wake(); scheduleBlink(); }
  });
  document.addEventListener('apiada:motion', () => {
    if (reduced()) {
      cancelAnimationFrame(frame); frame = last = 0; clearTimeout(blinkTimer);
      for (const p of pets) { p.state = freshState(); paint(p, performance.now()); }
    } else { wake(); scheduleBlink(); }
  });
  scheduleBlink();
}

const freshState = () => ({ x: 0, y: 0, vx: 0, vy: 0, smile: 0, hop: 0, hv: 0 });

/* ── the mascot ─────────────────────────────────────────────
   Watcher(host, { follow, bounce, size, interactive, tile })
   follow       how far she turns toward the pointer, 0..100
   bounce       how much the turn overshoots and settles, 0..100
   size         px; otherwise --watch-size from CSS
   interactive  a button you can press; she answers. Otherwise decorative.
   tile         'butter' | 'cream' draws the face on a rounded tile (the logo); false is just
                the ring, for use on a surface that already has a colour (the home ticket). */
export function Watcher(host, { follow = 60, bounce = 30, size, interactive = false, tile = 'butter' } = {}) {
  if (!host || host.querySelector('.watcher-3d')) return;
  const old = host.querySelector('img,svg');
  const face = document.createElement(interactive ? 'button' : 'span');
  if (interactive) { face.type = 'button'; face.setAttribute('aria-label', 'Interagir com a mascote da Apiada'); }
  else face.setAttribute('aria-hidden', 'true');
  face.className = 'eye-tracker watcher-3d' + (interactive ? ' watcher-play' : '') + (tile ? ' watch-tile-' + tile : ' watch-bare');
  if (size) face.style.setProperty('--watch-size', `${size}px`);
  const k = tile ? 0.8 : 1;
  face.innerHTML =
    `<svg viewBox="0 0 ${BOX} ${BOX}" width="${BOX}" height="${BOX}" aria-hidden="true" focusable="false">` +
    (tile ? `<rect class="watch-tile" x="3" y="3" width="144" height="144" rx="40"/>` : '') +
    `<g transform="translate(${C} ${C}) scale(${k}) translate(${-C} ${-C})">` +
    `<circle class="watch-ring" cx="${C}" cy="${C}" r="${R}" fill="none" stroke-width="${tile ? 8 : 6}"/>` +
    `<path class="watch-eye" fill="none" stroke-linecap="round"/><path class="watch-eye" fill="none" stroke-linecap="round"/>` +
    `<path class="watch-mouth" fill="none" stroke-width="${tile ? 9 : 7}" stroke-linecap="round" stroke-linejoin="round"/>` +
    `</g></svg>`;
  if (old) old.replaceWith(face); else host.replaceChildren(face);

  const p = {
    face,
    svg: face.querySelector('svg'),
    eyes: [...face.querySelectorAll('.watch-eye')],
    mouth: face.querySelector('.watch-mouth'),
    state: freshState(),
    tx: 0, ty: 0,
    glance: { x: 0, y: 0 },
    follow: clamp(follow, 0, 100),
    bounce: clamp(bounce, 0, 100),
    blinkAt: -Infinity, winkAt: -Infinity, winkSide: 1, laughUntil: 0,
    visible: true, hover: false, talking: false, lastLine: '', turn: 0, taps: [],
  };
  pets.add(p);
  paint(p, performance.now());

  /* it only runs while it can be seen */
  if ('IntersectionObserver' in window) {
    p.observer = new IntersectionObserver(([e]) => { p.visible = e.isIntersecting; if (p.visible) wake(); });
    p.observer.observe(face);
  }
  face.addEventListener('pointerenter', () => { p.hover = true; wake(); });
  face.addEventListener('pointerleave', () => { p.hover = false; wake(); });

  if (interactive) {
    const bubble = document.createElement('span');
    bubble.className = 'watch-say';
    bubble.setAttribute('role', 'status');
    bubble.innerHTML = '<span class="watch-typed" aria-hidden="true"></span><i class="watch-caret" aria-hidden="true"></i><span class="watch-sr"></span>';
    host.append(bubble);
    p.bubble = bubble;
    p.bubbleTyped = bubble.querySelector('.watch-typed');
    p.bubbleFull = bubble.querySelector('.watch-sr');
    face.addEventListener('click', () => {
      const now = performance.now();
      p.taps = p.taps.filter((t) => now - t < 2500).concat(now);
      const dizzy = p.taps.length >= 5;
      if (dizzy) p.taps = [];
      p.laughUntil = now + 900;
      p.blinkAt = now;
      if (!reduced()) p.state.hv = dizzy ? 4.2 : 3;
      say(p, dizzy ? DIZZY : pick(LINES, p));
      wake();
    });
  }
  install();
  wake();
  return face;
}
