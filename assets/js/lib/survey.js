// Sondage des plateformes : une réponse par compte, obligatoire. Même liste que 0005_sondage.sql,
// qui vérifie tout. Posé à l'inscription, sur « Finaliser ton entrée », et une fois par guard.js aux
// comptes qui n'ont pas encore répondu (me().survey_answered).
export const NONE = 'aucune';
export const PLATFORMS = [
  ['discord', 'Discord'], ['instagram', 'Instagram'], ['snapchat', 'Snapchat'], ['tiktok', 'TikTok'],
  ['x', 'X'], ['telegram', 'Telegram'], ['whatsapp', 'WhatsApp'], ['youtube', 'YouTube'],
  [NONE, 'Aucune de celles-ci'],
];

export const surveyError = (platforms) => (platforms.length ? '' : 'Coche au moins une case.');

// « Aucune » et les plateformes s'excluent : la dernière case cochée l'emporte.
export function exclusive(boxes, changed) {
  if (!changed.checked) return;
  for (const box of boxes) {
    if ((box.value === NONE) !== (changed.value === NONE)) box.checked = false;
  }
}

function element(tag, properties = {}, ...children) {
  const node = Object.assign(document.createElement(tag), properties);
  node.append(...children);
  return node;
}

// Remplit <fieldset class="survey" id="…">. Rend { answers(), check() } ; check() affiche l'erreur
// éventuelle et rend la première case à corriger (ou null).
export function mountSurvey(fieldset) {
  const hint = element('p', { className: 'hint', id: `${fieldset.id}-hint`, textContent: 'Coche au moins une case. Ta réponse sert à choisir où ouvrir la communauté et à proposer les bons boutons de connexion ; plus tard, elle servira aussi à des épreuves et à personnaliser ton espace.' });
  const problem = element('p', { className: 'field-error', id: `${fieldset.id}-error` });
  const boxes = PLATFORMS.map(([value]) => element('input', { type: 'checkbox', name: 'platforms', value }));
  const answers = () => boxes.filter(({ checked }) => checked).map(({ value }) => value);
  const show = (message) => {
    problem.textContent = message;
    for (const box of boxes) {
      if (message) box.setAttribute('aria-invalid', 'true');
      else box.removeAttribute('aria-invalid');
    }
  };

  for (const box of boxes) box.setAttribute('aria-describedby', problem.id);
  fieldset.setAttribute('aria-describedby', hint.id);
  fieldset.addEventListener('change', ({ target }) => {
    exclusive(boxes, target);
    if (answers().length) show('');
  });
  fieldset.replaceChildren(
    element('legend', { textContent: 'Quelles plateformes t’intéressent ?' }), hint,
    element('div', { className: 'choices' }, ...boxes.map((box, index) =>
      element('label', { className: 'check' }, box, element('span', { textContent: PLATFORMS[index][1] })))),
    problem);

  return {
    answers,
    set(platforms) { for (const box of boxes) box.checked = platforms.includes(box.value); show(''); },
    check() {
      const message = surveyError(answers());
      show(message);
      return message ? boxes[0] : null;
    },
  };
}

export async function saveSurvey(supabase, platforms) {
  const { error } = await supabase.rpc('save_platforms', { p_platforms: platforms });
  if (error) throw error;
}
