/* الأحوال: بابٌ يسأل عن وقائع، ويعرض ما في القرآن، ويترك الحكم لصاحب الحال.
   لا يسمّي هذا الباب منشأ خاطرٍ ولا يشخّص نية: السؤال عن واقعة، والتسمية للآية، والتأكيد لصاحب الحال.
   الرسم من النقطة والباء وحدهما، والحركة كتابةٌ وحدها (المواصفة البصرية §١ و§٢ و§٦). */
(function () {
  'use strict';
  const B = window.AHWAL;
  const matn = document.getElementById('matn');
  const i3lan = document.getElementById('i3lan');
  const jidhr = document.documentElement;
  const SAKIN = window.matchMedia('(prefers-reduced-motion:reduce)').matches;

  // حال الصفحة، في الذاكرة وحدها. «rusima» ما كُتب من قبل، فلا يُكتب مرتين.
  const hal = { ajwiba: {}, ta2kid: {}, maftuh: {}, rusima: {} };

  const AJWIBA = [['na3am', 'نعم'], ['la', 'لا'], ['la-adri', 'لا أدري']];
  const TA2KID = [['na3am', 'هذا حالي'], ['la', 'ليس حالي'], ['la-adri', 'لا أدري']];
  const ALAMA = '\u06DD'; // علامة رأس الآية، ويتبعها رقمها بخط المصحف
  const NBSP = '\u00A0';  // لا تنفصل العلامة عن آخر لفظةٍ في الآية
  const HINDI = '٠١٢٣٤٥٦٧٨٩';
  const hindi = (s) => String(s).replace(/\d/g, (d) => HINDI[d]);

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

  // النقطة: معيَّنٌ كنقطة القلم. والباء: خطٌّ مبسوط ونقطته تحته.
  function nuqta(sinf) {
    const NS = 'http://www.w3.org/2000/svg';
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('class', 'nuqta' + (sinf ? ' ' + sinf : ''));
    s.setAttribute('viewBox', '0 0 10 10');
    s.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', 'M5 0l5 5-5 5-5-5z');
    s.append(p);
    return s;
  }
  const ba2 = () => el('div', { class: 'ba2', 'aria-hidden': 'true' }, el('i'), nuqta());

  // أول ظهورٍ لشيءٍ يُكتب؛ وما بعده يبقى مدادًا جافًّا
  function jadid(miftah) {
    if (hal.rusima[miftah]) return false;
    hal.rusima[miftah] = true;
    return true;
  }

  const bab = (id) => B.abwab.find((b) => b.id === id);
  const babHali = () => bab(decodeURIComponent(location.hash.slice(1)));

  // ── الحكم على الوجه بما أُجيب ─────────────────────────────────────────
  // ظاهر: ثبتت شروطه كلها. معلّق: ثبت بعضها وبقي غيره بلا جواب أو بـ«لا أدري».
  // محجوب: نُفي شرطٌ منه. ساكت: لم يُجَب عن شيءٍ منه.
  function hukm(w) {
    let thabit = 0;
    const baqi = [];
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

  function zirrFath(miftah, maftuh, mughlaq) {
    const f = !!hal.maftuh[miftah];
    return el('button', {
      class: 'fi3l', 'data-m': 'f:' + miftah, 'aria-expanded': String(f),
      onclick: () => { hal.maftuh[miftah] = !f; irsim(); },
    }, f ? maftuh : mughlaq);
  }

  function siyaq(x, miftah) {
    const [s, a] = x.m.split(':').map(Number);
    const ayat = [];
    for (let d = -2; d <= 2; d++) {
      const y = B.ayat[s + ':' + (a + d)];
      if (y) ayat.push(aya(y, d === 0));
    }
    return el('div', { class: 'siyaq' },
      el('p', { class: 'unwanSiyaq saghir khafi' }, 'سورة ' + B.ayat[x.m].s + '، والآية المذكورة مظلَّلة'),
      ayat,
      el('p', { class: 'mawdi3' }, zirrFath(miftah, 'إغلاق السياق', 'إغلاق السياق')));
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
      el('div', { class: 'nazair' }, w.nazair.map((x, i) => zirrFath(`${w.id}:n:${i}`, x.u, x.u))),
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
    const awwal = jadid('w:' + w.id);
    if (awwal) i3lan.textContent = 'ظهر وجه: ' + w.ism;
    const ajza2 = [
      ba2(),
      el('h3', {}, w.ism),
      el('p', { class: 'lima saghir khafi' }, lima(w)),
    ];
    if (w.bila_ta2kid) ajza2.push(qismAmal(w, true));
    ajza2.push(qism(w, 'tasmiya', 'الحال في القرآن'));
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
      ajza2.push(qism(w, 'mafza3', 'المفزع'), qism(w, 'ya3qubuha', 'ما يعقبها'));
      if (!w.bila_ta2kid) ajza2.push(qismAmal(w, false));
      ajza2.push(qismNazair(w), qismSanad(w));
    }
    return el('article', { class: 'wajh' + (awwal ? ' jadid' : ''), 'aria-label': w.ism }, ajza2);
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
        if (akhirShart(w) === q) {
          if (h.hal === 'zahir') zahira.push(w);
          else delete hal.rusima['w:' + w.id];   // إن عاد فظهر كُتب من جديد
        }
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
      if (j === undefined) delete hal.rusima['q:' + q];
      return el('section', { class: 'su2al' },
        // كل جوابٍ فعلٌ مشهود، وله نقطة مداد
        j !== undefined ? nuqta(jadid('q:' + q) ? 'jadid' : '') : null,
        el('h2', { id: 'q-' + q }, B.as2ila[q]),
        el('div', { class: 'ajwiba', role: 'group', 'aria-labelledby': 'q-' + q },
          AJWIBA.map(([qima, lafz]) => el('button', {
            class: 'jawab', 'data-m': `j:${q}:${qima}`, 'aria-pressed': String(j === qima),
            onclick: () => { hal.ajwiba[q] = j === qima ? undefined : qima; irsim(); },
          }, lafz))),
        // أصل السؤال: الآية التي أُخذ لفظه منها
        el('p', { class: 'asl saghir khafi' }, 'أصله: ', zirrFath('u:' + q, B.usul[q].u, B.usul[q].u)),
        hal.maftuh['u:' + q] ? el('div', { class: 'aslNass' }, shahid(B.usul[q], 'us:' + q)) : null,
        taht,
        zahira.map(wajh));
    });

    return [
      el('div', { class: 'ra2s' },
        el('button', { class: 'fi3l', 'data-m': 'ruju3', onclick: () => { location.hash = ''; } }, 'الأبواب')),
      el('h1', { class: 'unwan', tabindex: '-1' }, b.ism),
      el('p', { class: 'wasf khafi saghir' }, b.wasf),
      ba2(),
      // كل بابٍ يُفتح بحالٍ ذكره القرآن، قبل أي سؤال
      el('div', { class: 'sadr' },
        el('p', { class: 'saghir khafi' }, 'حالٌ ذكره القرآن'),
        shahid(b.mithal, 'm:' + b.id)),
      el('p', { class: 'bayan saghir khafi' }, 'أجب عمّا تعلمه. وما لا تدريه فقل فيه: لا أدري. ولكل سؤالٍ أصلٌ من آية.'),
      el('div', { class: 'as2ila' }, as2ila),
    ];
  }

  // ── الصفحة الأولى ─────────────────────────────────────────────────────
  function safhatAbwab() {
    const sh = B.shahid;
    return [
      el('h1', { class: 'unwan', tabindex: '-1' }, B.ism),
      ba2(),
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
  function irsim(ilaRa2s) {
    const m = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.m : null;
    const b = babHali();
    matn.replaceChildren(...(b ? safhatBab(b) : safhatAbwab()).flat(Infinity).filter(Boolean));
    document.title = b ? b.ism + ' · ' + B.ism : B.ism;
    if (ilaRa2s) {
      window.scrollTo(0, 0);
      matn.querySelector('h1').focus({ preventScroll: true });
    } else if (m) {
      const e = matn.querySelector(`[data-m="${CSS.escape(m)}"]`);
      if (e) e.focus({ preventScroll: true });
    }
  }

  // ── الوقت يحكم الصفحة: نهارٌ من الفجر إلى المغرب، وليلٌ بعده، بلا زرّ (البقرة ١٨٧) ──
  function baddilWaqt() {
    const now = qahira();
    const mw = mawaqit(now.yawm);
    const nahar = now.daqiqa >= mw[0] && now.daqiqa < mw[3];
    jidhr.dataset.waqt = nahar ? 'nahar' : 'layl';
    document.querySelector('meta[name="theme-color"]')
      .setAttribute('content', getComputedStyle(jidhr).getPropertyValue('--qirtas').trim());
    const sa3a = (n) => hindi(String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'));
    document.getElementById('waqtBayan').textContent =
      `الصفحة نهارٌ من الفجر إلى المغرب، وليلٌ بعده. بمواقيت ${MAKAN.ism}: الفجر ${sa3a(mw[0])}، المغرب ${sa3a(mw[3])}.`;
  }

  // ── الفاتحة والخاتمة: تُكتب البسملة على مهل، النقطة أولًا؛ ويُكتب الحمد ثم يجتمع في نقطة ──
  // على هيئة fatiha.js في الديوان. أول فتحٍ في اليوم لا يُتخطّى؛ وما بعده يُتخطّى بضغطة.
  function kitabaKhatt(ism, o) {
    o = o || {};
    const K = window.KHATT && window.KHATT[ism];
    if (!K) return Promise.resolve();
    const lawh = el('div', { class: 'khatt', role: 'img', 'aria-label': K.nass });
    const Bx = K.box, E = 420, xr = Bx[0] + Bx[2], cx = Bx[0] + Bx[2] / 2, cy = Bx[1] + Bx[3] / 2;
    lawh.innerHTML = `<svg viewBox="${Bx.join(' ')}"><defs>`
      + '<linearGradient id="kg" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>'
      + `<mask id="km" maskUnits="userSpaceOnUse" x="${Bx[0]}" y="${Bx[1]}" width="${Bx[2]}" height="${Bx[3]}">`
      + `<rect id="ke" y="${Bx[1]}" height="${Bx[3]}" width="${E}" fill="url(#kg)"/><rect id="kr" y="${Bx[1]}" height="${Bx[3]}" fill="#fff"/></mask></defs>`
      + `<g id="kt"><path d="${K.d}" fill="currentColor" mask="url(#km)"/>`
      + (K.dot ? `<path id="kd" d="${K.dot.d}" fill="currentColor"/>` : '') + '</g>'
      + (o.jam3 ? `<path id="kn" d="M${cx} ${cy - 90}l90 90-90 90-90-90z" fill="currentColor" opacity="0"/>` : '')
      + '</svg>';
    document.body.append(lawh);
    const q = (s) => lawh.querySelector(s);
    const ke = q('#ke'), kr = q('#kr'), kt = q('#kt'), kd = q('#kd'), kn = q('#kn');
    const setP = (p) => { ke.setAttribute('x', p - E); kr.setAttribute('x', p); kr.setAttribute('width', Math.max(0, xr - p + E)); };
    // جدول الكتابة: كلمةً كلمة، وبين الكلمتين وقفة
    const seg = [];
    let t = K.dot ? 2100 : 500, p = xr + E;
    K.words.forEach((w) => { const to = w[1] - 30, d = 1000 + (w[0] - w[1]) * 0.75; seg.push([t, t + d, p, to]); t += d + 420; p = to; });
    const tEnd = t - 420, ease = (u) => 0.5 - 0.5 * Math.cos(Math.PI * u);
    return new Promise((res) => {
      let done = false, raf = 0, t0 = 0, baqiya = false;
      const fin = () => {
        if (done) return; done = true; cancelAnimationFrame(raf);
        lawh.style.transition = 'opacity 1.2s ease'; lawh.style.opacity = 0;
        setTimeout(() => { lawh.remove(); res(); }, SAKIN ? 0 : 1250);
      };
      if (o.skip) lawh.addEventListener('click', fin);
      if (o.baqi) {
        lawh.tabIndex = 0;
        const iftah = () => { if (baqiya) fin(); };
        lawh.addEventListener('click', iftah);
        lawh.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') iftah(); });
      }
      const waqaf = () => { baqiya = true; lawh.setAttribute('aria-label', K.nass + '. اضغط للعودة إلى الأبواب.'); lawh.focus(); };
      if (SAKIN) {
        setP(Bx[0] - E);
        if (o.baqi) return waqaf();
        setTimeout(fin, 3000); return;
      }
      setP(p = xr + E); if (kd) kd.style.opacity = 0;
      const step = (now) => {
        if (done) return; if (!t0) t0 = now; const e = now - t0;
        if (kd) {
          const s = ease(Math.min(1, e / 1500));
          kd.style.opacity = s;
          kd.setAttribute('transform', `translate(${K.dot.cx} ${K.dot.cy}) scale(${0.2 + 0.8 * s}) translate(${-K.dot.cx} ${-K.dot.cy})`);
        }
        let x = xr + E;
        for (const g of seg) {
          if (e >= g[1]) x = g[3];
          else if (e > g[0]) { x = g[2] + (g[3] - g[2]) * ease((e - g[0]) / (g[1] - g[0])); break; }
          else break;
        }
        setP(x);
        if (o.jam3 && e > tEnd + 1100) {
          const s = ease(Math.min(1, (e - tEnd - 1100) / 1800));
          kt.setAttribute('transform', `translate(${cx} ${cy}) scale(${1 - 0.985 * s}) translate(${-cx} ${-cy})`);
          kt.style.opacity = 1 - s * s; kn.setAttribute('opacity', s * s);
        }
        if (e > tEnd + (o.jam3 ? 4300 : 1700)) { if (o.baqi) return waqaf(); return fin(); }
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    });
  }

  function ikhtim() {
    kitabaKhatt('hamd', { jam3: true, baqi: true }).then(() => {
      hal.ajwiba = {}; hal.ta2kid = {}; hal.maftuh = {}; hal.rusima = {};
      if (location.hash) location.hash = ''; else irsim(true);
    });
  }

  // ── البدء ─────────────────────────────────────────────────────────────
  // رخصة «تنزيل» توجب ذكر المصدر ووصلةً إليه حيث يظهر النص
  const masdar = document.getElementById('nassMasdar');
  if (B.tanzil) {
    const [qabl, ba3d] = B.nass.split('تنزيل');
    masdar.append('نص القرآن: ' + qabl, el('a', { href: 'https://tanzil.net', rel: 'noopener' }, 'تنزيل'), ba3d);
  } else masdar.textContent = 'نص القرآن: ' + B.nass;

  document.getElementById('khatmZirr').addEventListener('click', ikhtim);
  window.addEventListener('hashchange', () => irsim(true));
  baddilWaqt();
  setInterval(baddilWaqt, 60000);

  // إذا أُعيد نشر الصفحة وهي مفتوحة عادت الأجوبة إلى مكانها؛ ولا يبقى شيءٌ بعد إغلاقها
  const hot = window.claude && window.claude.hot;
  function ibda2(d) {
    for (const k of ['ajwiba', 'ta2kid', 'maftuh']) if (d && d[k] && typeof d[k] === 'object') hal[k] = d[k];
    irsim();
  }
  if (hot && hot.snapshot) hot.snapshot(() => ({ ajwiba: hal.ajwiba, ta2kid: hal.ta2kid, maftuh: hal.maftuh }));
  if (hot && hot.ready) hot.ready(ibda2); else ibda2((hot && hot.data) || {});

  // الفاتحة: يُحفظ تاريخ أول فتحٍ في اليوم وحده، ليُعرف هل تُتخطّى الكتابة
  let awwal = true;
  const yawm = qahira().yawm;
  try { awwal = localStorage.getItem('ahwal:fath') !== yawm; localStorage.setItem('ahwal:fath', yawm); } catch (e) { /* لا خزانة */ }
  kitabaKhatt('basmala', { skip: !awwal });
})();
