/* Portfolio Jules Brice : graphes, redessinés à la largeur de leur case */
const $ = (s, p = document) => p.querySelector(s);
const $$ = (s, p = document) => [...p.querySelectorAll(s)];
/* ---------- Langue : chaque texte écrit par les scripts existe en français et en anglais ---------- */
let LANGUE = 'fr';
const L = (francais, anglais) => LANGUE === 'en' ? anglais : francais;
const suivre = [];              // ce qu'il faut refaire quand la langue change
const nombre = (v, d) => v.toLocaleString(L('fr-FR', 'en-GB'), d === undefined ? {} : {minimumFractionDigits: d, maximumFractionDigits: d});
const arrondi = (v, d) => v.toLocaleString(L('fr-FR', 'en-GB'), {maximumFractionDigits: d});
const pc = v => v + L(' %', '%');                                          // pour cent : une espace en français, aucune en anglais
const serie = l => l.join(L(' ; ', ', '));                                 // liste de valeurs
const onde = n => L(nombre(n), String(n));                                 // nombre d'onde : 1 713 en français, 1713 en anglais
/* ---------- Tableaux de valeurs ---------- */
const remplir = (nom, lignes) => {
  const corps = $(`[data-table="${nom}"]`); corps.replaceChildren();
  for (const l of lignes) { const tr = corps.insertRow(); for (const c of l) tr.insertCell().textContent = c; }
};
const D = DONNEES, pct = (m, r) => { const e = Math.round((m / r - 1) * 100); return (e > 0 ? '+' : e < 0 ? '−' : '') + pc(Math.abs(e)); };
const lire = (serie, t) => serie.find(p => p[0] === t)[1];
const [, luEau] = D.rheologie.gels[0], enlever = v => v - luEau + D.rheologie.table, diviser = v => v * D.rheologie.table / luEau;      // l'eau donne l'erreur du rhéomètre : ajoutée (à retrancher) ou multipliée (à diviser)
const metal = n => L(n, {Cuivre: 'Copper', Molybdène: 'Molybdenum', Titane: 'Titanium'}[n] ?? n);
const eau = () => L('Eau', 'Water'), glycol = () => L('Éthylène-glycol', 'Ethylene glycol'), inconnu = () => L('Mélange inconnu', 'Unknown mixture');
const solution = n => L('Solution n° ', 'Solution no. ') + n, gel = c => c ? L(`Gel à ${pc(nombre(c))}`, `${pc(nombre(c))} gel`) : eau();
function tableaux() {
  remplir('vide', [0, 5, 10, 20, 30, 40, 60, 100, 200, 300].map(t => [t, nombre(lire(D.vide.primaire, t)), arrondi(lire(D.vide.turbo, t), 4)]));
  remplir('resistivite', D.resistivite.map(([n, m, t]) => [metal(n), nombre(m, n === 'Titane' || n === 'Molybdène' ? 1 : 2), nombre(t, n === 'Titane' ? 0 : 2), pct(m, t)]));
  remplir('soufflerie', D.soufflerie.map(a => [L(a.nom, a.en), serie(a.v.map(v => nombre(v))), serie(a.f)]));
  remplir('rheologie', D.rheologie.gels.map(([c, v]) => [gel(c), nombre(v), nombre(enlever(v), 2), nombre(diviser(v), 2)]));
  remplir('vegard', [['KCl', 6.29, 0], [solution(4), 6.43, 46], [solution(5), 6.455, 54], ['KBr', 6.593, 100]].map(([n, a, x]) => [n, nombre(a, 3), pc(x)]));
  remplir('pompe', D.pompe.map(([p, q]) => [nombre(p), nombre(q)]));
  remplir('sphere', D.sphere.v.map((v, i) => [nombre(v, 1), D.sphere.f[i], nombre(D.sphere.cx[i], 2)]));
  remplir('tension', [[eau(), D.tension.eau], [glycol(), D.tension.glycol], [inconnu(), D.tension.inconnu]].map(([n, [e, m]]) => [n, serie(e.map(x => nombre(x, 2))), nombre(m, 2)]));
  remplir('diffracto', [['KCl', D.diffracto.kcl], [solution(4), D.diffracto.n4], [solution(5), D.diffracto.n5], ['KBr', D.diffracto.kbr]].map(([n, l]) => [n, serie(l.map(x => nombre(x, 1)))]));
}
tableaux(); suivre.push(tableaux);

/* ---------- Graphes ---------- */
const C = {mesure: '#D2382B', marine: '#1F3A5F', compare: '#3B74B5', gris: '#8C9AAB', trait: '#D9DEE4', axe: '#8C9AAB'};
const s = (nom, attr = {}, ...enfants) => {
  const e = document.createElementNS('http://www.w3.org/2000/svg', nom);
  for (const a in attr) e.setAttribute(a, attr[a]);
  e.append(...enfants);
  return e;
};
const texte = (x, y, t, ancrage = 'start', classe = '') => s('text', {x, y, 'text-anchor': ancrage, class: classe}, t);
const chemin = (pts, couleur, plus = {}) => s('path', {d: 'M' + pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L'), fill: 'none', stroke: couleur, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', ...plus});
const rond = (x, y, couleur, r = 4.5, plus = {}) => s('circle', {cx: x, cy: y, r, fill: couleur, stroke: '#fff', 'stroke-width': 2, ...plus});

