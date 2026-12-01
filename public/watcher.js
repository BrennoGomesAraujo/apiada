/* ══ Apiada mascot — "Ada" ════════════════════════════════
   Built on Bencho's MIT-licensed Eye tracker (https://bencho.dev/blocks/eye-tracker),
   rewritten as native SVG + DOM: no React, no runtime dependency.
   The original attribution and the reasoning in the comments below are kept on
   purpose; the numbers are what they are for those reasons.

   ── THE FEATURES ARE ON THE BALL, NOT IN FRONT OF IT ───────
   The easy version slides two shapes toward the pointer and reads as stickers on
   a disc. Here every feature — eyes, cheeks, mouth — is a point on one sphere.
   Looking left turns the sphere, so a feature travels along the curve, and the one
   heading for the rim moves less and narrows as it turns away from you while the
   other swings wide. That foreshortening is what makes a flat shape read as round.

   One turn (yaw and pitch) is the state, sprung toward where the pointer is. Every
   feature is read off it, so they can never disagree.

   ── WHAT ADA ADDS ──────────────────────────────────────────
   A hop with squash and stretch, a tuft that lags behind the body (follow-through),
   a shadow that shrinks as she lifts, cheeks that warm up when she smiles, a wink,
   a smirk in Dark mode, and sleep after a long quiet. A press gives under the
   finger; a reaction (like, copy, save) makes her laugh. All of it is one spring
   family on one loop.

   ── FRAMES, NOT MILLISECONDS ───────────────────────────────
   `dt` is expressed in sixtieths of a second and the damping is RAISED to it rather
   than multiplied by it, so a dropped frame decays the same amount of energy as
   the two frames it replaced. Multiplying is the version that makes a spring behave
   differently on a busy page, which is the hardest kind of bug to see.

   ── WRITTEN STRAIGHT TO THE DOM, NEVER THROUGH STATE ───────
   A pointer move is not a render. The loop parks itself the moment everything has
   settled, stops when the tab is hidden and when the mascot is off screen. */

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

/* a feature at (x, y) on the unit sphere, turned by yaw and pitch, as a point in
   the 100-unit box. `scale` is the foreshortening: 1 facing you, 0.35 at the rim. */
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
  matchMedia('(prefers-reduced-motion: reduce)').matches || !!navigator.connection?.saveData;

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
let lastActive = performance.now();

