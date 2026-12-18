/* الأحوال: بابٌ يسأل عن وقائع، ويعرض ما في القرآن، ويترك الحكم لصاحب الحال.
   لا يُحفظ شيء خارج الصفحة، ولا يسمّي هذا الباب منشأ خاطرٍ ولا يشخّص نية:
   السؤال عن واقعة، والتسمية للآية، والتأكيد لصاحب الحال. */
(function () {
  'use strict';
  const B = window.AHWAL;
  const matn = document.getElementById('matn');
  const jidhr = document.documentElement;

  // حال الصفحة، في الذاكرة وحدها
  const hal = { ajwiba: {}, ta2kid: {}, maftuh: {} };

  const AJWIBA = [['na3am', 'نعم'], ['la', 'لا'], ['la-adri', 'لا أدري']];
  const TA2KID = [['na3am', 'هذا حالي'], ['la', 'ليس حالي'], ['la-adri', 'لا أدري']];
  const AQSAM = [['tasmiya', 'الحال في القرآن'], ['mafza3', 'المفزع'], ['ya3qubuha', 'ما يعقبها']];
  const ALAMA = '\u06DD'; // علامة رأس الآية، ويتبعها رقمها بخط المصحف
  const NBSP = '\u00A0';  // لا تنفصل العلامة عن آخر لفظةٍ في الآية

  function el(wasm, sifat, ...awlad) {
    const e = document.createElement(wasm);
    for (const [k, v] of Object.entries(sifat || {})) {
      if (v === false || v == null) continue;
      if (k === 'class') e.className = v;
      else if (k === 'onclick') e.addEventListener('click', v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const w of awlad.flat(Infinity)) {
      if (w == null || w === false) continue;
      e.append(w.nodeType ? w : document.createTextNode(w));
    }
    return e;
  }

  const bab = (id) => B.abwab.find((b) => b.id === id);
  const babHali = () => bab(decodeURIComponent(location.hash.slice(1)));

  // ── الحكم على الوجه بما أُجيب ─────────────────────────────────────────
  // ظاهر: ثبتت شروطه كلها. معلّق: ثبت بعضها وبقي غيره بلا جواب أو بـ«لا أدري».
  // محجوب: نُفي شرطٌ منه. ساكت: لم يُجَب عن شيءٍ منه.
  function hukm(w) {
    let thabit = 0, baqi = [];
    for (const [q, matlub] of Object.entries(w.shurut)) {
      const j = hal.ajwiba[q];
      if (j === undefined || j === 'la-adri') baqi.push(q);
      else if (j === matlub) thabit++;
      else return { hal: 'mahjub' };
    }
    if (!baqi.length) return { hal: 'zahir' };
    return { hal: thabit ? 'mu3allaq' : 'sakit', baqi };
  }

  // ── نص الآية وموضعه وسياقه ────────────────────────────────────────────
  function aya(x, mukhtar) {
    return el('p', { class: 'aya' + (mukhtar ? ' mukhtar' : ''), 'aria-current': mukhtar ? 'true' : null },
      x.n, x.akhir === false ? null : NBSP + ALAMA + x.r);
  }

  function siyaq(x, miftah) {
    const [s, a] = x.m.split(':').map(Number);
    const ayat = [];
    for (let d = -2; d <= 2; d++) {
      const y = B.ayat[s + ':' + (a + d)];
      if (y) ayat.push(aya(y, d === 0));
    }
    return el('div', { class: 'siyaq', id: 's-' + miftah },
      el('p', { class: 'unwanSiyaq saghir khafi' }, 'سورة ' + B.ayat[x.m].s + '، والآية المذكورة مظلَّلة'),
      ayat,
      el('p', { class: 'mawdi3' }, zirrFath(miftah, 'إغلاق السياق', 'إغلاق السياق')));
  }

  function zirrFath(miftah, maftuh, mughlaq) {
    const f = !!hal.maftuh[miftah];
    return el('button', {
      class: 'fi3l', 'data-m': 'f:' + miftah, 'aria-expanded': String(f),
      onclick: () => { hal.maftuh[miftah] = !f; irsim(); },
    }, f ? maftuh : mughlaq);
  }

  function shahid(x, miftah) {
    const f = !!hal.maftuh[miftah];
    return [
      aya(x),
      el('p', { class: 'mawdi3' },
        el('span', {}, x.u + (x.juz2 ? '، من الآية' : '')),
        f ? null : zirrFath(miftah, 'إغلاق السياق', 'سياقها')),
      f ? siyaq(x, miftah) : null,
    ];
  }

  // ── الوجه ─────────────────────────────────────────────────────────────
  function lima(w) {
    const ajza2 = Object.entries(w.shurut).map(([q, j]) => `${j === 'na3am' ? 'نعم' : 'لا'} عن «${B.as2ila[q]}»`);
    return 'ظهر بجوابك: ' + ajza2.join('، و');
  }

  function qism(w, haql, unwan) {
    const ism = (w.asma2 && w.asma2[haql]) || unwan;
    if (!w[haql].length) {
      return el('section', { class: 'qism' },
        el('h4', {}, ism),
        el('p', { class: 'saghir khafi' }, 'لم يُقيَّد بعد. يبقى مفتوحًا حتى يُعيَّن بنصّه.'));
    }
    return el('section', { class: 'qism' },
      el('h4', {}, ism),
      w[haql].map((x, i) => shahid(x, `${w.id}:${haql}:${i}`)));
  }

  function qismAmal(w, awwal) {
    return el('section', { class: 'qism' },
      el('h4', {}, 'العمل ', el('small', {}, '(تحريرٌ من لفظ الآية)')),
      el('p', { class: awwal ? 'amalAwwal' : null }, w.amal));
  }

  function qismNazair(w) {
    if (!w.nazair.length) return null;
    return el('section', { class: 'qism' },
      el('h4', {}, 'نظائر'),
      el('div', { class: 'nazair' }, w.nazair.map((x, i) =>
        zirrFath(`${w.id}:n:${i}`, x.u, x.u))),
      w.nazair.map((x, i) => hal.maftuh[`${w.id}:n:${i}`] ? shahid(x, `${w.id}:nazair:${i}`) : null));
  }

  function qismSanad(w) {
    return el('section', { class: 'sanad saghir khafi' },
      el('p', {}, 'السند: ' + B.asanid[w.sanad]),
      w.hashiya ? el('p', {}, w.hashiya) : null);
  }

  function wajh(w) {
    const t = hal.ta2kid[w.id];
    const kashf = w.bila_ta2kid || t === 'na3am';
    const ajza2 = [
      el('h3', {}, w.ism),
      el('p', { class: 'lima saghir khafi' }, lima(w)),
    ];
    if (w.bila_ta2kid) ajza2.push(qismAmal(w, true));
    ajza2.push(qism(w, 'tasmiya', AQSAM[0][1]));
    if (!w.bila_ta2kid) {
      ajza2.push(el('section', { class: 'ta2kid' },
        el('h4', { id: 't-' + w.id }, 'أهذا حالك؟'),
        el('div', { class: 'ajwiba', role: 'group', 'aria-labelledby': 't-' + w.id },
          TA2KID.map(([qima, lafz]) => el('button', {
            class: 'jawab', 'data-m': `t:${w.id}:${qima}`, 'aria-pressed': String(t === qima),
            onclick: () => { hal.ta2kid[w.id] = t === qima ? undefined : qima; irsim(); },
          }, lafz))),
        t === 'la' ? el('p', { class: 'tanbih' }, 'تُرك هذا الوجه. والحكم لك.') : null,
        t === 'la-adri' ? el('p', { class: 'tanbih' }, 'اقرأ الآية في سياقها، ثم عُد إلى السؤال.') : null));
    }
    if (kashf) {
      ajza2.push(qism(w, 'mafza3', AQSAM[1][1]), qism(w, 'ya3qubuha', AQSAM[2][1]));
      if (!w.bila_ta2kid) ajza2.push(qismAmal(w, false));
      ajza2.push(qismNazair(w), qismSanad(w));
    }
    return el('article', { class: 'wajh', 'aria-label': w.ism }, ajza2);
  }

  // ── الباب: أسئلته، وتحت كل سؤالٍ ما ظهر به ────────────────────────────
  function safhatBab(b) {
    const wujuh = B.wujuh.filter((w) => Object.keys(w.shurut).every((q) => b.as2ila.includes(q)));
    const akhirShart = (w) => b.as2ila.filter((q) => q in w.shurut).pop();

    const as2ila = b.as2ila.map((q) => {
      const j = hal.ajwiba[q];
      const taht = [];
      if (j === 'la-adri') taht.push(el('p', { class: 'tanbih' }, 'لا بأس. إن تبيَّن لك فعُد إلى هذا السؤال.'));
      const zahira = [];
      for (const w of wujuh) {
        const h = hukm(w);
        if (h.hal === 'zahir' && akhirShart(w) === q) zahira.push(w);
        if (h.hal === 'mu3allaq' && q in w.shurut && hal.ajwiba[q] === w.shurut[q]) {
          taht.push(el('p', { class: 'tanbih' },
            'ما يظهر هنا يتوقف على جوابك عن: ' + h.baqi.map((x) => `«${B.as2ila[x]}»`).join('، و')));
        }
      }
      zahira.sort((x, y) => (y.bila_ta2kid ? 1 : 0) - (x.bila_ta2kid ? 1 : 0));
      for (const i of B.ihalat) {
        if (Object.entries(i.shurut).every(([x, m]) => hal.ajwiba[x] === m) && q in i.shurut && bab(i.ila)) {
          taht.push(el('p', { class: 'tanbih' }, i.nass + ' ',
            el('button', { class: 'fi3l', 'data-m': 'i:' + i.id, onclick: () => { location.hash = i.ila; } },
              'فتح الباب')));
        }
      }
      return el('section', { class: 'su2al' },
        el('h2', { id: 'q-' + q }, B.as2ila[q]),
        el('div', { class: 'ajwiba', role: 'group', 'aria-labelledby': 'q-' + q },
          AJWIBA.map(([qima, lafz]) => el('button', {
            class: 'jawab', 'data-m': `j:${q}:${qima}`, 'aria-pressed': String(j === qima),
            onclick: () => { hal.ajwiba[q] = j === qima ? undefined : qima; irsim(); },
          }, lafz))),
        taht,
        zahira.map(wajh));
    });

    return [
      el('div', { class: 'ra2s' },
        el('button', { class: 'fi3l', 'data-m': 'ruju3', onclick: () => { location.hash = ''; } }, 'الأبواب')),
      el('h1', { class: 'unwan' }, b.ism),
      el('p', { class: 'wasf khafi saghir' }, b.wasf),
      el('p', { class: 'bayan saghir khafi' }, 'أجب عمّا تعلمه. وما لا تدريه فقل فيه: لا أدري.'),
      el('div', { class: 'as2ila' }, as2ila),
    ];
  }

  // ── الصفحة الأولى ─────────────────────────────────────────────────────
  function safhatAbwab() {
    const sh = B.shahid;
    return [
      el('h1', { class: 'unwan' }, B.ism),
      sh.length ? el('div', { class: 'sadr' },
        el('p', { class: 'aya' }, sh.map((x) => x.n + NBSP + ALAMA + x.r).join(' ')),
        el('p', { class: 'mawdi3' }, el('span', {},
          sh[0].u + (sh.length > 1 ? '–' + sh[sh.length - 1].r : '')))) : null,
      el('h2', { class: 'su2alKabir' }, 'ما الذي بك؟'),
      el('nav', { class: 'abwab', 'aria-label': 'الأبواب' }, B.abwab.map((b) =>
        el('button', { class: 'bab', 'data-m': 'b:' + b.id, onclick: () => { location.hash = b.id; } },
          el('b', {}, b.ism), el('span', {}, b.wasf)))),
      el('p', { class: 'bayan saghir khafi' },
        'هذا الباب لا يحكم عليك. يسألك عن وقائع تعرفها، ويعرض عليك ما في القرآن، والحكم لك.'),
    ];
  }

  // ── الرسم ─────────────────────────────────────────────────────────────
  function irsim() {
    const m = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.m : null;
    const b = babHali();
    matn.replaceChildren(...(b ? safhatBab(b) : safhatAbwab()).flat(Infinity).filter(Boolean));
    document.title = b ? b.ism + ' · ' + B.ism : B.ism;
    if (m) {
      const e = matn.querySelector(`[data-m="${CSS.escape(m)}"]`);
      if (e) e.focus({ preventScroll: true });
    }
  }

  function waqt(w) {
    jidhr.dataset.waqt = w;
    for (const z of document.querySelectorAll('[data-waqt].jawab')) {
      z.setAttribute('aria-pressed', String(z.dataset.waqt === w));
    }
    const theme = document.querySelector('meta[name="theme-color"]');
    theme.setAttribute('content', getComputedStyle(jidhr).getPropertyValue('--qirtas').trim());
  }

  // رخصة «تنزيل» توجب ذكر المصدر ووصلةً إليه حيث يظهر النص
  const masdar = document.getElementById('nassMasdar');
  if (B.tanzil) {
    const [qabl, ba3d] = B.nass.split('تنزيل');
    masdar.append('نص القرآن: ' + qabl,
      el('a', { href: 'https://tanzil.net', rel: 'noopener' }, 'تنزيل'), ba3d);
  } else masdar.textContent = 'نص القرآن: ' + B.nass;
  document.getElementById('zirrNahar').addEventListener('click', () => waqt('nahar'));
  document.getElementById('zirrLayl').addEventListener('click', () => waqt('layl'));
  document.getElementById('zirrMahw').addEventListener('click', () => {
    hal.ajwiba = {}; hal.ta2kid = {}; hal.maftuh = {}; irsim();
  });
  window.addEventListener('hashchange', () => { irsim(); window.scrollTo(0, 0); });
  // إلى أن تُوصل المواقيت: نهارٌ وليلٌ يختار القارئ بينهما، والبدء بما عليه جهازه
  waqt(window.matchMedia('(prefers-color-scheme: dark)').matches ? 'layl' : 'nahar');

  // إذا أُعيد نشر الصفحة وهي مفتوحة عادت الأجوبة إلى مكانها؛ ولا يبقى شيءٌ بعد إغلاقها
  const hot = window.claude && window.claude.hot;
  function ibda2(d) {
    for (const k of ['ajwiba', 'ta2kid', 'maftuh']) if (d && d[k] && typeof d[k] === 'object') hal[k] = d[k];
    irsim();
  }
  if (hot && hot.snapshot) hot.snapshot(() => ({ ajwiba: hal.ajwiba, ta2kid: hal.ta2kid, maftuh: hal.maftuh }));
  if (hot && hot.ready) hot.ready(ibda2); else ibda2((hot && hot.data) || {});
})();
