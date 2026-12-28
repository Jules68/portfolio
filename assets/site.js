/* Portfolio Jules Brice : navigation, onglets, réglet, essais interactifs et langue */
{
const racine = document.documentElement;
const typo = t => (LANGUE === 'en' ? t : t.replace(/ ([:;?!%])/g, '\u00a0$1')).replaceAll("'", '’').replace(/(\d) (?=°C|MPa|V\b|kΩ|N\b|points)/g, '$1\u00a0');

/* ---------- Onglets : années, compétences, expériences, essais ---------- */
const boutons = $$('[role=tab]'), panneau = b => document.getElementById(b.getAttribute('aria-controls'));
function choisir(b) {
  for (const a of $$('[role=tab]', b.closest('[role=tablist]'))) {
    const oui = a === b;
    a.setAttribute('aria-selected', oui); a.tabIndex = oui ? 0 : -1; panneau(a).hidden = !oui;
  }
}
for (const liste of $$('[role=tablist]')) {
  const l = $$('[role=tab]', liste);
  choisir(liste.classList.contains('choix-annee') ? l.at(-1) : l[0]);
  liste.addEventListener('keydown', e => {
    const i = l.indexOf(document.activeElement), n = {ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: l.length - 1}[e.key];
    if (i < 0 || n === undefined) return;
    e.preventDefault(); const b = l[(n + l.length) % l.length]; b.focus(); b.click();
  });
}
/* ouvre les onglets qui cachent un élément et renvoie l'endroit où se placer */
function devoiler(cible) {
  let ici = cible;
  for (let p = cible.closest('[role=tabpanel]'); p; p = p.parentElement.closest('[role=tabpanel]')) {
    const b = document.getElementById(p.getAttribute('aria-labelledby')); choisir(b);
    if (p === cible) ici = b.closest('[role=tablist]');
  }
  return ici;
}

/* ---------- Une vue à la fois : accueil, une page par TP ---------- */
const barre = $('.barre'), bouton = $('.menu-bouton'), accueil = $('#accueil');
const memoire = {};              // position de lecture de chaque adresse, pour le bouton retour
let ancre = location.hash, parClic = false, vue = null, sections = [];
history.scrollRestoration = 'manual';

let passage = 0, geste = false;
for (const e of ['touchstart', 'wheel', 'keydown', 'mousedown', 'click']) addEventListener(e, () => { geste = true; }, {passive: true, capture: true});
const titrer = () => { document.title = (vue === accueil ? '' : $('h1', vue).textContent + ', ') + 'Portfolio Jules Brice'; };
function aller(hash, position, lien) {
  const cible = hash.length > 1 ? document.getElementById(hash.slice(1)) : null;
  const suivante = cible ? cible.closest('.vue') ?? vue ?? accueil : accueil, change = suivante !== vue;
  const placer = () => {
    if (position !== undefined) scrollTo(0, position);
    else if (lien) lien.scrollIntoView({block: 'center'});      // la langue a changé entre-temps : la position notée ne vaut plus rien, on retrouve le lien
    else if (!cible || cible === vue) scrollTo(0, 0);
    else devoiler(cible).scrollIntoView({block: 'start'});
  };
  if (change) {
    if (vue && position === undefined) scrollTo(0, 0);        // remonter avant de changer de page : la nouvelle, plus courte, ne s'ouvre pas en bas
    vue?.classList.remove('active'); vue = suivante; vue.classList.add('active'); racine.dataset.vue = vue.id;
    titrer(); preparer();
  }
  placer();
  lien?.focus({preventScroll: true});
  marquer();
  /* sur téléphone, un défilement encore en cours peut déplacer la nouvelle page : on la replace, sauf si le lecteur a repris la main */
  if (change) { const n = ++passage; geste = false; for (const t of [50, 150, 300, 500]) setTimeout(() => { if (n === passage && !geste) placer(); }, t); }
  return suivante;
}

/* l'adresse garde la langue : un lien en ?lang=en ouvre le site en anglais. Une adresse qui contient autre chose n'est pas touchée */
const adresse = () => /^(\?lang=\w*)?$/.test(location.search) ? location.pathname + (LANGUE === 'en' ? '?lang=en' : '') + location.hash : location.href;

/* ---------- Flèche : revenir à la page précédente, là où on l'avait laissée ---------- */
const etapes = [];               // page, adresse et lien suivi à chaque étape de l'historique
let etape = history.state?.etape ?? 0;
function noter(n, page) {
  etape = n; etapes[n] = {...etapes[n], page, ancre};
  try { history.replaceState({etape: n}, '', adresse()); } catch {}
}
$('.retour').addEventListener('click', () => {
  const depart = vue, {annee, c} = vue.dataset; let n = etape - 1;
  while (etapes[n]?.page === vue) n--;                  // les titres d'une même page ne comptent pas
  const avant = etapes[n];
  fermer(); memoire[ancre] = scrollY;
  if (avant) history.go(n - etape);
  /* arrivée directe sur la page, ou historique bloqué : on passe par l'adresse */
  setTimeout(() => { if (vue === depart) location.hash = avant ? avant.ancre : c > 0 ? `#but${annee}-c${c}` : annee ? '#but' + annee : '#accueil'; }, avant ? 500 : 0);
});
addEventListener('click', e => {
  const t = e.target.closest('[role=tab]');
  if (t) {
    choisir(t);
    if (!t.closest('.galerie')) { memoire[ancre] = scrollY; try { history.replaceState(history.state, '', '#' + panneau(t).id); ancre = location.hash; noter(etape, vue); } catch {} }
    marquer(); return;
  }
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  if (a.classList.contains('evitement')) { e.preventDefault(); $('main').focus(); return; }
  fermer(); memoire[ancre] = scrollY; etapes[etape].lien = a;
  if (a.hash === location.hash) { e.preventDefault(); aller(a.hash); } else parClic = true;
});
/* popstate en plus de hashchange : entre deux étapes de langues différentes, l'adresse ne change pas seulement par son ancre */
for (const evenement of ['popstate', 'hashchange']) addEventListener(evenement, () => {
  if (location.hash === ancre) return;                  // l'autre évènement a déjà fait le travail
  const connue = history.state?.etape;                  // déjà vue : c'est un retour en arrière ou en avant
  if (!parClic) memoire[ancre] ??= scrollY;
  ancre = location.hash;
  const page = aller(ancre, parClic ? undefined : memoire[ancre], parClic ? null : etapes[connue]?.lien);
  parClic = false;
  if (connue === undefined) etapes.length = etape + 1;
  noter(connue ?? etape + 1, page);
});

const menu = ouvert => { barre.classList.toggle('ouvert', ouvert); bouton.setAttribute('aria-expanded', ouvert); $('span', bouton).textContent = ouvert ? L('Fermer', 'Close') : 'Menu'; };
const fermer = () => menu(false);
bouton.addEventListener('click', () => menu(!barre.classList.contains('ouvert')));
addEventListener('keydown', e => { if (e.key === 'Escape' && barre.classList.contains('ouvert')) { fermer(); bouton.focus(); } });

/* ---------- Où suis-je ? barre, menu et réglet gradué ---------- */
const reglet = $('.reglet'), liens = $$('.barre nav a[href^="#"]'), icis = $('.ici'), pied = $('#contact');
function preparer() {
  sections = $$('[data-nom]', vue); if (vue === accueil) sections.push(pied);
  reglet.style.setProperty('--n', sections.length);
  reglet.replaceChildren(...sections.map((s, i) => {
    const a = document.createElement('a'), n = document.createElement('span');
    a.href = '#' + s.id; a.style.setProperty('--y', i / sections.length); n.textContent = s.dataset.nom; a.append(n); return a;
  }));
}
function marquer() {
  const repere = innerHeight * .38, hauts = sections.map(s => s.getBoundingClientRect().top), max = racine.scrollHeight - innerHeight;
  let i = hauts.findLastIndex(h => h < repere); if (max - scrollY < 4) i = sections.length - 1;
  const bas = hauts[i + 1] ?? racine.scrollHeight - scrollY, p = i < 0 ? 0 : (i + Math.min(1, Math.max(0, (repere - hauts[i]) / (bas - hauts[i])))) / sections.length;
  reglet.style.setProperty('--p', max - scrollY < 4 ? 1 : p.toFixed(4));
  [...reglet.children].forEach((a, n) => n === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  barre.style.setProperty('--p', max > 0 ? Math.min(1, scrollY / max).toFixed(4) : 0);
  const id = vue === accueil ? sections[i]?.id : pied.getBoundingClientRect().top < repere ? 'contact' : vue.id === 'cv' ? 'cv' : 'but';
  for (const l of liens) l.hash === '#' + id ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current');
  const an = $('.choix-annee [aria-selected=true] b')?.textContent, nom = sections[i]?.dataset.nom;
  const but = L('BUT Mesures Physiques', 'BUT Physical Measurements');
  icis.textContent = vue === accueil ? (id === 'but' ? `${but}, ${an}` : nom ?? but) : vue.id === 'cv' ? L('Mon CV', 'My CV') : (vue.dataset.c === '0' ? L('Projet entreprise', 'Company project') : `BUT ${vue.dataset.annee}, ${L('compétence', 'skill')} ${vue.dataset.c}`) + (nom ? L(' : ', ': ') + nom.toLowerCase() : '');
}
let attente = false;
addEventListener('scroll', () => { if (!attente) { attente = true; requestAnimationFrame(() => { attente = false; marquer(); }); } }, {passive: true});
addEventListener('resize', marquer);

/* ---------- Dates : thermomètre et avancement de l'année ---------- */
{
  const j = new Date(), mois = (j.getFullYear() - 2025) * 12 + j.getMonth() + (j.getDate() - 1) / 31;
  const jour = Math.max(0, Math.min(47, mois)), t = $('.thermo');
  t.style.setProperty('--jour', jour.toFixed(2)); $('.jour', t).style.setProperty('--m', jour.toFixed(2));
  $('.annees').style.setProperty('--an', Math.max(.05, Math.min(1, (mois - 20) / 10)).toFixed(3));      // de septembre 2026 à fin juin 2027
}

/* ---------- Conforme ou non : écart comparé à l'EMT ---------- */
{
  const lecture = $('#lecture'), sortie = $('#decision');
  const dire = () => {
    const v = +lecture.value, e = Math.round((v - 37) * 100) / 100, a = Math.abs(e), signe = e > 0 ? '+' : e < 0 ? '−' : '';
    const [etat, titre, suite] = a <= .25 ? ['ok', L('Conforme', 'Pass'), L('On ne touche à rien et on enregistre le résultat.', 'We leave the probe as it is and record the result.')]
      : a <= .5 ? ['ajuster', L('Conforme, mais à ajuster', 'Pass, but to be adjusted'), L("L'écart reste dans l'EMT, mais il dépasse le seuil d'ajustage : on règle la sonde avant qu'elle ne dérive.", 'The error is within the MPE, but above the adjustment threshold: we adjust the probe before it drifts.')]
      : ['non', L('Non conforme', 'Fail'), L("L'écart dépasse l'EMT : on le signale, on ajuste, puis on refait la série.", 'The error is above the MPE: we report it, adjust, then repeat the series.')];
    sortie.dataset.etat = etat; $('b', sortie).textContent = titre;
    $('span', sortie).textContent = typo(L(`La sonde affiche ${nombre(v, 2)} °C, soit un écart de ${signe}${nombre(a, 2)} °C. ${suite}`, `The probe reads ${nombre(v, 2)} °C, an error of ${signe}${nombre(a, 2)} °C. ${suite}`));
    lecture.setAttribute('aria-valuetext', `${nombre(v, 2)} ${L('degrés', 'degrees')}, ${titre}`);
  };
  lecture.addEventListener('input', dire);
  $('#verdict').addEventListener('submit', e => e.preventDefault());
  dire(); suivre.push(dire);
}

/* ---------- Essais des TP ---------- */
/* relie un curseur, un texte et un dessin ; le dessin est refait quand le curseur ou la largeur change */
function essai(curseur, sortie, boite, dire, dessiner) {
  const c = $(curseur), o = $(sortie), b = $(boite);
  const maj = () => { const [t, d, v = t] = dire(+c.value); $('b', o).textContent = typo(t); $('span', o).textContent = typo(d); c.setAttribute('aria-valuetext', typo(v)); };
  b.dessine = (cible, w) => dessiner(cible, w, +c.value);
  const refaire = () => { maj(); const w = b.largeur; if (w) dessiner(b, w, +c.value); };
  c.addEventListener('input', refaire); maj(); suivre.push(maj); guet.observe(b);
  return refaire;
}

/* Robot : suivi du bord d'une ligne, commande proportionnelle échantillonnée */
{
  const ligne = x => 9 * Math.sin(x / 100 * Math.PI * 2.1) + 4 * Math.sin(x / 100 * Math.PI * 5.2 + .6) - 4 * Math.sin(.6);
  const gain = k => .1 * 50 ** (k / 100);
  function rouler(K) {
    const P = [[0, 0]], dt = .01; let x = 0, y = 0, a = Math.atan(ligne(.1) / .1), w = 0, cmd = 0, t = 0, tk = 0, e2 = 0, n = 0, perdu = false;
    while (x < 100 && t < 13) {
      if (t >= tk) {
        const sx = x + 1.7 * Math.cos(a), sy = y + 1.7 * Math.sin(a), e = (sy - ligne(sx)) / Math.hypot(1, (ligne(sx + .05) - ligne(sx - .05)) / .1);
        cmd = -K * Math.max(-3.2, Math.min(3.2, e)); tk += .13; e2 += e * e; n++;
        if (Math.abs(e) > 6.5) { perdu = true; break; }
      }
      w += (cmd - w) * dt / .09; a += w * dt; x += 11 * Math.cos(a) * dt; y += 11 * Math.sin(a) * dt; t += dt; P.push([x, y]);
    }
    return {P, perdu, ecart: Math.sqrt(e2 / n), a};
  }
  essai('#kp', '#kp-dit', '#piste', k => {
    const K = gain(k), r = rouler(K);
    return r.perdu ? [L('Trop faible', 'Too low'), L('Le robot réagit trop tard et perd la ligne dans le virage.', 'The robot reacts too late and loses the line in the bend.')]
      : K > 2.5 ? [L('Trop fort', 'Too high'), L('Le robot corrige trop vite, dans un sens puis dans l’autre : il oscille.', 'The robot corrects too fast, one way then the other: it oscillates.')]
      : r.ecart > .95 ? [L('Encore un peu mou', 'Still a little soft'), L('Le robot suit la ligne, mais il s’en écarte dans les virages.', 'The robot follows the line, but drifts away from it in the bends.')]
      : [L('Bon réglage', 'Well tuned'), L('Le suivi est fluide, sans oscillation.', 'The robot follows the line smoothly, without oscillating.')];
  }, (boite, w, k) => {
    const h = Math.max(230, Math.min(330, w * .52)), e = (w - 40) / 100, X = x => 20 + x * e, Y = y => h / 2 - y * Math.min(e * 1.25, h / 34), r = rouler(gain(k)), svg = s('svg', {viewBox: `0 0 ${w} ${h}`, height: h, 'aria-hidden': 'true'});
    svg.append(chemin(Array.from({length: 121}, (_, i) => [X(i / 1.2), Y(ligne(i / 1.2)) + 7]), '#1A1F26', {'stroke-width': 14}));
    svg.append(chemin(r.P.filter((_, i) => i % 4 === 0), C.mesure, {'stroke-width': 2.6}).cloneNode());
    svg.lastChild.setAttribute('d', 'M' + r.P.filter((_, i) => i % 4 === 0).map(p => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join('L'));
    const [x, y] = r.P.at(-1), g = s('g', {transform: `translate(${X(x)} ${Y(y)}) rotate(${-r.a * 57.3})`});
    g.append(s('rect', {x: -15, y: -10, width: 24, height: 20, rx: 4, fill: C.mesure, stroke: '#fff', 'stroke-width': 2}), s('circle', {cx: 13, cy: 0, r: 4, fill: C.marine, stroke: '#fff', 'stroke-width': 1.5})); svg.append(g);
    if (r.perdu) svg.append(texte(X(x) + (x > 70 ? -24 : 24), Y(y) + 5, L('ligne perdue', 'line lost'), x > 70 ? 'end' : 'start', 'fort'));
    boite.replaceChildren(svg);
  });
}

/* Comparateur inverseur : la sortie est haute tant que e reste sous le seuil. Un seul seuil, l'état haut s'allonge ; deux seuils opposés (trigger de Schmitt), il se décale */
{
  const trigger = $('#montage-trigger'), seuil = r => 15 * r / (r + 100), volts = V => nombre(V, V < 1 ? 2 : 1);
  const refaire = essai('#r1', '#r1-dit', '#schmitt', r => {
    const V = seuil(r), part = trigger.checked ? 50 : Math.round((V + 10) * 5);      // entrée triangulaire de ±10 V
    return [L(`État haut : ${part} % du temps`, `High state: ${part}% of the time`),
      trigger.checked ? L(`Seuils à ±${volts(V)} V pour R₁ = ${r} kΩ. La sortie se décale, mais l'état haut garde la même durée.`, `Thresholds at ±${volts(V)} V for R₁ = ${r} kΩ. The output shifts, but the high state lasts just as long.`)
        : L(`Seuil à ${volts(V)} V pour R₁ = ${r} kΩ. Plus R₁ augmente, plus l'état haut est long.`, `Threshold at ${volts(V)} V for R₁ = ${r} kΩ. The larger R₁ is, the longer the high state lasts.`),
      L(`${r} kilo-ohms, état haut ${part} % du temps`, `${r} kilohms, high state ${part}% of the time`)];
  }, (boite, w, r) => {
    const V = seuil(r), deux = trigger.checked, f = cadre(boite, w, {h: 330, g: 38, d: 18, x: {dom: [0, 2]}, y: {dom: [-17, 17]}, gx: [0, .5, 1, 1.5, 2], gy: [-15, 0, 15], tx: v => nombre(v) + (v === 2 ? ' ms' : ''), ty: v => nombre(v)}), {X, Y, svg} = f;
    const tri = t => { const u = ((t + .25) % 1 + 1) % 1; return u < .5 ? -10 + 40 * u : 30 - 40 * u; };
    const d = V / 40, de = deux ? .5 + d : .5 - d, a = 1 + d, E = [], S = []; let haut = true;      // d : décalage dû au seuil, en ms ; de, a : début et fin d'un état haut
    for (let i = 0; i <= 800; i++) { const t = i / 400, e = tri(t); if (haut && e > V && t > 0) haut = false; else if (!haut && e < (deux ? -V : V)) haut = true; if (i % 4 === 0) E.push([X(t), Y(e)]); S.push([X(t), Y(haut ? 15 : -15)]); }
    svg.append(s('rect', {x: X(de), y: Y(15), width: X(a) - X(de), height: Y(-15) - Y(15), fill: C.compare, opacity: .13}));
    for (const v of deux ? [V, -V] : [V]) svg.append(s('line', {x1: X(0), x2: X(2), y1: Y(v), y2: Y(v), stroke: C.mesure, 'stroke-width': 2, 'stroke-dasharray': '7 5'}));
    svg.append(chemin(E, '#C98A1B', {'stroke-width': 2.4}), chemin(S, C.compare, {'stroke-width': 2.8}));
    const large = X(.5) - X(0) >= 66, milieu = X((de + a) / 2);
    if (X(a) - X(de) > 60) svg.append(texte(milieu, Y(15) + 21, L('état haut', 'high state'), 'middle', 'fort'));      // sur un très petit écran, le nom ne tient pas
    svg.append(texte(milieu, Y(V) - 8, deux ? (large ? L('seuil haut', 'upper threshold') : L('haut', 'upper')) : L('seuil', 'threshold'), 'middle', 'fort'));
    if (deux) svg.append(texte(X(.25 + d), Y(-V) + 19, large ? L('seuil bas', 'lower threshold') : L('bas', 'lower'), 'middle', 'fort'));
    legende(boite, [['ligne', '#C98A1B', L('entrée e(t)', 'input e(t)')], ['ligne', C.compare, L('sortie s(t)', 'output s(t)')]]);
  });
  const signe = () => { $('#signe').hidden = !trigger.checked; $('#signe').closest('.formule').setAttribute('aria-label', L(`V seuil égale ${trigger.checked ? 'plus ou moins ' : ''}E fois R 1 sur R 1 plus R 2`, `V threshold equals ${trigger.checked ? 'plus or minus ' : ''}E times R 1 over R 1 plus R 2`)); };
  $('.montage').addEventListener('change', () => { signe(); refaire(); }); signe(); suivre.push(signe);
}

/* Moyenne glissante sur les N derniers points */
{
  let g = 7; const alea = () => (g = g * 16807 % 2147483647) / 2147483647, T = 160, B = Array.from({length: 480}, (_, i) => Math.sin(i / T * 2 * Math.PI) + (alea() - .5) * 1.1);
  const lisse = n => B.map((_, i) => { const d = Math.max(0, i - n + 1); let t = 0; for (let k = d; k <= i; k++) t += B[k]; return t / (i - d + 1); });
  essai('#npts', '#npts-dit', '#moyenne', n => ['N = ' + n, n < 5 ? L('Presque tout le bruit reste.', 'Almost all the noise is still there.') : n <= 28 ? L('Le bruit baisse nettement, la sinusoïde garde sa hauteur.', 'The noise drops clearly, and the sine wave keeps its height.')
      : n <= 50 ? L('La courbe est lisse, mais elle prend du retard.', 'The curve is smooth, but it falls behind.') : L('Les sommets sont écrasés et le retard est flagrant.', 'The peaks are flattened and the delay is obvious.')], (boite, w, n) => {
    const h = 300, X = i => i / 479 * w, Y = v => h / 2 - v * 84, svg = s('svg', {viewBox: `0 0 ${w} ${h}`, height: h, 'aria-hidden': 'true'});
    svg.append(s('line', {x1: 0, x2: w, y1: Y(0), y2: Y(0), stroke: C.trait}), chemin(B.map((v, i) => [X(i), Y(v)]), '#A9B8C8', {'stroke-width': 1.3}), chemin(lisse(n).map((v, i) => [X(i), Y(v)]), C.mesure, {'stroke-width': 3}));
    boite.replaceChildren(svg); legende(boite, [['ligne', '#A9B8C8', L('signal bruité', 'noisy signal')], ['ligne', C.mesure, L('moyenne glissante', 'moving average')]]);
  });
}

/* Franges autour d'un trou : solution de Kirsch, couleurs d'interférence calées sur l'échelle relevée en TP (500 nm par MPa) */
{
  const toile = $('#franges'), c = $('#charge'), o = $('#charge-dit'), W = toile.width, H = toile.height, R = 74; let carte, table, image;
  const cloche = (l, m, a, b) => Math.exp(-.5 * ((l - m) / (l < m ? a : b)) ** 2);
  function calculer() {
    carte = new Float32Array(W * H);
    for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k++) {
      const x = (i - W / 2) / R, y = (j - H / 2) / R, r2 = x * x + y * y; if (r2 < 1) { carte[k] = -1; continue; }
      const q = 1 / r2, c2 = (x * x - y * y) / r2, s2 = 2 * x * y / r2;
      const rr = .5 * (1 - q) + .5 * (1 - 4 * q + 3 * q * q) * c2, tt = .5 * (1 + q) - .5 * (1 + 3 * q * q) * c2, rt = -.5 * (1 + 2 * q - 3 * q * q) * s2;
      carte[k] = Math.sqrt((rr - tt) ** 2 + 4 * rt * rt);
    }
    table = new Uint8Array(2200 * 3); const L = [], g = v => v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055; let ny = 0;
    for (let l = 400; l <= 700; l += 10) { const y = .821 * cloche(l, 568.8, 46.9, 40.5) + .286 * cloche(l, 530.9, 16.3, 31.1); ny += y; L.push([l, 1.056 * cloche(l, 599.8, 37.9, 31) + .362 * cloche(l, 442, 16, 26.7) - .065 * cloche(l, 501.1, 20.4, 26.2), y, 1.217 * cloche(l, 437, 11.8, 36) + .681 * cloche(l, 459, 26, 13.8)]); }
    for (let d = 0; d < 2200; d++) {
      let x = 0, y = 0, z = 0; for (const [l, a, b, e] of L) { const f = Math.sin(Math.PI * d / l) ** 2 / ny; x += a * f; y += b * f; z += e * f; }
      [3.2406 * x - 1.5372 * y - .4986 * z, -.9689 * x + 1.8758 * y + .0415 * z, .0557 * x - .204 * y + 1.057 * z].forEach((v, i) => { table[d * 3 + i] = 255 * g(Math.max(0, Math.min(1, v))); });
    }
    image = toile.getContext('2d').createImageData(W, H);
  }
  function peindre() {
    if (!carte) calculer();
    const m = tension() * 500, d = image.data;
    for (let k = 0, i = 0; k < carte.length; k++, i += 4) {
      if (carte[k] < 0) { d[i] = 15; d[i + 1] = 30; d[i + 2] = 53; } else { const t = Math.min(2199, carte[k] * m | 0) * 3; d[i] = table[t]; d[i + 1] = table[t + 1]; d[i + 2] = table[t + 2]; }
      d[i + 3] = 255;
    }
    toile.getContext('2d').putImageData(image, 0, 0);
  }
  const tension = () => 6.47 * (+c.value + 1.623) / 101.923;            // contrainte loin du trou, en MPa
  function dire() {
    const sigma = tension();
    $('b', o).textContent = typo(`${nombre(+c.value)} N`); $('span', o).textContent = typo(L(`${nombre(sigma, 2)} MPa loin du trou, jusqu'à ${nombre(3 * sigma, 2)} MPa au bord.`, `${nombre(sigma, 2)} MPa far from the hole, up to ${nombre(3 * sigma, 2)} MPa at the edge.`));
    c.setAttribute('aria-valuetext', `${nombre(+c.value)} newtons`);
  }
  c.addEventListener('input', () => { dire(); requestAnimationFrame(peindre); }); dire(); suivre.push(dire);
  new IntersectionObserver((e, g) => { if (e.some(x => x.isIntersecting)) { peindre(); g.disconnect(); } }, {rootMargin: '300px'}).observe(toile);
}

/* ---------- Loupe : une photo en grand ---------- */
{
  const loupe = $('.loupe'), dit = $('p', loupe), grande = new Image(); dit.before(grande);
  addEventListener('click', e => {
    const b = e.target.closest('.agrandir');
    if (b) {
      const i = $('img', b); grande.src = i.srcset ? i.srcset.split(', ').at(-1).split(' ')[0] : i.src; grande.alt = i.alt;
      dit.textContent = b.closest('figure').querySelector('figcaption').textContent; loupe.style.maxWidth = Math.max(560, i.getAttribute('width') * 1.7) + 'px'; loupe.showModal();
    } else if (e.target === loupe || e.target.closest('.loupe-fermer')) loupe.close();
  });
}

/* ---------- E-mail : ouvre la messagerie et copie aussi l'adresse, si aucune messagerie n'est installée ---------- */
{
  const lien = $('.liens-contact a[href^="mailto:"]'), dit = $('b', lien); let fin;
  dit.setAttribute('aria-live', 'polite'); dit.francais = dit.innerHTML;
  lien.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(lien.href.slice(7)); } catch { return; }
    dit.textContent = L('Adresse copiée', 'Address copied'); clearTimeout(fin); fin = setTimeout(() => { dit.textContent = L('E-mail', 'Email'); }, 3000);
  });
}