/* ── one frame of one mascot ────────────────────────────────── */
function paint(p, now) {
  const { face, eyes, glints, cheeks, mouth, body, tuft, shadow, state: s } = p;
  const yaw = Math.asin(clamp(s.x, -0.73, 0.73));
  const pitch = -Math.asin(clamp(s.y, -0.65, 0.65));
  /* a blink is 170ms down and up, as a squash on each eye; a wink is the same on
     one side only, and sleep holds the lids most of the way down */
  const since = now - p.blinkAt;
  const blink = since >= 0 && since < 170 ? 1 - 0.93 * Math.sin((since / 170) * Math.PI) : 1;
  const wsince = now - p.winkAt;
  const wink = wsince >= 0 && wsince < 520 ? 1 - 0.93 * Math.sin((wsince / 520) * Math.PI) : 1;
  const sleepLid = 1 - 0.7 * s.sleep;
  /* the pair leans with a diagonal look and stands level on the axes */
  const tilt = s.x * s.y * 54;
  const dark = document.documentElement.dataset.mode === 'dark';
  const smirk = dark ? 1 : 0;

  eyes.forEach((eye, i) => {
    const v = projectFace(i ? 0.235 : -0.235, -0.17 + s.sleep * 0.05, yaw, pitch, 40);
    const k = 0.5 + 0.5 * clamp(v.depth, 0, 1);
    const lid = blink * sleepLid * (i === p.winkSide ? wink : 1);
    /* size is written as a size, never as a scale: a scale stretches the corner
       with the shape, and an eye narrowed for depth gets elliptical corners */
    const w = 11 * v.scale;
    const h = Math.max(0.7, 17 * k * lid);
    const r = eye.firstElementChild;
    eye.setAttribute('transform', `translate(${v.x.toFixed(2)} ${v.y.toFixed(2)}) rotate(${tilt.toFixed(2)})`);
    r.setAttribute('x', (-w / 2).toFixed(2));
    r.setAttribute('y', (-h / 2).toFixed(2));
    r.setAttribute('width', w.toFixed(2));
    r.setAttribute('height', h.toFixed(2));
    r.setAttribute('rx', Math.min(w, h, 11) / 2 + 0);
    /* a small glint, top right of the eye, that closes with the lid */
    const g = glints[i];
    g.setAttribute('cx', (w * 0.17).toFixed(2));
    g.setAttribute('cy', (-h * 0.2).toFixed(2));
    g.setAttribute('r', (1.7 * v.scale * (lid > 0.5 ? 1 : 0)).toFixed(2));
    eye.style.opacity = v.depth < 0.05 ? '0' : '1';
  });

  /* cheeks sit lower and wider than the eyes, and warm up with the smile */
  cheeks.forEach((c, i) => {
    const v = projectFace(i ? 0.44 : -0.44, 0.1, yaw, pitch, 40);
    c.setAttribute('cx', v.x.toFixed(2));
    c.setAttribute('cy', v.y.toFixed(2));
    c.setAttribute('rx', (5.6 * v.scale).toFixed(2));
    c.setAttribute('ry', (3.3 * (0.6 + 0.4 * v.scale)).toFixed(2));
    c.style.opacity = v.depth < 0.1 ? '0' : (0.28 + 0.5 * clamp(s.smile, 0, 1)).toFixed(2);
  });

  /* the mouth follows the same curved surface. Its opening is expressive, not a
     separate sticker; in Dark mode one corner climbs into a smirk */
  const open = clamp(s.smile, 0, 1.4) * (1 - s.sleep);
  const a = projectFace(-0.29, 0.15 + smirk * 0.03, yaw, pitch, 40);
  const c = projectFace(0.29, 0.15 - smirk * 0.05, yaw, pitch, 40);
  const top = projectFace(0, 0.29 - open * 0.035, yaw, pitch, 40);
  const bottom = projectFace(0, 0.43 + open * 0.19 - s.sleep * 0.14, yaw, pitch, 40);
  mouth.setAttribute(
    'd',
    `M${a.x.toFixed(2)} ${a.y.toFixed(2)} Q${top.x.toFixed(2)} ${top.y.toFixed(2)} ${c.x.toFixed(2)} ${c.y.toFixed(2)} Q${bottom.x.toFixed(2)} ${bottom.y.toFixed(2)} ${a.x.toFixed(2)} ${a.y.toFixed(2)} Z`,
  );

  /* ── squash and stretch ───────────────────────────────────
     Rising stretches her tall and thin, landing squashes her wide and low, and a
     press gives under the finger. All pivot on her feet so she stays planted. */
  const st = clamp(s.hv * 0.05, -0.2, 0.16) - 0.1 * s.press;
  const sy = 1 + st;
  const sx = 1 - st * 0.5;
  body.setAttribute(
    'transform',
    `translate(0 ${(-s.hop).toFixed(2)}) rotate(${(s.x * 4).toFixed(2)} 50 94) translate(50 94) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(-50 -94)`,
  );
  /* the tuft is follow-through: it lags the body and swings the other way */
  tuft.setAttribute('transform', `rotate(${s.ta.toFixed(2)} 50 6)`);
  shadow.setAttribute('rx', (34 * (1 - s.hop * 0.025)).toFixed(2));
  shadow.style.opacity = clamp(0.3 - s.hop * 0.02, 0.1, 0.3).toFixed(2);
  face.style.setProperty('--watch-shift-x', `${s.x * 7}%`);
  face.style.setProperty('--watch-shift-y', `${s.y * 7}%`);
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

/* where she looks: your pointer, or — with no pointer (touch, or a pointer that
   left the window) — a glance she took on her own */
function target(p) {
  if (p.sleepy || !p.visible || reduced()) { p.tx = p.ty = 0; return; }
  if (!pointer) { p.tx = p.glance.x; p.ty = p.glance.y; return; }
  const r = p.face.getBoundingClientRect();
  if (!r.width || !r.height) { p.tx = p.ty = 0; return; }
  const dx = pointer.x - r.left - r.width / 2;
  const dy = pointer.y - r.top - r.height / 2;
  const d = Math.hypot(dx, dy) || 1;
  const reach = Math.max(100, Math.min(innerWidth, innerHeight) * 0.23);
  const far = Math.min(0.72, Math.tanh(d / reach) * (p.follow / 100) * 1.25);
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
      Object.assign(s, { x: 0, y: 0, vx: 0, vy: 0, smile: 0, hop: 0, hv: 0, press: 0, sleep: 0, ta: 0, tv: 0 });
      paint(p, now);
      continue;
    }
    /* look: one spring per axis; Bounce loosens the damping */
    for (const axis of ['x', 'y']) {
      const v = 'v' + axis;
      const t = p['t' + axis];
      s[v] = (s[v] + (t - s[axis]) * 0.105 * dt) * Math.pow(0.73 + p.bounce * 0.0015, dt);
      s[axis] = clamp(s[axis] + s[v] * dt, -0.82, 0.82);
      if (Math.abs(t - s[axis]) + Math.abs(s[v]) < 0.0015) { s[axis] = t; s[v] = 0; } else busy = true;
    }
    /* hop: a spring toward the ground with a little less damping than the look,
       so she lands and settles instead of stopping dead */
    s.hv = (s.hv - s.hop * 0.2 * dt) * Math.pow(0.88, dt);
    s.hop = Math.max(-3, s.hop + s.hv * dt);
    if (Math.abs(s.hop) + Math.abs(s.hv) < 0.02) { s.hop = 0; s.hv = 0; } else busy = true;
    /* the tuft chases where the body is going, a beat late */
    const ta = -s.x * 16 - s.hv * 3.2 - s.vx * 60;
    s.tv = (s.tv + (ta - s.ta) * 0.09 * dt) * Math.pow(0.8, dt);
    s.ta = clamp(s.ta + s.tv * dt, -34, 34);
    if (Math.abs(ta - s.ta) + Math.abs(s.tv) < 0.05) { s.tv = 0; if (Math.abs(ta) < 0.05) s.ta = 0; } else busy = true;
    /* smile, press and sleep ease; they are not springs, they should not overshoot */
    const want = p.laughUntil > now ? 1.35 : p.hover || p.talking ? 1 : 0;
    s.smile += (want - s.smile) * (1 - Math.pow(0.76, dt));
    if (Math.abs(want - s.smile) > 0.008) busy = true; else s.smile = want;
    const press = p.pressed ? 1 : 0;
    s.press += (press - s.press) * (1 - Math.pow(0.7, dt));
    if (Math.abs(press - s.press) > 0.01) busy = true; else s.press = press;
    const sleep = p.sleepy ? 1 : 0;
    s.sleep += (sleep - s.sleep) * (1 - Math.pow(0.9, dt));
    if (Math.abs(sleep - s.sleep) > 0.01) busy = true; else s.sleep = sleep;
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
    const now = performance.now();
    const quiet = now - lastActive > 45000;
    for (const p of pets) {
      if (!p.visible) continue;
      if (quiet && !p.sleepy) p.sleepy = true;
      if (!p.sleepy) p.blinkAt = now;
      /* a glance every so often, when nothing is steering her */
      if (!pointer && !p.sleepy && Math.random() < 0.55) {
        const a = Math.random() * Math.PI * 2;
        const far = 0.3 + Math.random() * 0.25;
        p.glance = { x: Math.cos(a) * far, y: Math.sin(a) * far * 0.7 };
        clearTimeout(p.glanceTimer);
        p.glanceTimer = setTimeout(() => { p.glance = { x: 0, y: 0 }; wake(); }, 900);
      }
    }
    wake();
    scheduleBlink();
  }, 2800 + Math.random() * 3000);
}

