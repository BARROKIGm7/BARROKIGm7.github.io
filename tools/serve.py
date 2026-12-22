#!/usr/bin/env python3
"""Serveur local de WAPPπY : python3 tools/serve.py [port]   (8080 par défaut)

Comme `python3 -m http.server`, avec trois différences :
- « Cache-Control: no-cache » : le navigateur vérifie chaque fichier avant de le réutiliser. Sans
  cela, Chrome peut mélanger un module récent et un ancien gardé en cache ; la page ne démarre plus.
  Chaque page demande aussi d'oublier le cache (« Clear-Site-Data »), pour ce qu'un ancien serveur,
  sans consigne, y a laissé ;
- il n'écoute que sur cet ordinateur ;
- il répond 404 pour private/, PRIVE-*, et tout fichier ou dossier caché (.env, .git/…), et ne
  liste jamais le contenu d'un dossier.
"""
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent.parent


def is_private(path):
    """Vrai si le chemin demandé, ou le fichier réel derrière un lien, ne doit pas être servi."""
    for candidate in (Path(path), Path(path).resolve()):
        if not candidate.is_relative_to(ROOT):
            return True
        for part in candidate.relative_to(ROOT).parts:
            name = part.casefold()
            if name.startswith(('.', 'prive-')) or name == 'private':
                return True
    return False


class Handler(SimpleHTTPRequestHandler):
    def send_head(self):   # commun à GET et HEAD ; translate_path a déjà décodé les %2e et les « .. »
        try:
            refused = is_private(self.translate_path(self.path))
        except (OSError, ValueError):
            refused = True
        if refused:
            self.send_error(404)
            return None
        return super().send_head()

    def list_directory(self, path):
        self.send_error(404)
        return None

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        if urlsplit(self.path).path.endswith(('/', '.html')):
            self.send_header('Clear-Site-Data', '"cache"')   # oublie ce qu'un ancien serveur a laissé
        super().end_headers()


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    with ThreadingHTTPServer(('127.0.0.1', port), partial(Handler, directory=ROOT)) as server:
        print(f'WAPPπY : http://localhost:{server.server_port}  (Ctrl+C pour arrêter)', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
