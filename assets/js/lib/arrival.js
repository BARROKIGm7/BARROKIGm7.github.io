// L'arrivée dans le hub ne se joue qu'après une entrée (fin du portail ou connexion), une seule fois.
// La marque vit dans l'onglet : revenir de Ma page ne la rejoue pas.
const KEY = 'wappity-arrivee';
export function markArrival() { try { sessionStorage.setItem(KEY, '1'); } catch { /* stockage bloqué : arrivée simple */ } }
export function takeArrival() {
  try {
    const marked = sessionStorage.getItem(KEY) === '1';
    sessionStorage.removeItem(KEY);
    return marked;
  } catch { return false; }
}