function activity() {
  lastActive = performance.now();
  let woke = false;
  for (const p of pets) if (p.sleepy) { p.sleepy = false; p.blinkAt = lastActive; woke = true; }
  if (woke) wake();
}

/* ── she talks back ─────────────────────────────────────────
   One short line typed a letter at a time, held to be read, then folded away.
   Never the same line twice running. The typed span is hidden from screen readers
   (it would announce every letter); a visually hidden copy carries the whole line. */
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

function react(p, kind) {
  if (!p.visible) return;
  const now = performance.now();
  if (kind === 'nav') { p.blinkAt = now; wake(); return; }
  if (reduced()) { if (REACTIONS[kind]) say(p, pick(REACTIONS[kind], p)); return; }
  if (kind === 'copy') { p.winkAt = now; p.winkSide = 1; }
  else p.laughUntil = now + 900;
  p.state.hv = kind === 'like' ? 4.4 : 3.2;
  if (REACTIONS[kind]) say(p, pick(REACTIONS[kind], p));
  wake();
}

function pick(list, p) {
  let i = Math.floor(Math.random() * list.length);
  if (list.length > 1 && list[i] === p.lastLine) i = (i + 1) % list.length;
  return (p.lastLine = list[i]);
}

function install() {
  if (installed) return;
  installed = true;
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    pointer = { x: e.clientX, y: e.clientY };
    activity();
    wake();
  }, { passive: true });
  for (const type of ['pointerdown', 'keydown', 'wheel', 'touchstart']) window.addEventListener(type, activity, { passive: true });
  document.addEventListener('scroll', activity, { passive: true, capture: true });
  const rest = () => { pointer = null; wake(); };
  document.documentElement.addEventListener('pointerleave', rest);
  window.addEventListener('blur', rest);
  window.addEventListener('resize', wake, { passive: true });
  document.addEventListener('apiada:react', (e) => { activity(); for (const p of pets) react(p, e.detail?.kind); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(frame); frame = last = 0; clearTimeout(blinkTimer); pointer = null; }
    else { activity(); wake(); scheduleBlink(); }
  });
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', () => {
    if (reduced()) {
      cancelAnimationFrame(frame); frame = last = 0; clearTimeout(blinkTimer);
      for (const p of pets) { p.state = freshState(); paint(p, performance.now()); }
    } else { wake(); scheduleBlink(); }
  });
  scheduleBlink();
}

