#!/usr/bin/env python3
"""Échos : prépare les phrases courtes qui flottent dans le fond du site. Rien ne flotte sans l'accord d'Eykem.

Usage, sur cet ordinateur, sans connexion :
  1. python3 tools/extraire_echos.py      écrit les propositions dans private/echos-a-valider.md
  2. Eykem coche [x] ce qu'il garde
  3. python3 tools/extraire_echos.py      écrit private/echos-generes.sql avec les lignes cochées seulement
Relancer ne perd jamais une coche. L'ancienne liste est gardée dans private/echos-a-valider.md.bak.

Le site est public. Chaque PDF déclaré dans private/echos-sources.json a donc un mode :
- citations : phrases recopiées telles quelles. Seulement si le texte est libre (droits « domaine_public »,
  « licence_libre » ou « perso ») ;
- idees     : livre protégé. Aucune phrase copiée : des phrases écrites pour WAPPπY, sans aucune suite de
  5 mots du livre (vérifié ici), avec la mention « inspiré de <titre>, <auteur> » ;
- titres    : évolution du personnage, des titres de chapitres seulement ;
- rien      : rien ne sort (théories, fiches, PDF en attente d'une décision).
Un PDF non déclaré est ignoré. Une théorie est toujours en mode « rien » : son Décodage s'écrit dans l'admin.

Autres fichiers, tous dans private/ (ignoré par git) :
- echos-choisis.json : phrases écrites ou relevées à la main, par source. Chacune est vérifiée dans le PDF.
  Sans liste pour une source, les citations et les titres sont cherchés automatiquement ;
- echos-exclus.txt   : une phrase par ligne, qu'Eykem ne veut jamais voir.
Jamais de réponse d'énigme, de recette dangereuse, de promesse de santé, d'adresse ni de contact.
"""
import argparse
import json
import re
import shutil
import subprocess
import sys
import unicodedata
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MAX_PER_PDF = 60
MAX_PER_PAGE = 3
SKIPPED = {'.git', 'node_modules', '.venv', '__pycache__'}

MODES = {'citations': 'eveil', 'idees': 'eveil', 'titres': 'personnage', 'rien': None}
FREE = {'domaine_public', 'licence_libre', 'perso'}
RIGHTS = FREE | {'protege'}
SHARED_WORDS = 5            # une idée réécrite n'a jamais autant de mots de suite en commun avec le livre

