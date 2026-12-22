// ROOT, dans le hub : une étape par niveau (0 à 5). La septième, Sland, n'en dépend pas : elle est verrouillée.
// Logique pure, testée par node --test.
export const PATH_LENGTH = 6;

// Rend l'état de chaque étape pour un niveau donné : 'done' (franchie), 'current' ou 'next'.
export function pathStates(level, length = PATH_LENGTH) {
  const current = Math.min(length - 1, Math.max(0, Math.floor(Number(level) || 0)));
  return Array.from({ length }, (_, step) => (step < current ? 'done' : step === current ? 'current' : 'next'));
}
