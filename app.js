/* ==========================================================================
   Levain — logique de l'application (labo, fournées, vitrine, comptoir, chiffres)
   ========================================================================== */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const KEY = 'levain-state';
  const THEME_KEY = 'levain-theme';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dt3 = n => n.toFixed(3).replace('.', ',');
  const dt1 = n => n.toFixed(1).replace('.', ',');
  const intFr = n => Math.round(n).toLocaleString('fr-FR').replace(/ | /g, ' ');
  const hh = h => String(h).padStart(2, '0') + ':00';

  /* ------------------------------------------------------------------ Données */
  const RECIPES = {
    baguette: { name: 'Baguette tradition', shape: 'baguette', optH: 72, optF: 3, idealT: 250, idealMin: 22, tau: 5, dough: 350, crumb: '#f6e6c4' },
    campagne: { name: 'Pain de campagne au levain', shape: 'boule', optH: 75, optF: 14, idealT: 240, idealMin: 40, tau: 12, dough: 1000, crumb: '#efdcb4' },
    complet: { name: 'Pain complet T80', shape: 'boule', optH: 78, optF: 8, idealT: 235, idealMin: 35, tau: 11, dough: 800, crumb: '#d9bb8e' }
  };

  const OVENS = [
    { id: 'sole1', name: 'Four à sole 1', short: 'Sole 1', accepts: ['pain'] },
    { id: 'sole2', name: 'Four à sole 2', short: 'Sole 2', accepts: ['pain'] },
    { id: 'vent', name: 'Four ventilé', short: 'Ventilé', accepts: ['viennoiserie', 'patisserie'] }
  ];
  const HOURS = [4, 5, 6, 7, 8, 9, 10, 11];

  const BATCHES = [
    { id: 'F-07', name: 'Baguettes tradition', qty: 160, type: 'pain', shape: 'baguette', use: { t65: 26 } },
    { id: 'F-08', name: 'Baguettes tradition', qty: 160, type: 'pain', shape: 'baguette', use: { t65: 26 } },
    { id: 'F-09', name: 'Croissants pur beurre', qty: 120, type: 'viennoiserie', shape: 'croissant', use: { t65: 8, beurre: 5 } },
    { id: 'F-10', name: 'Pains de campagne', qty: 40, type: 'pain', shape: 'boule', use: { t80: 16 } },
    { id: 'F-11', name: 'Baguettes tradition', qty: 160, type: 'pain', shape: 'baguette', use: { t65: 26 } },
    { id: 'F-12', name: 'Pains au chocolat', qty: 100, type: 'viennoiserie', shape: 'pac', use: { t65: 7, beurre: 4 } },
    { id: 'F-13', name: 'Tabouna', qty: 60, type: 'pain', shape: 'tabouna', use: { t65: 12 } },
    { id: 'F-14', name: 'Pains complets', qty: 36, type: 'pain', shape: 'boule', use: { t80: 14 } },
    { id: 'F-15', name: 'Éclairs au café', qty: 48, type: 'patisserie', shape: 'eclair', use: { t65: 3, beurre: 2 } },
    { id: 'F-16', name: 'Tartes au citron', qty: 12, type: 'patisserie', shape: 'tarte', use: { t65: 3, beurre: 3 } }
  ];
  const TYPE_LABEL = { pain: 'Pain', viennoiserie: 'Viennoiserie', patisserie: 'Pâtisserie' };
  const STOCKS = [
    { id: 't65', name: 'Farine T65', unit: 'kg', cap: 200, color: '#f1dfb8' },
    { id: 't80', name: 'Farine T80', unit: 'kg', cap: 120, color: '#c99d66' },
    { id: 'beurre', name: 'Beurre AOP', unit: 'kg', cap: 40, color: '#f3d36b' }
  ];

  const PRODUCTS = [
    { id: 'trad', name: 'Baguette tradition', cat: 'pains', price: 0.45, stock: 40, shape: 'baguette', desc: 'Pousse lente, croûte qui chante.' },
    { id: 'camp', name: 'Campagne au levain', cat: 'pains', price: 3.2, stock: 12, shape: 'boule', desc: 'Levain naturel, 14 h de pousse.' },
    { id: 'tab', name: 'Tabouna', cat: 'tunisiennes', price: 0.8, stock: 24, shape: 'tabouna', desc: 'Pain de semoule cuit sur la pierre.' },
    { id: 'crois', name: 'Croissant pur beurre', cat: 'viennoiseries', price: 1.3, stock: 30, shape: 'croissant', desc: '27 couches feuilletées.' },
    { id: 'pac', name: 'Pain au chocolat', cat: 'viennoiseries', price: 1.5, stock: 26, shape: 'pac', desc: 'Deux barres de chocolat noir.' },
    { id: 'bamb', name: 'Bambalouni', cat: 'tunisiennes', price: 0.9, stock: 20, shape: 'ring', desc: 'Beignet de Sidi Bou Saïd, sucre fin.' },
    { id: 'makr', name: 'Makroudh aux dattes', cat: 'tunisiennes', price: 0.7, stock: 36, shape: 'makroudh', desc: 'Semoule, pâte de dattes, miel.' },
    { id: 'ecl', name: 'Éclair au café', cat: 'patisseries', price: 2.6, stock: 14, shape: 'eclair', desc: 'Crème pâtissière au café.' },
    { id: 'tarte', name: 'Tarte au citron', cat: 'patisseries', price: 3.9, stock: 8, shape: 'tarte', desc: 'Meringue italienne flambée.' }
  ];
  const CATS = [
    { id: 'pains', name: 'Pains', color: '#eaa54c' },
    { id: 'viennoiseries', name: 'Viennoiseries', color: '#f0cf6a' },
    { id: 'patisseries', name: 'Pâtisseries', color: '#d97b9a' },
    { id: 'tunisiennes', name: 'Tunisiennes', color: '#7fb2e5' }
  ];
  const SLOTS = ['07:00', '08:00', '12:00', '13:00', '17:00', '18:00', '19:00'];
  const SLOT_CAP = 3;
  const BASE_HOURS = [38.4, 96.2, 142.8, 88.5, 54.1, 46.9, 72.4, 61.3, 28.6, 24.2, 39.8, 84.6, 118.3, 66.9];

  const defaults = () => ({
    lab: { recipe: 'baguette', h: 68, f: 3, T: 250, min: 22, steam: true },
    placed: { 'F-07': { oven: 'sole2', h: 4 }, 'F-08': { oven: 'sole1', h: 5 }, 'F-09': { oven: 'vent', h: 5 } },
    stock: { t65: 92, t80: 26, beurre: 14 },
    pstock: Object.fromEntries(PRODUCTS.map(p => [p.id, p.stock])),
    cart: {},
    orders: [
      { id: 'LV-2041', name: 'Amira Ben Salah', slot: '07:00', items: [['trad', 2], ['crois', 4]], status: 'done' },
      { id: 'LV-2042', name: 'Youssef Trabelsi', slot: '08:00', items: [['camp', 1], ['pac', 3]], status: 'ready' },
      { id: 'LV-2043', name: 'Salma Gharbi', slot: '08:00', items: [['trad', 4], ['makr', 6]], status: 'prep' },
      { id: 'LV-2044', name: 'Karim Jlassi', slot: '08:00', items: [['tab', 3], ['bamb', 4]], status: 'prep' },
      { id: 'LV-2045', name: 'Hela Mansour', slot: '12:00', items: [['tarte', 1], ['ecl', 2]], status: 'prep' },
      { id: 'LV-2046', name: 'Mehdi Kefi', slot: '17:00', items: [['trad', 3], ['crois', 2], ['camp', 1]], status: 'prep' }
    ],
    next: 2047,
    hours: BASE_HOURS.slice(),
    cats: null,
    draft: { name: '', phone: '', slot: '12:00' },
    filter: 'all'
  });

  let S = load();
  function load() {
    const d = defaults();
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (raw && typeof raw === 'object') return Object.assign(d, raw, { lab: Object.assign(d.lab, raw.lab || {}) });
    } catch (e) { /* stockage indisponible */ }
    return d;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignoré */ } }
  if (!S.cats) {
    const tot = BASE_HOURS.reduce((a, b) => a + b, 0);
    S.cats = { pains: tot * .38, viennoiseries: tot * .29, patisseries: tot * .19, tunisiennes: tot * .14 };
  }
  const product = id => PRODUCTS.find(p => p.id === id);
  const batch = id => BATCHES.find(b => b.id === id);
  const oven = id => OVENS.find(o => o.id === id);
  const orderTotal = o => o.items.reduce((s, [id, q]) => s + product(id).price * q, 0);

  /* ------------------------------------------------------------------ Toast & tooltip */
  const toastEl = $('#toast');
  let toastT;
  function toast(msg, bad = false) {
    toastEl.textContent = msg;
    toastEl.classList.toggle('bad', bad);
    toastEl.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('show'), 3200);
  }
  const tip = $('#tip');
  function showTip(el, text) {
    const r = el.getBoundingClientRect();
    tip.textContent = text;
    tip.style.left = clamp(r.left + r.width / 2, 80, innerWidth - 80) + 'px';
    tip.style.top = r.top + 'px';
    tip.classList.add('show');
  }
  const hideTip = () => tip.classList.remove('show');

  /* ------------------------------------------------------------------ Couleurs */
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const toHex = a => '#' + a.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
  const CRUST = [[0, '#f2dcae'], [.55, '#ebbd74'], [1, '#c57b2d'], [1.3, '#8a4a1b'], [1.65, '#432513'], [2.3, '#1a110b']];
  function crustColor(b, dark) {
    let c = CRUST[CRUST.length - 1][1];
    for (let i = 0; i < CRUST.length - 1; i++) {
      const [x0, c0] = CRUST[i], [x1, c1] = CRUST[i + 1];
      if (b <= x1) { c = mix(c0, c1, clamp((b - x0) / (x1 - x0), 0, 1)); break; }
    }
    return dark ? mix(c, '#5a3418', .28) : c;
  }

  /* ------------------------------------------------------------------ Modèle du pain */
  function model(L) {
    const r = RECIPES[L.recipe];
    const qf = Math.exp(-Math.pow(Math.log(L.f / r.optF), 2) / (2 * .5 * .5));
    const ideal = (r.idealT - 150) * r.idealMin;
    const b = Math.max(0, L.T - 150) * L.min / ideal;
    const qb = Math.exp(-Math.pow((b - 1) / .28, 2));
    const qh = Math.exp(-Math.pow((L.h - r.optH) / 7, 2));
    const qs = L.steam ? 1 : 0;
    const score = Math.round(100 * (.33 * qf + .37 * qb + .18 * qh + .12 * qs));
    const tau = r.tau * 230 / L.T;
    const core = t => 22 + (99 - 22) * (1 - Math.exp(-t / tau));
    const crustT = t => 22 + (L.T - 40 - 22) * (1 - Math.exp(-t / 1.8));
    const flat = L.f > r.optF ? (1 - qf) * .5 : 0;
    const vol = (.72 + .4 * qf + (L.steam ? .06 : 0)) * (1 - Math.max(0, (L.h - r.optH - 6) / 40));
    const open = clamp(qf * (L.steam ? 1 : .2) * Math.min(1, b), 0, 1);
    const airy = clamp(qf * (.3 + (L.h - 55) / 33 * .95), 0, 1.25);
    const loss = .1 + .09 * Math.min(b, 1.8);
    return { r, qf, b, qb, qh, qs, score, core, crustT, coreEnd: core(L.min), flat, vol, open, airy, weight: r.dough * (1 - loss) };
  }

  function verdict(L, m) {
    const r = m.r;
    if (m.coreEnd < 93 || m.b < .5) return 'Mie pas cuite à cœur : prolongez la cuisson.';
    if (m.b > 1.6) return 'Brûlé ! Baissez le four ou raccourcissez la cuisson.';
    if (m.qf < .5 && L.f < r.optF) return 'Pâte trop jeune : mie serrée, pain lourd.';
    if (m.qf < .5) return 'Sur-pousse : le pain s\'affaisse au four.';
    if (m.b < .8) return 'Croûte pâle : quelques minutes de plus.';
    if (m.b > 1.3) return 'Croûte très foncée, presque amère.';
    if (L.h < r.optH - 9) return 'Pâte trop sèche : mie compacte.';
    if (L.h > r.optH + 9) return 'Pâte trop collante : difficile à façonner.';
    if (!L.steam) return 'Sans buée : grignes fermées, croûte terne.';
    if (m.score >= 90) return 'Digne d\'un meilleur ouvrier ! Croûte dorée, mie alvéolée.';
    return 'Bon pain. Encore un réglage pour la perfection.';
  }

  /* ------------------------------------------------------------------ Labo : dessin */
  const svgNS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}) => { const e = document.createElementNS(svgNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const PTS = {};
  ['baguette', 'campagne', 'complet'].forEach((k, i) => { const R = rng(41 + i * 97); PTS[k] = Array.from({ length: 90 }, () => [R(), R(), .45 + R(), R()]); });

  function shapePath(shape, cx, base, W, H) {
    if (shape === 'baguette') {
      const x0 = cx - W / 2, x1 = cx + W / 2;
      return `M${x0},${base - 6} C${x0 - 10},${base - H * .55} ${x0 + 18},${base - H} ${x0 + 55},${base - H} L${x1 - 55},${base - H} C${x1 - 18},${base - H} ${x1 + 10},${base - H * .55} ${x1},${base - 6} Q${cx},${base + 6} ${x0},${base - 6}Z`;
    }
    const R = W / 2;
    return `M${cx - R},${base - 4} C${cx - R},${base - H * .78} ${cx - R * .55},${base - H} ${cx},${base - H} C${cx + R * .55},${base - H} ${cx + R},${base - H * .78} ${cx + R},${base - 4} Q${cx},${base + 8} ${cx - R},${base - 4}Z`;
  }
  function slicePath(shape, cx, base, W, H) {
    if (shape === 'baguette') {
      const rx = W / 2, ry = H / 2, cy = base - ry;
      return `M${cx - rx},${cy + ry * .35} C${cx - rx},${cy - ry * 1.05} ${cx + rx},${cy - ry * 1.05} ${cx + rx},${cy + ry * .35} Q${cx + rx * .9},${cy + ry} ${cx},${cy + ry} Q${cx - rx * .9},${cy + ry} ${cx - rx},${cy + ry * .35}Z`;
    }
    return shapePath('boule', cx, base, W, H);
  }

  const N = { loafBody: $('#loafBody'), loafShine: $('#loafShine'), scores: $('#scores'), dust: $('#dust'), shadow: $('#loafShadow'), crumb: $('#crumb'), sliceCrust: $('#sliceCrust'), sliceCrumb: $('#sliceCrumb'), clip: $('#sliceClipPath') };

  function drawLoaf(L, m, p) {
    const r = m.r;
    const dark = L.recipe === 'complet';
    const bNow = m.b * Math.pow(p, 1.35);
    const spring = p < 1 ? .84 + .16 * clamp(p / .35, 0, 1) : 1;
    const vol = m.vol * spring;
    const color = crustColor(bNow, dark);
    $('#cg0').setAttribute('stop-color', mix(color, '#fff4dc', .22));
    $('#cg1').setAttribute('stop-color', color);
    $('#cg2').setAttribute('stop-color', mix(color, '#1c0f07', .38));
    const base = 256, cx = 200;
    let W, H;
    if (r.shape === 'baguette') { W = 300 * (.9 + .1 * vol) * (1 + m.flat * .25); H = 74 * vol * (1 - m.flat * .55); }
    else { W = 236 * (.9 + .1 * vol) * (1 + m.flat * .3); H = 128 * vol * (1 - m.flat * .55); }
    N.loafBody.setAttribute('d', shapePath(r.shape, cx, base, W, H));
    N.loafShine.setAttribute('d', shapePath(r.shape, cx, base - H * .3, W * .8, H * .62));
    N.shadow.setAttribute('rx', W / 2);
    // Grignes
    N.scores.textContent = '';
    const open = m.open * clamp(p * 1.4, 0, 1);
    const cut = mix(r.crumb, color, .25 + .5 * clamp(bNow - .6, 0, 1));
    const sw = 2 + open * 11;
    const cuts = [];
    if (r.shape === 'baguette') {
      const x0 = cx - W / 2;
      for (let i = 0; i < 5; i++) {
        const sx = x0 + 62 + i * (W - 124) / 4;
        cuts.push(`M${sx - 26},${base - H * .6} Q${sx - 4},${base - H * 1.02} ${sx + 26},${base - H * .9}`);
      }
    } else if (L.recipe === 'campagne') {
      cuts.push(`M${cx - W * .32},${base - H * .5} Q${cx},${base - H * 1.18} ${cx + W * .32},${base - H * .5}`);
      cuts.push(`M${cx - W * .2},${base - H * .86} Q${cx + 2},${base - H * .58} ${cx + W * .2},${base - H * .86}`);
    } else {
      for (let i = 0; i < 3; i++) {
        const y = base - H * (.45 + i * .17);
        const w = W * (.34 - i * .07);
        cuts.push(`M${cx - w},${y + 6} Q${cx - w * .4},${y - 12} ${cx - 6},${y - 4}`);
        cuts.push(`M${cx + w},${y + 6} Q${cx + w * .4},${y - 12} ${cx + 6},${y - 4}`);
      }
    }
    cuts.forEach(d => {
      N.scores.appendChild(el('path', { d, fill: 'none', stroke: mix(color, '#120804', .45), 'stroke-width': sw + 3, 'stroke-linecap': 'round', opacity: .55, transform: 'translate(0 2)' }));
      N.scores.appendChild(el('path', { d, fill: 'none', stroke: cut, 'stroke-width': sw, 'stroke-linecap': 'round' }));
    });
    // Farine / graines
    N.dust.textContent = '';
    const R2 = rng(7);
    if (L.recipe !== 'baguette') {
      for (let i = 0; i < 46; i++) {
        const a = R2() * Math.PI, rr = R2();
        const x = cx + Math.cos(a) * W * .42 * rr * 1.1;
        const y = base - H * (.55 + .4 * Math.sin(a) * (1 - rr * .4));
        if (L.recipe === 'campagne') N.dust.appendChild(el('circle', { cx: x, cy: y, r: .8 + R2() * 1.8, fill: '#fffaf0', opacity: .35 + R2() * .35 }));
        else if (i < 26) N.dust.appendChild(el('ellipse', { cx: x, cy: y, rx: 3.2, ry: 1.6, fill: i % 2 ? '#3a2a1a' : '#e9d6a8', transform: `rotate(${R2() * 180} ${x} ${y})`, opacity: .85 }));
      }
    }
    // Coupe de la mie
    const scx = 470;
    let sW, sH;
    if (r.shape === 'baguette') { sW = 150 * (.9 + .1 * vol); sH = 96 * vol * (1 - m.flat * .5); }
    else { sW = 176 * (.9 + .1 * vol) * (1 + m.flat * .25); sH = 118 * vol * (1 - m.flat * .55); }
    const th = 4 + clamp(bNow, 0, 2) * 3.5;
    N.sliceCrust.setAttribute('d', slicePath(r.shape, scx, base, sW, sH));
    N.sliceCrust.setAttribute('fill', color);
    const inner = slicePath(r.shape, scx, base - th, sW - th * 2.2, sH - th * 1.9);
    N.sliceCrumb.setAttribute('d', inner);
    const gummy = m.coreEnd < 93 || m.b < .5;
    const crumbCol = gummy && p >= 1 ? mix(r.crumb, '#b9a68a', .55) : mix(r.crumb, '#ffffff', p < 1 ? .1 * (1 - p) : 0);
    N.sliceCrumb.setAttribute('fill', crumbCol);
    N.clip.setAttribute('d', inner);
    N.crumb.textContent = '';
    const airy = m.airy * (p < 1 ? .6 + .4 * p : 1);
    const n = Math.round(78 - airy * 46);
    const rBase = 1.6 + airy * 8.5;
    const left = scx - sW / 2, top = base - sH;
    const holeC = mix(crumbCol, '#6b4220', .42);
    PTS[L.recipe].slice(0, n).forEach(([u, v, s, rot]) => {
      const x = left + 8 + u * (sW - 16), y = top + 10 + v * (sH - 16);
      const rr = rBase * s;
      N.crumb.appendChild(el('ellipse', { cx: x, cy: y, rx: rr * 1.35, ry: rr * .85, fill: holeC, opacity: .55, transform: `rotate(${(rot - .5) * 50} ${x} ${y})` }));
    });
    $('#loafLbl').textContent = r.name;
  }

  function drawChart(L, m, p) {
    const maxMin = Math.max(L.min, 10);
    const X = t => 40 + t / maxMin * 510;
    const Tmax = 280;
    const Y = c => 140 - (c - 20) / (Tmax - 20) * 128;
    const g = $('#coreGrid');
    g.textContent = '';
    [50, 100, 150, 200, 250].forEach(c => {
      g.appendChild(el('line', { x1: 40, x2: 550, y1: Y(c), y2: Y(c) }));
      const t = el('text', { x: 34, y: Y(c) + 4, 'text-anchor': 'end' }); t.textContent = c + '°'; g.appendChild(t);
    });
    const step = maxMin > 40 ? 10 : 5;
    for (let t = 0; t <= maxMin; t += step) {
      const tx = el('text', { x: X(t), y: 150, 'text-anchor': 'middle' }); tx.textContent = t + ' min'; if (t) g.appendChild(tx);
    }
    const until = L.min * p;
    const pts = (fn) => { const a = []; for (let i = 0; i <= 60; i++) { const t = until * i / 60; a.push(X(t).toFixed(1) + ',' + Y(fn(t)).toFixed(1)); } return a.join(' '); };
    $('#coreLine').setAttribute('points', pts(m.core));
    $('#crustLine').setAttribute('points', pts(m.crustT));
    $('#doneLine').setAttribute('y1', Y(96)); $('#doneLine').setAttribute('y2', Y(96));
    $('#doneTxt').setAttribute('y', Y(96) - 5);
  }

  function crustWord(b) { return b < .55 ? 'Blanche' : b < .85 ? 'Pâle' : b < 1.18 ? 'Dorée' : b < 1.45 ? 'Ambrée' : b < 1.7 ? 'Foncée' : 'Brûlée'; }
  function crumbWord(m) { if (m.coreEnd < 93 || m.b < .5) return 'Collante'; return m.airy < .35 ? 'Serrée' : m.airy < .7 ? 'Régulière' : m.airy < 1 ? 'Ouverte' : 'Très alvéolée'; }
  function earWord(o) { return o < .3 ? 'Fermées' : o < .65 ? 'Timides' : 'Belles oreilles'; }

  function renderResults(L, m) {
    $('#scoreNum').textContent = m.score;
    const ring = $('#scoreRing');
    ring.style.strokeDasharray = `${m.score} 100`;
    ring.style.stroke = m.score >= 85 ? 'var(--ok)' : m.score >= 60 ? 'var(--accent)' : 'var(--bad)';
    $('#verdict').textContent = verdict(L, m);
    $('#rVol').textContent = Math.round(m.vol / 1.18 * 100) + ' %';
    $('#rCrust').textContent = crustWord(m.b);
    $('#rCrumb').textContent = crumbWord(m);
    $('#rCore').textContent = Math.round(m.coreEnd) + ' °C';
    $('#rEar').textContent = earWord(m.open);
    $('#rWeight').textContent = intFr(m.weight) + ' g';
    $('#mProof').style.width = Math.round(m.qf * 100) + '%';
    $('#mBake').style.width = Math.round(m.qb * 100) + '%';
    $('#mHyd').style.width = Math.round(m.qh * 100) + '%';
    $('#mSteam').style.width = (m.qs * 100) + '%';
  }

  const ranges = { hyd: 'h', proof: 'f', ovenT: 'T', bakeT: 'min' };
  function fillRange(inp) { const p = (inp.value - inp.min) / (inp.max - inp.min) * 100; inp.style.setProperty('--p', p + '%'); }
  function syncLabInputs() {
    const L = S.lab;
    $('#hyd').value = L.h; $('#proof').value = L.f; $('#ovenT').value = L.T; $('#bakeT').value = L.min; $('#steam').checked = L.steam;
    $$('#recipe button').forEach(b => { const on = b.dataset.r === L.recipe; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
    $$('.lab input[type="range"]').forEach(fillRange);
  }
  function renderLab(p = 1) {
    const L = S.lab;
    const m = model(L);
    $('#hydOut').textContent = L.h + ' %';
    $('#proofOut').textContent = String(L.f).replace('.', ',') + ' h';
    $('#ovenTOut').textContent = L.T + ' °C';
    $('#bakeTOut').textContent = L.min + ' min';
    drawLoaf(L, m, p);
    drawChart(L, m, p);
    if (p >= 1) renderResults(L, m);
    return m;
  }

  let bakeAnim = null;
  function stopBake() {
    if (bakeAnim) cancelAnimationFrame(bakeAnim);
    bakeAnim = null;
    $('#oven').classList.remove('baking');
    $('#timerG').setAttribute('opacity', 0);
    $('#bakeBtn').textContent = 'Enfourner';
  }
  function bake() {
    if (bakeAnim) { stopBake(); renderLab(); return; }
    const L = S.lab;
    const dur = reduced ? 300 : 4200;
    const t0 = performance.now();
    $('#oven').classList.remove('fresh');
    $('#oven').classList.add('baking');
    $('#timerG').setAttribute('opacity', 1);
    $('#bakeBtn').textContent = 'Arrêter';
    $('#verdict').textContent = 'Cuisson en cours…';
    const tick = now => {
      const p = clamp((now - t0) / dur, 0, 1);
      const m = renderLab(p);
      const sec = Math.round(L.min * 60 * p);
      $('#timerTxt').textContent = String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
      if (p < 1) { bakeAnim = requestAnimationFrame(tick); return; }
      stopBake();
      $('#oven').classList.add('fresh');
      toast(`Pain sorti du four : ${m.score}/100`, m.score < 60);
    };
    bakeAnim = requestAnimationFrame(tick);
  }

  function initLab() {
    syncLabInputs();
    Object.entries(ranges).forEach(([id, k]) => {
      $('#' + id).addEventListener('input', e => {
        stopBake();
        S.lab[k] = parseFloat(e.target.value);
        fillRange(e.target);
        renderLab(); save();
      });
    });
    $('#steam').addEventListener('change', e => { stopBake(); S.lab.steam = e.target.checked; renderLab(); save(); });
    const radios = $$('#recipe button');
    const pick = b => { stopBake(); S.lab.recipe = b.dataset.r; syncLabInputs(); renderLab(); save(); };
    radios.forEach((b, i) => {
      b.addEventListener('click', () => pick(b));
      b.addEventListener('keydown', e => {
        if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
        e.preventDefault();
        const n = radios[(i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : radios.length - 1)) % radios.length];
        pick(n); n.focus();
      });
    });
    $('#bakeBtn').addEventListener('click', bake);
    $('#idealBtn').addEventListener('click', () => {
      stopBake();
      const r = RECIPES[S.lab.recipe];
      Object.assign(S.lab, { h: r.optH, f: r.optF, T: r.idealT, min: r.idealMin, steam: true });
      syncLabInputs(); renderLab(); save();
      toast('Réglage du chef appliqué : ' + r.name);
    });
    renderLab();
  }

  /* ------------------------------------------------------------------ Illustrations produits */
  let artN = 0;
  function art(shape) {
    const g = {
      baguette: `<defs><linearGradient id="gB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0b766"/><stop offset="1" stop-color="#a65a1f"/></linearGradient></defs><g transform="rotate(-14 60 40)"><path d="M8 46C6 32 20 26 34 26h52c14 0 28 6 26 20-2 8-12 10-26 10H34C20 56 10 54 8 46z" fill="url(#gB)"/><g stroke="#ffe3b3" stroke-width="3.2" stroke-linecap="round" fill="none"><path d="M26 42l10-10M44 42l10-10M62 42l10-10M80 42l10-10"/></g></g>`,
      boule: `<defs><linearGradient id="gC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6a557"/><stop offset="1" stop-color="#7f421a"/></linearGradient></defs><path d="M14 64C14 34 36 14 60 14s46 20 46 50c0 4-92 4-92 0z" fill="url(#gC)"/><path d="M34 44q26-34 52 0" stroke="#f6deb0" stroke-width="5" fill="none" stroke-linecap="round"/><g fill="#fff8ea" opacity=".6"><circle cx="44" cy="28" r="1.6"/><circle cx="60" cy="22" r="1.4"/><circle cx="74" cy="30" r="1.8"/><circle cx="54" cy="36" r="1.2"/><circle cx="68" cy="40" r="1.4"/></g>`,
      tabouna: `<defs><radialGradient id="gT" cx="45%" cy="40%"><stop offset="0" stop-color="#f3c57a"/><stop offset="1" stop-color="#b8692a"/></radialGradient></defs><ellipse cx="60" cy="44" rx="50" ry="24" fill="url(#gT)"/><g fill="#8a4a1b" opacity=".55"><circle cx="40" cy="40" r="3"/><circle cx="58" cy="36" r="3"/><circle cx="76" cy="42" r="3"/><circle cx="50" cy="52" r="3"/><circle cx="70" cy="54" r="3"/><circle cx="86" cy="50" r="2.4"/></g>`,
      croissant: `<defs><linearGradient id="gK" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7c870"/><stop offset="1" stop-color="#ad5d1d"/></linearGradient></defs><path d="M8 58C10 34 32 16 60 16s50 18 52 42c-6-6-14-8-20-6-8-10-18-14-32-14s-24 4-32 14c-6-2-14 0-20 6z" fill="url(#gK)"/><g stroke="#8a4518" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".7"><path d="M30 26c6 8 8 16 6 24"/><path d="M46 19c4 8 5 16 4 23"/><path d="M74 19c-4 8-5 16-4 23"/><path d="M90 26c-6 8-8 16-6 24"/></g><path d="M40 24q20-8 40 0" stroke="#fff1cf" stroke-width="2.5" fill="none" opacity=".5" stroke-linecap="round"/>`,
      pac: `<defs><linearGradient id="gP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3bf6a"/><stop offset="1" stop-color="#a95b1e"/></linearGradient></defs><rect x="16" y="22" width="88" height="40" rx="12" fill="url(#gP)"/><path d="M16 36h88M16 48h88" stroke="#8a4518" stroke-width="1.4" opacity=".6"/><rect x="10" y="32" width="10" height="20" rx="4" fill="#3b2216"/><rect x="100" y="32" width="10" height="20" rx="4" fill="#3b2216"/>`,
      ring: `<defs><radialGradient id="gR" cx="50%" cy="40%"><stop offset="0" stop-color="#f6cf86"/><stop offset="1" stop-color="#bd7432"/></radialGradient></defs><ellipse cx="60" cy="42" rx="44" ry="28" fill="url(#gR)"/><ellipse cx="60" cy="40" rx="14" ry="8" fill="#2a1d12" opacity=".75"/><g fill="#fffdf7"><circle cx="34" cy="34" r="1.6"/><circle cx="44" cy="26" r="1.4"/><circle cx="80" cy="28" r="1.6"/><circle cx="88" cy="42" r="1.4"/><circle cx="40" cy="52" r="1.6"/><circle cx="72" cy="56" r="1.4"/><circle cx="58" cy="22" r="1.2"/></g>`,
      makroudh: `<defs><linearGradient id="gM" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2c06a"/><stop offset="1" stop-color="#b56a22"/></linearGradient></defs><g transform="translate(60 40)"><path d="M-46 0L0-26 46 0 0 26z" fill="url(#gM)"/><path d="M-30 0L0-14 30 0 0 14z" fill="#5a2c14"/><path d="M-22 0h44" stroke="#f6d28a" stroke-width="2" stroke-dasharray="3 4"/></g>`,
      eclair: `<defs><linearGradient id="gE" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0bd70"/><stop offset="1" stop-color="#b06a2b"/></linearGradient></defs><rect x="12" y="30" width="96" height="30" rx="15" fill="url(#gE)"/><path d="M14 38c0-10 8-14 16-14h60c8 0 16 4 16 14 0 4-4 6-8 6H22c-4 0-8-2-8-6z" fill="#6b3b1f"/><path d="M30 30h50" stroke="#a46a44" stroke-width="2.4" stroke-linecap="round"/>`,
      tarte: `<ellipse cx="60" cy="48" rx="50" ry="20" fill="#c98a43"/><ellipse cx="60" cy="44" rx="44" ry="16" fill="#f5d34f"/><g fill="#fff6e2" stroke="#d89b52" stroke-width="1.2"><path d="M34 44c0-8 6-10 6-14 2 4 6 6 6 14z"/><path d="M54 40c0-8 6-10 6-14 2 4 6 6 6 14z"/><path d="M74 44c0-8 6-10 6-14 2 4 6 6 6 14z"/><path d="M44 50c0-6 5-8 5-11 2 3 5 5 5 11z"/><path d="M64 50c0-6 5-8 5-11 2 3 5 5 5 11z"/></g>`
    }[shape] || '';
    const k = ++artN;
    return `<svg viewBox="0 0 120 80" aria-hidden="true">${g.replace(/id="(g\w)"/g, `id="$1${k}"`).replace(/url\(#(g\w)\)/g, `url(#$1${k})`)}</svg>`;
  }

  /* ------------------------------------------------------------------ Fournées */
  function stockLeft(id) { return S.stock[id]; }
  function canPlace(id, ov, h) {
    const b = batch(id);
    const o = oven(ov);
    const cur = S.placed[id];
    if (cur && cur.oven === ov && cur.h === h) return { ok: true, same: true };
    const occ = Object.entries(S.placed).find(([bid, p]) => bid !== id && p.oven === ov && p.h === h);
    if (occ) return { ok: false, msg: `${o.name} est déjà pris à ${hh(h)} (${occ[0]}).` };
    if (!o.accepts.includes(b.type)) {
      return { ok: false, msg: ov === 'vent' ? 'Le four ventilé est réservé aux viennoiseries et pâtisseries.' : `Les fours à sole cuisent les pains, pas les ${b.type === 'viennoiserie' ? 'viennoiseries' : 'pâtisseries'}.` };
    }
    if (!cur) {
      for (const [k, q] of Object.entries(b.use)) {
        if (stockLeft(k) < q) {
          const s = STOCKS.find(x => x.id === k);
          return { ok: false, msg: `Stock insuffisant : ${s.name.toLowerCase()} (${intFr(stockLeft(k))} kg restants, ${q} kg requis).` };
        }
      }
    }
    return { ok: true };
  }
  function place(id, ov, h) {
    const res = canPlace(id, ov, h);
    if (!res.ok) { toast(res.msg, true); return false; }
    if (res.same) return true;
    const moved = !!S.placed[id];
    if (!moved) for (const [k, q] of Object.entries(batch(id).use)) S.stock[k] -= q;
    S.placed[id] = { oven: ov, h };
    armed = null;
    save(); renderPlan(); renderKpis();
    toast(`${id} ${moved ? 'déplacée' : 'enfournée'} à ${hh(h)} · ${oven(ov).name}`);
    const c = $(`.cell[data-oven="${ov}"][data-h="${h}"] .batch`);
    if (c && document.activeElement && document.activeElement.closest && document.activeElement.closest('.cell, .tray')) c.focus();
    return true;
  }
  function unplace(id) {
    if (!S.placed[id]) return;
    for (const [k, q] of Object.entries(batch(id).use)) S.stock[k] += q;
    delete S.placed[id];
    save(); renderPlan(); renderKpis();
    toast(`${id} retirée du four, stocks rendus.`);
  }

  function batchCard(b) {
    const d = document.createElement('div');
    d.className = 'batch' + (armed === b.id ? ' armed' : '');
    d.dataset.id = b.id; d.dataset.type = b.type;
    d.tabIndex = 0;
    d.setAttribute('role', 'button');
    const p = S.placed[b.id];
    d.setAttribute('aria-label', `${b.id}, ${b.name}, ${b.qty} pièces, ${TYPE_LABEL[b.type]}` + (p ? `, ${oven(p.oven).name} à ${hh(p.h)}. Entrée pour retirer.` : '. Entrée pour sélectionner.'));
    d.innerHTML = `<span class="b-ico">${art(b.shape)}</span><span><strong>${b.name} ×${b.qty}</strong><small>${b.id} · ${TYPE_LABEL[b.type]}</small></span>`;
    return d;
  }

  let armed = null;
  function renderPlan() {
    const tray = $('#tray');
    tray.textContent = '';
    const waiting = BATCHES.filter(b => !S.placed[b.id]);
    waiting.forEach(b => tray.appendChild(batchCard(b)));
    $('#trayCount').textContent = waiting.length;
    $('#trayEmpty').hidden = waiting.length > 0;
    const g = $('#ovens');
    g.textContent = '';
    const corner = document.createElement('div'); corner.className = 'hr'; corner.setAttribute('role', 'columnheader'); corner.textContent = 'Heure';
    g.appendChild(corner);
    OVENS.forEach(o => {
      const h = document.createElement('div');
      h.className = 'oh'; h.setAttribute('role', 'columnheader');
      h.innerHTML = `<span class="flame"></span>${o.short}<small>${o.id === 'vent' ? 'Viennoiseries' : 'Pains'}</small>`;
      g.appendChild(h);
    });
    HOURS.forEach(hr => {
      const l = document.createElement('div'); l.className = 'hr'; l.setAttribute('role', 'rowheader'); l.textContent = hh(hr);
      g.appendChild(l);
      OVENS.forEach(o => {
        const c = document.createElement('div');
        c.className = 'cell'; c.dataset.oven = o.id; c.dataset.h = hr;
        c.setAttribute('role', 'gridcell');
        const occ = Object.entries(S.placed).find(([, p]) => p.oven === o.id && p.h === hr);
        if (occ) { c.classList.add('busy'); c.appendChild(batchCard(batch(occ[0]))); }
        else { c.tabIndex = 0; c.setAttribute('aria-label', `${o.name}, ${hh(hr)}, libre`); }
        if (armed && !occ && canPlace(armed, o.id, hr).ok) c.classList.add('target');
        g.appendChild(c);
      });
    });
    // Silos
    const sw = $('#silos');
    sw.textContent = '';
    STOCKS.forEach(s => {
      const v = S.stock[s.id], pct = clamp(v / s.cap, 0, 1);
      const d = document.createElement('div');
      d.className = 'silo' + (pct < .2 ? ' low' : '');
      d.dataset.id = s.id;
      const top = 18 + (1 - pct) * 92, hgt = pct * 92;
      d.innerHTML = `<svg viewBox="0 0 60 130" aria-hidden="true"><defs><clipPath id="cl-${s.id}"><rect x="8" y="14" width="44" height="98" rx="10"/></clipPath></defs>
        <rect class="tank" x="6" y="12" width="48" height="102" rx="12"/>
        <g clip-path="url(#cl-${s.id})"><rect class="lvl" x="0" y="${top}" width="60" height="${hgt + 4}" fill="${s.color}"/>
        <path class="wave" d="M-10 ${top} q10 -5 20 0 t20 0 t20 0 t20 0 t20 0 v6 h-100z" fill="${mix(s.color, '#ffffff', .35)}"/></g>
        <path d="M18 114l-6 14M42 114l6 14" stroke="var(--line)" stroke-width="3" stroke-linecap="round"/></svg>
        <strong id="stock-${s.id}">${intFr(v)} ${s.unit}</strong><span>${s.name}</span>`;
      sw.appendChild(d);
    });
    const low = STOCKS.filter(s => S.stock[s.id] / s.cap < .2);
    $('#siloHint').textContent = low.length ? `Commande fournisseur conseillée : ${low.map(s => s.name.toLowerCase()).join(', ')}.` : 'Chaque fournée planifiée puise dans les stocks.';
    renderNext();
  }

  function renderNext() {
    const list = Object.entries(S.placed).map(([id, p]) => ({ id, ...p })).sort((a, b) => a.h - b.h || a.oven.localeCompare(b.oven));
    const nowH = new Date().getHours();
    const nxt = list.find(x => x.h >= nowH) || list[0];
    $('#nextBatch').textContent = nxt ? `${hh(nxt.h)} · ${batch(nxt.id).name}` : 'Aucune fournée';
  }

  /* Glisser-déposer (souris, doigt, stylet) */
  let drag = null;
  function cellAt(x, y) { const e = document.elementFromPoint(x, y); return e && e.closest ? e.closest('.cell') : null; }
  function clearHover() { $$('.cell.hover, .cell.deny').forEach(c => c.classList.remove('hover', 'deny')); }
  function onDown(e) {
    const card = e.target.closest('.batch');
    if (!card || (e.button !== undefined && e.button > 0)) return;
    drag = { id: card.dataset.id, card, x0: e.clientX, y0: e.clientY, started: false, ghost: null };
    e.preventDefault();
  }
  function onMove(e) {
    if (!drag) return;
    if (!drag.started) {
      if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6) return;
      drag.started = true;
      armed = null;
      $$('.batch.armed').forEach(b => b.classList.remove('armed'));
      const g = drag.card.cloneNode(true);
      g.classList.add('ghost-drag'); g.classList.remove('armed');
      g.removeAttribute('tabindex');
      document.body.appendChild(g);
      drag.ghost = g;
      drag.card.classList.add('lifted');
    }
    drag.ghost.style.left = (e.clientX - 40) + 'px';
    drag.ghost.style.top = (e.clientY - 26) + 'px';
    clearHover();
    const c = cellAt(e.clientX, e.clientY);
    if (c) c.classList.add(canPlace(drag.id, c.dataset.oven, +c.dataset.h).ok ? 'hover' : 'deny');
  }
  function onUp(e) {
    if (!drag) return;
    const d = drag; drag = null;
    clearHover();
    if (d.ghost) d.ghost.remove();
    d.card.classList.remove('lifted');
    if (!d.started) { clickBatch(d.id); return; }
    const c = cellAt(e.clientX, e.clientY);
    if (c) place(d.id, c.dataset.oven, +c.dataset.h);
  }
  function clickBatch(id) {
    if (S.placed[id]) { unplace(id); return; }
    armed = armed === id ? null : id;
    renderPlan();
    if (armed) { toast(`${id} sélectionnée : touchez un créneau libre.`); const c = $(`.batch[data-id="${id}"]`); if (c) c.focus(); }
  }
  function initPlan() {
    const zone = $('#fournees');
    zone.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', () => { if (drag) { if (drag.ghost) drag.ghost.remove(); drag.card.classList.remove('lifted'); drag = null; clearHover(); } });
    zone.addEventListener('click', e => {
      if (e.target.closest('.batch')) return;
      const c = e.target.closest('.cell');
      if (c && armed && !c.classList.contains('busy')) place(armed, c.dataset.oven, +c.dataset.h);
    });
    zone.addEventListener('keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const b = e.target.closest('.batch');
      if (b) { e.preventDefault(); clickBatch(b.dataset.id); return; }
      const c = e.target.closest('.cell');
      if (c && armed) { e.preventDefault(); place(armed, c.dataset.oven, +c.dataset.h); }
    });
    renderPlan();
  }

  /* ------------------------------------------------------------------ Vitrine */
  const inCart = id => S.cart[id] || 0;
  function renderProducts() {
    const wrap = $('#products');
    wrap.textContent = '';
    PRODUCTS.filter(p => S.filter === 'all' || p.cat === S.filter).forEach(p => {
      const left = S.pstock[p.id] - inCart(p.id);
      const a = document.createElement('article');
      a.className = 'prod'; a.dataset.id = p.id;
      a.innerHTML = `<div class="pic">${art(p.shape)}</div><h4>${p.name}</h4><p>${p.desc}</p>
        <div class="row"><span class="price">${dt3(p.price)} DT</span><span class="stock ${left <= 0 ? 'out' : left <= 5 ? 'low' : ''}">${left <= 0 ? 'Épuisé' : 'Reste ' + left}</span></div>
        <button class="add" type="button" data-id="${p.id}" ${left <= 0 ? 'disabled' : ''} aria-label="Ajouter ${p.name} au panier">Ajouter</button>`;
      wrap.appendChild(a);
    });
    $$('#chips .chip').forEach(c => { const on = c.dataset.cat === S.filter; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); });
  }
  function slotCount(slot) { return S.orders.filter(o => o.slot === slot).length; }
  function renderSlots() {
    const sel = $('#slot');
    const cur = S.draft.slot;
    sel.textContent = '';
    SLOTS.forEach(s => {
      const n = slotCount(s);
      const o = document.createElement('option');
      o.value = s;
      o.disabled = n >= SLOT_CAP;
      o.textContent = `${s} — ${n >= SLOT_CAP ? 'complet' : (SLOT_CAP - n) + ' place' + (SLOT_CAP - n > 1 ? 's' : '')}`;
      sel.appendChild(o);
    });
    const ok = SLOTS.find(s => s === cur && slotCount(s) < SLOT_CAP) || SLOTS.find(s => slotCount(s) < SLOT_CAP);
    if (ok) sel.value = ok;
    S.draft.slot = sel.value;
  }
  function renderCart() {
    const ul = $('#lines');
    ul.textContent = '';
    let total = 0, count = 0;
    Object.entries(S.cart).forEach(([id, q]) => {
      const p = product(id);
      total += p.price * q; count += q;
      const li = document.createElement('li');
      li.className = 'line'; li.dataset.id = id;
      li.innerHTML = `<span class="ln">${p.name}</span><span class="qty"><button type="button" class="minus" data-id="${id}" aria-label="Retirer un ${p.name}">−</button><b>${q}</b><button type="button" class="plus" data-id="${id}" aria-label="Ajouter un ${p.name}">+</button></span><span class="lp">${dt3(p.price * q)} DT</span>`;
      ul.appendChild(li);
    });
    $('#cartEmpty').hidden = count > 0;
    $('#cartCount').textContent = count;
    $('#cartTotal').textContent = dt3(total) + ' DT';
  }
  function addToCart(id, delta) {
    const p = product(id);
    const q = inCart(id) + delta;
    if (q > S.pstock[id]) { toast(`Plus de ${p.name.toLowerCase()} en stock.`, true); return; }
    if (q <= 0) delete S.cart[id]; else S.cart[id] = q;
    if (delta > 0) toast(`${p.name} ajouté au panier`);
    save(); renderProducts(); renderCart();
  }

  const modal = $('#modal');
  let lastFocus = null;
  function openModal(html) {
    lastFocus = document.activeElement;
    $('#mBody').innerHTML = html;
    modal.hidden = false;
    $('#mClose').focus();
  }
  function closeModal() { modal.hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); }

  function submitOrder(e) {
    e.preventDefault();
    const name = $('#cName'), phone = $('#cPhone'), err = $('#cErr');
    name.classList.remove('invalid'); phone.classList.remove('invalid');
    const items = Object.entries(S.cart);
    if (!items.length) { err.textContent = 'Votre panier est vide.'; return; }
    const n = name.value.trim(), digits = phone.value.replace(/\D/g, '');
    if (!n || !phone.value.trim()) {
      err.textContent = 'Nom et téléphone à compléter.';
      if (!n) name.classList.add('invalid');
      if (!phone.value.trim()) phone.classList.add('invalid');
      return;
    }
    if (digits.length !== 8) { err.textContent = 'Le téléphone doit compter 8 chiffres.'; phone.classList.add('invalid'); return; }
    const slot = $('#slot').value;
    if (!slot || slotCount(slot) >= SLOT_CAP) { err.textContent = 'Ce créneau est complet.'; return; }
    err.textContent = '';
    const o = { id: 'LV-' + S.next++, name: n, slot, items: items.map(([id, q]) => [id, q]), status: 'prep' };
    const total = orderTotal(o);
    items.forEach(([id, q]) => { S.pstock[id] -= q; S.cats[product(id).cat] += product(id).price * q; });
    S.hours[parseInt(slot, 10) - 6] += total;
    S.orders.push(o);
    S.cart = {};
    S.draft.name = ''; S.draft.phone = '';
    name.value = ''; phone.value = '';
    save();
    renderProducts(); renderSlots(); renderCart(); renderOrders(); renderStats(); renderKpis();
    openModal(`<span>Code de retrait</span><span class="rcode">${o.id}</span><p>${n}, votre commande de <strong>${dt3(total)} DT</strong> sera prête à <strong>${slot}</strong>. Paiement au comptoir.</p>`);
  }

  function initShop() {
    $('#chips').addEventListener('click', e => { const c = e.target.closest('.chip'); if (!c) return; S.filter = c.dataset.cat; save(); renderProducts(); });
    $('#products').addEventListener('click', e => { const b = e.target.closest('.add'); if (b) addToCart(b.dataset.id, 1); });
    $('#lines').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      addToCart(b.dataset.id, b.classList.contains('plus') ? 1 : -1);
    });
    $('#cName').value = S.draft.name; $('#cPhone').value = S.draft.phone;
    $('#cName').addEventListener('input', e => { S.draft.name = e.target.value; e.target.classList.remove('invalid'); save(); });
    $('#cPhone').addEventListener('input', e => { S.draft.phone = e.target.value; e.target.classList.remove('invalid'); save(); });
    $('#slot').addEventListener('change', e => { S.draft.slot = e.target.value; save(); });
    $('#orderForm').addEventListener('submit', submitOrder);
    $('#mClose').addEventListener('click', closeModal);
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', e => {
      if (modal.hidden) return;
      if (e.key === 'Escape') closeModal();
      if (e.key === 'Tab') { e.preventDefault(); $('#mClose').focus(); }
    });
    renderProducts(); renderSlots(); renderCart();
  }

  /* ------------------------------------------------------------------ Comptoir */
  const ST = { prep: ['À préparer', 'Marquer prête', 15], ready: ['Prête', 'Remettre au client', 66], done: ['Remise', '', 100] };
  function renderOrders() {
    const q = $('#orderSearch').value.trim().toLowerCase();
    const wrap = $('#orders');
    wrap.textContent = '';
    const rank = { prep: 0, ready: 1, done: 2 };
    const list = S.orders.filter(o => !q || o.id.toLowerCase().includes(q) || o.name.toLowerCase().includes(q))
      .sort((a, b) => rank[a.status] - rank[b.status] || a.slot.localeCompare(b.slot) || a.id.localeCompare(b.id));
    list.forEach(o => {
      const [lbl, act, pct] = ST[o.status];
      const d = document.createElement('article');
      d.className = 'order ' + o.status; d.dataset.id = o.id;
      d.innerHTML = `<div class="oh2"><span class="code">${o.id}</span><span class="st ${o.status}">${lbl}</span></div>
        <div><div class="who">${o.name}</div><div class="meta">Retrait ${o.slot} · ${dt3(orderTotal(o))} DT</div></div>
        <ul>${o.items.map(([id, n]) => `<li>${n} × ${product(id).name}</li>`).join('')}</ul>
        <div class="prog"><i style="width:${pct}%"></i></div>
        ${act ? `<button type="button" class="act" data-id="${o.id}">${act}</button>` : ''}`;
      wrap.appendChild(d);
    });
    $('#ordersEmpty').hidden = list.length > 0;
  }
  function initCounter() {
    $('#orderSearch').addEventListener('input', renderOrders);
    $('#orders').addEventListener('click', e => {
      const b = e.target.closest('.act'); if (!b) return;
      const o = S.orders.find(x => x.id === b.dataset.id);
      o.status = o.status === 'prep' ? 'ready' : 'done';
      toast(o.status === 'ready' ? `${o.id} est prête : SMS envoyé à ${o.name.split(' ')[0]}.` : `${o.id} remise au client. Bonne journée !`);
      save(); renderOrders(); renderKpis(); renderStats();
    });
    renderOrders();
  }

  /* ------------------------------------------------------------------ Chiffres */
  function renderStats() {
    const wrap = $('#hourBars');
    const max = Math.max(...S.hours);
    if (!wrap.children.length) {
      S.hours.forEach((v, i) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'bar';
        b.innerHTML = `<i></i><span>${6 + i}h</span>`;
        const show = () => showTip(b.querySelector('i'), `${hh(6 + i)} · ${dt3(S.hours[i])} DT`);
        b.addEventListener('mouseenter', show); b.addEventListener('focus', show);
        b.addEventListener('click', show);
        b.addEventListener('mouseleave', hideTip); b.addEventListener('blur', hideTip);
        wrap.appendChild(b);
      });
    }
    [...wrap.children].forEach((b, i) => {
      b.querySelector('i').style.height = (S.hours[i] / max * 100 * (statsShown ? 1 : 0)) + '%';
      b.classList.toggle('peak', S.hours[i] === max);
      b.setAttribute('aria-label', `${hh(6 + i)} : ${dt3(S.hours[i])} dinars`);
    });
    // Donut
    const tot = CATS.reduce((s, c) => s + S.cats[c.id], 0);
    const svg = $('#donut');
    svg.textContent = '';
    const R = 46, C = 2 * Math.PI * R;
    let off = 0;
    CATS.forEach(c => {
      const frac = S.cats[c.id] / tot;
      const len = statsShown ? frac * C : 0;
      svg.appendChild(el('circle', { cx: 60, cy: 60, r: R, stroke: c.color, 'stroke-dasharray': `${Math.max(0, len - 1.5)} ${C}`, 'stroke-dashoffset': -off }));
      off += frac * C;
    });
    $('#donutTotal').textContent = intFr(tot);
    $('#donutLegend').innerHTML = CATS.map(c => `<li><i style="background:${c.color}"></i>${c.name}<b>${Math.round(S.cats[c.id] / tot * 100)} %</b></li>`).join('');
    const avg = S.orders.reduce((s, o) => s + orderTotal(o), 0) / S.orders.length;
    $('#avgBasket').textContent = dt3(avg) + ' DT';
    const qty = {};
    S.orders.forEach(o => o.items.forEach(([id, n]) => { qty[id] = (qty[id] || 0) + n; }));
    const top = Object.entries(qty).sort((a, b) => b[1] - a[1])[0];
    $('#topItem').textContent = top ? product(top[0]).name : '—';
    const left = Object.values(S.pstock).reduce((a, b) => a + b, 0);
    $('#waste').textContent = Math.round(left * .12) + ' pièces';
  }
  let statsShown = false;

  /* ------------------------------------------------------------------ Indicateurs */
  function countTo(node, v, fmt = intFr) {
    const from = parseFloat(node.dataset.v || '0');
    node.dataset.v = v;
    if (reduced || from === v) { node.textContent = fmt(v); return; }
    const t0 = performance.now(), d = 900;
    const step = now => { const p = clamp((now - t0) / d, 0, 1), e = 1 - Math.pow(1 - p, 3); node.textContent = fmt(from + (v - from) * e); if (p < 1) requestAnimationFrame(step); else node.textContent = fmt(v); };
    requestAnimationFrame(step);
  }
  function renderKpis() {
    const placed = Object.keys(S.placed);
    countTo($('#kpiBatches'), placed.length);
    countTo($('#kpiPieces'), placed.reduce((s, id) => s + batch(id).qty, 0));
    countTo($('#kpiOrders'), S.orders.filter(o => o.status !== 'done').length);
    countTo($('#kpiCa'), S.hours.reduce((a, b) => a + b, 0), v => dt1(v));
  }

  /* ------------------------------------------------------------------ Interface générale */
  function initChrome() {
    const btn = $('#themeBtn');
    const setLbl = () => btn.setAttribute('aria-label', document.documentElement.dataset.theme === 'light' ? 'Passer au thème sombre' : 'Passer au thème clair');
    if (!document.documentElement.dataset.theme) document.documentElement.dataset.theme = 'dark';
    setLbl();
    btn.addEventListener('click', () => {
      const t = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
      document.documentElement.dataset.theme = t;
      try { localStorage.setItem(THEME_KEY, t); } catch (e) { /* ignoré */ }
      setLbl();
    });
    const burger = $('#burger'), nav = $('#nav');
    burger.addEventListener('click', () => {
      const open = burger.getAttribute('aria-expanded') !== 'true';
      burger.setAttribute('aria-expanded', open);
      burger.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
      nav.classList.toggle('open', open);
    });
    nav.addEventListener('click', e => {
      if (!e.target.closest('a')) return;
      burger.setAttribute('aria-expanded', 'false');
      burger.setAttribute('aria-label', 'Ouvrir le menu');
      nav.classList.remove('open');
    });
    $('#resetBtn').addEventListener('click', () => { try { localStorage.removeItem(KEY); } catch (e) { /* ignoré */ } location.reload(); });
    window.addEventListener('scroll', hideTip, { passive: true });
    document.addEventListener('pointerdown', e => { if (!e.target.closest('.bar')) hideTip(); });

    // Apparition au défilement
    const items = $$('.sec-head, .card, .prod');
    if ('IntersectionObserver' in window && !reduced) {
      items.forEach(i => i.classList.add('reveal'));
      const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { threshold: .08 });
      items.forEach(i => io.observe(i));
    }
    const st = $('#chiffres');
    const showStats = () => { if (!statsShown) { statsShown = true; renderStats(); } };
    if ('IntersectionObserver' in window) {
      const io2 = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { showStats(); io2.disconnect(); } }, { threshold: .05 });
      io2.observe(st);
    } else showStats();
  }

  initChrome();
  initLab();
  initPlan();
  initShop();
  initCounter();
  renderStats();
  renderKpis();
  save();
})();
