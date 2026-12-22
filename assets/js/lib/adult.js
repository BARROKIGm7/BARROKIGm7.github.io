// « J'ai 18 ans ou plus » : la base garde la date de la confirmation (migration 0010), rien d'autre.
export async function confirmAdult(supabase) {
  const { error } = await supabase.rpc('confirm_adult');
  // PGRST202 : fonction absente, 0010 pas encore lancée. Comme avant elle, la case suffit pour entrer.
  if (error && error.code !== 'PGRST202') throw error;
}
