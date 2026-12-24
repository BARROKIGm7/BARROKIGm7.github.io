// Quiz facultatifs, correspondances et leur réglage dans l'observatoire. Tout reste en mémoire : une démo.
import { DOMAINS, OTHERS, ROOTS, byId, levelName } from './data.js';
import { $, backHead, badge, box, button, demo, face, guide, h, help, link, list, say, section, sheet, tabs, todo } from './ui.js';

const WHO = [['personne', 'Personne'], ['amis', 'Mes amis'], ['tous', 'Tout le monde']];
const mine = new Map();       // question → { value, who }
let chosen = new Set();
let compared = false;

export const flat = (domains = DOMAINS, path = []) => domains.flatMap((d) => [{ ...d, node: d, path: [...path, d.name] }, ...flat(d.subs ?? [], [...path, d.name])]);
const profile = () => [...ROOTS, ...flat().filter((d) => !d.off).flatMap((d) => d.questions)].filter((q) => q.kind === 'profil');

function question(q) {
  const who = h('select', { id: `qui-${q.id}`, onchange: () => { const now = mine.get(q.id); if (now) now.who = who.value; } }, WHO.map(([id, name]) => h('option', { value: id }, name)));
  who.value = mine.get(q.id)?.who ?? 'personne';
  const feedback = h('p', { role: 'status', className: 'px-sub' });
  const show = () => { const now = mine.get(q.id); feedback.textContent = !now || q.kind === 'profil' ? '' : now.value === q.good ? `✓ Juste. ${q.why}` : `✕ Pas encore. ${q.why}`; };
  const inputs = q.a.map((text, i) => h('label', { className: 'px-check' }, h('input', { type: 'radio', name: q.id, checked: mine.get(q.id)?.value === i, onchange: () => { mine.set(q.id, { value: i, who: who.value }); show(); } }), h('span', {}, text)));
  const skip = button('Passer cette question', () => { mine.delete(q.id); inputs.forEach((l) => { l.firstChild.checked = false; }); show(); say('Question passée. Aucune réponse gardée.'); });
  show();
  return h('fieldset', { className: 'px-box' }, h('legend', {}, q.q), h('p', { className: 'px-tags' }, h('span', {}, q.kind === 'profil' ? 'question de profil' : 'question de connaissance')), ...inputs, feedback,
    q.kind === 'profil' ? h('div', { className: 'px-field' }, h('label', { htmlFor: `qui-${q.id}` }, 'Qui voit cette réponse ?'), who) : null, h('div', { className: 'px-actions' }, skip));
}
export function quiz() {
  const area = h('div', { className: 'px-panel' });
  const draw = () => area.replaceChildren(...[...tabs('Parties du quiz', ['Mes repères', 'Mes domaines', 'Mes réponses'], (i) => {
    if (i === 0) return ROOTS.map(question);
    if (i === 1) {
      const questions = h('div', { className: 'px-panel' });
      const paint = () => { const open = flat().filter((d) => !d.off && chosen.has(d.id) && d.questions.length); questions.replaceChildren(...(open.length ? open.flatMap((d) => { const known = d.questions.filter((q) => q.kind === 'savoir'); return [h('div', { className: 'px-box' }, h('h2', {}, d.path.join(' › '))), ...d.questions.map(question), known.length ? button(`Voir mon score : ${d.name}`, () => sheet(`Score : ${d.name}`, [h('p', { className: 'px-big' }, `${known.filter((q) => mine.get(q.id)?.value === q.good).length} sur ${known.length}`), h('p', {}, 'Visible par toi seul. Pas de classement, pas de temps limité, tu peux recommencer.')])) : null]; }).filter(Boolean) : [h('p', { className: 'px-box px-empty' }, 'Choisis un ou plusieurs domaines ci-dessus pour ouvrir leurs questions.')])); };
      const pick = (d) => h('button', { type: 'button', className: 'px-chip', 'aria-pressed': String(chosen.has(d.id)), onclick: (event) => { if (!chosen.delete(d.id)) chosen.add(d.id); event.currentTarget.setAttribute('aria-pressed', String(chosen.has(d.id))); paint(); } }, d.path.join(' › '));
      paint();
      return [h('section', { className: 'px-box' }, h('h2', {}, 'Tes domaines', demo('P3')), h('div', { className: 'px-tags' }, flat().filter((d) => !d.off).map(pick))), questions];
    }
    const given = profile().filter((q) => mine.has(q.id));
    return [box('Mes réponses', [demo('P3')], given.length ? h('ul', {}, given.map((q) => h('li', {}, `${q.q} `, h('b', {}, q.a[mine.get(q.id).value]), ` · visible par : ${WHO.find(([id]) => id === mine.get(q.id).who)[1].toLowerCase()}`))) : h('p', { className: 'px-empty' }, 'Aucune réponse. C’est très bien aussi.'),
      h('label', { className: 'px-check' }, h('input', { type: 'checkbox', checked: compared, onchange: (event) => { compared = event.target.checked; } }), h('span', {}, 'J’accepte d’être comparé aux membres qui l’acceptent aussi.')), h('p', { className: 'px-sub' }, 'Une réponse réglée sur « Personne » n’est jamais comparée.'),
      h('div', { className: 'px-actions' }, h('a', { className: 'button', href: '#root' }, 'Voir le hub'), button('Effacer mes réponses', () => { mine.clear(); chosen = new Set(); compared = false; draw(); say('Toutes tes réponses sont effacées.'); }, 'danger')))];
  })]);
  draw();
  return [backHead('quiz', 'Quiz', help('Des questions facultatives pour te situer et trouver des points communs.', 'Une réponse vaut pour aujourd’hui. Le quiz ne donne ni XP, ni butin.', 'Jamais de question sur la santé, la religion, la politique, la vie sexuelle, l’origine ethnique ou un syndicat.')),
    guide('rien n’est obligatoire. Chaque réponse est cachée à tous, sauf si tu changes son réglage.'), h('p', {}, demo('P3'), ' ', todo('questions à valider par Eykem')), area];
}

