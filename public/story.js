// Rule-based title for a long text (a "historinha"). Synchronous, no network, no AI: it
// runs on every card the moment it is built. An author-written or AI-written `title` on the
// item always wins over this; this is only the fallback so a story never shows up headless.
// The title is display-only and never enters the dedupe hash.
export function ruleTitle(text, max = 56) {
  const clean = String(text ?? '').replace(/\s+/g, ' ').replace(/^["“”'‘’\s]+/, '').trim();
  if (!clean) return 'Uma história';
  const sentences = clean.split(/(?<=[.!?…]["”'’]?)\s+/);
  let t = sentences[0].replace(/[.!?…]+["”'’]?$/, '').trim();
  /* "Oi." is not a title: borrow the next sentence */
  if (t.length < 14 && sentences[1]) t = (t + '. ' + sentences[1]).replace(/[.!?…]+$/, '').trim();
  if (t.length > max) {
    /* cut on a word, never in the middle of one */
    const cut = t.slice(0, max + 1);
    const space = cut.lastIndexOf(' ');
    t = (space > 20 ? cut.slice(0, space) : t.slice(0, max)).replace(/[\s,;:–-]+$/, '') + '…';
  }
  return t.charAt(0).toLocaleUpperCase('pt-BR') + t.slice(1);
}

/* reading time in whole minutes at 200 words a minute, never under one */
export const readingMinutes = (text) => Math.max(1, Math.ceil(String(text ?? '').split(/\s+/).filter(Boolean).length / 200));
