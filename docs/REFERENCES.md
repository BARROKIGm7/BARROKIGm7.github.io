# Références de WAPPπY

Tout ce qu'Eykem a apporté, avec ce qu'on en garde. Les liens marqués **✔** ont été vérifiés le
21 décembre 2026 (le dépôt GitHub répond). Les autres sont **à vérifier** avant d'entrer dans
`data/arsenal.json`.

---

## A. Les liens envoyés

| # | Lien | Ce que c'est | Ce qu'on en garde | Module |
|---|---|---|---|---|
| 1 | https://cod3xdecode.github.io/ (dépôt cod3xdecode/cod3xdecode.github.io) | site d'un collègue : accueil terminal, deux mondes, outils locaux, CTF, PWA, CSP | la **structure** et l'ambiance — aucun fichier copié (pas de licence) | tout le site |
| 2 | https://www.instagram.com/p/DgLLIDBxBlW/ (the_cyber_bite) | promo d'un pack de skills « Claude OSINT » (lien GitHub non trouvé) | une checklist d'audit avant d'installer un pack de skills | IA & OSINT |
| 3 | https://www.instagram.com/p/De_oQQ_Gpji/ (pro_linux20) | 12 outils de test d'applis Android | le parcours du labo mobile ; corriger le lien MobSF faux et le lien Drozer ancien | Labo mobile |
| 4 | https://www.instagram.com/p/DhIT_c8n_YK/ (cyber_mafia01) | explication d'un RAT | une fiche défensive | Menaces |
| 5 | https://www.instagram.com/reel/DhKCdQAxNZC/ (drewherzog_) | accessoire cyberpunk fait maison (colonne lumineuse) | inspiration visuelle Wapiti Studio | design |
| 6 | https://www.instagram.com/p/DgX7vzQsS8Z/ (termuxcommands.com_) | outils OSINT Termux | tri : sérieux / jouets ; version « ta propre trace » | Exposition, Arsenal |
| 7 | https://www.instagram.com/p/DgXZkhAxRXU/ (alphinux7) | outils logiciels et matériels de cybersécurité | l'Arsenal et la fiche Matériel | Arsenal, Matériel |
| 8 | https://www.instagram.com/p/DhIbPxqJRk7/ (anastasis_king, images 5 et 6) | outils téléphone ; outils de vérification d'images | le module Images (le meilleur contenu) ; démontage des outils « téléphone » | Images, Exposition |
| 9 | https://www.instagram.com/p/DXujm7CjtNW/ (anastasis_king, image 3) | « What is GhostTrack? » avec une fausse capture | la leçon : une IP privée (192.168…) ne se géolocalise pas | Exposition |
| 10 | https://www.instagram.com/p/DbHWCjwkYOR/ (cyberv1k1ng, image 8) | « alternatives à Palantir », grille de caméras Shodan | Shodan pour **son** réseau ; les caméras des autres = ligne rouge | Exposition réseau |
| 11 | https://www.instagram.com/p/Dg2d4j1yHhx/ (cyber_mind_space) | Google dorking | le Dork Builder | Dork Builder |
| 12 | 5 PDF (voir `supabase/migrations/0002_seed.sql`) | assembleur, Jung, Phaneg, van Helsing, Darknet Master | WAKE_UP, Labyrinthe, fiche Darknet | WAKE_UP, Labyrinthe |

---

## B. Les outils, triés

Légende verdict : **sérieux** (outil reconnu), **jouet** (petit script, utile pour apprendre),
**info** (cité pour comprendre, pas intégré), **à éviter**.

### Pseudo et identité (pour vérifier TES comptes)
| Outil | Lien | Où | Verdict |
|---|---|---|---|
| Sherlock | ✔ https://github.com/sherlock-project/sherlock | Kali | sérieux |
| Blackbird | ✔ https://github.com/p1ngul1n0/blackbird | Kali | sérieux |
| WhatsMyName | ✔ https://github.com/WebBreacher/WhatsMyName | navigateur / données | sérieux |
| Infooze | ✔ https://github.com/devxprite/infoooze | Node | à auditer avant usage |
| UserRecon | dépôt introuvable | — | à éviter (abandonné) |

