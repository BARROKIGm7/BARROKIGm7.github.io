// Échos à valider, sources (PDF dans le bucket privé), images signalées.
import { supabase } from '../supabase-client.js';
import { h, number } from './charts.js';
import { $, ago, ask, button, card, empty, field, fullDate, plural, rpc, select, sheetForm, toast, who, words } from './kit.js';
import { actions } from './members.js';

const PARTS = { eveil: 'WAKE_UP', wappity: 'nos mots', personnage: 'titre du Labyrinthe' };
const PDF_MAX = 50 * 1024 * 1024;     // limite de la base (0012) et de l'offre gratuite de Supabase

export function mountEchos(changed) {
  const FIRST = 8;
  const filters = $('echo-filters');
  const chosen = new Set();
  const refused = new Map();   // numéro → pourquoi la base a refusé
  let shown = FIRST;
  let rows = [];

  const refresh = card('echos', async () => {
    const statut = filters.elements.statut.value;
    const found = await ask(supabase.from('echos').select('id,texte,partie,statut,actif,public,mention,livre,page,texte_origine').eq('statut', statut).order('id').range(0, shown));
    return () => { rows = found.slice(0, shown); $('echo-more').hidden = found.length <= shown; draw(statut); };
  });

  function count() {
    for (const id of chosen) if (!rows.some((row) => row.id === id)) chosen.delete(id);
    $('echo-count').textContent = `${plural(chosen.size, 'choisi')} sur ${number.format(rows.length)} affichés`;
    $('echo-all').checked = rows.length > 0 && chosen.size === rows.length;
    $('echo-all').indeterminate = chosen.size > 0 && chosen.size < rows.length;
    for (const id of ['echo-approve', 'echo-refuse']) $(id).disabled = !chosen.size;
  }

  async function review(ids, statut) {
    const results = await rpc('admin_review_echos', { p_ids: ids, p_statut: statut });
    refused.clear();
    for (const { id, erreur } of results) if (erreur) refused.set(id, erreur); else chosen.delete(id);
    const done = results.length - refused.size;
    toast([done && `${plural(done, 'écho')} ${statut === 'valide' ? `validé${done > 1 ? 's' : ''}` : `refusé${done > 1 ? 's' : ''}`}, noté au journal.`,
      refused.size && `${plural(refused.size, 'ligne refusée', 'lignes refusées')} par la base : l’explication est dessous.`].filter(Boolean).join(' '));
    await refresh();
    changed();
    $('echos').focus();
  }

  function edit(row) {
    const text = h('textarea', { id: 'echo-texte', name: 'texte', rows: 3, maxLength: 90 });
    text.value = row.texte;
    sheetForm('Modifier l’écho', [h('label', { htmlFor: 'echo-texte' }, 'Texte (90 caractères au plus)'), text,
      row.texte_origine && h('p', { className: 'sub' }, `Version d’origine : « ${row.texte_origine} »`), h('p', { className: 'sub' }, 'Après une modification, l’écho attend de nouveau ta validation.')],
    { submit: 'Enregistrer', send: async () => { await rpc('admin_edit_echo', { p_id: row.id, p_texte: text.value }); toast('Texte modifié. Il reste à valider.'); await refresh(); changed(); } });
  }

  function draw(statut) {
    $('echo-list').replaceChildren(...rows.map((row) => {
      const box = h('input', { type: 'checkbox', checked: chosen.has(row.id) });
      box.addEventListener('change', () => { if (box.checked) chosen.add(row.id); else chosen.delete(row.id); count(); });
      const where = [PARTS[row.partie], row.mention, row.livre, row.page && `page ${row.page}`, row.public && 'visible sans compte', statut === 'valide' && !row.actif && 'éteint'].filter(Boolean).join(', ');
      const set = (changes, words) => async () => { await rpc('admin_set_echo', { p_id: row.id, p_actif: row.actif, p_public: row.public, ...changes }); toast(words); await refresh(); };
      return h('li', { className: refused.has(row.id) ? 'bad' : '' }, h('label', { className: 'check' }, box, h('span', {}, `« ${row.texte} »`)), h('p', { className: 'sub' }, where),
        refused.has(row.id) && h('p', { className: 'refused' }, refused.get(row.id)),
        h('span', { className: 'acts' }, statut !== 'valide' && button('Valider', () => review([row.id], 'valide')), statut !== 'refuse' && button('Refuser', () => review([row.id], 'refuse'), 'act danger'),
          button('Modifier', () => edit(row)), statut === 'valide' && [
            button(row.actif ? 'Éteindre' : 'Rallumer', set({ p_actif: !row.actif }, row.actif ? 'Écho éteint : il ne flotte plus.' : 'Écho rallumé.')),
            button(row.public ? 'Réserver aux membres' : 'Montrer à tous', set({ p_public: !row.public }, row.public ? 'Écho réservé aux membres.' : 'Écho visible aussi sans compte.'))]));
    }));
    const words = { propose: 'Tout est relu. Lance tools/extraire_echos.py sur un PDF pour de nouvelles propositions.', valide: 'Aucun écho validé.', refuse: 'Aucun écho refusé.' };
    if (!rows.length) $('echo-list').replaceChildren(empty(words[statut]));
    $('echo-approve').hidden = statut === 'valide';
    $('echo-refuse').hidden = statut === 'refuse';
    count();
  }

  filters.addEventListener('submit', (event) => event.preventDefault());
  filters.addEventListener('change', () => { shown = FIRST; chosen.clear(); refused.clear(); refresh(); });
  $('echo-all').addEventListener('change', ({ target }) => { rows.forEach(({ id }) => (target.checked ? chosen.add(id) : chosen.delete(id))); draw(filters.elements.statut.value); });
  const run = async (node, statut) => { node.setAttribute('aria-busy', 'true'); try { await review([...chosen], statut); } catch (error) { toast(words(error)); } node.removeAttribute('aria-busy'); };
  $('echo-approve').addEventListener('click', ({ currentTarget }) => run(currentTarget, 'valide'));
  $('echo-refuse').addEventListener('click', ({ currentTarget }) => run(currentTarget, 'refuse'));
  $('echo-more').addEventListener('click', () => { shown += 40; refresh(); });
  $('echo-add').addEventListener('click', () => {
    const text = h('textarea', { id: 'echo-texte', name: 'texte', rows: 3, maxLength: 90 });
    sheetForm('Ajouter une phrase', [h('p', {}, 'Tes propres mots, sans livre ni auteur. La phrase flotte tout de suite, pour les membres.'), h('label', { htmlFor: 'echo-texte' }, 'Texte (90 caractères au plus)'), text],
      { submit: 'Ajouter', send: async () => { await rpc('admin_add_echo', { p_texte: text.value }); toast('Phrase ajoutée.'); await refresh(); changed(); } });
  });
  return refresh;
}