/* cadre commun : axes, graduations, puis bulle au survol */
function cadre(boite, w, {h, g, d = 14, haut = 14, bas = 34, x, y, gx, gy, tx = nombre, ty = nombre}) {
  const svg = s('svg', {viewBox: `0 0 ${w} ${h}`, height: h, 'aria-hidden': 'true'});
  const echelle = (dom, a, b, log) => v => log ? a + (Math.log10(v) - Math.log10(dom[0])) / (Math.log10(dom[1]) - Math.log10(dom[0])) * (b - a) : a + (v - dom[0]) / (dom[1] - dom[0]) * (b - a);
  const X = echelle(x.dom, g, w - d, x.log), Y = echelle(y.dom, h - bas, haut, y.log);
  for (const v of gy) svg.append(s('line', {x1: g, x2: w - d, y1: Y(v), y2: Y(v), stroke: C.trait}), texte(g - 9, Y(v) + 5, ty(v), 'end'));
  for (const v of gx) svg.append(s('line', {x1: X(v), x2: X(v), y1: h - bas, y2: h - bas + 6, stroke: C.axe}), texte(X(v), h - bas + 22, tx(v), 'middle'));
  svg.append(s('line', {x1: g, x2: w - d, y1: h - bas, y2: h - bas, stroke: C.axe}));
  boite.replaceChildren(svg);
  return {svg, X, Y, g, h, bas, droite: w - d};
}
function survol(boite, svg, points) {       // points : {x, y, couleur, titre, detail}
  const bulle = document.createElement('div'), cercle = s('circle', {r: 8, fill: 'none', 'stroke-width': 2.5, opacity: 0});
  bulle.className = 'bulle'; svg.append(cercle); boite.append(bulle);
  const cacher = () => { bulle.style.opacity = 0; cercle.setAttribute('opacity', 0); };
  const montrer = p => {
    cercle.setAttribute('cx', p.x); cercle.setAttribute('cy', p.y); cercle.setAttribute('stroke', p.couleur); cercle.setAttribute('opacity', 1);
    const b = document.createElement('b'); b.textContent = p.titre; bulle.replaceChildren(b, p.detail);
    const l = bulle.offsetWidth, x = Math.max(0, Math.min(boite.clientWidth - l, p.x - l / 2)), y = p.y - bulle.offsetHeight - 14;
    bulle.style.left = x + 'px'; bulle.style.top = (y < -20 ? p.y + 16 : y) + 'px'; bulle.style.opacity = 1;
  };
  svg.addEventListener('pointermove', e => {
    const r = svg.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let m = null, min = 44;
    for (const p of points) { const d = Math.hypot(p.x - x, p.y - y); if (d < min) { min = d; m = p; } }
    m ? montrer(m) : cacher();
  });
  svg.addEventListener('pointerleave', cacher);
}

/* barres horizontales : le nom et le résultat au-dessus, la part économisée en pointillés */
function barres(boite, w, max, lignes) {
  const pas = 74, haut = 34, h = lignes.length * pas, svg = s('svg', {viewBox: `0 0 ${w} ${h}`, height: h, 'aria-hidden': 'true'}), large = v => v / max * w;
  lignes.forEach(({nom, resultat, parts}, i) => {
    const y = i * pas + 26; let x = 0;
    svg.append(texte(0, y - 9, nom, 'start', 'fort'));
    if (resultat) svg.append(texte(w, y - 9, resultat, 'end', 'fort'));
    parts.forEach(([v, c, dedans, encre]) => {
      const l = large(v);
      svg.append(c ? s('rect', {x: x + (x ? 1 : 0), y, width: l - (x ? 1 : 0), height: haut, rx: 2, fill: c}) : s('rect', {x: x + 4, y: y + 1, width: l - 5, height: haut - 2, rx: 2, fill: 'none', stroke: C.gris, 'stroke-width': 1.6, 'stroke-dasharray': '5 4'}));
      if (dedans) { const t = texte(x + 12, y + haut / 2 + 5, dedans, 'start'); t.style.cssText = `fill:${encre ?? '#fff'};font-weight:640`; svg.append(t); }
      x += l;
    });
  });
  boite.replaceChildren(svg);
}

