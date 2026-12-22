#!/usr/bin/env python3
"""Échos : tire des PDF du dossier WAPPITY les phrases courtes qui flottent dans le fond du site.

Usage : python3 tools/extraire_echos.py
Tout se passe sur cet ordinateur, sans connexion. Relance-le à chaque nouveau PDF.
Il écrit private/echos-generes.sql (ignoré par git), à lancer dans Supabase > SQL Editor.

Les règles (docs/ARCHITECTURE.md, « Les échos ») :
- partie WAKE_UP : des phrases de 2 à 90 caractères, recopiées telles quelles, avec leur page ;
- évolution du personnage (cours, énigmes) : des titres seulement ;
- une source « théorie » ne flotte que par son Décodage, écrit dans l'admin : ici, rien n'en sort ;
- un PDF inconnu est ignoré tant que sa nature n'est pas déclarée dans private/echos-sources.json ;
- jamais de réponse d'énigme, de recette dangereuse, de promesse de santé, d'adresse ni de contact ;
- quelques dizaines de phrases par livre, jamais son texte.
"""
import argparse
import json
import re
import shutil
import subprocess
import sys
import unicodedata
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MAX_PER_PDF = 60
MAX_PER_PAGE = 3
SKIPPED = {'.git', 'node_modules', '.venv', '__pycache__'}

# Les sources de 0002_seed.sql. Les théories d'abord : dans le doute, on retient la plus prudente.
KNOWN = [
    {'motif': r'helsing|ne touchez pas a ce livre|livre jaune', 'id': 'van-helsing-ne-touchez-pas', 'kind': 'eveil', 'nature': 'theorie'},
    {'motif': r'darknet master|scotto', 'id': 'scotto-darknet-master', 'kind': 'fiche', 'nature': 'savoir'},
    {'motif': r'phaneg|merveilleux secrets d.alchimie', 'id': 'phaneg-50-secrets', 'kind': 'eveil', 'nature': 'symbolique'},
    {'motif': r'psychologie et alchimie', 'id': 'jung-psychologie-alchimie', 'kind': 'eveil', 'nature': 'savoir'},
    {'motif': r'jourlin|programmation en assembleur', 'id': 'jourlin-assembleur', 'kind': 'enigme', 'nature': 'cours'},
]

# Comparés sans accents ni majuscules.
FORBIDDEN = re.compile(
    r'\b(antimoine|mercure|arsenic|vitriol|cyanure|plomb|acide|sublime corrosif|poison|poudre|gramme|grammes|onces?|dose|doses|'
    r'distill\w*|calcin\w*|guer\w*|remede\w*|maladie\w*|cancer|medicament\w*|traitement|suicid\w*|tuer|arme|armes|drogue\w*|'
    r'juifs?|juive\w*|sioni\w*|race|races|aryen\w*|'
    r'copyright|isbn|editions?|editeur|imprim\w*|tous droits|telecharg\w*|traduct\w*|traduit|page|pages|chapitre|figure|fig|tome|ibid|op|cit)\b|\.onion|@|www|https?:')
ANSWER = re.compile(r'\b(reponses?|solutions?|corriges?|correction|mot de passe|flag|cle|exercices?|resultat)\b')
CODE = re.compile(r'[{}<>=$%#\\|_/*\[\]]|\b0x|\b\w*\d\w*\b')
# Une phrase qui dépend de la précédente n'a pas de sens toute seule.
DEPENDENT = re.compile(r"^(il|ils|elle|elles|ce|cet|cette|ces|cela|ceci|celui|celle|ceux|c'est|c'etait|mais|or|car|donc|et|ou|ainsi|aussi|"
                       r"alors|puis|ensuite|enfin|d'ailleurs|en effet|de plus|voici|voila|lui|leur|leurs|son|sa|ses|dont|ci|or)\b")
AWAKE = re.compile(r'\b(conscien\w*|inconscient\w*|ame|esprit|veri\w*|lumiere|ombre|symbol\w*|reve\w*|transform\w*|savoir|connai\w*|'
                   r'monde|secret\w*|cherch\w*|comprend\w*|nature|homme|vie|mort|pens\w*|silence|sagesse|mystere\w*|feu|pierre|or|libre|liberte|myst\w*|soi|sens|verite)\b')


