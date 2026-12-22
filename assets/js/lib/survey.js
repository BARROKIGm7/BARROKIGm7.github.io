// Sondage des plateformes (facultatif). La base vérifie tout : save_platforms (0005_sondage.sql).
// Une réponse pas encore enregistrée (panne, email à confirmer) attend dans ce navigateur, avec
// l'identifiant du compte, et repart à la prochaine entrée. Elle ne bloque jamais l'entrée.
const PENDING = 'wappity-sondage';

export const checkedPlatforms = (form) =>
  [...form.querySelectorAll('input[name="platforms"]:checked')].map(({ value }) => value);

export function keepAnswer(storage, userId, platforms) {
  if (userId && platforms.length) storage.setItem(PENDING, JSON.stringify({ userId, platforms }));
}

export async function sendAnswer(storage, supabase, userId) {
  try {
    const pending = JSON.parse(storage.getItem(PENDING));
    if (pending?.userId !== userId) return;
    const { error } = await supabase.rpc('save_platforms', { p_platforms: pending.platforms });
    if (!error) storage.removeItem(PENDING);
  } catch {
    // réponse facultative : on réessaiera à la prochaine entrée
  }
}