const freshState = () => ({ x: 0, y: 0, vx: 0, vy: 0, smile: 0, hop: 0, hv: 0, press: 0, sleep: 0, ta: 0, tv: 0 });

/* ── the mascot ─────────────────────────────────────────────
   Watcher(host, { follow, bounce, size, interactive })
   follow  how far she turns toward the pointer, 0..100
   bounce  how much the turn overshoots and settles, 0..100
   size    px; otherwise --watch-size from CSS
   interactive  a button you can press; she answers. Otherwise decorative. */
export function Watcher(host, { follow = 60, bounce = 30, size, interactive = false } = {}) {
  if (!host || host.querySelector('.watcher-3d')) return;
  const old = host.querySelector('img');
  const face = document.createElement(interactive ? 'button' : 'span');
  if (interactive) { face.type = 'button'; face.setAttribute('aria-label', 'Interagir com a mascote da Apiada'); }
  else face.setAttribute('aria-hidden', 'true');
  face.className = 'eye-tracker watcher-3d' + (interactive ? ' watcher-play' : '');
  if (size) face.style.setProperty('--watch-size', `${size}px`);
  const id = 'watch-' + ++serial;
  face.innerHTML = `<svg viewBox="0 0 100 100" width="100" height="100" aria-hidden="true" focusable="false"><defs><linearGradient id="${id}-body" x1="0%" y1="0%" x2="90%" y2="100%"><stop class="watch-stop-light" offset="0"/><stop class="watch-stop-mid" offset=".57"/><stop class="watch-stop-dark" offset="1"/></linearGradient><radialGradient id="${id}-glow" cx="28%" cy="12%" r="90%"><stop stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><clipPath id="${id}-clip"><rect x="5" y="4" width="90" height="88" rx="25"/></clipPath></defs><ellipse class="watch-shadow" cx="50" cy="99" rx="34" ry="4.2"/><g class="watch-body"><g class="watch-tuft"><path d="M50 7C47 -2 55 -7 63 -4" fill="none" stroke-width="3.4" stroke-linecap="round"/><circle cx="63.4" cy="-4.2" r="2.4"/></g><rect class="watch-base" x="5" y="11" width="90" height="87" rx="25"/><rect x="5" y="4" width="90" height="88" rx="25" fill="url(#${id}-body)"/><rect x="6" y="5" width="88" height="86" rx="24" fill="url(#${id}-glow)"/><path d="M21 12Q10 18 11 34" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2.6" stroke-linecap="round"/><g class="watch-features" clip-path="url(#${id}-clip)"><ellipse class="watch-cheek" rx="5.6" ry="3.3"/><ellipse class="watch-cheek" rx="5.6" ry="3.3"/><g class="watch-eye"><rect x="-5.5" y="-8.5" width="11" height="17" rx="5.5"/><circle class="watch-glint" r="1.7"/></g><g class="watch-eye"><rect x="-5.5" y="-8.5" width="11" height="17" rx="5.5"/><circle class="watch-glint" r="1.7"/></g><path class="watch-mouth" stroke-width="2.1" stroke-linejoin="round"/></g></g></svg>`;
  if (old) old.replaceWith(face); else host.replaceChildren(face);

  const p = {
    face,
    body: face.querySelector('.watch-body'),
    tuft: face.querySelector('.watch-tuft'),
    shadow: face.querySelector('.watch-shadow'),
    eyes: [...face.querySelectorAll('.watch-eye')],
    glints: [...face.querySelectorAll('.watch-glint')],
    cheeks: [...face.querySelectorAll('.watch-cheek')],
    mouth: face.querySelector('.watch-mouth'),
    state: freshState(),
    tx: 0, ty: 0,
    glance: { x: 0, y: 0 },
    follow: clamp(follow, 0, 100),
    bounce: clamp(bounce, 0, 100),
    blinkAt: -Infinity, winkAt: -Infinity, winkSide: 1, laughUntil: 0,
    visible: true, hover: false, talking: false, pressed: false, sleepy: false,
    lastLine: '', turn: 0, taps: [],
  };
  pets.add(p);
  paint(p, performance.now());

  /* it only runs while it can be seen */
  if ('IntersectionObserver' in window) {
    p.observer = new IntersectionObserver(([e]) => { p.visible = e.isIntersecting; if (p.visible) wake(); });
    p.observer.observe(face);
  }
  face.addEventListener('pointerenter', () => { p.hover = true; wake(); });
  face.addEventListener('pointerleave', () => { p.hover = false; p.pressed = false; wake(); });

  if (interactive) {
    const bubble = document.createElement('span');
    bubble.className = 'watch-say';
    bubble.setAttribute('role', 'status');
    bubble.innerHTML = '<span class="watch-typed" aria-hidden="true"></span><i class="watch-caret" aria-hidden="true"></i><span class="watch-sr"></span>';
    host.append(bubble);
    p.bubble = bubble;
    p.bubbleTyped = bubble.querySelector('.watch-typed');
    p.bubbleFull = bubble.querySelector('.watch-sr');
    face.addEventListener('pointerdown', () => { p.pressed = true; wake(); });
    for (const t of ['pointerup', 'pointercancel']) face.addEventListener(t, () => { p.pressed = false; wake(); });
    face.addEventListener('click', () => {
      const now = performance.now();
      p.taps = p.taps.filter((t) => now - t < 2500).concat(now);
      const dizzy = p.taps.length >= 5;
      if (dizzy) p.taps = [];
      activity();
      p.laughUntil = now + 900;
      p.blinkAt = now;
      if (!reduced()) p.state.hv = dizzy ? 5.2 : 3.6;
      say(p, dizzy ? DIZZY : pick(LINES, p));
      wake();
    });
  }
  install();
  wake();
  return face;
}
