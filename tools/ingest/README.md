# tools/ingest — découpage local des PDF (étape 9)

Script Python qui tourne **sur ta machine, sans connexion** (sauf Ollama local en option).
Entrée : `private/pdfs/*.pdf` — Sortie : `private/drafts/<source>.json`. Rien n'est commité.

Prévu par l'étape 9 de `docs/PROMPTS.md` : extraction page par page, détection de la structure
propre à chaque livre, extraits proposés, concepts suggérés, alertes (santé, recettes toxiques,
adresses .onion, données personnelles). Tu valides et rédiges les couches dans l'admin.
