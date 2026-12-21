-- =====================================================================
--  WAPPπY — données de départ (sources, concepts, extraits de démo, énigmes)
--  À exécuter APRÈS 0001_init.sql, dans le SQL Editor de Supabase.
--  Aucun texte d'auteur recopié : les résumés sont rédigés pour WAPPπY.
--  Les énigmes sont NON publiées et SANS réponse : on enregistre les
--  réponses depuis l'admin (elles sont hachées), puis on publie.
-- =====================================================================

-- ---------- Sources (les PDF eux-mêmes restent dans le bucket privé) ----------
insert into public.sources (id, title, author, year, world, kind, nature, rights, legal_source_url, notes) values
('jourlin-assembleur',
 'Initiation à la programmation en assembleur (x86-64, syntaxe AT&T)', 'jourlin.com (auteur non nommé dans le PDF)', 2010,
 'labyrinthe', 'enigme', 'cours', 'protege', 'http://www.jourlin.com',
 'Cours de L2, 116 p., exercices liés aux sections. Aucune licence indiquée : on ne republie pas le texte, on écrit nos propres énigmes sur sa progression. Attention : un corrigé contient une instruction que l''assembleur refuse (movb vers %rcx) — chaque énigme est testée avant publication.'),
('jung-psychologie-alchimie',
 'Psychologie et alchimie (extrait, 130 p.)', 'C. G. Jung — trad. H. Pernet et R. Cahen', 1944,
 'eveil', 'eveil', 'savoir', 'protege', null,
 'Édition française Buchet/Chastel 1970, Libella 2014. Protégé (Jung † 1961 → jusqu''à fin 2031 en Suisse). Résumés + citations courtes uniquement. Thèmes : inconscient collectif, individuation, symboles, série de rêves.'),
('phaneg-50-secrets',
 'Cinquante merveilleux secrets d''alchimie', 'Phaneg (Georges Descormiers), préface de Papus', 1912,
 'eveil', 'eveil', 'symbolique', 'protege', null,
 'Ce fichier est une édition payante (Arbre d''Or, 2009) qui interdit sa diffusion : chercher l''édition de 1912 dans une bibliothèque numérique (statut domaine public à confirmer). Recettes à base d''antimoine et de mercure (toxiques) et promesses médicales : présenter comme histoire et symbole, jamais comme expériences à refaire.'),
('van-helsing-ne-touchez-pas',
 'Ne touchez pas à ce livre ! (Livre jaune n°1)', 'Jan van Helsing (Jan Udo Holey)', 2010,
 'eveil', 'eveil', 'theorie', 'protege', null,
 'Décodage obligatoire (règle vérifiée par la base). Mythes à décoder : coup de Bourse des Rothschild à Waterloo, lettre Pike–Mazzini, Illuminati « créés à la demande des Rothschild », Saint-Germain immortel… À EXCLURE : « toute maladie est un message à ne pas combattre », handicap présenté comme punition d''une vie antérieure.'),
('scotto-darknet-master',
 'Darknet Master: Tor and Deep Web Secrets', 'Procolo Scotto', 2020,
 'machine', 'fiche', 'savoir', 'protege', null,
 'Texte reformulé par logiciel (qualité faible) : réécrire depuis la documentation officielle du Tor Project. Chapitre 4 (annuaire de marchés : drogue, armes, faux papiers, « tueurs à gages ») EXCLU. Toutes ses adresses .onion de 16 caractères (v2) sont mortes.')
on conflict (id) do nothing;

-- ---------- Concepts (pour la superposition entre sources) ----------
insert into public.concepts (id, label, description) values
('pierre-philosophale', 'Pierre philosophale', 'Objet de laboratoire pour les alchimistes, symbole pour Jung, impossibilité chimique pour la science.'),
('inconscient-collectif', 'Inconscient collectif', 'Notion centrale de Jung : des images communes à l''humanité.'),
('transmutation', 'Transmutation', 'Changer un élément en un autre : rêve alchimique, réalité nucléaire.'),
('nouvel-ordre-mondial', 'Nouvel Ordre Mondial', 'Récit de complot global : ce qui est documenté, ce qui ne l''est pas.'),
('rothschild-waterloo', 'Waterloo et les Rothschild', 'Une légende née en 1846, démentie par les archives.'),
('tor-onion', 'Tor et les adresses .onion', 'Fonctionnement, versions v2 et v3, usages légitimes.')
on conflict (id) do nothing;

-- ---------- Extraits de démonstration (rédigés pour WAPPπY) ----------
-- Superposition : la pierre philosophale vue par trois lentilles
insert into public.fragments (id, source_id, position, title, lens, concepts, published) values
('pierre-alchimiste', 'phaneg-50-secrets', 1, 'La pierre, vue par l''alchimiste', 'alchimiste', '{pierre-philosophale,transmutation}', false),
('pierre-psychologue', 'jung-psychologie-alchimie', 1, 'La pierre, vue par le psychologue', 'psychologue', '{pierre-philosophale,inconscient-collectif}', false),
('helsing-waterloo', 'van-helsing-ne-touchez-pas', 1, 'Une fortune en une nuit ?', 'conspirationniste', '{rothschild-waterloo,nouvel-ordre-mondial}', false)
on conflict (id) do nothing;

