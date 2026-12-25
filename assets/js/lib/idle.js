// Fin de session de l'admin : 1 heure sans activité, ou 12 heures en tout. Logique pure, testée par node --test.
// Ce n'est que le confort de la page : la base exige de toute façon un code à 6 chiffres de moins de 12 heures.
export const IDLE_MS = 60 * 60_000;
export const SESSION_MS = 12 * 60 * 60_000;
export const sessionOver = ({ now, last, start }) => now - last >= IDLE_MS || (start > 0 && now - start >= SESSION_MS);
// Début de la session : la plus ancienne preuve d'identité du jeton (mot de passe, Discord ou code). 0 si inconnu.
export function sessionStart(token) {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const times = (JSON.parse(atob(part)).amr ?? []).map(({ timestamp }) => Number(timestamp)).filter((at) => at > 0);
    return times.length ? Math.min(...times) * 1000 : 0;
  } catch { return 0; }
}
