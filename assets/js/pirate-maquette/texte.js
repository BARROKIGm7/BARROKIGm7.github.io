// Logique pure des publications (docs/PUBLICATIONS.md) : sujets, mentions, ressemblance avec une source. Modèle des règles de la base.
export const MAX = 500;
export const MAX_TOPICS = 3;
export const MAX_MENTIONS = 5;
const RUN = 5;
const flat = (text) => text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/π/g, 'it');

// « #Éveil » et « #eveil » donnent « eveil ». Chaîne vide : ce n'est pas un sujet.
export function topicKey(raw) {
  const key = flat(raw.replace(/^#/, ''));
  return /^[a-z0-9_]{2,30}$/.test(key) && /[a-z]/.test(key) ? key : '';
}
// Découpe un texte en morceaux : texte simple, mention, sujet. Rien n'est jamais du HTML.
const PIECES = /(?<![\p{L}\p{N}_@#/&.])(?:@([A-Za-z0-9_.-]{3,24})|#([\p{L}\p{M}\p{N}_]{2,40}))(?![\p{L}\p{N}_])/gu;
export function pieces(text) {
  const out = []; let last = 0;
  for (const m of text.matchAll(PIECES)) {
    const name = m[1]?.replace(/[.-]+$/, '');      // le point qui finit une phrase n'est pas dans le pseudo
    const key = m[2] && topicKey(m[2]);
    if (!key && !(name?.length >= 3)) continue;
    const end = name ? m.index + 1 + name.length : m.index + m[0].length;
    out.push({ text: text.slice(last, m.index) }, name ? { text: `@${name}`, mention: name.toLowerCase() } : { text: m[0], topic: key });
    last = end;
  }
  return [...out, { text: text.slice(last) }].filter((x) => x.text);
}
export const topics = (text) => [...new Set(pieces(text).map((x) => x.topic).filter(Boolean))];
export const mentions = (text) => [...new Set(pieces(text).map((x) => x.mention).filter(Boolean))];
export const size = (text) => [...text].length;

// Première suite de cinq mots commune avec une source protégée, ou null.
const words = (text) => flat(text).match(/[a-z0-9]+/g) ?? [];
export function sharedRun(text, source) {
  const own = words(text);
  const book = ` ${words(source).join(' ')} `;
  for (let i = 0; i + RUN <= own.length; i += 1) { const run = own.slice(i, i + RUN).join(' '); if (book.includes(` ${run} `)) return run; }
  return null;
}

// Sujets en vue : un membre compte une fois ; comptes récents, sanctionnés, robots et publications non publiques écartés.
export function trending(posts, member, { hidden = [], least = 2 } = {}) {
  const who = new Map();
  for (const post of posts) {
    const m = member(post.who);
    if (post.scope !== 'tous' || post.removed || post.waiting || !m || m.days < 14 || m.sanctioned || m.robot) continue;
    for (const key of topics(post.text)) if (!hidden.includes(key)) who.set(key, (who.get(key) ?? new Set()).add(post.who));
  }
  return [...who].map(([key, set]) => ({ key, members: set.size })).filter((x) => x.members >= least).sort((a, b) => b.members - a.members || a.key.localeCompare(b.key));
}