/* ---------- Langue : le site s'ouvre en français ; l'anglais (assets/en.js) n'est chargé que si on le demande ---------- */
{
  const drapeaux = $$('.drapeaux button'), textes = $$('[data-t]'), attributs = $$('[data-a]'); let fichier;
  const charger = () => fichier ??= new Promise((oui, non) => {
    const f = document.createElement('script'); f.src = 'assets/en.js'; f.onload = oui;
    f.onerror = () => { fichier = undefined; f.remove(); non(); }; document.head.append(f);
  });
  function traduire(langue) {
    const haut = barre.offsetHeight, repere = $$('[data-t]:not(h2,.parcours-texte *)', vue).find(e => { const b = e.getBoundingClientRect(); return b.height && b.bottom > haut; }), avant = repere?.getBoundingClientRect().top;
    const place = scrollY, en = langue === 'en'; LANGUE = racine.lang = langue;
    for (const e of textes) { e.francais ??= e.innerHTML; e.innerHTML = en ? ANGLAIS[e.dataset.t] : e.francais; }
    for (const e of attributs) for (const paire of e.dataset.a.split(' ')) {
      const [nom, n] = paire.split(':'); e.originaux ??= {}; e.originaux[nom] ??= e.getAttribute(nom); e.setAttribute(nom, en ? ANGLAIS[n] : e.originaux[nom]);
    }
    for (const refaire of suivre) refaire();
    for (const d of drapeaux) d.setAttribute('aria-pressed', d.dataset.langue === langue);
    menu(barre.classList.contains('ouvert')); titrer(); preparer();
    for (const k in memoire) delete memoire[k];
    if (repere && place) scrollTo(0, scrollY + repere.getBoundingClientRect().top - avant);      // on reste sur le même passage
    marquer(); try { history.replaceState(history.state, '', adresse()); } catch {}
  }
  async function parler(langue) {
    if (langue === 'en') try { await charger(); } catch { return; }
    if (langue !== LANGUE) traduire(langue);
  }
  for (const d of drapeaux) {
    d.addEventListener('click', () => { d.setAttribute('aria-busy', 'true'); parler(d.dataset.langue).then(() => d.removeAttribute('aria-busy')); });
    if (d.dataset.langue === 'en') for (const signe of ['pointerenter', 'focus', 'touchstart']) d.addEventListener(signe, () => charger().catch(() => {}), {once: true, passive: true});
  }
  noter(etape, aller(location.hash));
  if (racine.classList.contains('attente')) parler('en').then(() => racine.classList.remove('attente'));
}
addEventListener('load', () => { if (location.hash) aller(location.hash); });
}
