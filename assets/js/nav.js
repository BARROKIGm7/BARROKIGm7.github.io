// La barre de navigation des pages de compte : Hub, Ma page, Pirates, Galaxies, Règles.
// Ordinateur : en haut, alignée sur le contenu ; elle se loge dans la barre du profil quand celle-ci est calée.
// Téléphone et tablette : une pilule en bas de l'écran. Sur les pages publiques (règles, confidentialité),
// elle n'apparaît que si une session est enregistrée ici ; ce n'est qu'un confort, la base protège tout.
import { SUPABASE_URL } from './config.js';

const SVG = 'http://www.w3.org/2000/svg';
const TABS = [
  // Un sas : l'hexagone du portail et son point d'arrivée.
  { id: 'hub', label: 'Hub', href: '/hub.html', icon: ['M12 2.8l8 4.6v9.2l-8 4.6-8-4.6V7.4z', 'M12 8.5l3 1.75v3.5l-3 1.75-3-1.75v-3.5z'] },
  // Une tête de pirate et son bandana.
  { id: 'ma-page', label: 'Ma page', href: '/ma-page.html', icon: ['M6 9.5a6 6 0 0 1 12 0', 'M4.5 9.5h15l2 2.5', 'M7 9.5v2a5 5 0 0 0 10 0v-2', 'M4 21c1-3.2 4-4.5 8-4.5s7 1.3 8 4.5'] },
  // Deux têtes côte à côte.
  { id: 'pirates', label: 'Pirates', href: '/pirates.html', icon: ['M5.5 9a3.5 3.5 0 0 1 7 0v1a3.5 3.5 0 0 1-7 0z', 'M4.500 8.800h9', 'M2.500 20c.6-3 3-4.500 6.500-4.500s5.900 1.500 6.500 4.500', 'M15 6.200a3.200 3.200 0 0 1 1 6.200M17.500 15.700c2.300.5 3.600 1.900 4 4.300'] },
  // Une spirale à deux bras et une étoile.
  { id: 'galaxies', label: 'Galaxies', href: '/hub.html#galaxies', icon: ['M12 12c2.4-2.6 6 .2 4.8 3.4-1.7 4.3-9.8 3.7-11.8-1.9', 'M12 12c-2.4 2.6-6-.2-4.8-3.4 1.7-4.3 9.8-3.7 11.8 1.9', 'M19.5 18v3M18 19.5h3'] },
  // Un parchemin et une coche.
  { id: 'regles', label: 'Règles', href: '/regles.html', icon: ['M6 4h11v13.5a2.5 2.5 0 0 0 2.5 2.5H8.5A2.5 2.5 0 0 1 6 17.5z', 'M6 4a2.2 2.2 0 0 0-2.2 2.2V8H6', 'M9 10.5l2 2 3.5-4'] },
];

function hasSession() {
  try { return localStorage.getItem(`sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`) !== null; } catch { return false; }
}

function build() {
  const nav = document.createElement('nav');
  nav.className = 'site-nav';
  nav.setAttribute('aria-label', 'Navigation du compte');
  const list = document.createElement('ul');
  list.setAttribute('role', 'list');
  for (const { id, label, href, icon } of TABS) {
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    for (const d of icon) {
      const path = document.createElementNS(SVG, 'path');
      path.setAttribute('d', d);
      svg.append(path);
    }
    const link = Object.assign(document.createElement('a'), { href });
    link.dataset.tab = id;
    link.append(svg, Object.assign(document.createElement('span'), { textContent: label }));
    const item = document.createElement('li');
    item.append(link);
    list.append(item);
  }
  nav.append(list);
  return nav;
}

const page = window.location.pathname.replace(/^\/|\.html$/g, '');
const isAccount = ['hub', 'ma-page', 'pirates', 'pirate'].includes(page);
if (isAccount || hasSession()) {
  const nav = build();
  const setActive = (id) => {
    for (const link of nav.querySelectorAll('a')) {
      if (link.dataset.tab === id) link.setAttribute('aria-current', id === 'galaxies' ? 'location' : 'page');
      else link.removeAttribute('aria-current');
    }
  };
  setActive(page === 'pirate' ? 'pirates' : page);
  document.querySelector('.site-header').after(nav);
  document.documentElement.classList.add('has-nav');

  // Dans le hub, « Galaxies » s'allume quand leur titre arrive dans la moitié haute de l'écran, ou en bas de page.
  const doors = page === 'hub' && document.querySelector('#galaxies');
  if (doors) {
    const spy = () => {
      const root = document.documentElement;
      const bottom = window.scrollY > 0 && window.scrollY + window.innerHeight >= root.scrollHeight - 4;
      setActive(bottom || (!doors.closest('[hidden]') && doors.getBoundingClientRect().top < window.innerHeight * 0.5) ? 'galaxies' : 'hub');
    };
    window.addEventListener('scroll', spy, { passive: true });
    window.addEventListener('resize', spy);
    // Arrivée par /hub.html#galaxies : le contenu était encore caché quand le navigateur a cherché l'ancre.
    const content = document.querySelector('#contenu');
    new MutationObserver((_, observer) => {
      if (content.hidden) return;
      observer.disconnect();
      if (window.location.hash === '#galaxies') document.fonts.ready.then(() => { doors.scrollIntoView(); doors.focus({ preventScroll: true }); });
    }).observe(content, { attributeFilter: ['hidden'] });
  }
}
