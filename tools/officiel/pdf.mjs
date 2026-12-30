// Fait un PDF de chaque document officiel, sans dépendance. Il faut Chrome ou Chromium.
//   node tools/officiel/pdf.mjs                      lit docs/officiel/
//   node tools/officiel/pdf.mjs private/officiel     lit les versions remplies
// Les PDF vont toujours dans private/officiel/, que git ignore.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openPage } from '../../tests/helpers/browser.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Un champ à remplir ressort ; un lien garde son adresse complète, lisible sur le papier.
const inline = (text) => escape(text)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '$1 (<a href="$2">$2</a>)')
  .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
  .replace(/\[([^\]]+)\]/g, '<mark>[$1]</mark>')
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

// Le Markdown de nos documents seulement : titres, tableaux, listes, citations, paragraphes.
export function render(markdown) {
  const lines = markdown.split('\n');
  const out = [];
  const cells = (line) => line.trim().replace(/^\||\|$/g, '').split('|').map((cell) => inline(cell.trim()));
  const take = (test) => { const taken = []; while (lines.length && test(lines[0])) taken.push(lines.shift()); return taken; };
  while (lines.length) {
    const line = lines[0];
    const title = line.match(/^(#{1,3}) (.*)/);
    if (!line.trim()) lines.shift();
    else if (title) { lines.shift(); out.push(`<h${title[1].length}>${inline(title[2])}</h${title[1].length}>`); }
    else if (line.startsWith('|')) {
      const [head, , ...rows] = take((l) => l.startsWith('|')).map(cells);
      const sign = rows.length === 1 && rows[0].every((cell) => !cell);
      out.push(`<table${sign ? ' class="sign"' : ''}>${head.some(Boolean) ? `<thead><tr>${head.map((c) => `<th>${c}</th>`).join('')}</tr></thead>` : ''}<tbody>${
        rows.map((row) => `<tr>${row.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
    } else if (line.startsWith('>')) {
      const text = take((l) => l.startsWith('>')).map((l) => l.replace(/^> ?/, ''));
      out.push(`<blockquote>${/^\*\*Projet/.test(text[0]) ? `${inline(text[0])}<br>${inline(text.slice(1).join(' '))}` : inline(text.join(' '))}</blockquote>`);
    } else if (/^(- |\d+\. )/.test(line)) {
      const tag = line.startsWith('- ') ? 'ul' : 'ol';
      const items = [];
      for (const l of take((x) => /^(- |\d+\. | {2,}\S)/.test(x))) {
        if (/^ /.test(l)) items[items.length - 1] += ` ${l.trim()}`; else items.push(l.replace(/^(- |\d+\. )/, ''));
      }
      out.push(`<${tag}>${items.map((item) => `<li>${inline(item)}</li>`).join('')}</${tag}>`);
    } else {
      // Deux lignes « **Nom** : valeur » qui se suivent restent sur deux lignes.
      out.push(`<p>${inline(take((l) => l.trim() && !/^([#>|]|- |\d+\. )/.test(l)).reduce((all, l) => all + (/^\*\*[^*]+\*\* :/.test(l) ? '\n' : ' ') + l))
        .replace(/\n/g, '<br>')}</p>`);
    }
  }
  return out.join('\n');
}

const font = (name) => `data:font/woff2;base64,${readFileSync(join(root, 'assets/fonts', name)).toString('base64')}`;
const face = (set, weight, range) => `@font-face{font-family:"JetBrains Mono";font-weight:${weight};src:url(${font(`jetbrains-mono-${set}-${weight}-normal.woff2`)});${range}}`;
const page = (body, title) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${escape(title)}</title><style>
${[400, 700, 800].map((w) => face('greek', w, 'unicode-range:U+0370-03FF;') + face('latin', w, '')).join('')}
:root{--logo-ink:#e8f5ee;--logo-accent:#39ff88}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;font:10.5pt/1.55 "DejaVu Sans","Noto Sans",Arial,sans-serif;color:#14231c}
header{background:radial-gradient(circle at 82% 30%,#1d4a5a 0,#0b1d33 34%,#050b18 78%);color:#e8f5ee;padding:7mm 9mm;border-radius:3mm;margin-bottom:7mm}
header svg{height:15mm;width:auto;display:block}
h1,h2,h3{font-family:"JetBrains Mono",monospace;line-height:1.25;break-after:avoid}
h1{font-size:20pt;margin:5mm 0 0}h2{font-size:13pt;margin:7mm 0 2mm;padding-bottom:1mm;border-bottom:.4mm solid #1f8f58}h3{font-size:11pt}
p,li{orphans:3;widows:3}ul,ol{padding-left:6mm}li{margin:1mm 0}a{color:#0b5c7a;overflow-wrap:anywhere}
blockquote{margin:0 0 4mm;padding:3mm 5mm;border-left:1.2mm solid #b8860b;background:#fdf7e6;break-inside:avoid}
mark{background:#fff0b8;color:inherit}code{font-family:"JetBrains Mono",monospace;font-size:.92em}
table{width:calc(100% - .5mm);border-collapse:collapse;margin:2mm 0 4mm;font-size:9.5pt}th,td{border:.25mm solid #9bb5a7;padding:1.8mm 2.5mm;text-align:left;vertical-align:top;overflow-wrap:anywhere}
th{background:#e6f3ec}tr{break-inside:avoid}.sign{break-inside:avoid}.sign td{height:24mm}
</style></head><body>${body}</body></html>`;

async function main() {
  const source = join(root, process.argv[2] ?? 'docs/officiel');
  const target = join(root, 'private/officiel');
  mkdirSync(target, { recursive: true });
  const logo = readFileSync(join(root, 'assets/logo/wappity-logo.svg'), 'utf8').replace(/ filter="url\(#glow\)"/, '');
  const cleanup = [];
  try {
    const tab = await openPage({ after: (action) => cleanup.unshift(action) });
    await tab.send('Page.enable');
    const { result: { frameTree } } = await tab.send('Page.getFrameTree');
    for (const name of readdirSync(source).filter((file) => /^[A-Z-]+\.md$/.test(file) && file !== 'LISEZ-MOI.md').sort()) {
      const text = readFileSync(join(source, name), 'utf8');
      const title = text.match(/^# (.*)/)[1];
      const version = text.match(/Version ([\d.]+) · ([^·\n]+?) ·/);
      if (!version) throw new Error(`${name} : version ou date introuvable`);
      const draft = /non signé/.test(text) ? 'PROJET, NON SIGNÉ · ' : '';
      const body = render(text).replace(/<h1>.*?<\/h1>/, (h1) => `<header>${logo}${h1}</header>`);
      await tab.send('Page.setDocumentContent', { frameId: frameTree.frame.id, html: page(body, title) });
      await tab.send('Runtime.evaluate', { expression: 'document.fonts.ready.then(() => 1)', awaitPromise: true });
      const { result, error } = await tab.send('Page.printToPDF', {
        printBackground: true, displayHeaderFooter: true, headerTemplate: '<span></span>', generateTaggedPDF: true,
        paperWidth: 8.27, paperHeight: 11.69, marginTop: 0.6, marginBottom: 0.8, marginLeft: 0.7, marginRight: 0.7,
        footerTemplate: `<div style="width:100%;margin:0 18mm;font:7.5pt sans-serif;color:#42584c;display:flex;justify-content:space-between"><span>WAPPπY · ${escape(title)}</span><span>${draft}version ${version[1]} · ${version[2]}</span><span>page <span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
      });
      if (error) throw new Error(`${name} : ${error.message}`);
      const file = join(target, name.replace(/\.md$/, '.pdf'));
      writeFileSync(file, Buffer.from(result.data, 'base64'));
      console.log(`${file} (${Math.round(result.data.length * 0.75 / 1024)} Ko)`);
    }
  } finally {
    for (const action of cleanup) await action();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
