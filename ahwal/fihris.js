/* الأحوال: يختار القارئ لفظًا من ألفاظ القرآن، فتُعرض مواضعه مرتبةً بعلاقتها النحوية.
   لا شيء هنا من اختيار المحرِّر: الجذور كلها، والتصنيف من وسوم مدونة الصرف، والنص من تنزيل. */
(function () {
  'use strict';
  const A = window.ALFAZ, J = A.judhur;
  const fihris = document.getElementById('fihris'), lafz = document.getElementById('lafz');
  const HINDI = '٠١٢٣٤٥٦٧٨٩', hindi = (n) => String(n).replace(/\d/g, (d) => HINDI[d]);
  const mujarrad = (s) => s.replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640\s]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
  const MANAZIR = [['qalb', 'القلب والنفس', (x) => x.q >= 2], ['nahy', 'المنهيّ عنه', (x) => x.nahy > 0], ['kull', 'الكل', () => true]];
  const ASNAF = [['nahy', 'نُهي عنه'], ['nafy', 'نُفي'], ['amr', 'أُمر به'], ['shart', 'في شرط'], ['khabar', 'خبر']];
  const SILAT = [['', 'الكل'], ['x', 'إلّا'], ['j', 'جواب شرط'], ['s', 'تعليل']];
  const QADR = 40;
  const hal = { manzar: 'qalb', bahth: '', sinf: null, sila: '', adad: QADR, maftuh: null };
  J.forEach((x, i) => { x.i = i; x.b = mujarrad(x.j + ' ' + x.lem.map((l) => l[0]).join(' ')); });
  const tartib = J.slice().sort((a, b) => b.n - a.n);

  function el(wasm, sifat, ...awlad) {
    const e = document.createElement(wasm);
    for (const [k, v] of Object.entries(sifat || {})) {
      if (v === false || v == null) continue;
      if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
    }
    for (const w of awlad.flat(Infinity)) if (w != null && w !== false) e.append(w.nodeType ? w : document.createTextNode(w));
    return e;
  }
  const mukhtar = () => { const m = /^#j-(\d+)$/.exec(location.hash); return m ? J[+m[1]] : null; };

  // ── الفهرس: جدول الجذور ───────────────────────────────────────────────
  function irsimFihris(ibqa) {
    const m = mukhtar();
    const q = mujarrad(hal.bahth);
    const manzar = MANAZIR.find((x) => x[0] === hal.manzar)[2];
    let sufuf = tartib.filter((x) => (q ? x.b.includes(q) : manzar(x)));
    // في منظر القلب والنفس يتقدّم ما أكثرُ مواضعه بجوارها، لا ما كثر في القرآن كله
    if (!q && hal.manzar === 'qalb') sufuf = sufuf.slice().sort((a, b) => b.q / b.n - a.q / a.n || b.q - a.q);
    if (!q && hal.manzar === 'nahy') sufuf = sufuf.slice().sort((a, b) => b.nahy - a.nahy);
    const jism = el('tbody', {}, sufuf.map((x) => el('tr', { class: m === x ? 'mukhtar' : null },
      el('td', {}, el('button', { class: 'saff', 'aria-current': m === x ? 'true' : null, onclick: () => { location.hash = 'j-' + x.i; } },
        el('b', {}, x.j.split('').join(' ')), el('span', {}, x.lem.slice(0, 2).map((l) => l[0]).join('، ')))),
      el('td', { class: 'adad' }, hindi(x.n)))));
    const jadwal = el('table', {}, el('thead', {}, el('tr', {}, el('th', {}, 'الجذر وألفاظه'), el('th', { class: 'adad' }, 'كلمة'))), jism);
    if (ibqa) { fihris.querySelector('table').replaceWith(sufuf.length ? jadwal : el('table', {}, el('caption', { class: 'farigh' }, 'لا جذر بهذا اللفظ في القرآن.'))); return; }
    fihris.replaceChildren(
      el('h1', {}, 'الأحوال'),
      el('input', { class: 'bahth', type: 'search', 'aria-label': 'ابحث في ألفاظ القرآن', placeholder: 'حزن، خوف، صبر…', value: hal.bahth,
        oninput: (e) => { hal.bahth = e.target.value; irsimFihris(true); } }),
      el('div', { class: 'manazir', role: 'group', 'aria-label': 'ما يُعرض من الجذور' }, MANAZIR.map(([id, ism]) =>
        el('button', { 'aria-pressed': String(hal.manzar === id), onclick: () => { hal.manzar = id; hal.bahth = ''; irsimFihris(); } }, ism))),
      sufuf.length ? jadwal : el('table', {}, el('caption', { class: 'farigh' }, 'لا جذر بهذا اللفظ في القرآن.')));
  }

  // ── اللفظ: مواضعه بحسب علاقتها النحوية ────────────────────────────────
  function aya(s, a, w, sl) {
    const kalimat = A.ayat[s + ':' + a];
    const adawat = sl ? Object.values(sl) : [];
    return kalimat.map((k, i) => (i === w ? el('mark', {}, k) : adawat.includes(i) ? el('u', {}, k) : k))
      .reduce((acc, x, i) => (i ? acc.concat(' ', x) : [x]), []);
  }
  function irsimLafz() {
    const x = mukhtar();
    document.body.dataset.safha = x ? 'lafz' : 'fihris';
    if (!x) { lafz.replaceChildren(); document.title = 'الأحوال'; return; }
    document.title = x.j + ' · الأحوال';
    const aded = {}; for (const m of x.m) aded[m[3]] = (aded[m[3]] || 0) + 1;
    const mawjud = ASNAF.filter(([id]) => aded[id]);
    if (!aded[hal.sinf]) hal.sinf = mawjud[0][0];
    const fiSinf = x.m.filter((m) => m[3] === hal.sinf);
    const adadSila = (k) => fiSinf.filter((m) => m[4] && k in m[4]).length;
    if (hal.sila && !adadSila(hal.sila)) hal.sila = '';
    const mawadi3 = hal.sila ? fiSinf.filter((m) => m[4] && hal.sila in m[4]) : fiSinf;
    const silat = SILAT.filter(([k]) => !k || adadSila(k));
    lafz.replaceChildren(
      el('button', { class: 'ruju3', onclick: () => { location.hash = ''; } }, 'الجذور'),
      el('h1', { class: 'jidhr', tabindex: '-1' }, x.j.split('').join(' ')),
      el('p', { class: 'lemmat' }, x.lem.map((l) => l[0]).join('، ')),
      x.ma3na ? el('p', { class: 'ma3na' }, '«' + x.ma3na + '»') : null,
      x.tn ? el('details', { class: 'tarakib' }, el('summary', {}, 'تراكيبه ' + hindi(x.tn)),
        el('ul', {}, x.tarakib.map((t) => el('li', {}, t)))) : null,
      el('div', { class: 'manazir', role: 'group', 'aria-label': 'العلاقة النحوية' }, mawjud.map(([id, ism]) =>
        el('button', { 'aria-pressed': String(hal.sinf === id), onclick: () => { hal.sinf = id; hal.adad = QADR; hal.maftuh = null; irsimLafz(); } },
          ism + ' ' + hindi(aded[id])))),
      silat.length > 1 ? el('div', { class: 'manazir thani', role: 'group', 'aria-label': 'ما يتصل به' }, silat.map(([k, ism]) =>
        el('button', { 'aria-pressed': String(hal.sila === k), onclick: () => { hal.sila = k; hal.adad = QADR; hal.maftuh = null; irsimLafz(); } },
          k ? ism + ' ' + hindi(adadSila(k)) : ism))) : null,
      el('table', {}, el('thead', {}, el('tr', {}, el('th', {}, 'الآية'))),
        el('tbody', {}, mawadi3.slice(0, hal.adad).map(([s, a, w, , sl]) => {
          const mift = s + ':' + a + ':' + w, maft = hal.maftuh === mift;
          const jar = (d) => (A.ayat[s + ':' + (a + d)] ? el('p', { class: 'siyaq' }, A.ayat[s + ':' + (a + d)].join(' ') + ' \u06DD' + hindi(a + d)) : null);
          return el('tr', { class: maft ? 'mukhtar' : null }, el('td', {},
            maft ? jar(-1) : null,
            el('button', { class: 'aya', 'aria-expanded': String(maft), onclick: () => { hal.maftuh = maft ? null : mift; irsimLafz(); } }, aya(s, a, w, sl), ' \u06DD' + hindi(a)),
            maft ? jar(1) : null,
            el('p', { class: 'mawdi3' }, A.suwar[s - 1] + ' ' + hindi(a))));
        }))),
      mawadi3.length > hal.adad ? el('button', { class: 'mazid', onclick: () => { hal.adad += QADR; irsimLafz(); } }, 'المزيد') : null);
  }
  function irsim(jadid) {
    irsimFihris(); irsimLafz();
    if (jadid) { window.scrollTo(0, 0); const h = lafz.querySelector('h1'); if (h) h.focus({ preventScroll: true }); }
  }
  window.addEventListener('hashchange', () => { hal.sinf = null; hal.sila = ''; hal.adad = QADR; hal.maftuh = null; irsim(true); });
  irsim();
})();