### Téléphone
| Outil | Lien | Verdict |
|---|---|---|
| PhoneInfoga | ✔ https://github.com/sundowndev/phoneinfoga | sérieux — infos publiques, **pas de localisation** |
| libphonenumber-js (pour WAPPπY) | ✔ https://github.com/catamphetamine/libphonenumber-js | sérieux — pays, type, formats |
| PhoneIntel | non identifié de façon fiable | à éviter |
| Truecaller, Sync.ME, CallApp | applis | info — bases construites en partie avec les carnets d'adresses de leurs utilisateurs |
| Whitepages, Spy Dialer, NumLookup | services | info — surtout pour les États-Unis |
| Twilio Lookup, Numverify, IPQualityScore | API | info — payantes, donc pas intégrées |

### IP et réseau
| Outil | Lien | Verdict |
|---|---|---|
| GhostTrack | ✔ https://github.com/HunxByts/GhostTrack | jouet — code lu : 315 lignes, une requête ipwho.is **en HTTP non chiffré**, numéro analysé hors ligne, pseudo « trouvé » si la page répond (faux positifs) ; dernière mise à jour janvier 2024 |
| IP-Tracer | ✔ https://github.com/rajkumardusad/IP-Tracer | jouet — interroge une API de géolocalisation |
| Nmap | ✔ https://github.com/nmap/nmap (site nmap.org) | sérieux — sur ton réseau |
| Wireshark | ✔ https://github.com/wireshark/wireshark (site wireshark.org) | sérieux |
| Shodan | https://www.shodan.io — à vérifier | sérieux — pour ta propre IP |

### Web
| Outil | Lien | Verdict |
|---|---|---|
| Burp Suite Community | https://portswigger.net/burp — à vérifier | sérieux (le scanner est dans la version payante) |
| mitmproxy | ✔ https://github.com/mitmproxy/mitmproxy | sérieux |
| SQLMap | ✔ https://github.com/sqlmapproject/sqlmap | sérieux — avec autorisation uniquement |
| Nuclei | ✔ https://github.com/projectdiscovery/nuclei | sérieux — avec autorisation uniquement |
| Gobuster | ✔ https://github.com/OJ/gobuster | sérieux — avec autorisation uniquement |
| Metasploit | ✔ https://github.com/rapid7/metasploit-framework | sérieux — labo et autorisation uniquement |
| CyberChef | ✔ https://github.com/gchq/CyberChef | sérieux — tout en local |

### Images et vérification
| Outil | Lien | Verdict |
|---|---|---|
| InVID-WeVerify | ✔ https://github.com/AFP-Medialab/verification-plugin | sérieux |
| exifr (pour WAPPπY) | ✔ https://github.com/MikeKovarik/exifr | sérieux |
| suncalc (pour WAPPπY) | ✔ https://github.com/mourner/suncalc | sérieux |
| Google Lens, TinEye, Yandex Images, Bing Visual Search | services — formats d'URL à vérifier | sérieux |
| Forensically, FotoForensics, RevEye, Google Earth | à vérifier | sérieux — indices, pas preuves |

### Sécurité des applis mobiles (post pro_linux20)
| Outil | Lien | Note |
|---|---|---|
| ADB, Android Studio | developer.android.com — à vérifier | outils officiels de Google |
| MobSF | ✔ https://github.com/MobSF/Mobile-Security-Framework-MobSF | le lien du post (github.com/MobSF/MobSF) n'existe pas |
| JADX | ✔ https://github.com/skylot/jadx | |
| Apktool | ✔ https://github.com/iBotPeaches/Apktool | |
| Androguard | ✔ https://github.com/androguard/androguard | |
| Frida | ✔ https://github.com/frida/frida | |
| Objection | ✔ https://github.com/sensepost/objection | |
| Drozer | ✔ https://github.com/WithSecureLabs/drozer | l'ancien lien mwrlabs redirige ; dernière version taguée 3.1.0 |
| OWASP MASTG / MASVS | ✔ https://github.com/OWASP/owasp-mastg · ✔ https://github.com/OWASP/owasp-masvs | la méthode |
| OWASP MAS Crackmes | ✔ https://github.com/OWASP/mas-crackmes | cibles d'entraînement |
| DIVA Android | ✔ https://github.com/payatu/diva-android | cible d'entraînement |

