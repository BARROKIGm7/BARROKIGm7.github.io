// Graphiques dessinés par le site, en SVG, sans bibliothèque. Une seule série par graphique, donc une seule
// couleur et pas de légende. Valeur exacte au survol, au toucher et au clavier (flèches) ; tableau équivalent.
const NS = 'http://www.w3.org/2000/svg';
export const number = new Intl.NumberFormat('fr-FR');

export function h(tag, properties = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(properties)) {
    if (name in node && name !== 'list') node[name] = value; else if (value !== false) node.setAttribute(name, value);
  }
  node.append(...children.flat().filter((child) => child !== null && child !== undefined && child !== false));
  return node;
}
export function s(tag, attributes = {}, ...children) {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.append(...children);
  return node;
}

// Graduations rondes : 0, un milieu entier, un maximum au-dessus de la plus grande valeur.
export function scale(max) {
  if (max <= 2) return [0, 1, 2];
  const power = 10 ** Math.floor(Math.log10(max / 2));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * power).find((value) => Number.isInteger(value) && value * 2 >= max);
  return [0, step, step * 2];
}

function table(caption, head, rows) {
  return h('details', { className: 'equivalent' }, h('summary', {}, 'Voir le tableau'),
    h('div', { className: 'equivalent-scroll', tabindex: '0', role: 'region', 'aria-label': caption }, h('table', {}, h('caption', { className: 'sr-only' }, caption),
      h('thead', {}, h('tr', {}, head.map((name) => h('th', { scope: 'col' }, name)))),
      h('tbody', {}, rows.map(([name, ...values]) => h('tr', {}, h('th', { scope: 'row' }, name), values.map((value) => h('td', {}, String(value)))))))));
}

const HEIGHT = 170;
const PAD = { top: 14, right: 10, bottom: 24, left: 34 };