# Les sources de 0002_seed.sql ; private/echos-sources.json passe avant. Les théories d'abord : dans le doute, la plus prudente.
KNOWN = [
    {'motif': r'helsing|ne touchez pas a ce livre|livre jaune', 'id': 'van-helsing-ne-touchez-pas', 'mode': 'rien', 'nature': 'theorie', 'droits': 'protege',
     'titre': 'Ne touchez pas à ce livre !', 'auteur': 'Jan van Helsing'},
    {'motif': r'darknet master|scotto', 'id': 'scotto-darknet-master', 'mode': 'rien', 'nature': 'savoir', 'droits': 'protege',
     'titre': 'Darknet Master', 'auteur': 'Procolo Scotto'},
    {'motif': r'psychologie et alchimie', 'id': 'jung-psychologie-alchimie', 'mode': 'idees', 'nature': 'savoir', 'droits': 'protege',
     'titre': 'Psychologie et alchimie', 'auteur': 'Carl Gustav Jung'},
    {'motif': r'jourlin|programmation en assembleur', 'id': 'jourlin-assembleur', 'mode': 'titres', 'nature': 'cours', 'droits': 'protege',
     'titre': 'Initiation à la programmation en assembleur', 'auteur': 'Pierre Jourlin'},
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


# Ce qui ne se suffit pas à soi-même : renvoi, légende, note d'éditeur, lettre, manipulation.
WEAK = re.compile(r"\b(voyez|voir|cf|chez|ci-dessus|ci-dessous|ci-contre|plus haut|plus loin|precedent\w*|suivant\w*|planche\w*|"
                  r"notre auteur|l'auteur|votre|vos|vous|mon cher|preface|lecteur\w*|fourneau\w*|cornue\w*|ballon\w*|vase\w*|bocal|"
                  r"prenez|mettez|versez|laissez|faites|broyez|chauff\w*|filtr\w*|melang\w*|liqueur\w*|elixir\w*|quintessence\w*)\b|^[a-z]{1,2}, ")


MARKS = re.compile('[\u0300-\u036f]')


@lru_cache(maxsize=200000)
def plain(text):
    """Minuscules, sans accents, apostrophes droites : pour comparer, jamais pour publier."""
    text = unicodedata.normalize('NFD', text.lower().replace('’', "'").replace('œ', 'oe'))
    return re.sub(r'\s+', ' ', MARKS.sub('', text)).strip()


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


def weakness(phrase):
    """Pourquoi une citation ne tient pas toute seule. Chaîne vide : elle est bonne."""
    if re.search(r'[()«»"“”]', phrase):
        return 'parenthèse ou guillemets'
    if phrase.rstrip().endswith('?'):
        return 'question sans contexte'
    return 'renvoi, légende, note ou manipulation' if WEAK.search(plain(phrase)) else ''


def words(text):
    return re.findall(r'\w+', plain(text))


def contains(book, text):
    """Le texte est-il dans le livre, mot pour mot ?"""
    return f" {' '.join(words(text))} " in book


def shared_run(book_runs, text):
    """Première suite de 5 mots commune avec le livre, ou None."""
    own = words(text)
    return next((' '.join(own[i:i + SHARED_WORDS]) for i in range(len(own) - SHARED_WORDS + 1)
                 if tuple(own[i:i + SHARED_WORDS]) in book_runs), None)


def runs(book):
    return {tuple(book[i:i + SHARED_WORDS]) for i in range(len(book) - SHARED_WORDS + 1)}


def allowed_pages(spec, count):
    if not spec:
        return set(range(1, count + 1))
    allowed = set()
    for first, last in re.findall(r'(\d+)(?:\s*-\s*(\d+))?', spec):
        allowed |= set(range(int(first), int(last or first) + 1))
    return allowed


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
                if weakness(phrase):
                    continue
                if sum(c.isupper() for c in phrase) > 3 or re.search(r'\b[A-Za-z]\.$', phrase) or re.search(r'\w[-‐] ', phrase):
                    continue
                if not is_safe(phrase, answers):
                    continue
                score = 2 * len(set(AWAKE.findall(simple))) + (1 if 28 <= len(phrase) <= 72 else 0)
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


def mention(source):
    if source['mode'] == 'idees':
        return f"inspiré de {source['titre']}, {source['auteur']}"
    if source['mode'] == 'citations':
        return f"{source['auteur']}, {source['titre']}" + (f" ({source['annee']})" if source.get('annee') else '')
    return None


def check_item(source, text, book, answers):
    """Raison du refus d'une phrase choisie ou retouchée, ou chaîne vide."""
    if ' — ' in text or '\n' in text:
        return 'tiret long : il sépare la phrase de sa mention'
    if not is_safe(text, answers):
        return 'mot interdit, code ou réponse privée'
    if source['mode'] == 'titres':
        if not 3 <= len(text) <= 60 or re.search(r'[.!?:;,]$', text):
            return 'un titre : 60 caractères au plus, sans ponctuation finale'
        return '' if contains(book['texte'], text) else 'titre absent du PDF'
    if not 2 <= len(text) <= 90:
        return f'{len(text)} caractères, 90 au plus'
    if weakness(text) in ('parenthèse ou guillemets',):
        return 'parenthèse ou guillemets'
    if source['mode'] == 'citations':
        return weakness(text) or ('' if contains(book['texte'], text) else 'citation absente des pages autorisées du PDF')
    common = shared_run(book['runs'], text)
    return f'{SHARED_WORDS} mots de suite viennent du livre : {common}' if common else ''


def card(source):
    """Fiche liée. Livre protégé : titre, auteur et présentation d'Eykem, rien d'autre."""
    first = f"{source['titre']}, de {source['auteur']}" + (f" ({source['annee']})" if source.get('annee') else '') + '.'
    return '\n\n'.join(part for part in (first, source.get('presentation', '').strip()) if part)


def quote(text):
    return 'null' if text is None else "'" + text.replace("'", "''") + "'"


LINE = re.compile(r'^\s*[-*]\s*\[\s*([xX]?)\s*\]\s*(.+?)(?:\s+—\s+(.*))?\s*$')


def read_choices(path):
    """Lignes de la liste : {source: {phrase comparable: (cochée, phrase)}}."""
    choices, current = {}, None
    for line in path.read_text('utf-8').splitlines() if path.is_file() else []:
        heading = re.match(r'^##\s+([a-z0-9-]{3,64})\b', line)
        if heading:
            current = heading[1]
        elif current and (match := LINE.match(line)):
            choices.setdefault(current, {})[plain(match[2])] = (bool(match[1]), match[2])
    return choices


def to_markdown(proposals):
    out = ['# Échos à valider', '',
           'Mets un `x` dans la case de chaque phrase que tu gardes : `- [x]`. Une case vide ne flotte jamais.',
           'Tu peux corriger une phrase : elle sera revérifiée. Ne touche pas aux lignes qui commencent par `##`.',
           'Ensuite : `python3 tools/extraire_echos.py`, puis lance `private/echos-generes.sql` dans Supabase.', '']
    kinds = {'citations': 'citations exactes, texte libre', 'idees': 'idées réécrites, livre protégé', 'titres': 'titres seulement'}
    for source, items in proposals:
        out += [f"## {source['id']} : {source['titre']}, {source['auteur']} ({kinds[source['mode']]})", '']
        for item in items:
            note = mention(source) or source['titre']
            page = f", p. {item['page']}" if item.get('page') and source['mode'] == 'citations' else ''
            page += f" (REFUSÉ : {item['refus']})" if item.get('refus') else ''
            out.append(f"- [{'x' if item['kept'] else ' '}] {item['texte']} — {note}{page}")
        out.append('')
    return '\n'.join(out)


def to_sql(proposals, excluded):
    """Lignes cochées seulement. Ce qui n'est plus validé est éteint (actif = false), jamais effacé."""
    kept = [(source, item) for source, items in proposals for item in items if item['kept']]
    off = sorted({item['texte'] for _, items in proposals for item in items if not item['kept']} | excluded)
    floating = [item['texte'] for source, item in kept if source['mode'] != 'titres']

    def texts(values):
        return 'array[' + ', '.join(quote(value.lower()) for value in values) + ']::text[]'
    out = ["-- Généré par tools/extraire_echos.py. PRIVÉ : ne jamais commiter ni publier ce fichier.",
           "-- À lancer dans Supabase > SQL Editor, après 0009_mentions_pseudos.sql. Peut être relancé.",
           f"-- {len(kept)} échos validés par Eykem. Rien n'est effacé : ce qui n'est plus validé est seulement éteint.",
           "-- La base refuse toute phrase qui contiendrait une réponse d'énigme.", 'begin;', '',
           "-- 1. Éteindre les phrases tirées des PDF qui ne sont pas, ou plus, validées.",
           f"update public.echos set actif = false\n where actif and partie = 'eveil' and fragment_id like 'echos-%'\n   and not (lower(texte) = any ({texts(floating)}));",
           f"update public.echos set actif = false\n where actif and partie in ('eveil', 'personnage') and lower(texte) = any ({texts(off)});", '']
    for source, items in proposals:
        rows = [item for item in items if item['kept']]
        if not rows:
            continue
        label, fragment = source['id'], f"echos-{source['id']}"
        awake = source['mode'] != 'titres'
        out.append(f"-- 2. {label} : {len(rows)} ({source['mode']})")
        if awake:
            out.append("insert into public.sources (id, title, author, year, world, kind, nature, rights) values\n"
                       f"  ({quote(label)}, {quote(source['titre'])}, {quote(source['auteur'])}, {source.get('annee') or 'null'}, 'eveil', 'eveil', {quote(source['nature'])}, {quote(source['droits'])})\n"
                       "on conflict (id) do update set rights = excluded.rights;")
            out.append("insert into public.fragments (id, source_id, position, title, published) values\n"
                       f"  ({quote(fragment)}, {quote(label)}, 999, {quote(source['titre'])}, true)\n"
                       "on conflict (id) do update set title = excluded.title, published = true;")
            out.append("insert into public.fragment_layers (fragment_id, n, pill_min, level_min, reveal, body) values\n"
                       f"  ({quote(fragment)}, 1, 'red', 0, 'clic', {quote(card(source))})\n"
                       "on conflict (fragment_id, n) do update set body = excluded.body;")
        values = ',\n'.join(f"    ({quote(item['texte'])})" for item in rows)
        target = f"'eveil', {quote(fragment)}, 1::smallint, {quote(mention(source))}" if awake else "'personnage', null, null::smallint, null"
        out.append('do $echos$\ndeclare\n  r record; v_refused integer := 0;\nbegin\n'
                   f"  for r in select * from (values\n{values}\n  ) as v (texte) loop\n    begin\n"
                   f"      insert into public.echos (texte, partie, fragment_id, couche, mention) values (r.texte, {target})\n"
                   "      on conflict (lower(texte)) do update set actif = true, mention = excluded.mention\n"
                   "        where echos.partie = excluded.partie and echos.fragment_id is not distinct from excluded.fragment_id;\n"
                   "    exception when raise_exception or check_violation then v_refused := v_refused + 1;   -- le texte refusé n'est pas affiché\n"
                   "    end;\n  end loop;\n"
                   f"  raise notice '{label} : {len(rows)} validés, % refusés par la base', v_refused;\nend $echos$;\n")
    out.append("commit;\n\nselect partie, count(*) as echos from public.echos where actif group by partie order by partie;\n")
    return '\n'.join(out)


def load_sources(path):
    sources = json.loads(path.read_text('utf-8')) if path.is_file() else []
    for source in sources:
        name = source.get('id', '?')
        if not {'motif', 'id', 'mode', 'nature', 'droits', 'titre', 'auteur'} <= source.keys():
            raise ValueError(f'{name} : il faut motif, id, mode, nature, droits, titre et auteur')
        if not re.fullmatch(r'[a-z0-9-]{3,57}', name) or source['mode'] not in MODES or source['droits'] not in RIGHTS \
                or source['nature'] not in ('savoir', 'theorie', 'cours', 'symbolique'):
            raise ValueError(f'{name} : id, mode, droits ou nature inconnus')
        if source['mode'] == 'citations' and source['droits'] not in FREE:
            raise ValueError(f'{name} : un livre protégé ne peut pas être cité, choisis le mode « idees »')
        if source['nature'] == 'theorie' and source['mode'] != 'rien':
            raise ValueError(f'{name} : une théorie reste en mode « rien », elle ne flotte que par son Décodage')
    return sources


def main():
    parser = argparse.ArgumentParser(description='Prépare les échos des PDF du dossier WAPPITY, à valider par Eykem.')
    parser.add_argument('--dossier', type=Path, default=ROOT, help='dossier à parcourir (défaut : WAPPITY)')
    options = parser.parse_args()
    if not shutil.which('pdftotext'):
        sys.exit('pdftotext est nécessaire : sudo apt install poppler-utils')
    private = options.dossier.resolve() / 'private'
    listing, output, config, picked = (private / name for name in
                                       ('echos-a-valider.md', 'echos-generes.sql', 'echos-sources.json', 'echos-choisis.json'))
    try:
        extra = load_sources(config)
        chosen = json.loads(picked.read_text('utf-8')) if picked.is_file() else {}
    except (ValueError, AttributeError) as error:
        sys.exit(f'{config.name} ou {picked.name} : {error}')
    banned = private / 'echos-exclus.txt'
    excluded = {line.strip() for line in banned.read_text('utf-8').splitlines() if line.strip() and not line.startswith('#')} if banned.is_file() else set()
    excluded_keys = {plain(text).strip(' .!…') for text in excluded}

    answers = private_answers(options.dossier / 'PRIVE-reponses-enigmes.md')
    pdfs = sorted(path for path in options.dossier.rglob('*') if path.suffix.lower() == '.pdf' and path.is_file()
                  and not SKIPPED & set(path.relative_to(options.dossier).parts))
    if not pdfs:
        sys.exit(f'Aucun PDF dans {options.dossier}. Dépose-les dans {private / "pdfs"} (ignoré par git), puis relance.')

    choices, proposals, seen, done = read_choices(listing), [], set(), set()
    print(f'{len(pdfs)} PDF trouvés')
    with ThreadPoolExecutor(4) as pool:                    # pdftotext travaille en parallèle
        reading = {pdf: pool.submit(read_pages, pdf) for pdf in pdfs}
    for pdf in pdfs:
        name = pdf.relative_to(options.dossier)
        try:
            pages = reading[pdf].result()
        except (ValueError, subprocess.TimeoutExpired) as error:
            print(f'  {name} : 0 — {error}')
            continue
        source = describe(pdf, pages, extra)
        reason = ('aucun texte (pages scannées ?)' if len(''.join(pages).split()) < 30 else
                  'source inconnue : déclare-la dans private/echos-sources.json' if not source else
                  'théorie : elle ne flotte que par son Décodage, à écrire dans l’admin' if source['nature'] == 'theorie' else
                  'rien ne sort de ce PDF' if source['mode'] == 'rien' else
                  'source déjà lue dans un autre PDF' if source['id'] in done else '')
        if reason:
            print(f'  {name} : 0 — {reason}')
            continue
        done.add(source['id'])
        mode = source['mode']
        clean = without_headers(pages)
        allowed = allowed_pages(source.get('pages'), len(pages)) if mode == 'citations' else set(range(1, len(pages) + 1))
        joined = '\n'.join('\n'.join(lines) for number, lines in enumerate(clean, 1) if number in allowed)
        raw = '\n'.join(pages)
        if mode == 'citations':
            book = {'words': words(re.sub(r'(\w)[-‐]\n\s*', r'\1', joined))}
        else:                                              # deux lectures des mots coupés : rien n'échappe au contrôle
            versions = [words(re.sub(r'(\w)[-‐]\n\s*', r'\1', text)) for text in (raw, joined)] + [words(raw)]
            book = {'words': versions[0], 'runs': set().union(*map(runs, versions)) if mode == 'idees' else set()}

        book['texte'] = f" {' '.join(book['words'])} "
        source_key = source['id']
        if source.get('presentation') and source['droits'] not in FREE and (common := shared_run(book.get('runs') or runs(book['words']), source['presentation'])):
            sys.exit(f'{source_key} : la présentation reprend 5 mots de suite du livre : {common}')
        wanted = chosen.get(source_key)
        if wanted is None:
            found = {'citations': sentences, 'titres': titles}.get(mode, lambda *_: [])(clean, answers)
            wanted = [{'texte': text, 'page': page} for page, text in found if page in allowed]
        candidates = [item if isinstance(item, dict) else {'texte': item} for item in wanted]
        known = {plain(item['texte']) for item in candidates}
        candidates += [{'texte': text} for key, (_, text) in choices.get(source_key, {}).items() if key not in known]   # retouches d'Eykem
        items, refused = [], []

        def page_text(number):                              # une phrase peut finir sur la page suivante
            text = '\n'.join('\n'.join(lines) for lines in clean[number - 1:number + 1])
            return f" {' '.join(words(re.sub(r'(\w)[-‐]\n\s*', r'\1', text)))} "
        for item in candidates:
            key = plain(item['texte'])
            bare = key.strip(' .!?…')
            if bare in seen or bare in excluded_keys:
                continue
            why = check_item(source, item['texte'], book, answers)
            if not why and mode == 'citations' and item.get('page') and not contains(page_text(item['page']), item['texte']):
                why = f"pas à la page {item['page']}"
            if why:
                refused.append((item['texte'], why))
                if key not in known and 'réponse' not in why:     # retouche d'Eykem : gardée dans la liste, décochée, pour être corrigée
                    items.append({'texte': item['texte'], 'kept': False, 'refus': why})
                continue
            seen.add(bare)
            items.append({**item, 'kept': choices.get(source_key, {}).get(key, (False,))[0]})
        proposals.append((source, items))
        print(f"  {name} : {len(items)} {mode} proposés, {sum(item['kept'] for item in items)} cochés (source {source_key})")
        for text, why in refused:
            print(f"    refusé : {'(texte masqué)' if 'réponse' in why else text} — {why}")
        if mode == 'idees' and not items:
            print('    idées à écrire dans private/echos-choisis.json')

    silent = {source['id'] for source in extra + KNOWN if source['mode'] == 'rien'}
    lost = [name for name, lines in choices.items() if name not in done | silent and any(kept for kept, _ in lines.values())]
    if lost:
        sys.exit(f"Rien n'est écrit : des lignes sont cochées pour {', '.join(lost)}, mais son PDF n'a pas été lu. Remets le PDF, ou retire ces lignes.")
    if not any(items for _, items in proposals):
        sys.exit('Aucune proposition : rien n’est écrit.')
    if listing.is_file():
        shutil.copy2(listing, listing.with_suffix('.md.bak'))
    listing.write_text(to_markdown(proposals), 'utf-8')
    output.write_text(to_sql(proposals, excluded), 'utf-8')
    for path in (listing, output):
        path.chmod(0o600)
    kept = sum(item['kept'] for _, items in proposals for item in items)
    print(f'\n{sum(len(items) for _, items in proposals)} propositions dans {listing}\n{kept} cochées, écrites dans {output}')
    if not kept:
        print('Aucune case cochée : le SQL n’ajoute rien, il éteint seulement les anciennes phrases tirées des PDF.')


if __name__ == '__main__':
    main()
