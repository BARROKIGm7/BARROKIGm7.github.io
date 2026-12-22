# Traçabilité — chaque demande d'Eykem a sa place

Ce tableau relie **chaque demande** faite depuis le début à **sa décision**, **l'endroit du plan**,
**l'étape** de `docs/PROMPTS.md` et **la vérification**. Règle : à la fin de chaque étape, Claude Code
met à jour la colonne **État** ; une demande nouvelle = une ligne nouvelle. Rien ne se perd.

État : ✅ fait et vérifié · 🔄 en cours · ⏳ à faire · ❓ décision ouverte

## Identité et vision
| # | Demande | Décision | Où | Étape | Vérification | État |
|---|---|---|---|---|---|---|
| 1 | Nom WAPPITY écrit WAPPπY, π plus grand, barre évasée en haut (T) + jambe (I) | logo SVG v2 | CLAUDE.md « Nom », assets/logo | 1 | logo visible sur l'accueil | ✅ (logo sur l'accueil) |
| 2 | S'inspirer de cod3xdecode : structure, fonctionnement, outils — pas le code | inspiration seulement (pas de licence) | ARCHITECTURE §1-3, REFERENCES A1 | 1-3, 12 | aucun fichier copié | 🔄 |
| 3 | Être « meilleur » que cod3xdecode | vrais comptes, niveaux, base protégée, outils réels, énigmes vérifiées côté serveur | ARCHITECTURE | toutes | — | 🔄 |
| 4 | Notre philosophie | écrite en tête de CLAUDE.md | CLAUDE.md | toutes | relue à chaque séance | ✅ |
| 5 | Tout open source, rien de payant | MIT, Supabase gratuit, aucune API payante intégrée | CLAUDE.md, README | 12 | licence confirmée | ✅ / ❓ licence |
| 6 | Univers : WAKE_UP, L'Alchimiste du Système, Wapiti Studio, initiation/éveil | galaxies, titres de niveaux, crédits | ARCHITECTURE §1, §4 | 3, 7 | — | 🔄 |
| 7 | Montrer l'expérience des outils à la communauté | chaque outil explique ce qu'il fait vraiment, ses limites, son cadre | CLAUDE.md, §7 | 5, 11 | — | ⏳ |

## Hébergement
| # | Demande | Décision | Où | Étape | Vérification | État |
|---|---|---|---|---|---|---|
| 8 | Déployer sur GitHub comme cod3xdecode | GitHub Pages, dépôt BARROKIGm7.github.io, `.nojekyll` | §13 | 6 | site en ligne | ⏳ (.nojekyll déjà présent) |
| 9 | Une base de données | Supabase (région Europe), schéma testé | supabase/migrations | 0 | SQL « Success », 5 sources | ✅ |
| 10 | Pas forcément notre propre serveur | Supabase + outils dans le navigateur / services externes | §2, §7 | — | — | ✅ |
| 11 | Que GitHub « récupère » les PDF structurés | inutile : le site lit Supabase en direct, sans redéployer | §2, §8 | 8 | extrait validé visible tout de suite | ⏳ |

