// Logique pure de l'espace pirate, testée par node --test : nombres, temps, recherche tolérante, registre chaîné.
export function compact(value) {
  for (const [size, unit] of [[1e9, 'Md'], [1e6, 'M'], [1e4, 'k']]) {
    if (value >= size) return `${(value / (unit === 'k' ? 1e3 : size)).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} ${unit}`;
  }
  return value.toLocaleString('fr-FR');
}
// Jamais la couleur seule : flèche ET signe.
export function change(percent) {
  const value = Math.round(percent * 10) / 10;
  if (value === 0) return { way: 'flat', text: '= 0 %', words: 'stable' };
  const size = Math.abs(value).toLocaleString('fr-FR', { maximumFractionDigits: 1 });
  return value > 0 ? { way: 'up', text: `▲ +${size} %`, words: `en hausse de ${size} %` } : { way: 'down', text: `▼ −${size} %`, words: `en baisse de ${size} %` };
}
export function ago(minutes) {
  if (minutes < 1) return 'maintenant';
  if (minutes < 60) return `il y a ${minutes} min`;
  if (minutes < 1440) return `il y a ${Math.floor(minutes / 60)} h`;
  return `il y a ${Math.floor(minutes / 1440)} j`;
}

export const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9π]+/g, ' ').trim();
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
// 0 : début d'un mot, 1 : contenu, 2 : une ou deux fautes de frappe, -1 : rien.
export function match(query, text) {
  const q = plain(query);
  const t = plain(text);
  if (q.length < 2) return -1;
  if (` ${t}`.includes(` ${q}`)) return 0;
  if (t.includes(q)) return 1;
  if (q.length < 4) return -1;
  const allowed = q.length < 7 ? 1 : 2;
  return t.split(' ').some((word) => distance(q, word) <= allowed || distance(q, word.slice(0, q.length)) <= allowed) ? 2 : -1;
}
export const find = (query, list, name) => list.map((item) => [match(query, name(item)), item]).filter(([score]) => score >= 0).sort((a, b) => a[0] - b[0]).map(([, item]) => item);

const hex = (buffer) => [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
export const sha256 = async (data) => hex(await crypto.subtle.digest('SHA-256', typeof data === 'string' ? new TextEncoder().encode(data) : data));
export const shortId = (print) => `#${print.slice(0, 6).toUpperCase()}`;

// Le registre : chaque entrée contient l'empreinte de la précédente. En changer une casse toutes les suivantes.
const START = '0'.repeat(64);
const seal = ({ no, date, action, butin, from, to, previous }) => sha256(JSON.stringify([no, date, action, butin, from, to, previous]));
export async function chain(entries) {
  const list = [];
  for (const [i, entry] of entries.entries()) {
    const line = { ...entry, no: i + 1, previous: list[i - 1]?.print ?? START };
    list.push({ ...line, print: await seal(line) });
  }
  return list;
}
// Rend le numéro de la première entrée fausse, ou 0 si tout est juste.
export async function firstBroken(list) {
  for (const [i, line] of list.entries()) {
    if (line.previous !== (list[i - 1]?.print ?? START) || line.print !== await seal(line)) return line.no;
  }
  return 0;
}

// Empreinte visuelle de 64 bits : 9 × 8 zones, chaque bit dit si une zone est plus claire que sa voisine de droite.
// La moyenne est calculée ici, pas par le navigateur : deux navigateurs doivent trouver presque la même chose.
export const LOOK_LIMIT = 10;     // bits d'écart ou moins : trop proche d'un butin existant
export function look(pixels, width, height) {
  const light = Array.from({ length: 72 }, (_, cell) => {
    const [cx, cy] = [cell % 9, Math.floor(cell / 9)];
    const [x0, x1, y0, y1] = [cx * width / 9, (cx + 1) * width / 9, cy * height / 8, (cy + 1) * height / 8].map(Math.floor);
    let total = 0;
    for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) { const i = (y * width + x) * 4; total += 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2]; }
    return total / ((x1 - x0) * (y1 - y0));
  });
  let bits = '';
  for (let y = 0; y < 8; y += 1) for (let x = 0; x < 8; x += 1) bits += light[y * 9 + x] > light[y * 9 + x + 1] ? '1' : '0';
  return bits.match(/.{4}/g).map((four) => parseInt(four, 2).toString(16)).join('');
}
export const gap = (a, b) => [...a].reduce((n, c, i) => n + [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4][parseInt(c, 16) ^ parseInt(b[i], 16)], 0);

// Passage de niveau (docs/NIVEAUX.md §3), modèle de la règle que la base appliquera.
// `needs` : ce que le niveau demande ; `member` : ce que la base a compté ; `published` : le contenu publié, null si illisible.
// Seul un contenu publié petit à petit s'adapte à ce qui existe. Tout le reste est exigé, toujours.
const CONTENT = ['enigmes', 'galaxies', 'missions', 'decodages'];
export function mayPass(needs, member, published) {
  const reasons = [];
  if (!(member.xp >= needs.xp)) reasons.push('xp');
  if (!(member.days >= needs.days)) reasons.push('ancienneté');
  if (member.sanctioned !== false) reasons.push('bonne conduite');
  for (const proof of needs.proofs ?? []) if (member.proofs?.[proof] !== true) reasons.push(proof);   // compte confirmé, validation d'Eykem, épreuve finale
  for (const kind of CONTENT) {
    if (!needs[kind]) continue;
    const available = published?.[kind];
    if (!Number.isInteger(available) || available < 0) reasons.push(`${kind} : comptage en panne`);   // une panne n'ouvre rien
    else if (!((member[kind] ?? 0) >= Math.min(needs[kind], available))) reasons.push(kind);
  }
  return { ok: !reasons.length, reasons };
}