def plain(text):
    """Minuscules, sans accents, apostrophes droites : pour comparer, jamais pour publier."""
    text = unicodedata.normalize('NFD', text.lower().replace('’', "'").replace('œ', 'oe'))
    return re.sub(r'\s+', ' ', ''.join(c for c in text if not unicodedata.combining(c))).strip()


def read_pages(pdf):
    result = subprocess.run(['pdftotext', '-q', '-enc', 'UTF-8', str(pdf), '-'], capture_output=True, timeout=300)
    if result.returncode:
        raise ValueError('PDF illisible ou protégé')
    pages = unicodedata.normalize('NFC', result.stdout.decode('utf-8', 'replace')).replace('\u00ad', '').split('\f')
    return pages[:-1] if len(pages) > 1 and not pages[-1].strip() else pages


def without_headers(pages):
    """Retire les lignes répétées de page en page (titre courant, pied de page) et les numéros."""
    seen = Counter(line for page in pages for line in {plain(line) for line in page.splitlines()} if line)
    limit = max(4, len(pages) // 20)
    return [[line.strip() for line in page.splitlines()
             if seen[plain(line)] < limit and not re.fullmatch(r'[\W\dIVXLC]*', line.strip())] if len(pages) > 3
            else [line.strip() for line in page.splitlines()] for page in pages]


def describe(pdf, pages, extra):
    text = plain(pdf.stem.replace('_', ' ').replace('-', ' ') + ' ' + ' '.join(pages[:4]))
    return next((source for source in extra + KNOWN if re.search(plain(source['motif']), text)), None)


def private_answers(path):
    """Réponses privées d'énigmes, si le fichier est là : elles servent à écarter, jamais à afficher."""
    if not path.is_file():
        return set()
    found = set()
    for line in path.read_text('utf-8').splitlines():
        for piece in re.findall(r'`([^`]+)`|\*\*([^*]+)\*\*|«([^»]+)»|(?::|→|=|\|)\s*([^:→=|`]+)', line):
            answer = plain(next(part for part in piece if part)).strip(' .,;!?"\'')
            if 2 <= len(answer) <= 60:
                found.add(answer)
    return found


def is_safe(text, answers):
    simple = plain(text)
    if FORBIDDEN.search(simple) or ANSWER.search(simple) or CODE.search(text):
        return False
    return not any(re.search(rf'(?<!\w){re.escape(answer)}(?!\w)', simple) for answer in answers)


def sentences(pages, answers):
    """Phrases complètes, qui se comprennent seules. Les mieux notées d'abord, bien réparties dans le livre."""
    found = []
    for number, lines in enumerate(pages, 1):
        # Une ligne courte, sans ponctuation, avant une majuscule : un titre, pas un début de phrase.
        wide = max(map(len, lines), default=0)
        lines = [line + '\n' if len(line) < 0.75 * wide and re.search(r'[\w»)]$', line) and following[:1].isupper() else line
                 for line, following in zip(lines, lines[1:] + [''])]
        text = re.sub(r'(\w)[-‐]\n(?=[a-zà-ÿ])', r'\1', '\n'.join(lines))     # mot coupé en fin de ligne
        for block in re.split(r'\n\s*\n', text):
            block = re.sub(r'\s+', ' ', block)
            for match in re.finditer(r'(?:(?<=[.!?…»] )|^)([A-ZÀ-ÖØ-Þ][^.!?…]{1,88}[.!?…])(?= |$)', block):
                phrase = match[1].strip()
                words = phrase.split()
                simple = plain(phrase)
                if not (4 <= len(words) <= 16 and 18 <= len(phrase) <= 90) or DEPENDENT.match(simple):
                    continue
                if phrase.count('«') != phrase.count('»') or phrase.count('(') != phrase.count(')') or '"' in phrase:
                    continue
                if sum(c.isupper() for c in phrase) > 3 or re.search(r'\b[A-Za-z]\.$', phrase) or re.search(r'\w[-‐] ', phrase):
                    continue
                if not is_safe(phrase, answers):
                    continue
                score = 2 * len(set(AWAKE.findall(simple))) + (1 if 28 <= len(phrase) <= 72 else 0) + (1 if phrase.endswith('?') else 0)
                if score >= 2:
                    found.append((score, number, phrase))
    kept, per_page = [], Counter()
    for score, number, phrase in sorted(found, key=lambda item: (-item[0], item[1])):
        if per_page[number] < MAX_PER_PAGE and len(kept) < MAX_PER_PDF:
            per_page[number] += 1
            kept.append((number, phrase))
    return sorted(kept)


def titles(pages, answers):
    """Titres de chapitres et de sections, sans leur numéro."""
    found = []
    for number, lines in enumerate(pages, 1):
        for line in lines:
            match = re.match(r'^(?:chapitre\s+)?(?:\d+|[IVX]+)(?:\.\d+)*[.):]?\s+([A-ZÀ-ÖØ-Þ].{2,80}?)(?:\s*(?:\.\s*){3,}\d*|\s{2,}\d+)?$', line, re.I)
            title = match and re.sub(r'\s+', ' ', match[1]).strip()
            if title and title[0].isupper() and 3 <= len(title) <= 60 and len(title.split()) <= 9 and not re.search(r'[.!?:;,]$', title) and is_safe(title, answers):
                found.append((number, title))
    return found[:MAX_PER_PDF]


def quote(text):
    return "'" + text.replace("'", "''") + "'"


def to_sql(results):
    out = ["-- Généré par tools/extraire_echos.py. PRIVÉ : ne jamais commiter ni publier ce fichier.",
           "-- À lancer dans Supabase > SQL Editor, après 0008_echos_personnage.sql. Peut être relancé : rien n'est effacé,",
           "-- les phrases déjà présentes sont ignorées, et la base refuse celles qui contiendraient une réponse d'énigme.", '']
    for source, phrases in results.items():
        if not phrases['items']:
            continue
        awake = phrases['kind'] == 'eveil'
        fragment = f'echos-{source}'
        rows = ',\n'.join(f"    ({quote(text)}, {page})" for page, text in phrases['items'])
        out.append(f"-- {source} : {len(phrases['items'])} {'phrases' if awake else 'titres'}")
        out.append('do $echos$\ndeclare\n  r record; v_new integer; v_added integer := 0; v_refused integer := 0;\nbegin')
        out.append(f"  if not exists (select 1 from public.sources where id = {quote(source)} and kind = {quote(phrases['kind'])}"
                   f"{' and nature <> ' + quote('theorie') if awake else ''}) then\n"
                   f"    raise notice '{source} : source absente ou de nature différente dans la base, rien n''est ajouté'; return;\n  end if;")
        if awake:
            out.append("  -- Extrait qui porte ces phrases : même accès qu'une couche 1 (pilule rouge).\n"
                       f"  insert into public.fragments (id, source_id, position, title, published)\n"
                       f"  select {quote(fragment)}, id, 999, 'Échos : ' || title, true from public.sources where id = {quote(source)}\n  on conflict (id) do nothing;\n"
                       "  insert into public.fragment_layers (fragment_id, n, pill_min, level_min, reveal, body)\n"
                       f"  values ({quote(fragment)}, 1, 'red', 0, 'clic', 'De courtes phrases de cette source flottent dans l''univers de WAPPπY.')\n  on conflict (fragment_id, n) do nothing;")
        target = f"'eveil', {quote(fragment)}, 1" if awake else "'personnage', null, null"
        out.append(f"  for r in select * from (values\n{rows}\n  ) as v (texte, page) loop\n    begin\n"
                   f"      insert into public.echos (texte, partie, fragment_id, couche) values (r.texte, {target}) on conflict do nothing;\n"
                   "      get diagnostics v_new = row_count; v_added := v_added + v_new;\n"
                   "    exception when raise_exception or check_violation then v_refused := v_refused + 1;   -- le texte refusé n'est pas affiché\n"
                   "    end;\n  end loop;\n"
                   f"  raise notice '{source} : % ajoutés, % refusés par la base', v_added, v_refused;\nend $echos$;\n")
    out.append("select partie, count(*) as echos from public.echos where actif group by partie order by partie;\n")
    return '\n'.join(out)


def main():
    parser = argparse.ArgumentParser(description='Extrait les échos des PDF du dossier WAPPITY.')
    parser.add_argument('--dossier', type=Path, default=ROOT, help='dossier à parcourir (défaut : WAPPITY)')
    parser.add_argument('--sortie', type=Path, default=ROOT / 'private' / 'echos-generes.sql')
    options = parser.parse_args()
    if not shutil.which('pdftotext'):
        sys.exit('pdftotext est nécessaire : sudo apt install poppler-utils')
    output = options.sortie.resolve()
    if output.is_relative_to(ROOT) and not output.is_relative_to(ROOT / 'private'):
        sys.exit('La sortie doit rester dans private/ : elle contient des citations de livres protégés.')

    config = options.dossier / 'private' / 'echos-sources.json'
    try:
        extra = json.loads(config.read_text('utf-8')) if config.is_file() else []
        for source in extra:
            if not {'motif', 'id', 'kind', 'nature'} <= source.keys() or not re.fullmatch(r'[a-z0-9-]{3,64}', source['id']) or source['kind'] not in ('eveil', 'enigme', 'fiche'):
                raise ValueError('chaque source demande motif, id, kind (eveil, enigme ou fiche) et nature')
    except (ValueError, AttributeError) as error:
        sys.exit(f'{config} : {error}')

    answers = private_answers(options.dossier / 'PRIVE-reponses-enigmes.md')
    pdfs = sorted(path for path in options.dossier.rglob('*') if path.suffix.lower() == '.pdf' and path.is_file()
                  and not SKIPPED & set(path.relative_to(options.dossier).parts))
    if not pdfs:
        sys.exit(f'Aucun PDF dans {options.dossier}. Dépose-les dans {options.dossier / "private" / "pdfs"} (ignoré par git), puis relance.')

    results, seen = {}, set()
    print(f'{len(pdfs)} PDF trouvés')
    for pdf in pdfs:
        name = pdf.relative_to(options.dossier)
        try:
            pages = read_pages(pdf)
        except (ValueError, subprocess.TimeoutExpired) as error:
            print(f'  {name} : 0 — {error}')
            continue
        source = describe(pdf, pages, extra)
        reason = ('aucun texte (pages scannées ?)' if len(''.join(pages).split()) < 30 else
                  'source inconnue : déclare-la dans private/echos-sources.json (motif, id, kind, nature)' if not source else
                  'théorie : elle ne flotte que par son Décodage, à écrire dans l’admin' if source['nature'] == 'theorie' else
                  'fiche : ni WAKE_UP, ni évolution du personnage' if source['kind'] == 'fiche' else '')
        if reason:
            print(f'  {name} : 0 — {reason}')
            continue
        awake = source['kind'] == 'eveil'
        items = []
        for page, text in (sentences if awake else titles)(without_headers(pages), answers):
            key = plain(text).strip(' .!?…')
            if key not in seen:
                seen.add(key)
                items.append((page, text))
        results.setdefault(source['id'], {'kind': source['kind'], 'items': []})['items'] += items
        print(f'  {name} : {len(items)} {"phrases" if awake else "titres"} (source {source["id"]})')

    everything = [(source, page, text) for source, found in results.items() for page, text in found['items']]
    if not everything:
        sys.exit('Aucun écho retenu : rien n’est écrit.')
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(to_sql(results), 'utf-8')
    output.chmod(0o600)
    step = max(1, len(everything) // 20)
    print(f'\n{len(everything)} échos écrits dans {output}\nExemples :')
    for source, page, text in everything[::step][:20]:
        print(f'  « {text} » ({source}, p. {page})')


if __name__ == '__main__':
    main()
