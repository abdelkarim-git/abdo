/* الأحوال: يختار القارئ لفظًا من ألفاظ القرآن، فتُعرض مواضعه مرتبةً بعلاقتها النحوية.
   لا شيء هنا من اختيار المحرِّر: الجذور كلها، والتصنيف من وسوم مدونة الصرف، والمقاطع من علامات الوقف، والنص من تنزيل. */
(function () {
  'use strict';
  const A = window.ALFAZ, J = A.judhur;
  const fihris = document.getElementById('fihris'), lafz = document.getElementById('lafz');
  const HINDI = '٠١٢٣٤٥٦٧٨٩', hindi = (n) => String(n).replace(/\d/g, (d) => HINDI[d]);
  const mujarrad = (s) => s.replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').trim();
  const MANAZIR = [['qalb', 'القلب والنفس', (x) => x.q >= 2], ['nahy', 'المنهيّ عنه', (x) => x.nahy > 0], ['kull', 'الكل', () => true]];
  const ASNAF = [['nahy', 'نُهي عنه'], ['nafy', 'نُفي'], ['amr', 'أُمر به'], ['shart', 'في شرط'], ['khabar', 'خبر']];
  const SILAT = [['', 'الكل'], ['k', 'خوطب به'], ['x', 'إلّا'], ['j', 'جواب شرط'], ['s', 'تعليل']];
  const QADR = 40;
  const hal = { manzar: 'qalb', bahth: '', sinf: null, sila: '', adad: QADR, maftuh: null };
  J.forEach((x, i) => { x.i = i; x.bb = ' ' + mujarrad(x.j + ' ' + x.b) + ' '; x.lafz = x.ism || x.lem[0][0]; });
  const tartib = J.slice().sort((a, b) => b.n - a.n);
  const ihfaz = () => { try { localStorage.setItem('ahwal:makan', JSON.stringify({ h: location.hash, s: hal.sinf, l: hal.sila, m: hal.manzar })); } catch (e) { /* لا خزانة */ } };

  function el(wasm, sifat, ...awlad) {
    const e = document.createElement(wasm);
    for (const [k, v] of Object.entries(sifat || {})) {
      if (v === false || v == null) continue;
      if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
    }
    for (const w of awlad.flat(Infinity)) if (w != null && w !== false) e.append(w.nodeType ? w : document.createTextNode(w));
    return e;
  }
  // replaceChildren يكتب «null» نصًّا إن أُعطي فارغًا؛ فيُنقّى ما يوضع
  const da3 = (ab, ...awlad) => ab.replaceChildren(...awlad.flat(Infinity).filter((w) => w != null && w !== false));
  const mukhtar = () => { const m = /^#j-(\d+)$/.exec(location.hash); return m ? J[+m[1]] : null; };
  const alsina = (ism, khiyarat, hali, ikhtar) => el('div', { class: 'alsina', role: 'group', 'aria-label': ism }, khiyarat.map(([id, lafz, adad]) =>
    el('button', { 'aria-pressed': String(hali === id), onclick: () => ikhtar(id) }, lafz, adad != null ? el('small', {}, hindi(adad)) : null)));

  // ── الفهرس: اللفظ أولًا، وجذره بجواره ─────────────────────────────────
  function jadwalJudhur() {
    const m = mukhtar(), q = mujarrad(hal.bahth);
    let sufuf = tartib.filter((x) => (q ? x.bb.includes(q) : MANAZIR.find((y) => y[0] === hal.manzar)[2](x)));
    if (q) sufuf = sufuf.slice().sort((a, b) => (b.bb.includes(' ' + q + ' ') ? 1 : 0) - (a.bb.includes(' ' + q + ' ') ? 1 : 0));
    else if (hal.manzar === 'qalb') sufuf = sufuf.slice().sort((a, b) => b.q / b.n - a.q / a.n || b.q - a.q);
    else if (hal.manzar === 'nahy') sufuf = sufuf.slice().sort((a, b) => b.nahy - a.nahy);
    if (!sufuf.length) return el('p', { class: 'farigh' }, 'ليس هذا اللفظ في القرآن.');
    return el('table', {}, el('thead', {}, el('tr', {}, el('th', {}, 'اللفظ'), el('th', {}, 'جذره'), el('th', { class: 'adad' }, 'كلمة'))),
      el('tbody', {}, sufuf.slice(0, q ? 80 : 400).map((x) => el('tr', { class: m === x ? 'mukhtar' : null },
        el('td', {}, el('button', { class: 'saff', 'aria-current': m === x ? 'true' : null, onclick: () => { location.hash = 'j-' + x.i; } }, x.lafz)),
        el('td', { class: 'jidhrSaghir' }, x.j.split('').join(' ')),
        el('td', { class: 'adad' }, hindi(x.n))))));
  }
  function irsimFihris(jadwalFaqat) {
    if (jadwalFaqat) { fihris.lastElementChild.replaceWith(jadwalJudhur()); return; }
    da3(fihris,
      el('h1', {}, 'الأحوال'),
      el('input', { class: 'bahth', type: 'search', 'aria-label': 'ابحث في ألفاظ القرآن', placeholder: 'الحزن، الخوف، الصبر', value: hal.bahth,
        oninput: (e) => { hal.bahth = e.target.value; irsimFihris(true); } }),
      alsina('ما يُعرض من الألفاظ', MANAZIR.map(([id, ism]) => [id, ism]), hal.manzar, (id) => { hal.manzar = id; hal.bahth = ''; ihfaz(); irsimFihris(); }),
      jadwalJudhur());
  }

  // ── المقطع: ما بين علامتي وقف. يُعرض مقطع اللفظ، ثم ما يعقبه ───────────
  function maqati3(s, a) {
    const k = A.ayat[s + ':' + a], q = (A.waqf[s + ':' + a] || []).concat(k.length - 1);
    let bad2 = 0; return q.map((n) => { const m = [bad2, n]; bad2 = n + 1; return m; });
  }
  function nass(s, a, min, ila, w, sl) {
    const k = A.ayat[s + ':' + a], adawat = sl ? Object.values(sl) : [], out = [];
    for (let i = min; i <= ila; i++) { if (i > min) out.push(' '); out.push(i === w ? el('mark', {}, k[i]) : adawat.includes(i) && i !== w ? el('u', {}, k[i]) : k[i]); }
    if (ila === k.length - 1) out.push(' \u06DD' + hindi(a));
    return out;
  }
  function saffAya([s, a, w, , sl]) {
    const mift = s + ':' + a + ':' + w, maft = hal.maftuh === mift, mq = maqati3(s, a);
    const i = mq.findIndex(([x, y]) => w >= x && w <= y);
    let ba3d = null;
    if (mq[i + 1]) ba3d = nass(s, a, mq[i + 1][0], mq[i + 1][1], -1, sl);
    else if (A.ayat[s + ':' + (a + 1)]) { const m2 = maqati3(s, a + 1)[0]; ba3d = nass(s, a + 1, m2[0], m2[1], -1); }
    const kamila = (d) => (A.ayat[s + ':' + (a + d)] ? el('p', { class: 'siyaq' }, nass(s, a + d, 0, A.ayat[s + ':' + (a + d)].length - 1, d ? -1 : w, d ? null : sl)) : null);
    return el('tr', { class: maft ? 'mukhtar' : null }, el('td', {},
      el('button', { class: 'aya', 'aria-expanded': String(maft), onclick: () => { hal.maftuh = maft ? null : mift; irsimLafz(); } },
        maft ? [kamila(-1), kamila(0), kamila(1)] : [el('span', { class: 'maqta3' }, nass(s, a, mq[i][0], mq[i][1], w, sl)), ba3d ? el('span', { class: 'ba3d' }, ba3d) : null]),
      el('p', { class: 'mawdi3' }, A.suwar[s - 1] + ' ' + hindi(a))));
  }

  // ── اللفظ ─────────────────────────────────────────────────────────────
  function irsimLafz() {
    const x = mukhtar();
    document.body.dataset.safha = x ? 'lafz' : 'fihris';
    if (!x) { lafz.replaceChildren(); document.title = 'الأحوال'; return; }
    document.title = x.lafz + ' · الأحوال';
    const aded = {}; for (const m of x.m) aded[m[3]] = (aded[m[3]] || 0) + 1;
    const mawjud = ASNAF.filter(([id]) => aded[id]);
    if (!aded[hal.sinf]) hal.sinf = mawjud[0][0];
    const fiSinf = x.m.filter((m) => m[3] === hal.sinf);
    const adadSila = (k) => fiSinf.filter((m) => m[4] && k in m[4]).length;
    if (hal.sila && !adadSila(hal.sila)) hal.sila = '';
    const mawadi3 = hal.sila ? fiSinf.filter((m) => m[4] && hal.sila in m[4]) : fiSinf;
    const silat = SILAT.filter(([k]) => !k || adadSila(k));
    ihfaz();
    da3(lafz,
      el('button', { class: 'ruju3', onclick: () => { location.hash = ''; } }, 'الألفاظ'),
      el('h1', { class: 'lafzKabir', tabindex: '-1' }, x.lafz),
      el('p', { class: 'jidhr' }, x.j.split('').join(' ')),
      x.ma3na ? el('p', { class: 'ma3na' }, '«' + x.ma3na + '»') : null,
      x.aqran.length ? el('div', { class: 'aqran' }, el('span', {}, 'يقترن به'), x.aqran.map((i) =>
        el('button', { onclick: () => { location.hash = 'j-' + i; } }, J[i].lafz))) : null,
      alsina('العلاقة النحوية', mawjud.map(([id, ism]) => [id, ism, aded[id]]), hal.sinf, (id) => { hal.sinf = id; hal.sila = ''; hal.adad = QADR; hal.maftuh = null; irsimLafz(); }),
      silat.length > 1 ? alsina('ما يتصل به', silat.map(([k, ism]) => [k, ism, k ? adadSila(k) : null]), hal.sila, (k) => { hal.sila = k; hal.adad = QADR; hal.maftuh = null; irsimLafz(); }) : null,
      el('table', {}, el('tbody', {}, mawadi3.slice(0, hal.adad).map(saffAya))),
      mawadi3.length > hal.adad ? el('button', { class: 'mazid', onclick: () => { hal.adad += QADR; irsimLafz(); } }, 'المزيد') : null);
  }
  function irsim(jadid) {
    irsimFihris(); irsimLafz();
    if (jadid) { window.scrollTo(0, 0); const h = lafz.querySelector('h1'); if (h) h.focus({ preventScroll: true }); }
  }
  window.addEventListener('hashchange', () => { hal.sinf = null; hal.sila = ''; hal.adad = QADR; hal.maftuh = null; irsim(true); });
  // يُفتح حيث تُرك
  try {
    const m = JSON.parse(localStorage.getItem('ahwal:makan') || 'null');
    if (m) { if (MANAZIR.some((y) => y[0] === m.m)) hal.manzar = m.m; if (!location.hash && /^#j-\d+$/.test(m.h || '')) { hal.sinf = m.s; hal.sila = m.l || ''; history.replaceState(null, '', m.h); } }
  } catch (e) { /* لا خزانة */ }
  irsim();
})();
