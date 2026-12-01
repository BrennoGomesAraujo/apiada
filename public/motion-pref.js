/* One switch for every animation on the site.
   Animations are ON by default. Many Windows machines report "reduce motion" without the person ever having asked
   for it (power saving, remote sessions, "show animations" off), which silently turned the mascot, the fire
   transition and the deck off. So the site follows its own switch (footer: "Animações"), kept in localStorage;
   Data Saver still keeps things calm. Every script and stylesheet reads this one attribute: html[data-motion]. */
const KEY = 'apiada-motion';
export const calm = () => typeof document !== 'undefined' && document.documentElement.dataset.motion === 'off' || !!navigator.connection?.saveData;
export function initMotion() {
  let v = null;
  try { v = localStorage.getItem(KEY); } catch { /* private mode: default */ }
  document.documentElement.dataset.motion = v === 'off' ? 'off' : 'on';
}
export function setMotion(on) {
  document.documentElement.dataset.motion = on ? 'on' : 'off';
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* ignore */ }
  document.dispatchEvent(new CustomEvent('apiada:motion', { detail: { on } }));
}
export function mountMotionSwitch() {
  const slot = document.querySelector('.footer > div');
  if (!slot || slot.querySelector('#motion-switch')) return;
  const b = document.createElement('button');
  b.id = 'motion-switch'; b.type = 'button'; b.className = 'footer-switch';
  const paint = () => { const on = document.documentElement.dataset.motion !== 'off'; b.textContent = 'Animações: ' + (on ? 'ligadas' : 'desligadas'); b.setAttribute('aria-pressed', String(on)); };
  b.onclick = () => { setMotion(document.documentElement.dataset.motion === 'off'); paint(); };
  paint(); slot.append(b);
}
// set before anything else paints
if (typeof document !== "undefined") initMotion();