// kind : 'columns' pour des quantités par période, 'line' pour un niveau qui évolue.
export function timeChart(host, { title, unit, kind }) {
  const svg = s('svg', { class: 'chart', role: 'img', tabindex: '0', height: HEIGHT });
  const tip = h('div', { className: 'chart-tip', hidden: true, ariaHidden: 'true' });
  const tables = h('div');
  host.replaceChildren(h('div', { className: 'chart-box' }, svg, tip), tables);
  let values = [];
  let points = [];
  let selected = -1;
  let layout = null;

  function draw() {
    const width = Math.max(200, Math.round(svg.parentElement.clientWidth));
    if (!values.length) return;
    const ticks = scale(Math.max(...values));
    const band = (width - PAD.left - PAD.right) / values.length;
    const x = (i) => PAD.left + band * (i + 0.5);
    const base = HEIGHT - PAD.bottom;
    const y = (value) => base - (value / ticks[2]) * (base - PAD.top);
    layout = { x, y, band, width };
    svg.setAttribute('width', width);
    svg.setAttribute('viewBox', `0 0 ${width} ${HEIGHT}`);
    const parts = ticks.flatMap((tick) => [
      s('line', { class: tick ? 'grid' : 'base', x1: PAD.left, x2: width - PAD.right, y1: y(tick), y2: y(tick) }),
      s('text', { class: 'tick', x: PAD.left - 6, y: y(tick) + 4, 'text-anchor': 'end' }, number.format(tick)),
    ]);
    const every = Math.ceil(values.length / Math.max(2, Math.floor((width - PAD.left) / 74)));
    points.forEach(({ tick }, i) => {
      if ((values.length - 1 - i) % every || x(i) < PAD.left + 14) return;
      const last = i === values.length - 1 && values.length > 7;
      parts.push(s('text', { class: 'tick', x: last ? width - 2 : x(i), y: HEIGHT - 6, 'text-anchor': last ? 'end' : 'middle' }, tick));
    });
    if (kind === 'columns') {
      const bar = Math.min(24, Math.max(2, band - 2));
      values.forEach((value, i) => {
        if (!value) return;
        const top = y(value);
        const r = Math.min(4, bar / 2, base - top);
        const left = x(i) - bar / 2;
        parts.push(s('path', { class: 'mark', 'data-i': i,
          d: `M${left} ${base}V${top + r}q0 ${-r} ${r} ${-r}h${bar - 2 * r}q${r} 0 ${r} ${r}V${base}z` }));
      });
    } else {
      const path = values.map((value, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(value).toFixed(1)}`).join('');
      parts.push(s('path', { class: 'area', d: `${path}V${base}H${x(0)}z` }), s('path', { class: 'line', d: path }));
      const end = values.length - 1;
      parts.push(s('circle', { class: 'dot', cx: x(end), cy: y(values[end]), r: 4 }));
    }
    parts.push(s('line', { class: 'cross', y1: PAD.top, y2: base, visibility: 'hidden' }));
    svg.replaceChildren(...parts);
    if (selected >= 0) select(selected);
  }

  function select(index) {
    selected = Math.max(0, Math.min(values.length - 1, index));
    const cross = svg.querySelector('.cross');
    const x = layout.x(selected);
    cross.setAttribute('x1', x);
    cross.setAttribute('x2', x);
    cross.setAttribute('visibility', 'visible');
    svg.querySelectorAll('.mark').forEach((mark) => mark.classList.toggle('on', Number(mark.dataset.i) === selected));
    tip.replaceChildren(h('strong', {}, `${number.format(values[selected])} ${unit}`), h('span', {}, points[selected].full));
    tip.hidden = false;
    tip.style.left = `${Math.max(0, Math.min(layout.width - tip.offsetWidth, x - tip.offsetWidth / 2))}px`;
  }
  function clear() {
    selected = -1;
    tip.hidden = true;
    svg.querySelector('.cross')?.setAttribute('visibility', 'hidden');
    svg.querySelectorAll('.on').forEach((mark) => mark.classList.remove('on'));
  }
  const follow = ({ clientX }) => select(Math.floor((clientX - svg.getBoundingClientRect().left - PAD.left) / layout.band));
  svg.addEventListener('pointermove', follow);
  svg.addEventListener('pointerdown', follow);
  svg.addEventListener('pointerleave', () => { if (document.activeElement !== svg) clear(); });
  svg.addEventListener('focus', () => { if (selected < 0) select(values.length - 1); });
  svg.addEventListener('blur', clear);
  svg.addEventListener('keydown', (event) => {
    const to = { ArrowLeft: selected - 1, ArrowRight: selected + 1, Home: 0, End: values.length - 1 }[event.key];
    if (event.key === 'Escape') clear();
    if (to === undefined) return;
    event.preventDefault();
    select(to);
  });
  new ResizeObserver(draw).observe(svg.parentElement);

  return (nextValues, nextPoints, periodLabel) => {
    values = nextValues;
    points = nextPoints;
    clear();
    const top = values.indexOf(Math.max(...values));
    svg.setAttribute('aria-label', `${title}, ${periodLabel} : dernier point ${number.format(values.at(-1))}, maximum ${number.format(values[top])} (${points[top].full}). Flèches gauche et droite pour lire chaque valeur ; tableau en dessous.`);
    draw();
    const open = tables.querySelector('details')?.open;
    tables.replaceChildren(table(`${title}, ${periodLabel}`, ['Période', unit], points.map(({ full }, i) => [full, number.format(values[i])])));
    tables.firstChild.open = Boolean(open);
  };
}

// Petite courbe sans axe, décorative : la valeur est toujours écrite à côté.
export function spark(values) {
  const max = Math.max(...values, 1);
  const d = values.map((value, i) => `${i ? 'L' : 'M'}${((i / (values.length - 1)) * 100).toFixed(1)} ${(26 - (value / max) * 22).toFixed(1)}`).join('');
  return s('svg', { class: 'spark', viewBox: '0 0 100 28', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, s('path', { d }));
}

// Barres horizontales : nom et valeur toujours écrits, donc pas d'infobulle nécessaire.
export function bars(items, { total } = {}) {
  const max = Math.max(...items.map(({ value }) => value), 1);
  return h('ul', { className: 'bars', role: 'list' }, items.map(({ name, value, tone = '' }) => {
    const fill = h('span', { className: `bar-fill ${tone}`, ariaHidden: 'true' });
    fill.style.width = `${(value / max) * 100}%`;
    const percent = total ? ` (${Math.round((value / total) * 100)} %)` : '';
    return h('li', {}, h('span', { className: 'bar-name' }, name),
      h('span', { className: 'bar-track' }, fill), h('span', { className: 'bar-value' }, number.format(value), percent && h('small', {}, percent)));
  }));
}