// --- Dans le hub --------------------------------------------------------------
// Sur le vrai site, ce calcul est fait par la base, qui ne rend que le pourcentage et les points communs.
const visible = (who, friend) => who === 'tous' || (who === 'amis' && friend);
export function affinity(other, answers) {
  const both = profile().filter((q) => visible(answers.get(q.id)?.who, other.friend) && visible(other.answers[q.id]?.[1], other.friend));
  const same = both.filter((q) => answers.get(q.id).value === other.answers[q.id][0]);
  return { total: both.length, percent: both.length ? Math.round((same.length / both.length) * 100) : 0, common: same.map((q) => q.common) };
}
export function matches() {
  if (!profile().some((q) => mine.has(q.id))) return null;      // sans réponse, la section n'existe pas
  const out = button('Me retirer des comparaisons', () => { compared = false; window.dispatchEvent(new Event('hashchange')); say('Tu n’es plus comparé à personne.'); }, 'danger');
  const found = compared ? OTHERS.filter((o) => o.accepts && !o.blocked).map((o) => ({ ...o, ...affinity(o, mine) })).filter((o) => o.total >= 3 && o.common.length).sort((a, b) => b.percent - a.percent) : [];
  return section('correspondances', 'Avec qui tu matches le plus', 'P3', null,
    found.length ? list('Correspondances', found.map((o) => { const p = byId(o.id); return link('pirate', { pirate: o.id }, { className: 'px-row' }, face(p), h('span', { className: 'px-lines' }, h('span', {}, h('b', { className: 'px-cut' }, p.name), badge(p.badge)), h('span', { className: 'px-dim' }, levelName(p.level)), h('span', { className: 'px-sub' }, `En commun : ${o.common.join(', ')}`)), h('span', { className: 'end' }, h('b', {}, `${o.percent} %`))); }))
      : h('p', { className: 'px-box px-empty' }, compared ? 'Personne pour l’instant : il faut au moins trois réponses comparables des deux côtés, et que tu les rendes visibles.' : 'Tu n’es pas comparé. Tu peux l’accepter dans « Mes réponses » du quiz.'),
    h('div', { className: 'px-actions' }, h('a', { className: 'button', href: '#quiz' }, 'Revoir mes réponses'), compared ? out : null));
}

