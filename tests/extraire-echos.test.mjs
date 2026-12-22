// tools/extraire_echos.py sur de faux PDF fabriqués ici : aucun vrai livre dans les tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const TOOL = new URL('../tools/extraire_echos.py', import.meta.url).pathname;
const skip = spawnSync('pdftotext', ['-v']).error && 'pdftotext absent';

// PDF minimal : une ligne de texte par ligne, accents compris (WinAnsi).
function pdf(pages) {
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${4 + i * 2} 0 R`).join(' ')}] >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'];
  for (const [i, lines] of pages.entries()) {
    const body = `BT /F1 11 Tf 14 TL 50 780 Td ${lines.map((line) => `(${line.replace(/[\\()]/g, '\\$&')}) Tj T*`).join(' ')} ET`;
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + i * 2} 0 R >>`);
    objects.push(`<< /Length ${Buffer.byteLength(body, 'latin1')} >>\nstream\n${body}\nendstream`);
  }
  let out = '%PDF-1.4\n';
  const offsets = objects.map((object, i) => { const at = out.length; out += `${i + 1} 0 obj\n${object}\nendobj\n`; return at; });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((at) => `${String(at).padStart(10, '0')} 00000 n \n`).join('')}trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(out, 'latin1');
}
const filler = Array.from({ length: 6 }, (_, i) => `Remplissage sans interet particulier, ligne ${i}, qui continue encore et encore sans jamais finir`);

const LIBRE = { motif: 'recueil libre', id: 'recueil-libre', mode: 'citations', nature: 'savoir', droits: 'domaine_public', titre: 'Recueil libre', auteur: 'Ancien', annee: 1890 };
const ROMAN = { motif: 'roman protege', id: 'roman-protege', mode: 'idees', nature: 'savoir', droits: 'protege', titre: 'Roman protégé', auteur: 'Vivant' };