## Comptes, journal, règles
| # | Demande | Décision | Où | Étape | Vérification | État |
|---|---|---|---|---|---|---|
| 12 | Authentification utilisateur + mot de passe | email + mot de passe, pseudo affiché partout (connexion par pseudo possible plus tard via une fonction serveur) | CLAUDE.md « Décisions » | 2 | 2 comptes de test | ✅ (testé par Eykem, 21/12) |
| 13 | Voir qui se connecte et quand, en temps réel | journal `activity_log` + Realtime dans l'admin | §8, SQL | 2, 4 | ligne « login » en direct | 🔄 (journal écrit ; affichage admin à l'étape 4) |
| 14 | Voir les utilisateurs, mots de passe, pseudos | pseudos, emails, niveaux, privilèges oui ; mots de passe jamais (hachés) → bouton de réinitialisation | §8 | 4 | aucun champ mot de passe | ⏳ |
| 15 | Politique d'utilisation précise | POLICY.md + page + case à cocher + date et version enregistrées | POLICY.md, §3 | 1, 2 | `policy_accepted_at` rempli | 🔄 (page + case + version enregistrées) / ❓ relecture juridique |
| 16 | Pays : Burkina Faso (données en Europe) | règles valables quel que soit le pays | POLICY.md §3, §11 | 1 | — | ✅ |
| 17 | Âge minimum | 18 ans proposé | §15 | 2 | case « 18 ans ou plus » | ❓ |
| 18 | Contact | signalement privé GitHub ; plus tard un email du projet (suppression de compte) | §10 | 1, 6 | security.txt | 🔄 (à activer sur GitHub à l'étape 6) |
| 19 | Rien de sensible sur GitHub | .env, private/, PRIVE-*, *.pdf ignorés | .gitignore | 0 | `git check-ignore` | ✅ |

## Pilules, niveaux, privilèges
| # | Demande | Décision | Où | Étape | Vérification | État |
|---|---|---|---|---|---|---|
| 20 | Après l'inscription : choisir la pilule, écran très soigné façon Matrix | wake.html + sons | §3, §16 | 3, 3b | rendu + son au casque | 🔄 (scène, sons et parcours réel vérifiés le 22/12 dans le Chromium de test ; reste la validation par Eykem au casque) |
| 21 | Rouge = éveil complet, bleue = surface | filtrage des couches par la base ; rouge définitive | §3, §5 | 3, 7 | compte bleu ≠ compte rouge | ⏳ |
| 22 | Niveaux selon le temps, l'usage et les actions, comme un labyrinthe | XP (connexion, lecture, outils, énigmes), paliers, couches « temps », prérequis d'énigmes | §4, §6 | 7, 10 | XP qui monte | ⏳ |
| 23 | Privilèges par utilisateur | étiquettes modifiables dans l'admin | §4, §8 | 4 | — | ⏳ |

## WAKE_UP et PDF
| # | Demande | Décision | Où | Étape | Vérification | État |
|---|---|---|---|---|---|---|
| 24 | PDF visibles seulement après connexion | stockage privé, jamais dans le dépôt | §5, §10 | 8 | lien temporaire admin seulement | ⏳ |
| 25 | Ne pas montrer le PDF : des extraits logiques, en suspense, clics, superpositions « quantiques » | 4 couches, révélations clic/survol/temps/superposition | §5 | 7 | 3 extraits de démo | ⏳ |
| 26 | Une intelligence précise, autonome, non connectée, qui structure les PDF | script local tools/ingest + option Ollama ; validation humaine | §12 | 9 | 5 PDF découpés | ⏳ |
| 27 | Ajouter des PDF depuis l'admin | import pdf.js dans le navigateur | §8 | 8 | PDF Phaneg importé | ⏳ |
| 28 | PDF de code = énigme, PDF d'éveil = information ; type proposé puis confirmé | type suggéré, un clic pour confirmer | §5.1 | 8, 10 | — | ⏳ |
| 29 | Les 5 PDF envoyés | triés, sources en base, passages dangereux exclus | §5.4, seed | 0 | table `sources` = 5 | ✅ |
| 30 | Livres de théories (van Helsing) | Décodage obligatoire (accepté « à moitié ») | §5.2, SQL | 7 | publication refusée sans couche 2 | ✅ base / ⏳ écran |

## La Machine : OSINT, web, deep, liens
| # | Demande | Décision | Où | Étape | Vérification | État |
|---|---|---|---|---|---|---|
| 31 | OSINT « sur n'importe quoi » | outils dans le navigateur ou liens externes ; recherche sur des personnes = sa propre trace | §7, POLICY §4 | 5, 11 | — | ⏳ |
| 32 | Web : Google dorking (cyber_mind_space) | Dork Builder | §7 | 5 | `node --test` + 3 recettes | ⏳ |
| 33 | Mail, téléphone, pseudo (termuxcommands, anastasis_king img 5, GhostTrack) | module Exposition (mot de passe k-anonymat, téléphone, IP, miroir, liens HIBP / WhatsMyName / Sherlock) | §7 | 11b | — | ⏳ |
| 34 | Vérification d'images (anastasis_king img 6) | module Images (EXIF, ELA, recherche inversée, SunCalc) | §7 | 11a | — | ⏳ |
| 35 | Tous les outils des posts, liens exploitables à fond | Arsenal : liens officiels vérifiés, verdict, cadre légal | REFERENCES B, §7 | 11c | 34/35 dépôts vérifiés | 🔄 |
| 36 | Outils Android (pro_linux20) | Labo mobile guidé + OWASP MAS | §7 | 11d | — | ⏳ |
| 37 | Menaces (RAT — cyber_mafia01) | fiches défensives | §7 | 11d | — | ⏳ |
| 38 | Le deep / dark web (PDF Darknet Master) | fiche Tor, I2P, Freenet, VPN, Tor Browser en sécurité, deep web ≠ dark web, énigme v2/v3 ; jamais d'annuaire | §7 | 11d | — | ⏳ |
| 39 | Shodan, « Palantir » (cyberv1k1ng) | son propre réseau ; caméras des autres = ligne rouge ; tableaux de bord non vérifiés | §7, REFERENCES | 11d | — | ⏳ |
| 40 | Matériel (alphinux7) | fiche | §7 | 11d | — | ⏳ |
| 41 | Pack « Claude OSINT » (the_cyber_bite) | checklist d'audit avant installation | §7 | 11d | — | ⏳ |
| 42 | Pièges dans les commentaires | page Pièges, sans liens | REFERENCES C | 11c | — | ⏳ |
| 43 | Boîte à outils | encodage, empreintes, JWT, regex, mots de passe, CyberChef | §7 | 11e | — | ⏳ |
| 44 | Inspiration cyberpunk (drewherzog_) | direction visuelle | REFERENCES A5 | 1, 3, 12 | — | 🔄 |
| 45 | Flexibilité | modules pilotés par des fichiers JSON (`data/`) et par l'admin ; privilèges | §7, §8 | 5, 8, 11 | — | ⏳ |

## Ambiance
| # | Demande | Décision | Où | Étape | Vérification | État |
|---|---|---|---|---|---|---|
| 46 | Sons, mouvements, audio spatial cybernétique, fluide, subtil ; énigmes | Web Audio + HRTF, son coupé par défaut, énigmes sonores avec version visuelle | §16 | 3b + chaque module | test au casque | 🔄 (moteur fait à l'étape 3 ; les sons des autres mondes viendront avec eux) |

## Tous les écrans
| # | Demande | Décision | Où | Étape | Vérification | État |
|---|---|---|---|---|---|---|
| 49 | Format téléphone et tous les modes | responsive dès 320 px, toucher = survol, portrait/paysage, admin en onglets sur mobile | ARCHITECTURE §17 | toutes | 360 / 768 / 1280 px | ✅ (pages existantes, 21/12 ; à refaire à chaque étape) |
| 50 | Fond de l'inscription : grilles galactiques qui tournent et flottent, grilles temporelles qui avancent, flux galactiques | canvas 2D, projection 3D maison, léger sur mobile, fixe si reduced-motion | ARCHITECTURE §16-17 | 2b | fluidité à 360 / 1280 px | ✅ (vérifié le 22/12 dans Chromium de test) |
| 51 | Afficher le mot de passe (l'œil) | bouton accessible dans chaque champ mot de passe | — | 2b | au toucher et au clavier | ✅ (vérifié le 22/12 dans Chromium de test) |
| 52 | Formulaire d'inscription plus transparent, avec bordures ; cases à cocher plus petites et plus jolies | panneau en verre (fond translucide, flou, bordure néon fine) ; cases sur mesure, zone tactile conservée | ARCHITECTURE §17 | 2b | rendu validé par Eykem | 🔄 (fait le 22/12 ; reste la validation du rendu par Eykem) |
| 53 | Boutons plus esthétiques : arrondis, transparents, un peu plus petits | style « verre + néon » pour tous les boutons du site (base.css) | ARCHITECTURE §17 | 2b | rendu validé par Eykem | 🔄 (fait le 22/12 ; retouche le même jour : lignes des panneaux en verre et de la barre d'XP plus vertes et 25 % plus visibles partout, portail et pilules sans défiler en 740×360 ; reste la validation du rendu par Eykem) |
| 54 | Pas de fond vide après l'inscription | même fond galactique sur la page d'accueil du compte en attendant les pilules | — | 2b | — | ✅ (vérifié le 22/12 dans Chromium de test) |
| 55 | Journal gardé 12 mois, comme promis dans les règles | purge automatique à chaque connexion (migration 0003) | supabase/migrations/0003_retention.sql | 1 | testé en local + lancé dans Supabase | ✅ |
| 56 | Mot de passe d'au moins 12 caractères, aussi côté serveur | réglage Supabase : Authentication → Sign In / Providers → Email → longueur minimale 12 | — | 2 | inscription refusée sous 12 caractères même hors du site | ✅ (Eykem, 21/12) |
| 57 | Mot de passe oublié | tester une fois avec son propre email (sans SMTP, envoi limité) | PROMPTS étape 2 | 2 | lien reçu et nouveau mot de passe accepté | ✅ (Eykem, 21/12) |
| 58 | Grille jamais figée, infinie, générée au hasard, subtile et profonde, dans l'esprit WAKE_UP | monde procédural : une graine par visite, objets régénérés sans fin, caméra qui avance toujours | ARCHITECTURE §16 | 2b | tests galaxy-core + rendu validé par Eykem | ⏳ |
| 59 | Mots et phrases des PDF qui flottent en 3D : petits, discrets, surtout de WAKE_UP | échos de 11 à 20 px, 6 au plus, qui se décodent façon Matrix ; phrases de la partie WAKE_UP seulement, titres côté personnage (voir 28) | ARCHITECTURE §16, 0004 | 2b | rendu validé par Eykem | ⏳ |
| 60 | Échos intégrés au programme et renouvelés sans fin | table echos + fonction echos_flottants, relues toutes les 3 min ; l'admin (étape 4) et l'ingestion (étape 9) les nourrissent | supabase/migrations/0004_echos.sql | 2b, 4, 9 | 38 tests SQL (20_echos.sql) | 🔄 base lancée dans Supabase le 21/12 ; écran admin à l'étape 4 |
| 61 | Les utilisateurs sont des pirates : des missions, des jetons à trouver ; plus de jetons, plus de niveau | jetons de jeu (sans valeur, pas une cryptomonnaie) cachés dans l'interface et les galaxies ; vérifiés côté serveur, jamais en clair dans le dépôt public ; chaque jeton donne de l'XP | ARCHITECTURE §4, §6 | 7, 10 | un jeton ne compte qu'une fois et ne peut pas être forgé depuis le navigateur | ⏳ |
| 62 | Énigmes et quiz pas standard : ancrés dans l'univers pirate et le système, avec du suspense dans l'interface | épreuves mises en scène comme des événements du système (transmission interceptée, faux terminal, alerte, fichier caché) ; toujours jouables au clavier et sans animation | ARCHITECTURE §6, §16 | 10, 3b | rendu validé par Eykem | ⏳ |
| 63 | Le bouton « Entrer » de l'accueil devient un portail illuminé qui s'ouvre sur une galaxie, puis mène à la connexion par un vrai voyage | cadre de portail original ; voyage de 7 s (au lieu de 1,5 s) à la vitesse de la lumière : nébuleuse, galaxie, trou noir, vaisseaux, puis ralentissement et arrivée ; il ne peut pas être passé, ni clic, ni Échap, ni bouton (décision d'Eykem) ; mouvement réduit : fondu doux de 7 s vers une image fixe ; onde céleste qui monte si le son est activé ; même moteur que le fond | ARCHITECTURE §3, §16 | 3 | rendu validé par Eykem | 🔄 (fait le 22/12 : durée et refus de passer testés ; reste la validation par Eykem, image et son) |
| 64 | Se connecter aussi avec Discord (Google en secours, voir 85) | fournisseur Discord de Supabase, gratuit ; appli Discord créée par Eykem, Client Secret saisi seulement dans Supabase ; au premier passage : pseudo, règles et 18 ans avant d'entrer | CLAUDE.md « Décisions », ARCHITECTURE §3 | 3c | compte Discord de test bloqué tant que les règles ne sont pas acceptées | 🔄 (22/12 : connexion réussie par Eykem, compte relié par le même email ; retour sur l'accueil avec un jeton corrigé : PKCE, retour traité depuis n'importe quelle page, adresse effacée, testé avec un Discord simulé ; reste un nouvel essai d'Eykem et l'ajout de `https://barrokigm7.github.io/**` aux Redirect URLs) |
| 65 | Le choix des pilules a une vraie dimension, dans le néant, avec des sons qui sont des ondes célestes | scène en profondeur (fond en mode néant, pilules 3D éclairées, parallaxe) ; nappe d'ondes célestes synthétisées (sifflements et chœurs inspirés des vraies ondes radio), spatialisée en HRTF ; son coupé par défaut | ARCHITECTURE §3, §16 | 3 | rendu et écoute au casque validés par Eykem | ⏳ (retouche du 22/12 : pilules en cristal, facettes, translucidité, reflets internes, éclats, lueur intérieure qui pulse, liseré et halo coloré ; 60 images/s à 1280 px ; fixes en mouvement réduit) |
| 66 | Accueil : garder « Prêt à entrer », remplacer les deux autres phrases par des alternatives subtiles, dans le contexte | « Le code est ouvert. Les intentions aussi. » et « Ce que tu vois n'est qu'une couche. » ; description explicite gardée pour les moteurs de recherche | index.html | 3 | rendu validé par Eykem | ⏳ |
| 67 | Accueil : texte d'entrée écrit par Eykem (démarrage du système, WAKE_UP, RED_PILL = CURIOSITY), puis « Prêt à entrer » et le portail | séquence façon terminal, rapide et passable, texte complet pour les lecteurs d'écran ; description explicite gardée pour les moteurs de recherche | index.html | 3 | rendu validé par Eykem | ⏳ |
| 68 | Après le choix : le chemin en six étapes écrit par Eykem (WAKE UP → TRANSCEND) | panneau « Ton chemin » du hub, une étape par niveau (0 à 5), l'étape actuelle mise en valeur ; écrit façon terminal la première fois | hub.html | 3 | rendu validé par Eykem | ⏳ |
| 69 | Les pilules reviennent dans le suspense des missions de pirate | deux pistes à trancher à l'étape 10 : les jetons ont la forme de petites pilules de cristal ; aux moments clés d'une mission, un choix rouge (curiosité, plus risqué, plus d'XP) ou bleu (confort, plus sûr) | ARCHITECTURE §6 | 7, 10 | rendu validé par Eykem | ⏳ |
| 70 | Chaque membre choisit son profil de pirate dans une liste | liste en base (nom, avatar dessiné pour WAPPπY, niveau requis) ; quelques profils de départ, d'autres se débloquent avec le niveau ; choix vérifié côté serveur, modifiable à tout moment, affiché dans le hub | ARCHITECTURE §4 | 3d (après Discord), déblocages à l'étape 10 | un profil verrouillé ne peut pas être choisi, même depuis la console | 🔄 (22/12 : 0006_profils.sql et interface faites, 62 vérifications SQL en local ; reste 0006 à lancer par Eykem et un essai réel) |
| 71 | Voir la liste des autres membres | plus tard et seulement sur volontariat (« équipage ») : pseudo, profil et niveau, jamais l'email ; caché par défaut ; lié à la décision ouverte du classement | ARCHITECTURE §15 | après la mise en ligne | un membre qui n'a pas choisi d'apparaître n'est visible que par l'admin | ❓ |
| 72 | Espace pirate inspiré des captures d'Eykem : profil public, fil d'activité en cartes, hausse en vert et baisse en rouge, barre du bas | voir docs/ESPACE-PIRATE.md ; apparaître dans le fil et la liste des membres reste un choix de chacun (voir 71) ; pas de packs à ouvrir | ARCHITECTURE §3 | phase 2 | rendu validé par Eykem | ⏳ |
| 73 | Salons de discussion, groupes, hashtags, envoi d'images et de fichiers | un serveur Discord relié au site (le plus léger : rien à héberger, modération incluse) ; plus tard, rôles Discord selon le niveau | ARCHITECTURE §3 | phase 2 | lien depuis le hub | ⏳ |
| 74 | Niveaux 6 et 7 ; créer des NFT au niveau 7 | deux niveaux ajoutés ; « Ton chemin » passe à 8 étapes (Eykem écrit les deux nouvelles lignes) | SQL levels, hub.html | 10 | création refusée sous le niveau 7, même depuis la console | ⏳ |
| 75 | Connexion avec un portefeuille Web3 (Ethereum) | « Sign in with Web3 » de Supabase (EIP-4361) ; comptes sans email : limites de débit et CAPTCHA ; règles, pseudo et 18 ans au premier passage | ARCHITECTURE §3 | phase 2 | essai avec un portefeuille de test | ⏳ |
| 76 | NFT publiés par les membres, en argent réel, dont la valeur monte ou descend | vrais NFT sur un réseau compatible Ethereum à faibles frais (Base ou Polygon), d'abord sur le réseau de test Sepolia ; ventes de portefeuille à portefeuille, le site ne détient jamais l'argent ; avant publication : contrôle de qualité, empreinte SHA-256, empreinte visuelle anti-copie, validation par l'admin, gardés dans Supabase avec un registre chaîné vérifiable ; prix selon l'offre et la demande ; règles de prix à définir | ARCHITECTURE §6 | phase 2 | tout sur le réseau de test d'abord | ❓ avis d'un juriste obligatoire avant le réseau principal |
| 77 | Tout doit guider l'utilisateur pendant qu'il s'en sert | règle permanente (CLAUDE.md, Conventions) : Guide, visites de première entrée, « Ton prochain pas », bouton « ? », explications avant les étapes sensibles | CLAUDE.md | 3d puis chaque étape | chaque bilan dit comment l'écran guide | 🔄 (22/12 : Guide réutilisable, visite, « Ton prochain pas » et « ? » posés sur le hub et Ma page ; à poser sur les autres écrans existants : accueil, connexion, pilules) |
| 78 | Les écrans de l'espace pirate correspondent aux captures d'Eykem, de A à Z | fiches dans docs/ESPACE-PIRATE.md, captures dans private/inspiration (jamais publiées) | docs/ESPACE-PIRATE.md | phase 2 | chaque écran comparé côte à côte avec sa capture | ⏳ |
| 79 | Badges « Vérifié » et « Certifié », personnage et pseudo partout ; avatar personnalisé plus tard | Vérifié = compte confirmé ; Certifié = accordé par l'admin ; avatar envoyé recompressé et validé | docs/ESPACE-PIRATE.md | 3d puis phase 2 | un badge ne peut pas être forgé depuis le navigateur | 🔄 (22/12 : « Vérifié » fait, calculé par la base, obtenu avec Discord ; photo personnelle faite sans validation préalable, voir 88 et 89 ; « Certifié » en phase 2) |
| 80 | Recherche partout, qui identifie vite ce qu'on tape | voir docs/ESPACE-PIRATE.md, section Recherche | docs/ESPACE-PIRATE.md | phase 2 | un membre non volontaire ou un contenu caché n'apparaît jamais | ⏳ |
| 81 | Chaque butin affiche l'identifiant de celui qui l'a publié | créateur (avatar, pseudo, badge), identifiant court tiré de l'empreinte, détenteur, lien « Vérifier » vers le registre | docs/ESPACE-PIRATE.md | phase 2 | l'identité affichée correspond au registre | ⏳ |
| 82 | Des pages pour présenter les niveaux | page des niveaux : titres, XP, déblocages, « Ton chemin », progression | docs/ESPACE-PIRATE.md | 10 | rendu validé par Eykem | ⏳ |
| 83 | Ma page : modifier son image, son pseudo, sa bio, et créer des butins et des collections | réglages du membre, espaces de créateur, création au niveau 7 vérifiée côté serveur, suppression du compte | docs/ESPACE-PIRATE.md | 3d puis phase 2 | un membre sous le niveau 7 ne peut pas créer, même depuis la console | 🔄 (22/12 : première version faite, voir 88 ; butins, collections, lien Discord et suppression du compte en phase 2 — supprimer un compte devra aussi supprimer son image du bucket « avatars ») |
| 84 | Sondage obligatoire : quelles plateformes intéressent les membres (Discord, Instagram, Snapchat, TikTok, X, Telegram, WhatsApp, YouTube, ou aucune) | au moins une case à l'inscription et sur « Finaliser ton entrée » ; « aucune » exclut les autres ; les comptes déjà créés répondent une fois à leur prochaine entrée ; l'admin voit les neuf totaux | 0005_sondage.sql | 3c | réponse vide refusée par la base, totaux exacts, réponses individuelles invisibles aux autres membres | 🔄 (code et SQL testés en local ; 0005 lancée dans Supabase par Eykem le 22/12, accès refusé aux visiteurs vérifié ; reste un essai réel par Eykem ; écran des totaux à l'étape 4) |
| 85 | Les plateformes cochées au sondage deviennent des boutons de connexion | trois connexions en plus de l'email : Discord (fait), X (fournisseur Twitter de Supabase) et Google ; Google sert pour YouTube et en secours pour Instagram, WhatsApp, Snapchat, TikTok et Telegram, qui ne sont pas proposés par Supabase ; pas de Facebook ; chaque fournisseur demande une appli créée par Eykem, secrets seulement dans Supabase ; les totaux du sondage décident des boutons affichés à tous, la réponse de chacun sert ensuite à relier un compte depuis « Ma page » (voir 83) | ARCHITECTURE §3 | après la mise en ligne | un bouton n'apparaît que si son fournisseur est activé | ⏳ (à vérifier avant de coder : les réglages du projet Supabase listent un fournisseur `snapchat`, absent de sa documentation le 22/12) |
| 86 | Cache de GitHub Pages : ne jamais mélanger deux versions des modules après une mise à jour | GitHub Pages gère son propre cache, `tools/serve.py` n'y change rien ; un module récent chargé avec un ancien empêche la page de démarrer (pannes en local le 22/12 : bouton Discord, puis menu et pilule du hub) ; par exemple des imports versionnés, sans étape de build | README, ARCHITECTURE | avant la mise en ligne | après une mise à jour, une page déjà visitée charge tous ses modules dans la même version | ⏳ |
| 87 | La pilule du compte, en cristal, dans la carte de profil du hub | capsule 3D de 64 px, même dessin que wake.html (pills.js), rotation lente ; rouge ou bleue, rien sans pilule ; le texte reste pour les lecteurs d'écran ; fixe en mouvement réduit, en pause quand l'onglet est caché | hub.html | 3 | rendu validé par Eykem | 🔄 (fait le 22/12 ; reste la validation du rendu par Eykem) |
| 88 | Avatar à gauche du pseudo dans la carte du hub, menu au clic, et « Éditer mon profil » comme sur les réseaux habituels | ordre avatar, pseudo, badge, pilule de cristal ; menu en verre : Éditer mon profil, Ma page, Se déconnecter ; Ma page : personnage ou photo (PNG, JPEG, WebP de 2 Mo au plus, carré, réencodée en WebP 256 px dans le navigateur), pseudo, bio, À propos, visibilité coupée par défaut, sondage modifiable, aperçu | 0006_profils.sql, hub.html, ma-page.html | 3d | menu au clavier (Entrée, Échap), cibles de 44 px au toucher, aucune métadonnée dans l'image envoyée, personne n'écrit dans le dossier d'un autre | 🔄 (fait le 22/12, testé avec un Supabase simulé ; reste 0006 à lancer et un essai réel par Eykem) |
| 89 | Signaler une image de profil | bouton « Signaler » là où l'image est visible des autres, file des signalements dans l'admin, retrait de l'image par l'admin ; à faire avant d'ouvrir la liste Pirates | POLICY §4 | 4 | une image signalée peut être retirée par l'admin, et par personne d'autre | ⏳ (d'ici là, Eykem peut retirer une image depuis Supabase, Storage, « avatars ») |
| 90 | Les « mondes » deviennent des « Galaxies » ; le titre et le nom de chaque galaxie sont écrits en matière de galaxie | mot changé dans tous les textes visibles et la doc, ni fichiers, ni identifiants, ni base ; précision d'Eykem : c'est le texte qui est galactique, pas le fond : l'intérieur des lettres est rempli d'une nébuleuse bleue, violette et rose (bras de spirale, étoiles qui scintillent) générée par le code, qui dérive lentement et tourne un peu au survol ou au toucher ; liseré clair et halo sombre ; vrai texte pour les lecteurs d'écran, texture fixe en mouvement réduit, pause onglet caché | hub.html, assets/js/galaxy-text.js | 3d | contraste du pire pixel mesuré à 5:1, net de 320 à 1280 px | 🔄 (fait le 22/12 ; reste la validation du rendu par Eykem) |
| 91 | Règles réacceptées par tous, photos JPEG, un changement de pseudo tous les 30 jours, mêmes règles de pseudo partout | version 2026-12-22 connue de la base : un membre qui ne l'a pas acceptée n'est plus actif ; JPEG de 256 px si le navigateur ne crée pas de WebP ; ancien pseudo réservé 30 jours ; format, unicité et noms réservés (admin, wappity…) vérifiés par un déclencheur, d'où que vienne le changement ; personnage vide = personnage gardé | 0007_regles_pseudos.sql, ma-page.html | 3d | 41 tests SQL, JPEG sans métadonnées vérifié dans le navigateur | 🔄 (fait le 22/12, testé en local ; 0007 lancée par Eykem le 22/12 ; reste un essai réel. Ne jamais relancer une migration plus ancienne ensuite. Changer la version des règles demande désormais une petite migration : `_policy_version()`) |
| 92 | Badge « Vérifié » par email confirmé | quand « Confirm email » sera réactivé dans Supabase, avant la mise en ligne, un email confirmé devra compter aussi, en plus de Discord : modifier `_is_verified()` pour lire `auth.users.email_confirmed_at`, et seulement pour les confirmations faites après la réactivation (tant que l'option est coupée, Supabase marque tous les emails comme confirmés) ; adapter le texte du badge dans Ma page | nouvelle migration, ma-page.js | avant la mise en ligne | un compte créé sans confirmation n'obtient pas le badge | ⏳ |
| 93 | Univers galactique vivant : grilles bien visibles et sensation de voyager dans la grille, petits vaisseaux très rapides et fréquents, galaxies, trous noirs, étoiles, nébuleuses, textes flottants bien plus nombreux, extraits automatiquement des PDF ; design magnifique et transparent | caméra qui traverse des plans de grille en parallaxe, sauts à la vitesse de la lumière ; vaisseaux toutes les 3 à 8 s ; autres apparitions au hasard toutes les 15 à 40 s, silhouettes originales, nébuleuses peintes une fois, allégé sur téléphone, fixe en mouvement réduit ; fond galactique sur toutes les pages de compte | galaxy-core.js, galaxy.js, echos.js, tools/extraire_echos.py, CLAUDE.md | 2b (suite) | rendu validé par Eykem, 60 images/s gardées | 🔄 (22/12 : univers fait et testé, 59,7 images/s à 1280 px et 57 en téléphone simulé, contraste du pire pixel d'au moins 4,5:1 ; 14 PDF déposés, échos soumis à validation, voir 94 ; reste la validation du rendu et 0008 à lancer) |
| 94 | Droits d'auteur des échos : aucune phrase copiée d'un livre protégé, et rien ne flotte sans la validation d'Eykem | un mode par livre : citations (texte libre), idées réécrites avec « inspiré de … » (aucune suite de 5 mots du livre, vérifié), titres, ou rien (théories, fiches) ; propositions dans private/echos-a-valider.md, cases à cocher ; phrases bannies dans private/echos-exclus.txt ; fiche d'un livre protégé : titre, auteur et présentation d'Eykem | tools/extraire_echos.py, 0009_mentions_pseudos.sql, echos.js, galaxy.js | 2b (suite) | tests/extraire-echos.test.mjs, 11 tests SQL (70), SQL généré rejoué deux fois en local | 🔄 (fait le 22/12 : 103 propositions, dont La science de l'illusion en idées réécrites et bonus.pdf en titres (décisions d'Eykem) ; reste 0008 puis 0009 à lancer, les cases à cocher, et les présentations) |
| 95 | Le prénom Modou n'est plus bloqué | « modo » et « moderat… » réservés en mot entier seulement, avec ou sans chiffres | 0009_mentions_pseudos.sql | 3d | 70_mentions_pseudos.sql : Modou, moderne, moderato libres ; modo1, m0d0, modérateur réservés | 🔄 (fait le 22/12 ; reste 0009 à lancer par Eykem) |
| 96 | Plus tard : automatiser l'ajout de nouveaux PDF avec n8n | n8n installé chez Eykem (libre à utiliser pour soi) : un PDF déposé lance l'outil et prévient Eykem ; la déclaration des droits et les cases à cocher restent humaines, aucune clé secrète dans le dépôt | tools/extraire_echos.py | plus tard | un PDF déposé donne des propositions, jamais une publication | ⏳ |

## Méthode
| # | Demande | Décision | Où | Étape | Vérification | État |
|---|---|---|---|---|---|---|
| 47 | Avancer étape par étape dans Claude Code, prompts à copier | docs/PROMPTS.md | PROMPTS | toutes | résumé « modifié / exécuté / testé / reste » | 🔄 |
| 48 | Rien ne doit être oublié | ce fichier, mis à jour à chaque étape | TRACABILITE | toutes | — | ✅ |

## Pièges anticipés
| Piège | Parade | Étape |
|---|---|---|
| Inscription qui attend un email qui n'arrive jamais | désactiver « Confirm email » + régler les URL dans Supabase | avant 2 |
| Emails de réinitialisation bloqués | sans SMTP, envoi au compte-gouttes, parfois réservé aux membres de l'équipe : tester avec son propre email ; brancher un SMTP avant l'ouverture | 4, 12 |
| `.well-known/security.txt` absent en ligne | fichier `.nojekyll` à la racine | 6 |
| `git push` qui demande un mot de passe | `sudo apt install gh` puis `gh auth login` (par Eykem) | 6 |
| Projet Supabase en pause | l'offre gratuite se met en pause après une semaine d'inactivité : le relancer d'un clic | — |
| Fichiers audio d'énigme analysables | énigmes sonores à faible XP, noms et métadonnées neutres | 3b, 10 |
| Fond animé trop lourd sur téléphone | qualité adaptative, pause quand l'onglet est caché, bouton pause, mouvement réduit | 2b |
| Migration 0004 pas encore lancée dans Supabase | le fond prend sa liste de secours (nos mots, comme dans 0004) et réessaie toutes les 3 minutes, sans erreur à l'écran ; lancer 0004 dans le SQL Editor | 2b |
