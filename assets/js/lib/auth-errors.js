// Traduit les erreurs Supabase en français clair. Logique pure, testée par node --test.
const MESSAGES = {
  invalid_credentials: 'Email ou mot de passe incorrect.',
  user_already_exists: 'Un compte existe déjà avec cet email. Connecte-toi ou réinitialise ton mot de passe.',
  email_exists: 'Un compte existe déjà avec cet email. Connecte-toi ou réinitialise ton mot de passe.',
  email_not_confirmed: 'Ton email n’est pas encore confirmé. Ouvre le lien reçu par email.',
  email_address_invalid: 'Cette adresse email n’est pas acceptée. Vérifie-la ou essaie une autre adresse.',
  email_address_not_authorized: 'L’envoi d’emails vers cette adresse n’est pas encore possible.',
  weak_password: 'Ce mot de passe est trop faible. Choisis-en un plus long et moins courant.',
  same_password: 'Le nouveau mot de passe doit être différent de l’ancien.',
  over_email_send_rate_limit: 'Trop d’emails demandés. Réessaie dans une heure.',
  over_request_rate_limit: 'Trop de tentatives. Attends quelques minutes avant de réessayer.',
  signup_disabled: 'Les inscriptions sont fermées pour le moment.',
  user_banned: 'Ce compte est bloqué.',
  otp_expired: 'Ce lien a expiré ou a déjà servi. Demande un nouveau lien.',
  session_expired: 'Ta session a expiré. Reconnecte-toi.',
  session_not_found: 'Ta session a expiré. Reconnecte-toi.',
};

// Messages de la base déjà rédigés en français pour l'utilisateur (raise exception, code P0001).
// Seuls ceux-ci sont repris tels quels : les autres restent génériques.
const DATABASE_MESSAGES = [/^Pas de retour en arrière : la pilule rouge est définitive\.$/];

export function translateError(error) {
  if (MESSAGES[error?.code]) return MESSAGES[error.code];
  if (error?.code === 'P0001' && DATABASE_MESSAGES.some((pattern) => pattern.test(error.message ?? ''))) return error.message;
  if (error?.name === 'AuthSessionMissingError') return MESSAGES.session_expired;
  if (error?.name === 'AuthRetryableFetchError' || /failed to fetch|networkerror|load failed/i.test(error?.message ?? '')) {
    return 'Connexion au serveur impossible. Vérifie ta connexion internet et réessaie.';
  }
  if (error?.status === 429) return MESSAGES.over_request_rate_limit;
  return 'Une erreur inattendue est survenue. Réessaie dans un instant.';
}