### Fuites de données (pour TES comptes)
| Service | Lien | Note |
|---|---|---|
| Have I Been Pwned | https://haveibeenpwned.com — à vérifier | recherche gratuite pour soi ; l'API de recherche par email est payante |
| Pwned Passwords | https://api.pwnedpasswords.com — à vérifier | gratuit, k-anonymat — intégré dans Exposition |
| Mozilla Monitor | https://monitor.mozilla.org — à vérifier | gratuit |

### Darknet et anonymat (fiche, jamais d'annuaire)
| Projet | Lien | Note |
|---|---|---|
| Tor Project | https://www.torproject.org — à vérifier | doc officielle pour réécrire la fiche |
| I2P | à vérifier | |
| Freenet / Hyphanet | à vérifier (changement de nom à confirmer) | |

### Matériel (fiche seulement)
Raspberry Pi, ESP32, Flipper Zero, USB Rubber Ducky, HackRF One, Wi-Fi Pineapple — pas nécessaires
pour débuter ; émettre en radio est réglementé.

### Tableaux de bord « Palantir » (post cyberv1k1ng)
World Monitor, Osiris AI, Open Grid Works : **non vérifiés**, pas intégrés pour l'instant.

### Bibliothèques et outils du projet
| | Lien |
|---|---|
| supabase-js | ✔ https://github.com/supabase/supabase-js |
| pdf.js | ✔ https://github.com/mozilla/pdf.js |
| JetBrains Mono | ✔ https://github.com/JetBrains/JetBrainsMono |
| Ollama (option du découpage local) | ✔ https://github.com/ollama/ollama |

---

## C. Les pièges repérés (jamais de lien vers eux)

- Un **bot Telegram « de détection de fuites »** proposé en commentaire : il exploite des bases de
  données volées ; arnaque probable et usage illégal.
- Un **dépôt d'« exploits IA »** collé par le même compte sous plusieurs posts : spam, code inconnu,
  ne rien exécuter.
- Un **site de recherche par visage** de personnes : atteinte à la vie privée.
- Des liens d'**outils inconnus** (« Strix », « CrestWrite ») : non vérifiés.
- Les **« commente HACK et je t'envoie le cours »** : entonnoirs de vente.
- Les **fausses captures de terminal** (GhostTrack) : une adresse 192.168… « localisée » à New York est
  impossible.
- L'**annuaire du chapitre 4** de Darknet Master : marchés de drogue, d'armes et de faux papiers,
  « tueurs à gages » — exclu.

---

## D. Le décodage déjà documenté (pour les extraits van Helsing)

- **Waterloo et les Rothschild** : légende née d'un pamphlet antisémite publié à Paris en 1846 ;
  les archives Rothschild n'en trouvent aucune trace.
  https://www.rothschildarchive.org/materials/nathan_and_waterloo.pdf ·
  https://www.napoleon.org/enseignants/documents/le-coup-de-bourse-des-rothschild-a-waterloo-une-legende-tenace/
- **Lettre Pike–Mazzini (« trois guerres mondiales »)** : aucun original retrouvé, largement tenue
  pour un faux ; popularisée par William Guy Carr.
- **L'auteur** : Jan van Helsing est le pseudonyme de Jan Udo Holey ; ses deux livres « Sociétés
  secrètes » sont interdits en Allemagne, en France et en Suisse pour incitation à la haine antisémite.
