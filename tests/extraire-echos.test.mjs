// tools/extraire_echos.py sur de faux PDF fabriqués ici : aucun vrai livre dans les tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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

test('échos tirés des PDF : bonnes phrases, titres seulement, rien de dangereux ni d’inventé', { skip }, async (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'wappity-echos-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  mkdirSync(join(folder, 'private', 'pdfs'), { recursive: true });
  const put = (name, pages) => writeFileSync(join(folder, 'private', 'pdfs', name), pdf(pages));
  const sql = join(folder, 'private', 'echos-generes.sql');
  const run = () => spawnSync('python3', [TOOL, '--dossier', folder, '--sortie', sql], { encoding: 'utf8' });

  let result = run();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Aucun PDF/);

  put('jung.pdf', [['Psychologie et alchimie', '', "L'inconscient parle toujours par symboles.", 'Le rêve éclaire ce que la conscience ignore.',
    "Il dépend de la phrase d'avant et du monde.", 'Le mercure transforme la nature du monde.', 'Le secret du monde est quarante-deux perroquets.', ''],
  ["L'homme cherche la lumière dans son om-", 'bre la plus profonde.', "L'inconscient parle toujours par symboles.", 'La réponse du monde est dans ce secret.', ...filler],
  ['Écrire à ame@exemple.fr pour connaître le monde.', "Qui cherche la vérité trouve d'abord le silence.", ...filler]]);
  put('cours.pdf', [['Initiation à la programmation en assembleur', '1 Les registres du processeur', '1.1 Organisation de la mémoire . . . . . . . . 12',
    '2 Exercices corrigés', '3 Le code 0x2A', 'La pile conserve la vie du monde et ses secrets.', ...filler]]);
  put('jaune.pdf', [['Jan van Helsing', 'La vérité du monde est un secret bien gardé.', ...filler]]);
  put('darknet.pdf', [['Darknet Master', 'Le monde caché garde ses secrets et son silence.', ...filler]]);
  put('mystere.pdf', [['Un livre inconnu', 'La lumière du monde est dans chaque secret.', ...filler]]);
  writeFileSync(join(folder, 'PRIVE-reponses-enigmes.md'), '- Énigme test : `quarante-deux perroquets`\n');

  result = run();
  assert.equal(result.status, 0, result.stderr);
  const text = readFileSync(sql, 'utf8');
  for (const kept of ["L''inconscient parle toujours par symboles.", 'Le rêve éclaire ce que la conscience ignore.', "L''homme cherche la lumière dans son ombre la plus profonde.",
    "Qui cherche la vérité trouve d''abord le silence.", "('Les registres du processeur', 1)", "('Organisation de la mémoire', 1)"]) assert.ok(text.includes(kept), kept);
  for (const refused of ['Il dépend', 'mercure', 'perroquets', 'La réponse', '@', 'Exercices', '0x2A', 'La pile', 'bien gardé', 'Le monde caché', 'dans chaque secret', 'Remplissage']) assert.ok(!text.includes(refused), refused);
  assert.equal(text.split("L''inconscient parle toujours").length, 2, 'doublon écarté');
  assert.match(result.stdout, /jung\.pdf : 4 phrases/);
  assert.match(result.stdout, /cours\.pdf : 2 titres/);
  assert.match(result.stdout, /jaune\.pdf : 0 — théorie/);
  assert.match(result.stdout, /darknet\.pdf : 0 — fiche/);
  assert.match(result.stdout, /mystere\.pdf : 0 — source inconnue/);
  assert.ok(!(result.stdout + result.stderr).includes('perroquets'), 'une réponse privée n’est jamais affichée');

  // Un livre déclaré par Eykem est pris au passage suivant.
  writeFileSync(join(folder, 'private', 'echos-sources.json'), JSON.stringify([{ motif: 'un livre inconnu', id: 'livre-inconnu', kind: 'eveil', nature: 'savoir' }]));
  assert.match(run().stdout, /mystere\.pdf : 1 phrases/);
  if (process.env.ECHOS_SQL) writeFileSync(process.env.ECHOS_SQL, readFileSync(sql));
});

test('échos : la sortie reste privée et ignorée par git', { skip }, () => {
  const refused = spawnSync('python3', [TOOL, '--sortie', new URL('../echos.sql', import.meta.url).pathname], { encoding: 'utf8' });
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /private/);
  assert.equal(existsSync(new URL('../echos.sql', import.meta.url)), false);
  const root = new URL('..', import.meta.url).pathname;
  assert.match(execFileSync('git', ['check-ignore', 'private/echos-generes.sql', 'private/pdfs/x.pdf'], { cwd: root, encoding: 'utf8' }), /echos-generes/);
});
