// Apiada fluid-motion layer. The ideas (a spring-eased press, a staggered rise, a pill that
// travels between tabs) are in the family of Bencho's blocks, but this file is written from
// scratch: no Bencho source is copied here. The only Bencho code in the project is the
// MIT-licensed Eye tracker, adapted in watcher.js.
//
// One MutationObserver on the persistent #page shell, no per-route wiring, nothing runs when
// the person asked for less motion or is on Save-Data.
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !!navigator.connection?.saveData;

/* delay for the i-th item of a batch: a quick cascade that never makes a long list wait */
export const delayFor = (i, step = 45, max = 360) => Math.min(max, Math.max(0, i) * step);

export function words(text) {
  return String(text ?? '').trim().split(/\s+/).filter(Boolean);
}

/* a plain-text heading becomes words that rise into place; the heading keeps its text for
   assistive tech through aria-label, the animated copy is hidden from it */
export function rise(h) {
  if (!h || h.dataset.rise || h.children.length) return;
  const list = words(h.textContent);
  if (!list.length || list.length > 14) return;
  h.dataset.rise = '1';
  h.setAttribute('aria-label', list.join(' '));
  h.replaceChildren(
    ...list.flatMap((w, i) => {
      const outer = document.createElement('span');
      outer.className = 'w';
      outer.setAttribute('aria-hidden', 'true');
      const inner = document.createElement('span');
      inner.style.setProperty('--i', i);
      inner.textContent = w;
      outer.append(inner);
      return i ? [document.createTextNode(' '), outer] : [outer];
    }),
  );
}

const isCard = (n) => n.nodeType === 1 && n.matches('.card:not(.feed-skeleton)') && n.parentElement?.matches('.feed-grid,.people-grid,.grid');

/* the pill that travels between the main navigation links like a drop of liquid */
function pill(nav) {
  if (!nav || nav.dataset.pill) return;
  nav.dataset.pill = '1';
  const dot = document.createElement('i');
  dot.className = 'nav-pill';
  dot.setAttribute('aria-hidden', 'true');
  nav.prepend(dot);
  let first = true;
  const place = () => {
    const a = nav.querySelector('a[aria-current=page]');
    if (!a || !a.offsetWidth) { dot.style.opacity = '0'; return; }
    dot.style.opacity = '1';
    if (first) { dot.style.transition = 'none'; }
    dot.style.transform = `translate(${a.offsetLeft}px,${a.offsetTop}px)`;
    dot.style.width = a.offsetWidth + 'px';
    dot.style.height = a.offsetHeight + 'px';
    if (first) { void dot.offsetWidth; dot.style.transition = ''; first = false; }
  };
  new MutationObserver(place).observe(nav, { attributes: true, subtree: true, attributeFilter: ['aria-current'] });
  addEventListener('resize', place, { passive: true });
  document.fonts?.ready.then(place);
  place();
}

export function startMotion() {
  const page = document.getElementById('page');
  if (!page || page.dataset.motion) return;
  page.dataset.motion = '1';
  pill(document.querySelector('.nav nav'));
  new MutationObserver((muts) => {
    if (calm()) return;
    let n = 0;
    for (const m of muts) {
      for (const node of m.addedNodes) {
        if (node.nodeType !== 1) continue;
        if (isCard(node)) {
          node.style.setProperty('--enter-delay', delayFor(n++) + 'ms');
          node.classList.add('enter');
          node.addEventListener('animationend', () => node.classList.remove('enter'), { once: true });
        } else if (node.matches('h1')) rise(node);
      }
    }
  }).observe(page, { childList: true, subtree: true });
}