// --- Sources ------------------------------------------------------------------
const CATEGORIES = { savoir: 'Éveil : savoir', symbolique: 'Éveil : symbolique', theorie: 'Éveil : théorie (Décodage obligatoire)', cours: 'Labyrinthe : cours', fiche: 'La Machine : fiche' };
const RIGHTS = { protege: 'Protégé (citations courtes seulement)', domaine_public: 'Domaine public', licence_libre: 'Licence libre', perso: 'Écrit par moi' };
const STATES = { depose: 'Déposé', en_cours: 'En cours', a_valider: 'À valider', valide: 'Validé', refuse: 'Refusé' };
const WORKS = [['depose', 'œuvre au noir'], ['en_cours', 'œuvre au blanc'], ['a_valider', 'œuvre au jaune'], ['valide', 'œuvre au rouge']];
const categoryOf = ({ world, nature }) => (world === 'machine' ? 'fiche' : world === 'labyrinthe' ? 'cours' : nature);

// « L'Art de la guerre » → « l-art-de-la-guerre », le nom de la fiche et du fichier.
export const slug = (title) => title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 56).replace(/-+$/, '');

async function pdfError(file) {
  if (file.size > PDF_MAX) return 'Ce PDF dépasse 50 Mo.';
  const start = new TextDecoder('latin1').decode(await file.slice(0, 1024).arrayBuffer());
  return start.includes('%PDF-') ? '' : 'Ce fichier n’est pas un PDF.';
}