insert into public.fragment_layers (fragment_id, n, pill_min, level_min, reveal, body, verdict, refs) values
('pierre-alchimiste', 0, 'blue', 0, 'toujours',
 'Et si la pierre philosophale avait été pensée comme un objet bien réel ?', null, '[]'),
('pierre-alchimiste', 1, 'red', 0, 'clic',
 'Pour Phaneg, en 1912, la pierre se prépare au laboratoire, mais le travail se fait « sur trois plans » : matière, esprit et morale. Le livre mêle appareils, distillations et prières.', null, '[]'),
('pierre-alchimiste', 2, 'red', 1, 'clic',
 'Décodage : aucune réaction chimique ne change un élément en un autre. Seules des réactions nucléaires le font, atome par atome. Plusieurs recettes du livre utilisent de l''antimoine ou du mercure, toxiques : à lire comme de l''histoire, jamais à refaire.', 'symbole', '[{"titre":"Phaneg, 1912 — résumé WAPPπY"}]'),
('pierre-psychologue', 0, 'blue', 0, 'toujours',
 'Et si les alchimistes cherchaient d''abord quelque chose en eux-mêmes ?', null, '[]'),
('pierre-psychologue', 1, 'red', 0, 'clic',
 'Pour Jung, les alchimistes projetaient dans la matière des images venues de l''inconscient. La pierre devient le symbole d''une transformation intérieure qu''il appelle l''individuation.', 'symbole', '[]'),
('pierre-psychologue', 3, 'red', 4, 'superposition',
 'Superposition : compare cette lentille avec celle de l''alchimiste. Même objet, deux lectures — l''une matérielle, l''autre psychologique.', null, '[]'),
('helsing-waterloo', 0, 'blue', 0, 'toujours',
 'Une bataille peut-elle faire une fortune en une nuit ?', null, '[]'),
('helsing-waterloo', 1, 'red', 0, 'clic',
 'Le livre raconte que Nathan Rothschild aurait appris la victoire de Waterloo avant tout le monde, puis trompé la Bourse de Londres pour décupler sa fortune.', null, '[]'),
('helsing-waterloo', 2, 'red', 0, 'avec_couche_1',
 'Décodage : les archives Rothschild ne trouvent aucune trace de cette histoire. Elle apparaît dans un pamphlet antisémite publié à Paris en 1846 et a ensuite servi la propagande antisémite. Le mécanisme à retenir : un récit invérifiable, une figure juive, une fortune « volée ».', 'faux',
 '[{"titre":"Rothschild Archive — Nathan Rothschild and the Battle of Waterloo","url":"https://www.rothschildarchive.org/materials/nathan_and_waterloo.pdf"},{"titre":"napoleon.org — Le coup de Bourse des Rothschild à Waterloo : une légende tenace","url":"https://www.napoleon.org/enseignants/documents/le-coup-de-bourse-des-rothschild-a-waterloo-une-legende-tenace/"}]')
on conflict (fragment_id, n) do nothing;

update public.fragments set published = true
 where id in ('pierre-alchimiste', 'pierre-psychologue', 'helsing-waterloo');

-- ---------- Énigmes (NON publiées, réponses à saisir dans l'admin) ----------
insert into public.enigmes (id, source_id, world, validates_section, title, statement, answer_kind, hints, pill_min, level_min, requires, xp) values
('asm-capacite', 'jourlin-assembleur', 'labyrinthe', '1.1', 'La première porte',
 'Avec des adresses hexadécimales allant de 0 à FFFF, combien de cases mémoire distinctes peut-on atteindre ? Réponds en décimal.',
 'nombre', '["FFFF vaut 65535 en décimal.","N''oublie pas l''adresse 0."]', 'blue', 0, '{}', 15),
('asm-signe-8bits', 'jourlin-assembleur', 'labyrinthe', '2.2', 'Le miroir du signe',
 'Sur 8 bits, en complément à deux, combien vaut l''octet 0xFF lu comme un entier signé ?',
 'nombre', '["Le bit de poids fort est le bit de signe.","Ajoute 1 à 0xFF sur 8 bits : que reste-t-il ?"]', 'blue', 0, '{asm-capacite}', 20),
('asm-movb', 'jourlin-assembleur', 'labyrinthe', '4.3', 'Le corrigé fautif',
 'Un corrigé contient la ligne « movb (%rsi), %rcx ». L''assembleur la refuse. Écris la ligne correcte qui copie l''octet pointé par %rsi dans %rcx en complétant avec des zéros.',
 'code', '["Compare la taille de movb (8 bits) et celle de %rcx (64 bits).","Cherche l''instruction qui étend à zéro un octet vers un quadruple mot."]', 'red', 1, '{asm-signe-8bits}', 50),
('onion-v2-v3', 'scotto-darknet-master', 'machine', 'Tor', 'Les adresses mortes',
 'Le livre liste des adresses .onion de 16 caractères. Aucune ne répond plus. Combien de caractères compte une adresse .onion actuelle, sans le « .onion » ?',
 'nombre', '["Tor a abandonné l''ancienne version des services .onion en 2021.","La nouvelle version encode une clé publique entière dans l''adresse."]', 'blue', 0, '{}', 25)
on conflict (id) do nothing;