const dessins = {
  vide(boite, w) {
    const f = cadre(boite, w, {h: 380, g: 52, x: {dom: [0, 300]}, y: {dom: [.0008, 1300], log: true}, gx: w < 420 ? [0, 100, 200, 300] : [0, 50, 100, 150, 200, 250, 300], gy: [1000, 100, 10, 1, .1, .01, .001], ty: v => arrondi(v, 3)});
    const {X, Y, svg} = f, pts = [];
    for (const [nom, serie, c] of [[L('Pompe primaire', 'Primary pump'), D.vide.primaire, C.compare], [L('Avec turbomoléculaire', 'With turbomolecular pump'), D.vide.turbo, C.mesure]]) {
      svg.append(chemin(serie.map(p => [X(p[0]), Y(p[1])]), c));
      for (const p of serie) { svg.append(rond(X(p[0]), Y(p[1]), c, 4.5)); pts.push({x: X(p[0]), y: Y(p[1]), couleur: c, titre: arrondi(p[1], 4) + ' mbar', detail: `${nom}, ${L('à', 'at')} ${p[0]} s`}); }
    }
    svg.append(texte(X(298), Y(.092) - 14, L('Pompe primaire seule', 'Primary pump alone'), 'end', 'fort'), texte(X(298), Y(.0024) - 24, L('Avec la turbomoléculaire', 'With the turbomolecular pump'), 'end', 'fort'));
    const [ta, pa] = D.vide.pointA;
    svg.append(s('path', {d: `M${X(ta)},${Y(pa)}L${X(ta) + 26},${Y(4)}`, stroke: C.marine, 'stroke-width': 1.5, fill: 'none'}), s('rect', {x: X(ta) - 5, y: Y(pa) - 5, width: 10, height: 10, fill: C.marine, stroke: '#fff', 'stroke-width': 2, transform: `rotate(45 ${X(ta)} ${Y(pa)})`}));
    svg.append(texte(X(ta) + 30, Y(4) - 4, L('Point A : 9 Pa', 'Point A: 9 Pa'), 'start', 'fort'), texte(X(ta) + 30, Y(4) + 14, L('après 39 s', 'after 39 s')));
    survol(boite, svg, pts);
  },

  resistivite(boite, w) {
    const pas = 62, h = pas * 4 + 46, g = 100, d = 62;
    const f = cadre(boite, w, {h, g, d, haut: 6, x: {dom: [1, 100], log: true}, y: {dom: [0, 4]}, gx: w < 330 ? [1, 5, 20, 100] : [1, 2, 5, 10, 20, 50, 100], gy: []});
    const {X, svg} = f, pts = [];
    D.resistivite.forEach(([nom, m, t], i) => {
      const y = 6 + pas * (i + .5);
      svg.append(s('line', {x1: g, x2: w - d, y1: y, y2: y, stroke: C.trait}), texte(0, y + 5, metal(nom), 'start', 'fort'));
      svg.append(s('line', {x1: X(Math.min(m, t)), x2: X(Math.max(m, t)), y1: y, y2: y, stroke: C.gris, 'stroke-width': 3}));
      svg.append(s('rect', {x: X(t) - 2, y: y - 17, width: 4, height: 34, rx: 2, fill: C.marine}), rond(X(m), y, C.mesure, 7));
      svg.append(texte(w, y + 5, pct(m, t), 'end'));
      pts.push({x: X(m), y, couleur: C.mesure, titre: `${nombre(m)} µΩ·cm ${L('mesuré', 'measured')}`, detail: `${metal(nom)}, ${L('table :', 'table:')} ${nombre(t)}`});
    });
    svg.append(rond(g + 6, h - 0, C.mesure, 0));
    legende(boite, [['rond', C.mesure, L('Mesuré', 'Measured')], ['trait', C.marine, L('Valeur des tables', 'Table value')]]);
    survol(boite, svg, pts);
  },

  soufflerie(boite, w) {
    const f = cadre(boite, w, {h: 390, g: 44, x: {dom: [0, 9]}, y: {dom: [0, 500]}, gx: [0, 2, 4, 6, 8], gy: [0, 100, 200, 300, 400, 500]});
    const {X, Y, svg} = f, pts = [], couleurs = [C.compare, C.gris, C.gris, C.mesure];
    [1, 2, 0, 3].forEach(i => {
      const a = D.soufflerie[i], c = couleurs[i], vmax = a.v.at(-1), courbe = [];
      for (let v = 0; v <= vmax + .001; v += vmax / 40) courbe.push([X(v), Y(a.k * v * v)]);
      svg.append(chemin(courbe, c, {opacity: c === C.gris ? .75 : 1}));
      a.v.forEach((v, n) => { svg.append(rond(X(v), Y(a.f[n]), c, c === C.gris ? 3.8 : 4.8)); pts.push({x: X(v), y: Y(a.f[n]), couleur: c, titre: `${a.f[n]} mN`, detail: `${L(a.nom, a.en)}, ${L('à', 'at')} ${nombre(v, 1)} m/s`}); });
    });
    const v = 5.3, haut = Y(12.43 * v * v), bas = Y(6.67 * v * v);
    svg.append(s('path', {d: `M${X(v) - 5},${haut + 3}H${X(v) + 5}M${X(v)},${haut + 3}V${bas - 3}M${X(v) - 5},${bas - 3}H${X(v) + 5}`, stroke: C.marine, 'stroke-width': 1.5, fill: 'none'}));
    const m = (haut + bas) / 2, l = w < 460 ? 50 : 58;
    svg.append(s('rect', {x: X(v) - l / 2, y: m - 14, width: l, height: 27, rx: 3, fill: C.marine}));
    const t = texte(X(v), m + 5, '−' + pc(46), 'middle'); t.style.cssText = `fill:#fff;font-weight:640;font-size:${w < 460 ? 13.5 : 15}px`; svg.append(t);
    svg.append(texte(X(5.75), Y(480), L('2 pièces jaunes', '2 yellow parts'), 'end', 'fort'), w < 330 ? texte(w, Y(112), L('Ensemble vert', 'Green assembly'), 'end', 'fort') : texte(X(6.35), Y(w < 460 ? 205 : 236), L('Ensemble vert', 'Green assembly'), 'start', 'fort'), texte(X(7.4), Y(420), w < 460 ? L('mixtes', 'mixed') : L('Assemblages', 'Mixed'), 'start'), texte(X(7.4), Y(420) + 17, w < 460 ? '' : L('mixtes', 'assemblies'), 'start'));
    survol(boite, svg, pts);
  },

  rheologie(boite, w) {
    const R = D.rheologie, theorie = c => R.table * (R.exemple / R.table) ** (c / 2);      // droite sur une échelle logarithmique, de l'eau à la valeur donnée à 2 %
    const f = cadre(boite, w, {h: 400, g: 36, d: w < 460 ? 20 : 30, x: {dom: [w < 460 ? -.13 : -.07, .95]}, y: {dom: [0, 17]}, gx: [0, .3, .6, .9], gy: [0, 4, 8, 12, 16], tx: v => v ? pc(nombre(v)) : L('eau', 'water')}), {X, Y, svg} = f, pts = [], gels = R.gels.slice(1);
    const zone = [...R.gels.map(([c, v]) => [X(c), Y(enlever(v))]), ...R.gels.map(([c, v]) => [X(c), Y(diviser(v))]).reverse()];
    svg.append(s('path', {d: 'M' + zone.map(p => p.map(n => n.toFixed(1)).join(',')).join('L') + 'Z', fill: C.mesure, opacity: .13}));
    for (const [c, v] of gels) svg.append(s('line', {x1: X(c), x2: X(c), y1: Y(enlever(v)) + 4, y2: Y(diviser(v)) - 4, stroke: C.mesure, 'stroke-width': 8, 'stroke-linecap': 'round'}), texte(X(c), Y(enlever(v)) - 12, nombre(enlever(v), 1), 'middle', 'fort'), texte(X(c), Y(diviser(v)) + 21, nombre(diviser(v), 1), 'middle', 'fort'));
    const courbe = Array.from({length: 46}, (_, n) => [X(n / 50), Y(theorie(n / 50))]);
    svg.append(chemin(courbe, '#fff', {'stroke-width': 6}), chemin(courbe, C.marine, {'stroke-width': 2.8}));
    svg.append(chemin(R.gels.map(([c, v]) => [X(c), Y(v)]), C.gris, {'stroke-width': 2.2, 'stroke-dasharray': '1 7'}));
    for (const [c, v] of R.gels) {
      const nom = gel(c);
      svg.append(s('circle', {cx: X(c), cy: Y(v), r: 5.5, fill: '#fff', stroke: C.gris, 'stroke-width': 2.5}), texte(X(c) - 13, Y(v) - 12, nombre(v), 'middle'), rond(X(c), Y(theorie(c)), C.marine, c ? 5 : 7));
      pts.push({x: X(c), y: Y(v), couleur: C.gris, titre: `${nombre(v)} mPa·s ${L('affiché', 'displayed')}`, detail: nom}, {x: X(c), y: Y(theorie(c)), couleur: C.marine, titre: c ? `${L('environ', 'about')} ${nombre(Math.round(theorie(c)))} mPa·s` : `${nombre(R.table)} mPa·s`, detail: `${nom}, ${c ? L('théorie', 'theory') : L('valeur des tables', 'table value')}`});
      if (c) pts.push({x: X(c), y: Y((enlever(v) + diviser(v)) / 2), couleur: C.mesure, titre: `${nombre(diviser(v), 1)} ${L('à', 'to')} ${nombre(enlever(v), 1)} mPa·s`, detail: `${nom}, ${L('corrigé', 'corrected')}`});
    }
    legende(boite, [['cercle', C.gris, L('Affiché par l’appareil', 'Shown by the device')], ['bande', '#EFA9A2', L('Zone corrigée grâce à l’eau', 'Zone corrected using water')], ['ligne', C.marine, L('Théorie, exemple d’une HEC', 'Theory, example of one HEC')]]);
    survol(boite, svg, pts);
  },

  vegard(boite, w) {
    const f = cadre(boite, w, {h: 360, g: 40, d: 22, x: {dom: [0, 100]}, y: {dom: [6.25, 6.65]}, gx: [0, 20, 40, 60, 80, 100], gy: [6.3, 6.4, 6.5, 6.6], tx: pc, ty: v => nombre(v, 1)});
    const {X, Y, svg, h, bas} = f, V = D.vegard, sol = h - bas, a = x => V.kcl + (V.kbr - V.kcl) * x / 100;
    svg.append(chemin([[X(0), Y(V.kcl)], [X(100), Y(V.kbr)]], C.marine));
    const chute = (x, c, pointille) => svg.append(s('line', {x1: X(x), x2: X(x), y1: Y(a(x)), y2: sol, stroke: c, 'stroke-width': 1.5, 'stroke-dasharray': pointille ? '6 4' : 'none'}));
    chute(V.reference, C.marine, true); chute(V.n4[0], C.mesure); chute(V.n5[0], C.mesure);
    svg.append(rond(X(0), Y(V.kcl), C.marine, 6), rond(X(100), Y(V.kbr), C.marine, 6), s('rect', {x: X(60) - 2, y: Y(a(60)) - 12, width: 4, height: 24, rx: 2, fill: C.marine}), rond(X(V.n4[0]), Y(V.n4[1]), C.mesure, 6.5), rond(X(V.n5[0]), Y(V.n5[1]), C.mesure, 6.5));
    svg.append(texte(X(0) + 12, Y(V.kcl) + 22, 'KCl', 'start', 'fort'), texte(X(100) - 8, Y(V.kbr) - 14, 'KBr', 'end', 'fort'), texte(X(46) - 10, Y(6.43) - 12, solution(4) + L(' : 46 %', ': 46%'), 'end', 'fort'), texte(X(54) - 10, Y(6.455) - 34, w < 330 ? L('n° 5 : 54 %', 'no. 5: 54%') : solution(5) + L(' : 54 %', ': 54%'), 'end', 'fort'), texte(X(60) + 10, Y(6.35), L('Référence', 'Reference'), 'start'), texte(X(60) + 10, Y(6.35) + 17, L('n° 5 : 60 %', 'no. 5: 60%'), 'start'));
    survol(boite, svg, [[0, V.kcl, 'KCl'], [46, 6.43, solution(4)], [54, 6.455, solution(5)], [100, V.kbr, 'KBr']].map(([x, y, n]) => ({x: X(x), y: Y(y), couleur: C.marine, titre: `${nombre(y, 3)} Å`, detail: `${n}, ${L(`${x} % de brome`, `${x}% bromine`)}`})));
  },

  infrarouge(boite, w) {
    const etroit = w < 560, h = etroit ? 340 : 400, g = 40, d = 10;
    const u = n => n > 2000 ? (4000 - n) / 2000 * .42 : .42 + (2000 - n) / 1400 * .58;      // échelle étirée sous 2000 cm-1
    const f = cadre(boite, w, {h, g, d, haut: 20, x: {dom: [0, 1]}, y: {dom: [etroit ? -12 : -18, 100]}, gx: [], gy: [0, 25, 50, 75, 100]});
    const {Y, svg} = f, X = n => g + u(n) * (w - d - g), sol = h - 34;
    for (const n of etroit ? [4000, 2000, 1600, 1200, 800] : [4000, 3600, 3200, 2800, 2400, 2000, 1800, 1600, 1400, 1200, 1000, 800, 600]) svg.append(s('line', {x1: X(n), x2: X(n), y1: sol, y2: sol + 6, stroke: C.axe}), texte(X(n), sol + 22, onde(n), n === 600 ? 'end' : n === 4000 ? 'start' : 'middle'));
    svg.append(chemin(D.infrarouge.map(p => [X(p[0]), Y(p[1])]), C.mesure, {'stroke-width': 1.9}));
    const fil = (n, y1, y2) => svg.append(s('line', {x1: X(n), x2: X(n), y1: Y(y1), y2: Y(y2), stroke: C.marine, 'stroke-width': 1.5}));
    fil(1713, 16, 2); fil(1237, 10, 2); fil(1088, 13, 2); fil(723, 10, 2);
    svg.append(s('line', {x1: X(1237), x2: X(1088), y1: Y(2), y2: Y(2), stroke: C.marine, 'stroke-width': 1.5}));
    const co = (X(1237) + X(1088)) / 2;
    svg.append(texte(X(1713), Y(0) + 18, 'C=O', 'middle', 'fort'), texte(co, Y(0) + 18, 'C–O', 'middle', 'fort'), texte(w - d, Y(0) + 18, etroit ? L('cycle', 'ring') : L('cycle aromatique', 'aromatic ring'), 'end', 'fort'));
    if (!etroit) svg.append(texte(X(1713), Y(0) + 36, onde(1713), 'middle'), texte(co, Y(0) + 36, `${onde(1237)} ${L('et', 'and')} ${onde(1088)}`, 'middle'), texte(w - d, Y(0) + 36, '723', 'end'));
    svg.append(texte(X(2362) + 12, Y(100) + 14, L('CO₂ de l’air', 'CO₂ from the air'), 'start'), texte(X(2926), Y(61) + 20, 'C–H', 'middle'));
    survol(boite, svg, [[2926, 60.9, 'C–H'], [2362, 98.7, L('CO₂ de l’air', 'CO₂ from the air')], [1713, 17.3, L('Liaison C=O', 'C=O bond')], [1237, 11.6, L('Liaison C–O', 'C–O bond')], [1088, 14.8, L('Liaison C–O', 'C–O bond')], [723, 11.9, L('Cycle aromatique', 'Aromatic ring')]].map(([n, t, nom]) => ({x: X(n), y: Y(t), couleur: C.marine, titre: nom, detail: `${onde(n)} cm⁻¹`})));
  },

  pompe(boite, w) {
    const f = cadre(boite, w, {h: 330, g: 34, d: 18, x: {dom: [.4, 1300], log: true}, y: {dom: [0, 16]}, gx: [.5, 1, 10, 100, 1000], gy: [0, 5, 10, 15]});
    const {X, Y, svg} = f;
    svg.append(chemin(D.pompe.map(([p, q]) => [X(p), Y(q)]), C.compare));
    for (const [p, q] of D.pompe) svg.append(rond(X(p), Y(q), C.compare, 5));
    svg.append(texte(X(1000), Y(15) - 14, L('15 m³/h à l’air libre', '15 m³/h in open air'), 'end', 'fort'), texte(X(1) + 14, Y(5) + 5, L('5 m³/h à 1 mbar', '5 m³/h at 1 mbar'), 'start', 'fort'));
    survol(boite, svg, D.pompe.map(([p, q]) => ({x: X(p), y: Y(q), couleur: C.compare, titre: `${nombre(q)} m³/h`, detail: `${L('à', 'at')} ${nombre(p)} mbar`})));
  },

  sphere(boite, w) {
    const f = cadre(boite, w, {h: 300, g: 40, d: 16, x: {dom: [1.5, 8]}, y: {dom: [0, .6]}, gx: [2, 3, 4, 5, 6, 7, 8], gy: [0, .2, .4, .6], ty: v => nombre(v, 1)});
    const {X, Y, svg} = f, S = D.sphere;
    svg.append(s('line', {x1: X(1.5), x2: X(8), y1: Y(S.table), y2: Y(S.table), stroke: C.marine, 'stroke-width': 2.5}), texte(X(8), Y(S.table) - 10, L('Référence : 0,47', 'Reference: 0.47'), 'end', 'fort'));
    svg.append(s('line', {x1: X(1.5), x2: X(8), y1: Y(.413), y2: Y(.413), stroke: C.mesure, 'stroke-width': 1.5, 'stroke-dasharray': '6 5'}), texte(X(8), Y(.413) + 40, L('Moyenne mesurée : 0,41', 'Measured mean: 0.41'), 'end', 'fort'));
    S.v.forEach((v, i) => svg.append(rond(X(v), Y(S.cx[i]), C.mesure, 5.5)));
    survol(boite, svg, S.v.map((v, i) => ({x: X(v), y: Y(S.cx[i]), couleur: C.mesure, titre: nombre(S.cx[i], 2), detail: `${L('à', 'at')} ${nombre(v, 1)} m/s, ${S.f[i]} mN`})));
  },

  sobriete(boite, w) {
    const v = D.energie.sobriete;
    barres(boite, w, 100, [{nom: L('En 2018-2019', 'In 2018-2019'), parts: [[100, C.gris, '100', '#0F1E35']]}, {nom: L('Un an après le plan', 'One year after the plan'), resultat: pct(v, 100), parts: [[v, C.mesure, nombre(v)], [100 - v]]}]);
  },

  pac(boite, w) {
    const [e, a] = D.energie.pac;
    barres(boite, w, e + a, [{nom: L('Radiateur électrique', 'Electric heater'), resultat: `${nombre(e)} kWh`, parts: [[e, C.marine, L('électricité', 'electricity')]]}, {nom: L('Pompe à chaleur', 'Heat pump'), resultat: `${nombre(e + a)} kWh`, parts: [[e, C.marine, L('électricité', 'electricity')], [a, C.mesure, L('pris dans l’air', 'taken from the air')]]}]);
  },

  scenarios(boite, w) {
    const {technique2050: t, sobriete2050: b} = D.energie;
    barres(boite, w, 100, [{nom: L('En 2015', 'In 2015'), parts: [[100, C.gris, '100', '#0F1E35']]}, {nom: L('En 2050, technique d’abord', 'In 2050, technology first'), resultat: pct(t, 100), parts: [[t, C.marine, nombre(t)], [100 - t]]}, {nom: L('En 2050, sobriété d’abord', 'In 2050, sufficiency first'), resultat: pct(b, 100), parts: [[b, C.marine, nombre(b)], [100 - b]]}]);
  },

  tri(boite, w) {
    const V = D.tri.valeurs, f = cadre(boite, w, {h: 330, g: 36, d: 6, x: {dom: [0, V.length]}, y: {dom: [0, 104]}, gx: [], gy: [0, 25, 50, 75, 100]}), {X, Y, svg, h, bas} = f, l = (X(1) - X(0)) - 6;
    V.forEach((v, i) => {
      const hors = v > D.tri.seuil;
      svg.append(s('path', {d: `M${X(i) + 3},${h - bas}V${Y(v) + 4}q0,-4 4,-4h${l - 8}q4,0 4,4V${h - bas}Z`, fill: hors ? C.mesure : C.gris}));
      if (hors || w > 520) svg.append(texte(X(i) + 3 + l / 2, Y(v) - 8, nombre(v, w < 420 ? 0 : 1), 'middle', hors ? 'fort' : ''));
    });
    svg.append(s('line', {x1: X(0), x2: X(10), y1: Y(50), y2: Y(50), stroke: C.marine, 'stroke-width': 2, 'stroke-dasharray': '7 5'}), texte(X(0) + 4, Y(50) - 10, L('Seuil : 50', 'Threshold: 50'), 'start', 'fort'), texte(X(2.5), h - 10, L('conservées', 'kept'), 'middle'), texte(X(7.5), h - 10, L('hors tolérance', 'out of tolerance'), 'middle', 'fort'));
    survol(boite, svg, V.map((v, i) => ({x: X(i + .5), y: Y(v), couleur: C.marine, titre: nombre(v, 4), detail: v > 50 ? L('hors tolérance', 'out of tolerance') : L('sous le seuil', 'below the threshold')})));
  },

  tension(boite, w) {
    const f = cadre(boite, w, {h: 380, g: 36, d: 20, x: {dom: [0, 100]}, y: {dom: [40, 68]}, gx: [0, 20, 40, 60, 80, 100], gy: [40, 45, 50, 55, 60, 65], tx: pc}), {X, Y, svg, h, bas} = f, T = D.tension, e = T.eau[1], g = T.glycol[1], i = T.inconnu[1], sol = h - bas;
    svg.append(chemin([[X(0), Y(e)], [X(100), Y(g)]], C.marine, {'stroke-width': 2.5}));
    svg.append(s('path', {d: `M${X(0)},${Y(i)}H${X(T.calcul)}V${sol}`, stroke: C.mesure, 'stroke-width': 1.8, 'stroke-dasharray': '6 5', fill: 'none'}));
    svg.append(s('path', {d: `M${X(T.lu) - 6},${sol + 1}h12l-6,-11z`, fill: C.marine}));
    svg.append(rond(X(0), Y(e), C.marine, 6.5), rond(X(100), Y(g), C.marine, 6.5), rond(X(T.calcul), Y(i), C.mesure, 7.5));
    svg.append(texte(X(0) + 14, Y(e) - 6, L('Eau : 62,8', 'Water: 62.8'), 'start', 'fort'), texte(X(100) + (w < 420 ? 16 : 0), Y(g) + 26, w < 420 ? L('Glycol : 45,3', 'Glycol: 45.3') : L('Éthylène-glycol : 45,3', 'Ethylene glycol: 45.3'), 'end', 'fort'), texte(X(T.calcul) + 12, Y(i) - 8, w < 420 ? nombre(50.3) : L('Mélange inconnu : 50,3', 'Unknown mixture: 50.3'), 'start', 'fort'));
    svg.append(texte(X(T.lu) - 10, sol - 26, L('lu : 67,5 %', 'read: 67.5%'), 'end', 'fort'), texte(X(T.calcul) + 9, sol - 12, w < 420 ? pc(nombre(71.6)) : L('calculé : 71,6 %', 'calculated: 71.6%'), 'start', 'fort'));
    survol(boite, svg, [[0, e, eau()], [T.calcul, i, inconnu()], [100, g, glycol()]].map(([x, y, n]) => ({x: X(x), y: Y(y), couleur: C.marine, titre: `${nombre(y, 2)} mN/m`, detail: `${n}, ${L('moyenne de trois essais', 'average of three tests')}`})));
  },

  diffracto(boite, w) {
    const g = w < 460 ? 66 : 96, pas = 78, h = pas * 4 + 40, X = a => g + (a - 20) / 80 * (w - g - 8), svg = s('svg', {viewBox: `0 0 ${w} ${h}`, height: h, 'aria-hidden': 'true'}), R = D.diffracto, pts = [];
    [['KCl', R.kcl, C.marine, 0], [w < 460 ? L('N° 4', 'No. 4') : solution(4), R.n4, C.mesure, 46], [w < 460 ? L('N° 5', 'No. 5') : solution(5), R.n5, C.mesure, 54], ['KBr', R.kbr, C.marine, 100]].forEach(([nom, l, c, b], i) => {
      const y = pas * (i + 1) - 6;
      svg.append(s('line', {x1: g, x2: w - 8, y1: y, y2: y, stroke: C.gris}), texte(0, y - 22, nom, 'start', 'fort'), texte(0, y - 4, `${pc(b)} ${w < 460 ? 'Br' : L('de Br', 'Br')}`, 'start'));
      if (!i) for (const a of R.absentes) svg.append(s('line', {x1: X(a), x2: X(a), y1: y, y2: y - 52, stroke: C.marine, 'stroke-width': 1.5, 'stroke-dasharray': '3 4'}));
      for (const a of l) { svg.append(s('line', {x1: X(a), x2: X(a), y1: y, y2: y - 52, stroke: c, 'stroke-width': 3})); pts.push({x: X(a), y: y - 26, couleur: c, titre: `${nombre(a, 1)}°`, detail: nom}); }
    });
    for (const a of [20, 40, 60, 80, 100]) svg.append(s('line', {x1: X(a), x2: X(a), y1: h - 40, y2: h - 34, stroke: C.axe}), texte(X(a), h - 16, a + '°', a === 100 ? 'end' : 'middle'));
    boite.replaceChildren(svg);
    legende(boite, [['tirets', C.marine, L('Raies absentes de KCl', 'Lines missing for KCl')]]);
    survol(boite, svg, pts);
  },

  curie(boite, w) {
    const h = 300, svg = s('svg', {viewBox: `0 0 ${w} ${h}`, height: h, 'aria-hidden': 'true'}), g = 12, X = t => g + t * (w - g - 12), sol = 262, b = 150;
    svg.append(s('line', {x1: g, x2: w - 12, y1: sol, y2: sol, stroke: C.axe}), s('line', {x1: g, x2: g, y1: 20, y2: sol, stroke: C.axe}), texte(w - 12, sol + 22, L('temps, pendant la chauffe', 'time, while heating'), 'end'), texte(g + 8, 26, L('masse apparente', 'apparent mass'), 'start'));
    svg.append(s('rect', {x: X(.6), y: 38, width: X(.67) - X(.6), height: sol - 38, fill: C.mesure, opacity: .1}), texte(X(.585), 60, '348 °C', 'end', 'fort'));
    for (const [c, y] of [['#1B6B4F', 62], [C.mesure, 104], [C.marine, 226]]) svg.append(chemin([[X(.02), b], [X(.6), b], [X(.67), y], [X(.9), y], [X(.93), sol - 8]], c, {'stroke-width': 2.6}));
    svg.append(texte(X(.67) + 4, 52, L('Deux aimants', 'Two magnets'), 'start', 'fort'), texte(X(.67) + 4, 94, L('Référence', 'Reference'), 'start', 'fort'), texte(X(.58), 230, w < 400 ? L('Un par côté', 'One per side') : L('Un de chaque côté', 'One on each side'), 'end', 'fort'));
    boite.replaceChildren(svg);
  },

  incertitude(boite, w) {
    const h = 250, svg = s('svg', {viewBox: `0 0 ${w} ${h}`, height: h, 'aria-hidden': 'true'}), X = v => 20 + v * (w - 40), y = 176, m = .5, U = .27;
    svg.append(s('rect', {x: X(m - U), y: 40, width: X(m + U) - X(m - U), height: y - 40, fill: C.compare, opacity: .15}));
    svg.append(s('line', {x1: X(0), x2: X(1), y1: y, y2: y, stroke: C.marine, 'stroke-width': 2}));
    for (let i = 0; i <= 40; i++) svg.append(s('line', {x1: X(i / 40), x2: X(i / 40), y1: y, y2: y + (i % 10 ? i % 5 ? 7 : 11 : 16), stroke: C.marine, 'stroke-width': i % 10 ? 1 : 1.8}));
    for (const [v, r] of [[.31, 0], [.38, 0], [.43, 0], [.46, 1], [.5, 0], [.505, 1], [.55, 0], [.57, 1], [.62, 0], [.675, 0]]) svg.append(rond(X(v), y - 16 - r * 20, C.mesure, 7));
    svg.append(s('line', {x1: X(m), x2: X(m), y1: 40, y2: y, stroke: C.marine, 'stroke-width': 2}));
    svg.append(s('path', {d: `M${X(m - U)},52H${X(m + U)}M${X(m - U) + 8},46l-8,6 8,6M${X(m + U) - 8},46l8,6 -8,6`, stroke: C.marine, 'stroke-width': 1.6, fill: 'none'}));
    svg.append(texte(X(m), 28, L('moyenne X', 'mean X'), 'middle', 'fort'), texte(X(m - U / 2), 74, '− U', 'middle', 'fort'), texte(X(m + U / 2), 74, '+ U', 'middle', 'fort'), texte(X(m), y + 42, L('dix relevés de la même cote', 'ten readings of the same dimension'), 'middle'));
    boite.replaceChildren(svg);
  },

  profil(boite, w) {
    const h = 220, svg = s('svg', {viewBox: `0 0 ${w} ${h}`, height: h, 'aria-hidden': 'true'}), X = v => 16 + v * (w - 32), th = x => 152 - 700 * (.2969 * Math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x ** 3 - .1036 * x ** 4);
    const N = 60, P = Array.from({length: N + 1}, (_, i) => i / N);
    svg.append(s('path', {d: 'M' + P.map(x => `${X(x)},${th(x) - 13}`).join('L') + 'L' + [...P].reverse().map(x => `${X(x)},${th(x) + 13}`).join('L') + 'Z', fill: C.compare, opacity: .16}));
    svg.append(chemin(P.map(x => [X(x), th(x)]), C.marine, {'stroke-width': 2.4}));
    const e = x => 24 * Math.exp(-(((x - .4) / .06) ** 2)) - (x > .68 ? 95 * (x - .68) ** 1.25 : 0);
    for (let i = 1; i < 18; i++) { const x = i / 18, y = th(x) - e(x); svg.append(s('line', {x1: X(x), x2: X(x), y1: th(x), y2: y, stroke: C.mesure, 'stroke-width': 1.5}), rond(X(x), y, Math.abs(e(x)) > 13 ? C.mesure : '#E58A80', Math.abs(e(x)) > 13 ? 6 : 4.5)); }
    svg.append(texte(X(.4), th(.4) - 42, L('ondulation', 'ripple'), 'middle', 'fort'), texte(X(.97), th(.95) + 50, L('affaissement', 'sag'), 'end', 'fort'));
    boite.replaceChildren(svg);
    legende(boite, [['ligne', C.marine, L('Profil théorique', 'Theoretical profile')], ['bande', '#D8E3F0', L('Tolérance', 'Tolerance')], ['rond', C.mesure, L('Points relevés', 'Measured points')]]);
  },

  traction(boite, w) {
    const h = 340, svg = s('svg', {viewBox: `0 0 ${w} ${h}`, height: h, 'aria-hidden': 'true'}), X = v => 40 + v * (w - 60), Y = v => 290 - v * 236;
    svg.append(s('path', {d: `M40,30V290H${w - 14}`, stroke: C.axe, 'stroke-width': 1.5, fill: 'none'}), texte(48, 34, L('contrainte σ', 'stress σ'), 'start'), texte(w - 14, 312, L('déformation ε', 'strain ε'), 'end'));
    const pl = Array.from({length: 40}, (_, i) => { const x = .13 + i / 39 * .73; const u = (x - .13) / .52; return [X(x), Y(x < .65 ? .6 + .36 * (1 - (1 - u) ** 2.4) : .96 - .15 * ((x - .65) / .21) ** 1.7)]; });
    svg.append(chemin([[X(0), Y(0)], [X(.13), Y(.6)], ...pl], C.mesure, {'stroke-width': 3}));
    const pt = (x, y, c) => svg.append(rond(X(x), Y(y), c, 6.5));
    svg.append(s('path', {d: `M40,${Y(.6)}H${X(.13)}M40,${Y(.96)}H${X(.65)}M${X(.86)},${Y(.81)}V290`, stroke: C.marine, 'stroke-width': 1.3, 'stroke-dasharray': '5 5', fill: 'none'}));
    pt(.13, .6, C.marine); pt(.65, .96, C.marine); pt(.86, .81, C.marine);
    svg.append(texte(32, Y(.6) + 5, 'Re', 'end', 'fort'), texte(32, Y(.96) + 5, 'Rm', 'end', 'fort'), texte(X(.86) - 9, 280, L('A %', 'A%'), 'end', 'fort'), texte(X(.86) + 12, Y(.81) + 5, w < 420 ? '' : L('rupture', 'failure'), 'start', 'fort'), texte(X(.07) + 12, Y(.26), L('pente E', 'slope E'), 'start', 'fort'));
    boite.replaceChildren(svg);
  },

  leds(boite, w) {
    const h = 236, g = w < 420 ? 74 : 92, svg = s('svg', {viewBox: `0 0 ${w} ${h}`, height: h, 'aria-hidden': 'true'}), X = t => g + t / 12 * (w - g - 10);
    [[3, '#D2382B', 0], [4, '#C98A1B', 2], [5, '#1B6B4F', 4]].forEach(([n, c, d], i) => {
      const y = 58 + i * 60; let t = `M${X(0)},${y}`;
      for (const k of [0, 6]) { t += `H${X(k + d)}V${y - 34}H${X(k + d + 1)}V${y}`; svg.append(s('rect', {x: X(k + d), y: y - 34, width: X(1) - X(0), height: 34, fill: c, opacity: .3})); }
      svg.append(s('path', {d: t + `H${X(12)}`, stroke: c, 'stroke-width': 2.5, fill: 'none', 'stroke-linejoin': 'round'}), texte(0, y - 12, `${L('Broche', 'Pin')} ${n}`, 'start', 'fort'));
    });
    for (let t = 0; t <= 12; t += w < 330 ? 4 : 2) svg.append(s('line', {x1: X(t), x2: X(t), y1: 186, y2: 192, stroke: C.axe}), texte(X(t), 210, t + (t === 12 ? ' s' : ''), t === 12 ? 'end' : 'middle'));
    svg.append(s('line', {x1: X(0), x2: X(12), y1: 186, y2: 186, stroke: C.axe}));
    boite.replaceChildren(svg);
  },

  tunnel(boite, w) {
    const h = 320, svg = s('svg', {viewBox: `0 0 ${w} ${h}`, height: h, 'aria-hidden': 'true'}), c = w * .42, r = 21, rang = (y, x0, o) => { for (let x = x0 - Math.floor((x0 - r) / (2 * r)) * 2 * r; x + r <= w; x += 2 * r) svg.append(s('circle', {cx: x, cy: y, r: r - 1, fill: C.compare, opacity: o})); };
    rang(262, c, 1); rang(298, c + r, .55);
    svg.append(s('path', {d: `M${c - 62},14H${c + 62}L${c + 12},186a12,12 0 0 1 -24,0Z`, fill: C.marine}), s('circle', {cx: c, cy: 198, r: 13, fill: C.marine}));
    for (let i = 0; i < 4; i++) svg.append(s('circle', {cx: c, cy: 219 + i * 7.4, r: 2.6, fill: C.mesure}));
    const t = c + 76;
    svg.append(s('path', {d: `M${t - 8},211V241M${t - 13},211h10M${t - 13},241h10`, stroke: C.marine, 'stroke-width': 1.6, fill: 'none'}));
    svg.append(texte(t + 2, 215, L('quelques', 'a few'), 'start', 'fort'), texte(t + 2, 232, 'ångströms', 'start', 'fort'), texte(c + 58, 60, w < 300 ? L('pointe', 'tip') : L('pointe métallique', 'metal tip'), 'start', 'fort'), texte(c - 30, 226, w < 300 ? L('courant', 'current') : L('courant tunnel', 'tunnel current'), 'end', 'fort'));
    svg.append(s('rect', {x: 0, y: 312, width: w, height: 8, fill: '#fff', opacity: 0}));
    boite.replaceChildren(svg);
  },

  formes(boite, w) {
    const h = 230, svg = s('svg', {viewBox: `0 0 ${w} ${h}`, height: h, 'aria-hidden': 'true'}), q = w / 4, y = 150;
    svg.append(s('circle', {cx: q * .8, cy: y - 58, r: Math.min(58, q * .62), fill: C.compare}), s('circle', {cx: q * 1.62, cy: y - 20, r: 20, fill: C.compare}));
    const c = Math.min(116, q * 1.2, w - q * 2.25 - 56); svg.append(s('rect', {x: q * 2.25, y: y - c, width: c, height: c, fill: C.mesure}), s('rect', {x: q * 2.25 + c + 16, y: y - 38, width: 38, height: 38, fill: C.mesure}));
    const a = texte(q * 1.05, y + 40, 'C = 1', 'middle', 'fort'), b = texte(q * 2.25 + (c + 54) / 2, y + 40, 'C = ' + nombre(.785), 'middle', 'fort'); a.style.fontSize = b.style.fontSize = '22px';
    svg.append(a, b, texte(q * 1.05, y + 64, L('disques', 'discs'), 'middle'), texte(q * 2.25 + (c + 54) / 2, y + 64, L('carrés', 'squares'), 'middle'));
    boite.replaceChildren(svg);
  }
};

