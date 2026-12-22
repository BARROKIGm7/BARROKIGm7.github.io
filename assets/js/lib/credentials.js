// Règles du pseudo et du mot de passe. Logique pure, testée par node --test.
export const PASSWORD_MIN = 12;
const USERNAME_PATTERN = /^[A-Za-z0-9_.-]{3,24}$/;
const COMMON = /password|motdepasse|azerty|qwerty|123456|wappity|admin/i;

export const isValidUsername = (username) => USERNAME_PATTERN.test(username);
export const USERNAME_RULE = 'De 3 à 24 caractères : lettres sans accent, chiffres, _ . -';

// Message d'erreur du pseudo ('' s'il est valable), mêmes règles que la base.
export function usernameError(username) {
  if (!username) return 'Choisis un pseudo.';
  return isValidUsername(username) ? '' : USERNAME_RULE;
}

// Estimation simple, pas une garantie : la longueur compte plus que les symboles.
export function passwordStrength(password, personal = []) {
  if (password.length < PASSWORD_MIN) {
    return { score: 0, label: `Trop court : ${password.length} / ${PASSWORD_MIN} caractères` };
  }
  const lower = password.toLowerCase();
  const isPersonal = personal.some((word) => word.length >= 3 && lower.includes(word.toLowerCase()));
  if (isPersonal || COMMON.test(password) || new Set(password).size < 6) {
    return { score: 1, label: 'Faible : trop facile à deviner' };
  }
  const kinds = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((kind) => kind.test(password)).length;
  if (password.length >= 20 || (password.length >= 14 && kinds >= 3)) return { score: 3, label: 'Solide' };
  return { score: 2, label: 'Correct : plus long, il serait plus solide' };
}
