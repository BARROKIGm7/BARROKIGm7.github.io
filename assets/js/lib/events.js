// Le journal en français, pour l'admin et pour « Mon historique » (Ma page).
export const EVENTS = {
  signup: 'Inscription', login: 'Connexion', logout: 'Déconnexion', policy_accept: 'Règles acceptées',
  pill_blue: 'Pilule bleue', pill_red: 'Pilule rouge', pirate_profile: 'Personnage choisi',
  fragment_read: 'Extrait lu', enigme_solved: 'Énigme résolue', enigme_failed: 'Énigme ratée',
  tool_open: 'Outil ouvert', admin_action: 'Action d’admin',
};

// Une phrase courte : le type, puis ce qui le précise (outil, extrait, motif…).
export const describe = ({ event, detail }) => [EVENTS[event] ?? event, detail].filter(Boolean).join(' : ');
