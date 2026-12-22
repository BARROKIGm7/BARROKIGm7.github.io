// Échos : les mots qui flottent dans le fond. Jamais une liste figée : ils viennent de la base
// (fonction echos_flottants, migration 0004) et se renouvellent sans fin.
// La base décide de ce que chacun voit ; le navigateur ne filtre rien lui-même.

export const RESERVE_MAX = 120;
export const REFRESH_MS = 3 * 60 * 1000;
export const MIN_CALL_MS = 60 * 1000;
const PARTIES = new Set(['eveil', 'personnage', 'wappity']);

// Secours si la base ne répond pas (réseau, ou 0004 pas encore lancée) : nos mots, comme dans 0004.
export const FALLBACK = [
  'Comprendre avant de modifier', 'Construire avant de complexifier', "Tester avant d'affirmer",
  "Documenter avant d'oublier", "S'éveiller, c'est décoder", 'On apprend à vérifier',
  "La puissance chez l'utilisateur", 'Montrer comment ça marche', 'Rien ne se perd',
  'WAKE_UP', 'La Machine', 'Le Labyrinthe',
].map((texte) => ({ texte, partie: 'wappity' }));

const keyOf = (texte) => texte.toLowerCase();

function clean(item) {
  if (!item || typeof item.texte !== 'string' || !PARTIES.has(item.partie)) return null;
  const texte = item.texte.trim().replace(/\s+/g, ' ');
  if (texte.length < 2 || texte.length > 90) return null;
  // Mention du livre (migration 0009). Absente avant 0009, ou pour nos propres mots.
  const mention = typeof item.mention === 'string' ? item.mention.trim().replace(/\s+/g, ' ') : '';
  return { texte, partie: item.partie, ...(mention && mention.length <= 120 && { mention }) };
}

// Logique pure : fetchEchos rend un tableau [{ texte, partie, mention }] ou lève une erreur.
export function createEchoFeed({ fetchEchos, now = Date.now, log = console.debug, onChange = () => {} }) {
  let reserve = [];
  let lastCall = null;

  // Fusion sans doublon (casse ignorée) : un écho revenu passe en tête, les plus anciens sortent.
  function merge(items) {
    const fresh = (Array.isArray(items) ? items : []).map(clean).filter(Boolean);
    if (!fresh.length) return 0;
    const keys = new Set(fresh.map((item) => keyOf(item.texte)));
    const unique = fresh.filter((item, index) =>
      fresh.findIndex((other) => keyOf(other.texte) === keyOf(item.texte)) === index);
    reserve = [...reserve.filter((item) => !keys.has(keyOf(item.texte))), ...unique].slice(-RESERVE_MAX);
    onChange(reserve);
    return unique.length;
  }

  // Au plus un appel par minute, réussi ou non.
  async function refresh() {
    const time = now();
    if (lastCall !== null && time - lastCall < MIN_CALL_MS) return false;
    lastCall = time;
    try {
      const added = merge(await fetchEchos());
      if (!added && !reserve.length) merge(FALLBACK);
      return true;
    } catch (error) {
      log('Échos indisponibles, mots de secours :', error?.message ?? error);
      if (!reserve.length) merge(FALLBACK);
      return false;
    }
  }

  return {
    get reserve() { return reserve; },
    get lastCall() { return lastCall; },
    merge,
    refresh,
    due: () => lastCall === null || now() - lastCall >= REFRESH_MS,
  };
}

// Appel réel à la base. Le client est chargé à la demande : s'il manque, on passe au secours.
async function fetchFromDatabase() {
  const { supabase } = await import('./supabase-client.js');
  const { data, error } = await supabase.rpc('echos_flottants', { p_limit: 40 });
  if (error) throw error;
  return data;
}

// Branche la réserve sur la page : au chargement, toutes les 3 minutes, et au retour sur l'onglet.
export function startEchos({ onChange } = {}) {
  const feed = createEchoFeed({ fetchEchos: fetchFromDatabase, onChange });
  feed.refresh();
  setInterval(() => { if (!document.hidden) feed.refresh(); }, REFRESH_MS);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && feed.due()) feed.refresh();
  });
  return feed;
}