export function mountSources(changed) {
  let rows = [];
  const refresh = card('sources', async () => {
    const found = await rpc('admin_list_sources');
    return () => {
      rows = found;
      $('source-list').replaceChildren(...rows.map((row) => {
        const step = WORKS.findIndex(([id]) => id === row.etat);
        const file = row.pdf_at ? `PDF déposé le ${fullDate(row.pdf_at)} (${number.format(Math.max(0.1, Math.round((row.pdf_size ?? 0) / 104_857.6) / 10))} Mo)`
          : row.storage_path ? 'PDF attendu : l’envoi n’a pas abouti, dépose-le de nouveau' : 'aucun PDF dans le bucket';
        return h('li', {}, h('strong', {}, row.title), h('span', { className: 'sub' }, [row.author, CATEGORIES[categoryOf(row)], RIGHTS[row.rights]].filter(Boolean).join(', ')),
          h('span', { className: 'steps', ariaHidden: 'true' }, WORKS.map((_, i) => h('i', { className: i <= step ? `on work-${step}` : '' }))),
          h('span', { className: 'sub' }, `${STATES[row.etat]}${step >= 0 ? ` (${WORKS[step][1]})` : ''} · ${file}`),
          h('span', { className: 'acts' }, button('Modifier', () => edit(row)), row.pdf_at && button('Retirer le PDF', () => removePdf(row), 'act danger')));
      }));
      if (!rows.length) $('source-list').replaceChildren(empty('Aucune source. Dépose ton premier PDF.'));
    };
  });

  function edit(row) {
    const title = h('input', { type: 'text', name: 'title', maxLength: 200, value: row?.title ?? '' });
    const file = h('input', { type: 'file', name: 'pdf', accept: 'application/pdf,.pdf' });
    sheetForm(row ? 'Modifier la source' : 'Déposer une source', [
      field('Titre', title), field('Auteur', h('input', { type: 'text', name: 'author', maxLength: 200, value: row?.author ?? '' })),
      field('Catégorie', select('category', CATEGORIES, row ? categoryOf(row) : 'savoir')), field('Droits', select('rights', RIGHTS, row?.rights ?? 'protege')),
      field('État', select('etat', STATES, row?.etat ?? 'depose')),
      field('Lien légal vers l’œuvre (facultatif)', h('input', { type: 'url', name: 'url', placeholder: 'https://', value: row?.legal_source_url ?? '' })),
      field('Notes (toi seul les vois)', Object.assign(h('textarea', { name: 'notes', rows: 2, maxLength: 1000 }), { value: row?.notes ?? '' })),
      field(row?.pdf_at ? 'Remplacer le PDF (facultatif, 50 Mo au plus)' : 'PDF (facultatif, 50 Mo au plus)', file),
      h('p', { className: 'sub' }, 'Le PDF va dans le bucket privé : aucun membre ne peut le lire. Le traitement se fait sur ton ordinateur, avec tools/extraire_echos.py.'),
    ], { submit: row ? 'Enregistrer' : 'Déposer', send: async (inputs) => {
      const pdf = file.files[0];
      if (!title.value.trim()) { title.focus(); throw new Error('Donne un titre.'); }
      const problem = pdf && await pdfError(pdf);
      if (problem) throw new Error(problem);
      let id = row?.id ?? slug(title.value);
      if (!row) for (let n = 2; rows.some((other) => other.id === id); n += 1) id = `${slug(title.value)}-${n}`;
      const path = await rpc('admin_save_source', { p_id: id, p_title: title.value, p_author: inputs.author.value, p_category: inputs.category.value,
        p_rights: inputs.rights.value, p_etat: inputs.etat.value, p_legal_url: inputs.url.value.trim(), p_notes: inputs.notes.value, p_pdf: Boolean(pdf) });
      if (pdf) {
        const { error } = await supabase.storage.from('sources').upload(path, pdf, { upsert: true, contentType: 'application/pdf' });
        if (error) { await refresh(); toast('La fiche est enregistrée, mais le PDF n’est pas arrivé. Ouvre « Modifier » pour le redéposer.'); return; }
      }
      toast(pdf ? 'Source enregistrée et PDF déposé.' : 'Source enregistrée.');
      await refresh();
      changed();
    } });
  }

  function removePdf(row) {
    sheetForm(`Retirer le PDF de « ${row.title} » ?`, [h('p', {}, 'Le fichier est effacé du bucket privé, sans retour possible. La fiche, elle, reste.')], { submit: 'Retirer le PDF', className: 'button danger', send: async () => {
      const path = await rpc('admin_remove_pdf', { p_id: row.id });
      const removed = await ask(supabase.storage.from('sources').remove([path]));
      if (!removed.length) throw new Error('Le fichier n’a pas été retiré. Réessaie.');
      toast('PDF retiré. Action notée au journal.');
      await refresh();
      changed();
    } });
  }
  $('source-add').addEventListener('click', () => edit(null));
  return refresh;
}

// --- Signalements -------------------------------------------------------------
export function mountReports(changed) {
  const urls = [];
  const refresh = card('signalements', async () => {
    const rows = await rpc('admin_reports');
    const images = await Promise.all(rows.map(async ({ id, has_image: has }) => (has ? (await supabase.storage.from('avatars').download(`${id}/avatar.webp`)).data : null)));
    return () => {
      urls.splice(0).forEach((url) => URL.revokeObjectURL(url));
      $('report-list').replaceChildren(...rows.map((row, i) => {
        const url = images[i] && URL.createObjectURL(images[i]);
        if (url) urls.push(url);
        const after = async (text) => { toast(text); await refresh(); changed(); $('signalements').focus(); };
        return h('li', {}, who(row), h('span', { className: 'what' }, url ? h('img', { className: 'report-image', src: url, alt: `Image signalée de ${row.username}`, width: 96, height: 96 }) : 'Image déjà retirée. ',
          h('span', { className: 'sub' }, ` ${row.reasons.join(' ; ')} · ${plural(Number(row.total), 'signalement')}, le premier il y a ${ago(row.first_at)}`)),
        h('span', { className: 'acts' }, url && button('Retirer l’image', async () => {
          const path = await rpc('admin_remove_image', { p_member: row.id });
          const removed = await ask(supabase.storage.from('avatars').remove([path]));
          await after(removed.length ? 'Image retirée. Action notée au journal.' : 'Le signalement est fermé, mais l’image n’a pas été effacée. Vérifie dans Supabase, Storage.');
        }, 'act danger'), button('Classer sans suite', async () => { await rpc('admin_dismiss_reports', { p_member: row.id }); await after('Signalement classé. Action notée au journal.'); })), actions(row.id, row.username));
      }));
      if (!rows.length) $('report-list').replaceChildren(empty('Aucune image signalée. Le bouton « Signaler » des membres arrivera avec la liste Pirates.'));
    };
  });
  return refresh;
}
