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
  // Connexion avec Discord (OAuth) : codes renvoyés dans l'adresse de retour.
  access_denied: 'Connexion avec Discord annulée ou refusée. Réessaie, ou connecte-toi avec ton email.',
  bad_oauth_state: 'La connexion avec Discord n’a pas abouti. Réessaie depuis cette page.',
  bad_oauth_callback: 'La connexion avec Discord n’a pas abouti. Réessaie depuis cette page.',
  flow_state_expired: 'La connexion avec Discord a pris trop de temps. Réessaie depuis cette page.',
  flow_state_not_found: 'La connexion avec Discord n’a pas abouti. Réessaie depuis cette page.',
  bad_code_verifier: 'Ce lien doit être ouvert dans le navigateur où tu l’as demandé. Recommence depuis cette page.',
  pkce_code_verifier_not_found: 'Ce lien doit être ouvert dans le navigateur où tu l’as demandé. Recommence depuis cette page.',
  wrong_origin: 'La connexion avec Discord ne marche pas depuis cette adresse. Ouvre WAPPπY par son adresse habituelle.',
  provider_disabled: 'La connexion avec Discord n’est pas disponible pour le moment. Utilise ton email.',
  oauth_provider_not_supported: 'La connexion avec Discord n’est pas disponible pour le moment. Utilise ton email.',
  provider_email_needs_verification: 'Confirme d’abord ton adresse email sur Discord, puis réessaie.',
  // Double authentification (admin.html)
  mfa_verification_failed: 'Ce code n’est pas le bon. Attends le prochain et réessaie ; vérifie aussi l’heure de ton téléphone.',
  mfa_verification_rejected: 'Code refusé. Réessaie dans un instant.',
  mfa_challenge_expired: 'Ce code a trop attendu. Entre le nouveau code affiché.',
  mfa_ip_address_mismatch: 'Ta connexion internet a changé pendant la vérification. Réessaie.',
  mfa_factor_not_found: 'Cet appareil n’est plus enregistré. Recharge la page.',
  mfa_factor_name_conflict: 'Un appareil porte déjà ce nom. Choisis-en un autre.',
  mfa_totp_enroll_not_enabled: 'La double authentification est coupée dans Supabase : Authentication, puis Multi-Factor.',
  mfa_totp_verify_not_enabled: 'La double authentification est coupée dans Supabase : Authentication, puis Multi-Factor.',
  too_many_enrolled_mfa_factors: 'Trop d’appareils enregistrés. Retires-en un d’abord.',
  insufficient_aal: 'Entre d’abord un code à 6 chiffres.',
  identity_already_exists: 'Ce compte Discord est déjà relié à un autre compte WAPPπY.',
};

// Messages de la base déjà rédigés en français pour l'utilisateur (raise exception, code P0001).
// Seuls ceux-ci sont repris tels quels : les autres restent génériques.
const DATABASE_MESSAGES = [/^Pas de retour en arrière : la pilule rouge est définitive\.$/,
  /^Ce personnage se débloque au niveau \d+\.$/, /^Personnage inconnu\.$/, /^Trop de signalements aujourd'hui\. Réessaie demain\.$/,
  /^Tu pourras changer de pseudo à partir du \d{2}\/\d{2}\/\d{4}\.$/,
  /^Les règles ont changé\. Recharge la page pour lire la version en vigueur\.$/];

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