function legende(boite, entrees) {
  const l = document.createElement('p'); l.className = 'legende-graphe';
  for (const [forme, c, nom] of entrees) {
    const e = document.createElement('span'), m = document.createElement('i');
    m.style.cssText = {rond: `background:${c};width:13px;height:13px;border-radius:50%`, cercle: `border:2.5px solid ${c};width:13px;height:13px;border-radius:50%`, trait: `background:${c};width:4px;height:18px;border-radius:2px`, ligne: `background:${c};width:24px;height:3px;border-radius:2px`, bande: `background:${c};width:24px;height:14px`, tirets: `border-left:2px dashed ${c};width:0;height:18px`}[forme];
    e.append(m, nom); l.append(e);
  }
  boite.append(l);
}

/* chaque graphe est redessiné à la largeur de sa case */
const guet = new ResizeObserver(entrees => { for (const {target, contentRect} of entrees) {
  const w = Math.round(contentRect.width);
  if (w > 0 && target.largeur !== w) { target.largeur = w; dessiner(target); }
}});
const dessiner = b => (b.dessine ?? dessins[b.dataset.graphe])(b, b.largeur);
for (const b of $$('.dessin[data-graphe]')) guet.observe(b);
suivre.push(() => { for (const b of $$('.dessin')) if (b.largeur) dessiner(b); });