// --- Observatoire ---------------------------------------------------------------
export function quizAdmin(redraw) {
  const nodes = flat();
  const parent = h('select', { id: 'quiz-parent' }, h('option', { value: '' }, 'À la racine'), nodes.map((d) => h('option', { value: d.id }, d.path.join(' › '))));
  const name = h('input', { id: 'quiz-nom', maxLength: 40 });
  const error = h('p', { className: 'px-error', role: 'alert' });
  const add = () => { const text = name.value.trim(); if (text.length < 2) { error.textContent = 'Donne un nom au domaine.'; name.focus(); return; } const place = nodes.find((d) => d.id === parent.value)?.node; const fresh = { id: `d${Date.now()}`, name: text, questions: [], subs: [] }; if (place) (place.subs ??= []).push(fresh); else DOMAINS.push(fresh); redraw(); say('Domaine ajouté (démo), sans toucher au code.'); };
  const ask = (d) => { const q = h('input', { id: 'quiz-question', maxLength: 160 }); const a = h('textarea', { id: 'quiz-reponses', rows: 3 }); const kind = h('select', { id: 'quiz-sorte' }, h('option', { value: 'profil' }, 'Profil'), h('option', { value: 'savoir' }, 'Connaissance (la première réponse est la bonne)')); const source = h('input', { id: 'quiz-source', maxLength: 120 }); const wrong = h('p', { className: 'px-error', role: 'alert' });
    const field = (id, label, input) => h('div', { className: 'px-field' }, h('label', { htmlFor: id }, label), input);
    sheet(`Nouvelle question : ${d.name}`, [field('quiz-question', 'Question', q), field('quiz-sorte', 'Sorte', kind), field('quiz-reponses', 'Réponses, une par ligne', a), field('quiz-source', 'Source validée (pour une connaissance)', source), h('p', { className: 'px-sub' }, 'Jamais de question sensible. Jamais de texte protégé recopié.'), wrong, button('Ajouter', () => { const lines = a.value.split('\n').map((t) => t.trim()).filter(Boolean); if (q.value.trim().length < 5 || lines.length < 2 || (kind.value === 'savoir' && !source.value.trim())) { wrong.textContent = 'Il faut une question, deux réponses au moins, et une source pour une connaissance.'; return; } d.node.questions.push({ id: `q${Date.now()}`, kind: kind.value, q: q.value.trim(), a: lines, good: 0, why: `Source : ${source.value.trim()}.`, common: `même réponse en ${d.name.toLowerCase()}` }); $('dialog').close(); redraw(); }, 'primary')]); };
  return [box('Ajouter un domaine', [demo('P3')], h('div', { className: 'px-field' }, h('label', { htmlFor: 'quiz-nom' }, 'Nom'), name), h('div', { className: 'px-field' }, h('label', { htmlFor: 'quiz-parent' }, 'Rangé sous'), parent), error, button('Ajouter le domaine', add, 'primary')),
    box('L’arbre des quiz', [todo('liste à valider par Eykem')], list('Domaines', nodes.map((d) => h('div', { className: 'px-row' }, h('span', { className: 'px-lines' }, h('b', {}, d.path.join(' › ')), h('span', { className: d.off ? 'down' : 'px-dim' }, `${d.questions.length} question${d.questions.length > 1 ? 's' : ''}${d.off ? ' · désactivé' : ''}`)), h('span', { className: 'px-actions' }, button('Question', () => ask(d)), button(d.off ? 'Réactiver' : 'Désactiver', () => { d.node.off = !d.off; redraw(); }))))))];
}