test('échos : droits, idées réécrites, cases à cocher', { skip }, async (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'wappity-echos-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  mkdirSync(join(folder, 'private', 'pdfs'), { recursive: true });
  const at = (name) => join(folder, 'private', name);
  const put = (name, pages) => writeFileSync(at(`pdfs/${name}`), pdf(pages));
  const save = (name, value) => writeFileSync(at(name), typeof value === 'string' ? value : JSON.stringify(value));
  const read = (name) => readFileSync(at(name), 'utf8');
  const run = () => spawnSync('python3', [TOOL, '--dossier', folder], { encoding: 'utf8' });
  const tick = (text) => save('echos-a-valider.md', read('echos-a-valider.md').replace(`- [ ] ${text}`, `- [x] ${text}`));

  let result = run();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Aucun PDF/);

  put('libre.pdf', [['Recueil libre', '', "L'inconscient parle toujours par symboles.", 'Le rêve éclaire ce que la conscience ignore.',
    "Il dépend de la phrase d'avant et du monde.", 'Le mercure transforme la nature du monde.', 'Le secret du monde est quarante-deux perroquets.',
    'AB, grand fourneau du monde et de la nature.', 'Voyez la nature et son secret du monde.', 'Le secret du monde (page suivante) reste entier.', 'Le secret de la nature se lit chez Carré.', 'Quel secret garde donc la nature du monde ?', ''],
  ["L'homme cherche la lumière dans son om-", 'bre la plus profonde.', "L'inconscient parle toujours par symboles.", ...filler],
  ['Écrire à ame@exemple.fr pour connaître le monde.', "Qui cherche la vérité trouve d'abord le silence.", ...filler]]);
  put('roman.pdf', [['Roman protégé', 'Le berger regarda longtemps la grande étoile au-dessus du désert.', ...filler]]);
  put('cours.pdf', [['Initiation à la programmation en assembleur', '1 Les registres du processeur', '1.1 Organisation de la mémoire . . . . . . . . 12',
    '2 Exercices corrigés', '3 Le code 0x2A', 'La pile conserve la vie du monde et ses secrets.', ...filler]]);
  put('jaune.pdf', [['Jan van Helsing', 'La vérité du monde est un secret bien gardé.', ...filler]]);
  put('mystere.pdf', [['Un livre inconnu', 'La lumière du monde est dans chaque secret.', ...filler]]);
  writeFileSync(join(folder, 'PRIVE-reponses-enigmes.md'), '- Énigme test : `quarante-deux perroquets`\n');
  save('echos-sources.json', [LIBRE, ROMAN]);
  save('echos-choisis.json', { 'roman-protege': ['Lever les yeux aide parfois à trouver sa route.', 'Il regarda longtemps la grande étoile, puis partit.', 'x'.repeat(91), 'Une idée « entre guillemets » qui ferait croire à une citation.'] });
  save('echos-exclus.txt', '# commentaire\nLe rêve éclaire ce que la conscience ignore.\n');

  // 1. Premier passage : des propositions, rien de coché, aucun ajout dans le SQL.
  result = run();
  assert.equal(result.status, 0, result.stderr);
  const list = read('echos-a-valider.md');
  for (const kept of ["- [ ] L'inconscient parle toujours par symboles. — Ancien, Recueil libre (1890), p. 1", "L'homme cherche la lumière dans son ombre la plus profonde.",
    '- [ ] Lever les yeux aide parfois à trouver sa route. — inspiré de Roman protégé, Vivant', '- [ ] Les registres du processeur', '- [ ] Organisation de la mémoire']) assert.ok(list.includes(kept), kept);
  for (const refused of ['Il dépend', 'mercure', 'perroquets', '@', 'fourneau', 'Voyez', 'page suivante', 'Carré', 'Quel secret', 'berger', 'grande étoile', 'guillemets', 'xxx', 'Exercices', '0x2A', 'La pile', 'bien gardé', 'dans chaque secret', 'Le rêve']) assert.ok(!list.includes(refused), refused);
  assert.ok(!list.includes('[x] '), 'rien n’est coché d’avance');
  assert.ok(!read('echos-generes.sql').includes('insert into'), 'rien ne flotte sans case cochée');
  assert.match(result.stdout, /5 mots de suite viennent du livre : regarda longtemps la grande etoile/);
  assert.match(result.stdout, /jaune\.pdf : 0 — théorie/);
  assert.match(result.stdout, /mystere\.pdf : 0 — source inconnue/);
  assert.ok(!(result.stdout + result.stderr).includes('perroquets'), 'une réponse privée n’est jamais affichée');

  // 2. Trois cases cochées : elles seules sortent, et la fiche du livre protégé ne dit que titre et auteur.
  for (const text of ["L'inconscient parle", 'Lever les yeux', 'Les registres']) tick(text);
  assert.match(run().stdout, /3 cochées/);
  const sql = read('echos-generes.sql');
  const inserted = sql.slice(sql.indexOf('-- 2.'));
  for (const text of ["L''inconscient parle toujours par symboles.", "'inspiré de Roman protégé, Vivant'", "'clic', 'Roman protégé, de Vivant.')", "('Les registres du processeur')"]) assert.ok(inserted.includes(text), text);
  for (const text of ['ombre la plus profonde', 'Organisation', 'berger']) assert.ok(!inserted.includes(text), text);
  if (process.env.ECHOS_SQL) writeFileSync(process.env.ECHOS_SQL, sql);

  // 3. Les coches survivent ; une retouche qui recopie le livre est refusée ; une phrase exclue disparaît.
  save('echos-a-valider.md', read('echos-a-valider.md').replace('Lever les yeux aide parfois à trouver sa route.', 'Il regarda longtemps la grande étoile et partit.'));
  save('echos-exclus.txt', 'Les registres du processeur\n');
  result = run();
  assert.match(result.stdout, /1 cochées/);
  assert.match(read('echos-a-valider.md'), /- \[ \] Il regarda longtemps.*REFUSÉ : 5 mots/);
  assert.match(read('echos-generes.sql'), /actif = false[\s\S]*'les registres du processeur'/);
  assert.ok(!read('echos-generes.sql').includes("('Les registres du processeur')"));

  // 4. PDF absent : la liste cochée n'est pas perdue.
  const before = read('echos-a-valider.md');
  renameSync(at('pdfs/libre.pdf'), join(folder, 'ailleurs.bak'));
  result = run();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /recueil-libre/);
  assert.equal(read('echos-a-valider.md'), before);
  renameSync(join(folder, 'ailleurs.bak'), at('pdfs/libre.pdf'));

  // 5. Déclarations impossibles.
  for (const [source, reason] of [[{ ...ROMAN, mode: 'citations' }, /protégé ne peut pas être cité/], [{ ...LIBRE, nature: 'theorie' }, /théorie reste en mode/], [{ ...LIBRE, mode: 'tout' }, /inconnus/]]) {
    save('echos-sources.json', [source]);
    result = run();
    assert.equal(result.status, 1);
    assert.match(result.stderr, reason);
  }
  save('echos-sources.json', [LIBRE, { ...ROMAN, presentation: 'On y voit le berger regarda longtemps la grande étoile.' }]);
  assert.match(run().stderr, /présentation reprend 5 mots/);
});

test('échos : tout reste dans private/, ignoré par git', { skip }, () => {
  const root = new URL('..', import.meta.url).pathname;
  const files = ['private/echos-generes.sql', 'private/echos-a-valider.md', 'private/echos-a-valider.md.bak', 'private/echos-choisis.json', 'private/pdfs/x.pdf'];
  assert.equal(execFileSync('git', ['check-ignore', ...files], { cwd: root, encoding: 'utf8' }).trim().split('\n').length, files.length);
});
