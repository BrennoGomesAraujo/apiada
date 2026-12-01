// Apiada fluid-motion layer: cards arrive in a quick cascade. Original code; the only Bencho
// source in the project is the MIT-licensed Eye tracker, adapted in watcher.js.
// One MutationObserver on the persistent #page shell; nothing runs when the person asked for
// less motion or is on Save-Data.
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !!navigator.connection?.saveData;

/* delay for the i-th item of a batch: a quick cascade that never makes a long list wait */
export const delayFor = (i, step = 45, max = 360) => Math.min(max, Math.max(0, i) * step);

export function words(text) {
  return String(text ?? '').trim().split(/\s+/).filter(Boolean);
}

const isCard = (n) => n.nodeType === 1 && n.matches('.card:not(.feed-skeleton)') && n.parentElement?.matches('.feed-grid,.people-grid,.grid');

export function startMotion() {
  const page = document.getElementById('page');
  if (!page || page.dataset.motion) return;
  page.dataset.motion = '1';
  new MutationObserver((muts) => {
    if (calm()) return;
    let n = 0;
    for (const m of muts) {
      for (const node of m.addedNodes) {
        if (!isCard(node)) continue;
        node.style.setProperty('--enter-delay', delayFor(n++) + 'ms');
        node.classList.add('enter');
        node.addEventListener('animationend', () => node.classList.remove('enter'), { once: true });
      }
    }
  }).observe(page, { childList: true, subtree: true });
}
