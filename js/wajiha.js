// الواجهة: ثلاثة وجوه على صحيفةٍ واحدة. الإنسان يقول، والقرآن يُقرأ، والمضاهاة تجمع التركيب وشاهده وأقوال صاحبه.
import { ANA, AF3AL, FI3L, HURUF, TARAKIB, ASMA_ADWAR, TARTIB_ADWAR, tajrid } from './mu3jam.js';
import { sawgh, nass, madhkurat } from './sarf.js';
import { taqwim, mamsus } from './muharrik.js';
import { sir } from './murakkib.js';
import { iqra, ihfadh, khizana } from './khazn.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const raqm = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
// العدد والمعدود على قواعد العربية
function ma3dud(n, m) {
  if (n === 0) return 'لا ' + m.jam3;
  if (n === 1) return m.mufrad + ' ' + (m.muannath ? 'واحدة' : 'واحد');
  if (n === 2) return m.muthanna;
  const k = n % 100;
  if (k >= 3 && k <= 10) return raqm(n) + ' ' + m.jam3;
  if (k >= 11) return raqm(n) + ' ' + m.tamyiz;
  return raqm(n) + ' ' + m.mufrad;
}
const M = {
  qawl: { mufrad: 'قول', muthanna: 'قولان', jam3: 'أقوال', tamyiz: 'قولًا' },
  kalima: { mufrad: 'كلمة', muthanna: 'كلمتان', jam3: 'كلمات', tamyiz: 'كلمةً', muannath: true },
  ayah: { mufrad: 'آية', muthanna: 'آيتين', jam3: 'آيات', tamyiz: 'آيةً', muannath: true },
};
const mu3arrif = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

const S = {
  a3yan: {}, aqwal: [],
  ikhtiyarat: [], mustathna: new Set(),
  tasfiya: null, tafsil: new Set(),
  wajh: 'al-insan', mukhtar: null, nazir: null,
  yusuf: null, khizana: null, hifdh: 'mahalli',
};

// ——— الخزن ———
function ihfadhKull() { ihfadh({ a3yan: S.a3yan, aqwal: S.aqwal }); }
async function kataba(majmu3a, shay) {
  ihfadhKull();
  if (!S.khizana) return;
  try { await S.khizana.kataba(majmu3a, shay); } catch { S.hifdh = 'ta3adhdhar'; rasmHifdh(); }
}
function idmaj(a3yan, aqwal) {
  for (const a of a3yan) if (a?.id && !S.a3yan[a.id]) S.a3yan[a.id] = a;
  const mawjud = new Map(S.aqwal.map(q => [q.id, q]));
  for (const q of aqwal) {
    if (!q?.id) continue;
    const m = mawjud.get(q.id);
    if (!m) S.aqwal.push(q);
    else if (q.marju3 && !m.marju3) m.marju3 = q.marju3;
  }
  S.aqwal.sort((x, y) => (x.waqt < y.waqt ? -1 : x.waqt > y.waqt ? 1 : 0));
}

// ——— عونٌ على العرض ———
const tartib = id => S.aqwal.findIndex(q => q.id === id) + 1;
const ismAyn = id => (id === ANA ? 'أنا' : S.a3yan[id]?.ism ?? '؟');
const lafzQawl = q => nass(sawgh(q, S.a3yan));
const sighaLi = (q, mawdi3) => (q.tarkib === 'khabar' || q.tarkib === 'ju3l' ? 'madi' : q.tarkib === 'mawthiq' && mawdi3 === 'hadath' ? 'muakkad' : 'mansub');
const waqtNass = iso => { try { return new Intl.DateTimeFormat('ar-EG-u-nu-arab', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).format(new Date(iso)); } catch { return ''; } };

function kalimatHTML(kalimat) {
  return kalimat.map(k => `<span class="kalima">${k.ajza.map(j => {
    const miftah = j.naw3 === '3ayn' ? '3ayn:' + j.ids[0] : j.naw3 + ':' + j.ids[0];
    return `<span class="juz ${j.naw3}" role="button" tabindex="0" data-fi3l="tasfiya" data-miftah="${esc(miftah)}">${esc(j.n)}</span>`;
  }).join('')}</span>`).join(' ');
}
const rabitAyah = (a, k) => `<a href="#al-quran" data-fi3l="ayah" data-a="${a}"${k ? ` data-k="${k}"` : ''}>يوسف ${raqm(a)}</a>`;
const rabitQawl = id => `<a href="#al-insan" data-fi3l="qawl" data-id="${esc(id)}">القول ${raqm(tartib(id))}</a>`;

// بيان الحال: كلماتٌ تُسمّي الحال وسببها. ما لا سبب له في اللفظ يُقال إنه مفتوح.
function bayan(q, st) {
  const sabab = hal => { const s = st.asbab.find(x => x.hal === hal); return s ? rabitQawl(s.qawl) : ''; };
  switch (st.hal) {
    case 'marju3': return { w: 'muntazar', h: '<b>رُجع عنه</b>؛ باقٍ في الصحيفة ولا أثر له.' };
    case 'waqa3': {
      const ASMA = { irtafa3: 'ارتفع به مانعُ', mada: 'مضى به فعلُ', khulif: 'خولف به', wufiya: 'وُفّي به', mustathna: 'سقط به', ustuhiqq: 'استُحقّ به جُعلُ', uddiya: 'أُدّي به جُعلُ' };
      const athar = st.athar.map(a => `${ASMA[a.hal]} ${rabitQawl(a.fi)}`).join('، و');
      return { w: 'tamm', h: `<b>وقع</b>${athar ? '؛ ' + athar : ''}.` };
    }
    case 'mawquf': return { w: 'muntazar', h: `<b>موقوف</b>: ينتظر «${esc(nass(sawgh({ tarkib: 'ta3liq', hadath: null, ghaya: q.ghaya }, S.a3yan).slice(2)))}».` };
    case 'irtafa3': return { w: 'muntazar', h: `<b>ارتفع المانع</b> في ${sabab('irtafa3')}. الفعل لم يقع بعد، وارتفاع المانع لا يوجبه.` };
    case 'mada': return { w: 'tamm', h: `<b>مضى</b>: وقع الفعل في ${sabab('mada')} بعد ارتفاع المانع في ${sabab('irtafa3')}.` };
    case 'khulif': return { w: 'khalal', h: `<b>خولف</b>: وقع الفعل في ${sabab('khulif')} قبل الغاية.` };
    case 'qaim': return { w: 'muntazar', h: '<b>قائم</b>. لا أجل في لفظه، فلا يُحكم بفواته.' };
    case 'wufiya': return { w: 'tamm', h: `<b>وُفّي</b> في ${sabab('wufiya')}.` };
    case 'mustathna': return { w: 'tamm', h: `<b>سقط بالاستثناء</b>: ${sabab('mustathna')}.` };
    case 'mabdhul': return { w: 'muntazar', h: '<b>مبذول</b>: لم يأتِ به أحد.' };
    case 'ustuhiqq': return { w: 'muntazar', h: `<b>استحقّه ${esc(ismAyn(st.mustahiqq))}</b> في ${sabab('ustuhiqq')}، ولم يُؤدَّ بعد.` };
    case 'uddiya': return { w: 'tamm', h: `<b>أُدّي</b> إلى ${esc(ismAyn(st.mustahiqq))} في ${sabab('uddiya')}.` };
  }
  return { w: '', h: '' };
}

function shawahidQawl(q) {
  if (q.tarkib === 'khabar') return FI3L[q.hadath.fi3l].shawahid.slice(0, 2).map(([a, k]) => rabitAyah(a, k));
  return TARAKIB[q.tarkib].shawahid.map(sh => rabitAyah(sh.a, sh.huruf[0]));
}

// ——— وجه الإنسان ———
function talabHTML(s) {
  const t = s.talab, q = s.q;
  const khiyar = (c, lafz, sinf = '') => `<button type="button" class="khiyar ${sinf}" data-fi3l="ikhtar" data-c='${esc(JSON.stringify(c))}'>${esc(lafz)}</button>`;
  if (t.naw3 === 'bad2') return `
    <p class="talab">ابدأ بفعلٍ ماضٍ إن كان خبرًا وقع:</p>
    <div class="khiyarat">${AF3AL.map(f => khiyar({ t: 'fi3l', id: f.id }, f.madi[1])).join('')}</div>
    <p class="talab">أو بحرفٍ يُنشئ علاقة: «لن» للتعليق، و«لَـ…نّ» للموثق، و«لِمَن» للجُعل.</p>
    <div class="khiyarat">${['lan', 'la', 'liman'].map(h => khiyar({ t: 'harf', id: h }, HURUF[h].lafz, 'harf')).join('')}</div>`;
  if (t.naw3 === 'fi3l') {
    const sigha = sighaLi(q, t.mawdi3);
    return `<p class="talab">اختر الفعل:</p><div class="khiyarat">${AF3AL.map(f => khiyar({ t: 'fi3l', id: f.id }, f[sigha][1])).join('')}</div>`;
  }
  if (t.naw3 === 'wasl') {
    const ASMA = { hatta: 'حتى', illa: 'إلا أن', tamm: 'تمّ القول', ju3l: 'ثم الجُعل' };
    return `<p class="talab">${t.huruf.length ? 'زد حرفًا، أو امضِ:' : 'امضِ:'}</p><div class="khiyarat">
      ${t.huruf.map(h => HURUF[h] ? khiyar({ t: 'harf', id: h }, HURUF[h].lafz, 'harf') : khiyar({ t: 'harf', id: h }, 'مفعولٌ به')).join('')}
      ${t.khawatim.map(k => k === 'tamm' ? `<button type="button" class="zirr-awwal" data-fi3l="ikhtar" data-c='${esc(JSON.stringify({ t: 'khatm', id: k }))}'>${ASMA[k]}</button>` : khiyar({ t: 'khatm', id: k }, ASMA[k], k === 'ju3l' ? '' : 'harf')).join('')}
    </div>`;
  }
  // عين
  const fa3il = t.dawr === 'fa3il';
  const anaJaiz = fa3il || (t.dawr !== 'maf3ul2' && t.dawr !== 'ju3l' && t.h?.adwar.fa3il !== ANA);
  const a3yan = Object.values(S.a3yan).filter(a => !fa3il || a.naw3 === 'shakhs');
  const su2al = { fa3il: 'من الفاعل؟', maf3ul: 'مَن أو ما المفعول؟', maf3ul2: 'وما الذي أُوتي؟', ju3l: 'ما الجُعل؟' }[t.dawr] || `«${HURUF[t.dawr].lafz}» مَن أو ماذا؟`;
  return `<p class="talab">${su2al}</p>
    <div class="khiyarat">${anaJaiz ? khiyar({ t: '3ayn', id: ANA }, 'أنا') : ''}${a3yan.map(a => khiyar({ t: '3ayn', id: a.id }, a.ism)).join('')}</div>
    <form class="jadid" data-fi3l="ayn-jadida" data-ikhtar="1">
      <label>عينٌ جديدة<input name="ism" autocomplete="off" required maxlength="60" placeholder="اسمها كما تقوله"></label>
      <label>صنفها<select name="sinf">${fa3il ? '' : '<option value="shay">شيء</option>'}<option value="m">شخص، مذكّر</option><option value="f">شخص، مؤنّث</option></select></label>
      <button type="submit" class="zirr">إضافة واختيار</button>
    </form>`;
}

function murakkibHTML() {
  const s = sir(S.ikhtiyarat);
  const kalimat = sawgh(s.q, S.a3yan);
  let jism;
  if (s.tamm) {
    let ma = '';
    if (s.q.tarkib === 'khabar') {
      const m = mamsus(S.aqwal, s.q.hadath);
      const res = taqwim(S.aqwal);
      ma = m.length ? `<div class="mamsus"><p class="talab">هذا الخبر يطابق ${m.length === 1 ? 'قولًا سابقًا' : 'أقوالًا سابقة'}. أبقِ ما تعنيه:</p>${m.map(x => {
        const r = S.aqwal.find(q => q.id === x.fi);
        return `<label><input type="checkbox" data-fi3l="khuss" data-id="${esc(x.fi)}" ${S.mustathna.has(x.fi) ? '' : 'checked'}><span>القول ${raqm(tartib(x.fi))}: ${esc(lafzQawl(r))} <span class="khafi saghir">(${bayan(r, res[r.id]).h.replace(/<[^>]+>/g, '')})</span></span></label>`;
      }).join('')}</div>` : '<p class="talab">لا يمسّ هذا الخبر قولًا سابقًا.</p>';
    } else ma = `<p class="talab">يُنشئ ${TARAKIB[s.q.tarkib].ism === 'الجُعل' ? 'جُعلًا' : TARAKIB[s.q.tarkib].ism === 'الموثق' ? 'موثقًا' : 'تعليقًا'}. ${esc(TARAKIB[s.q.tarkib].hukm)}</p>`;
    jism = `${ma}<div class="murakkib-af3al"><button type="button" class="zirr-awwal" data-fi3l="qayyid">قيد القول</button></div>`;
  } else jism = talabHTML(s);
  return `<section class="murakkib" aria-label="قولٌ جديد">
    <p class="musawwada">${kalimat.length ? kalimatHTML(kalimat) : ''}${s.tamm ? '' : ` <span class="baqi">${kalimat.length ? '…' : 'قولٌ جديد…'}</span>`}</p>
    ${jism}
    ${S.ikhtiyarat.length ? `<div class="murakkib-af3al"><button type="button" class="zirr-khafi" data-fi3l="taraja3">تراجع عن آخر اختيار</button><button type="button" class="zirr-khafi" data-fi3l="imhu">محو المسودة</button></div>` : ''}
  </section>`;
}

function tafsilHTML(q, st) {
  const saff = (s, v) => (v ? `<dt>${s}</dt><dd>${v}</dd>` : '');
  const ahdath = [['hadath', 'الفعل'], ['ghaya', 'الغاية'], ['istithna', 'المستثنى']].filter(([m]) => q[m]);
  const a3yan = [...madhkurat(q, S.a3yan)].filter(m => m.startsWith('3ayn:')).map(m => esc(ismAyn(m.slice(5))));
  const f3 = ahdath.map(([m, ism]) => `${ism}: ${esc(FI3L[q[m].fi3l].lem)} (${FI3L[q[m].fi3l].jidhr})، فاعله ${q[m].adwar.fa3il ? esc(ismAyn(q[m].adwar.fa3il)) : 'مَن يفعل'}`).join(' · ');
  const inf = ahdath.map(([m]) => ['maf3ul', 'maf3ul2'].filter(d => q[m].adwar[d]).map(d => esc(ismAyn(q[m].adwar[d]))).join('، ')).filter(Boolean).join(' · ');
  const nisab = [
    ...ahdath.flatMap(([m]) => TARTIB_ADWAR.filter(d => HURUF[d] && q[m].adwar[d]).map(d => `${HURUF[d].lafz} ${esc(ismAyn(q[m].adwar[d]))}`)),
    ...(q.ju3l ? ['الجُعل: ' + esc(ismAyn(q.ju3l))] : []),
    ...st.asbab.map(s => 'غيّره ' + rabitQawl(s.qawl)), ...st.athar.map(a => 'غيّر ' + rabitQawl(a.fi)),
  ].join(' · ');
  return `<dl class="tafsil">
    ${saff('الأصل (الجوهر)', a3yan.join('، '))}
    ${saff('المحمول (العرض)', bayan(q, st).h)}
    ${saff('الدهر (الزمان)', `قُيّد ${esc(waqtNass(q.waqt))}؛ ${q.tarkib === 'khabar' ? 'الفعل ماضٍ' : 'الفعل مستقبل'}`)}
    ${saff('النسب (الإضافة)', nisab)}
    ${saff('التوصيل (الوضع)', `القول ${raqm(tartib(q.id))} في الصحيفة، على تركيب ${TARAKIB[q.tarkib].ism}`)}
    ${saff('الآثار الوجودية (أن يفعل)', f3)}
    ${saff('الكائنات (أن ينفعل)', inf)}
    <dt>الاستواء، والأحوال، والمقدار</dt><dd>لا لفظ لها في تراكيب هذه النسخة.</dd>
    <dt>تنبيه</dt><dd>إنزال الأدوار تحت السور العشر [تقني]: اختيار الكاتب، ينتظر إقرار صاحب الديوان.</dd>
  </dl>`;
}

function qawlHTML(q, st) {
  const b = bayan(q, st);
  return `<li class="qawl ${q.marju3 ? 'marju3' : ''}" id="q-${esc(q.id)}">
    <div class="qawl-ras"><span class="raqm">${raqm(tartib(q.id))}</span><span>${TARAKIB[q.tarkib].ism}</span><span class="waqt">${esc(waqtNass(q.waqt))}</span></div>
    <p class="qawl-matn">${kalimatHTML(sawgh(q, S.a3yan))}</p>
    <p class="hal ${b.w}">${b.h}</p>
    <div class="qawl-dhayl"><span>الشاهد: ${shawahidQawl(q).join('، ')}</span>
      <button type="button" class="zirr-khafi" data-fi3l="tafsil" data-id="${esc(q.id)}" aria-expanded="${S.tafsil.has(q.id)}">${S.tafsil.has(q.id) ? 'طيّ التفصيل' : 'تفصيل'}</button>
      ${q.marju3 ? '' : `<button type="button" class="zirr-khafi" data-fi3l="ruju3" data-id="${esc(q.id)}">رجوع عن القول</button>`}</div>
    ${S.tafsil.has(q.id) ? tafsilHTML(q, st) : ''}
  </li>`;
}

function wasfMiftah(m) {
  const [naw3, id] = [m.slice(0, m.indexOf(':')), m.slice(m.indexOf(':') + 1)];
  if (naw3 === '3ayn') return { lafz: ismAyn(id) };
  if (naw3 === 'fi3l') return { lafz: FI3L[id].lem, quran: true };
  return { lafz: HURUF[id].lafz, wasf: HURUF[id].wasf, quran: true };
}

function insanHTML() {
  const res = taqwim(S.aqwal);
  let aqwal = S.aqwal;
  let ras = '';
  if (S.tasfiya) {
    aqwal = aqwal.filter(q => madhkurat(q, S.a3yan).has(S.tasfiya));
    const w = wasfMiftah(S.tasfiya);
    const mw = w.quran ? mawadi3(S.tasfiya) : null;
    ras = `<div class="tasfiya"><span>كل قولٍ فيه «<b>${esc(w.lafz)}</b>»${w.wasf ? ` <span class="khafi">(${esc(w.wasf)})</span>` : ''}: ${ma3dud(aqwal.length, M.qawl)}.</span>
      ${mw ? `<a href="#al-quran" data-fi3l="nazir" data-miftah="${esc(S.tasfiya)}">مواضعه في سورة يوسف: ${ma3dud(mw.length, M.kalima)}</a>` : ''}
      <button type="button" class="zirr-khafi" data-fi3l="la-tasfiya">الصحيفة كلها</button></div>`;
  }
  const a3yan = Object.values(S.a3yan);
  return `${murakkibHTML()}
    <div class="bab-ras" id="sahifa-ras"><h2>الصحيفة</h2><span class="khafi saghir">${ma3dud(S.aqwal.length, M.qawl)}. كل كلمةٍ في قولٍ مدخلٌ إلى ما يشاركها.</span></div>
    ${ras}
    ${aqwal.length ? `<ol class="sahifa">${[...aqwal].reverse().map(q => qawlHTML(q, res[q.id])).join('')}</ol>`
      : `<p class="farigh">${S.tasfiya ? 'لا قول فيه هذه الكلمة.' : 'الصحيفة بيضاء. ركِّب قولك الأول من الأعلى، مثل: <span class="mithal">لن أرسل العرض حتى يأذن لي يحيى</span>. ثم قل ما وقع، وانظر كيف تتغيّر حال ما قبله.'}</p>`}
    <div class="bab-ras"><h2>الأعيان</h2><span class="khafi saghir">من تُدار معهم الشؤون وما تُدار عليه.</span></div>
    ${a3yan.length ? `<div class="a3yan">${a3yan.map(a => `<button type="button" class="khiyar" data-fi3l="tasfiya" data-miftah="3ayn:${esc(a.id)}">${esc(a.ism)}</button>`).join('')}</div>` : '<p class="farigh">لا أعيان بعد. تُضاف العين حين تحتاج إليها في قول، أو من هنا.</p>'}
    <form class="jadid" data-fi3l="ayn-jadida">
      <label>عينٌ جديدة<input name="ism" autocomplete="off" required maxlength="60" placeholder="اسمها كما تقوله"></label>
      <label>صنفها<select name="sinf"><option value="shay">شيء</option><option value="m">شخص، مذكّر</option><option value="f">شخص، مؤنّث</option></select></label>
      <button type="submit" class="zirr">إضافة</button>
    </form>`;
}

const MASDAR = 'نصّ القرآن من مشروع تنزيل (<a href="https://tanzil.net"><bdi dir="ltr">tanzil.net</bdi></a>)، الإصدار العثماني ١٫١، برواية حفص عن عاصم، لم يُغيَّر منه حرف. والجذر واللِّمّة من مدوّنة القرآن الصرفية (<bdi dir="ltr">corpus.quran.com</bdi>)، الإصدار ٠٫٤ بالحرف العربي، وهما اجتهاد أهلها لا نصّ.';

// ——— وجه القرآن ———
// هل تحمل الكلمةُ هذا المفتاح (فعلًا من المعجم أو حرفًا)؟
function tahmil(w, miftah) {
  const [naw3, id] = [miftah.slice(0, miftah.indexOf(':')), miftah.slice(miftah.indexOf(':') + 1)];
  if (naw3 === 'fi3l') return w.p === 'V' && tajrid(w.l) === FI3L[id].lem;
  if (naw3 !== 'harf') return false;
  const h = HURUF[id];
  if (id === 'liman') return tajrid(w.l) === 'من' && (w.s || []).includes('ل/P');
  if (h.wasm) return (w.s || []).includes(h.lem + '/' + h.wasm) && (id !== 'la' || w.n === 1);
  return tajrid(w.l) === h.lem && w.p !== 'V';
}
function mawadi3(miftah) {
  const out = [];
  for (const ay of S.yusuf.ayat) ay.k.forEach((w, i) => { if (tahmil(w, miftah)) out.push([ay.a, i + 1]); });
  return out;
}
const mafatihKalima = w => [...AF3AL.map(f => 'fi3l:' + f.id), ...Object.keys(HURUF).map(h => 'harf:' + h)].filter(m => tahmil(w, m));
// الكلمة في شاهد أي تركيب؟
function fiShahid(a, k) {
  for (const [id, t] of Object.entries(TARAKIB)) for (const sh of t.shawahid) if (sh.a === a && sh.k.includes(k)) return { id, harf: sh.huruf.includes(k) };
  return null;
}
const NAW3 = { V: 'فعل', N: 'اسم', P: 'حرف' }, ZAMAN = { PERF: 'ماضٍ', IMPF: 'مضارع', IMPV: 'أمر' };

function hashiyaHTML() {
  const res = taqwim(S.aqwal);
  const aqwalBi = mafatih => S.aqwal.filter(q => !q.marju3 && mafatih.some(m => madhkurat(q, S.a3yan).has(m)));
  const qaimat = aqwal => aqwal.length ? `<ul>${aqwal.map(q => `<li><span class="qawl-mukhtasar">${esc(lafzQawl(q))}</span> <span class="khafi">${rabitQawl(q.id)}: ${bayan(q, res[q.id]).h.replace(/<a[^>]*>|<\/a>/g, '')}</span></li>`).join('')}</ul>` : '<p class="khafi">لا قول لك بها بعد.</p>';
  if (S.mukhtar) {
    const { a, k } = S.mukhtar, w = S.yusuf.ayat[a - 1].k[k - 1];
    const mafatih = mafatihKalima(w), sh = fiShahid(a, k);
    const nazair = w.l ? S.yusuf.ayat.flatMap(ay => ay.k.map((x, i) => [ay.a, i + 1, x]).filter(([, , x]) => x.l === w.l && x.p === w.p)) : [];
    const ayatN = new Set(nazair.map(x => x[0])).size;
    return `<aside class="hashiya" aria-label="حاشية الكلمة">
      <div class="hashiya-ras"><span class="hashiya-kalima">${esc(w.w)}</span><button type="button" class="zirr-khafi" data-fi3l="ighlaq">طيّ الحاشية</button></div>
      <p><a href="#al-quran" data-fi3l="ayah" data-a="${a}" data-k="${k}">عودة إلى موضعها: يوسف ${raqm(a)}، الكلمة ${raqm(k)}</a></p>
      <h3>بحسب المدوّنة</h3>
      <p>${NAW3[w.p] || ''}${w.v ? ' ' + ZAMAN[w.v] : ''}${w.r ? ` · الجذر ${esc(w.r)}` : ''}${w.l ? ` · اللِّمّة ${esc(w.l)}` : ' · لا لِمّة لها في المدوّنة'}</p>
      ${nazair.length ? `<h3>بهذه اللِّمّة في السورة: ${ma3dud(nazair.length, M.kalima)} في ${ayatN === 1 ? 'آيةٍ واحدة' : ma3dud(ayatN, M.ayah)}</h3>
      <p class="mawadi3">${nazair.map(([na, nk]) => `<a href="#al-quran" data-fi3l="ayah" data-a="${na}" data-k="${nk}" data-ibqa="1">${raqm(na)}</a>`).join('')}</p>` : ''}
      ${sh ? `<h3>من شاهد تركيب، وأقوالك عليه</h3><p><a href="#al-mudahat" data-fi3l="tarkib" data-id="${sh.id}">${TARAKIB[sh.id].ism}</a>: ${esc(TARAKIB[sh.id].hukm)}</p>${qaimat(S.aqwal.filter(q => !q.marju3 && q.tarkib === sh.id))}` : ''}
      <h3>${sh ? 'في سائر أقوالك' : 'في أقوالك'}</h3>
      ${mafatih.length ? qaimat(aqwalBi(mafatih).filter(q => !sh || q.tarkib !== sh.id)) : '<p class="khafi">ليست هذه الكلمة من ألفاظ هذه النسخة.</p>'}
    </aside>`;
  }
  if (S.nazir) {
    const w = wasfMiftah(S.nazir), mw = mawadi3(S.nazir);
    return `<aside class="hashiya" aria-label="حاشية المواضع">
      <div class="hashiya-ras"><span class="hashiya-kalima" style="font-family:var(--naskh)">${esc(w.lafz)}</span><button type="button" class="zirr-khafi" data-fi3l="ighlaq">طيّ الحاشية</button></div>
      <h3>مواضعه في السورة: ${ma3dud(mw.length, M.kalima)}</h3>
      <p class="mawadi3">${mw.map(([a, k]) => `<a href="#al-quran" data-fi3l="ayah" data-a="${a}" data-k="${k}" data-ibqa="1">${raqm(a)}</a>`).join('')}</p>
      <h3>في أقوالك</h3>${qaimat(aqwalBi([S.nazir]))}
      <p><a href="#al-insan" data-fi3l="tasfiya" data-miftah="${esc(S.nazir)}">عودة إلى أقوالي بهذه الكلمة</a></p>
    </aside>`;
  }
  return `<aside class="hashiya" aria-label="الحاشية"><p class="khafi">اختر كلمةً من السورة: تُعرض لِمّتها وجذرها بحسب المدوّنة، ونظائرها في السورة، وما قلتَه بها. الكلمات المنقوط تحتها بالحمرة شواهد التراكيب.</p></aside>`;
}

function quranHTML() {
  const y = S.yusuf;
  const mukh = S.mukhtar, wm = mukh ? y.ayat[mukh.a - 1].k[mukh.k - 1] : null;
  const ayat = y.ayat.map(ay => {
    const k = ay.k.map((w, i) => {
      const sh = fiShahid(ay.a, i + 1);
      const nazir = (S.nazir && tahmil(w, S.nazir)) || (wm && wm.l && w.l === wm.l && w.p === wm.p);
      const sinf = ['kq', sh ? 'fi-shahid' : '', sh?.harf ? 'harf-shahid' : '', nazir ? 'nazir' : '', mukh && mukh.a === ay.a && mukh.k === i + 1 ? 'mukhtar' : ''].filter(Boolean).join(' ');
      const madkhal = sh || mafatihKalima(w).length;
      return `<span class="${sinf}" role="button" tabindex="${madkhal ? 0 : -1}" id="k-${ay.a}-${i + 1}" data-fi3l="kalima" data-a="${ay.a}" data-k="${i + 1}">${esc(w.w)}</span>`;
    }).join(' ');
    return `${k} <span class="raqm-ayah" id="a-${ay.a}">\u06DD${raqm(ay.a)}</span>`;
  }).join(' ');
  return `<section class="mushaf-safha">
    <p class="sura-ism">سورة يوسف</p>
    <p class="basmala">${esc(y.basmala)}</p>
    <p class="ayat">${ayat}</p>
    <p class="masdar">${MASDAR}</p>
  </section>${hashiyaHTML()}`;
}

// ——— وجه المضاهاة ———
function ayahMuqtabasHTML(sh) {
  const ay = S.yusuf.ayat[sh.a - 1];
  return `<p class="ayah-muqtabas">${ay.k.map((w, i) => `<span class="kq ${sh.k.includes(i + 1) ? 'fi-shahid' : ''} ${sh.huruf.includes(i + 1) ? 'harf-shahid' : ''}" role="button" tabindex="-1" data-fi3l="kalima" data-a="${sh.a}" data-k="${i + 1}" data-intaqil="1">${esc(w.w)}</span>`).join(' ')} <span class="raqm-ayah">\u06DD${raqm(sh.a)}</span></p>
    <p class="saghir">${rabitAyah(sh.a, sh.huruf[0])}: اقرأها في موضعها من السورة.</p>`;
}
function mudahatHTML() {
  const res = taqwim(S.aqwal);
  const tarakib = ['ta3liq', 'mawthiq', 'ju3l'].map(id => {
    const t = TARAKIB[id], aqwal = S.aqwal.filter(q => q.tarkib === id && !q.marju3);
    return `<section class="tarkib" id="t-${id}">
      <h2>${t.ism}</h2>
      <p class="rasm">${t.rasm.map(x => `<span class="${x.startsWith('[') ? 'mawdi3' : 'harf'}">${esc(x)}</span>`).join(' ')}</p>
      <h3>الشاهد</h3>${t.shawahid.map(ayahMuqtabasHTML).join('')}
      <h3>الحكم المقترح <span class="wasm">[استنباط الكاتب من ظاهر التركيب، لا تفسيرٌ للآية]</span></h3>
      <p class="hukm">${esc(t.hukm)}</p>${t.tanbih ? `<p class="saghir khafi">${esc(t.tanbih)}</p>` : ''}
      <h3>أقوالك على هذا التركيب</h3>
      ${aqwal.length ? `<ul>${aqwal.map(q => `<li>${esc(lafzQawl(q))} <span class="saghir khafi">${rabitQawl(q.id)}: ${bayan(q, res[q.id]).h.replace(/<a[^>]*>|<\/a>/g, '')}</span></li>`).join('')}</ul>`
        : `<p class="khafi">لا قول لك عليه بعد. <a href="#al-insan">ركِّب واحدًا</a>.</p>`}
    </section>`;
  }).join('');
  const af3al = AF3AL.map(f => {
    const mw = mawadi3('fi3l:' + f.id), n = S.aqwal.filter(q => !q.marju3 && madhkurat(q, S.a3yan).has('fi3l:' + f.id)).length;
    const ta3addi = [...f.lazim, ...f.jaiz.map(d => ASMA_ADWAR[d] + ' (جائز)')].map(d => ASMA_ADWAR[d] || d).join('، ');
    return `<li><span class="lafz">${f.lem}</span>
      <div class="bayan"><span>الجذر ${f.jidhr}</span><span>في السورة: ${ma3dud(mw.length, M.kalima)}</span><span>يتعدّى إلى: ${ta3addi}</span>
      <span>شواهده: ${f.shawahid.map(([a, k]) => rabitAyah(a, k)).join('، ')}</span>
      <span>${n ? `<a href="#al-insan" data-fi3l="tasfiya" data-miftah="fi3l:${f.id}">في أقوالك: ${ma3dud(n, M.qawl)}</a>` : 'لا قول لك به بعد'}</span></div>
      ${f.tanbih ? `<p class="saghir khafi">${esc(f.tanbih)}</p>` : ''}</li>`;
  }).join('');
  return `<p>كل تركيبٍ هنا له ثلاثة أشياء: شاهده من السورة، وحكمه المقترح، وما قلتَه عليه. ومن أيّها بدأت بلغت الآخرَين.</p>
    ${tarakib}
    <section class="tarkib" id="t-khabar"><h2>الخبر وأفعاله</h2>
      <p class="rasm">${TARAKIB.khabar.rasm.map(x => `<span class="mawdi3">${esc(x)}</span>`).join(' ')}</p>
      <p class="hukm">${esc(TARAKIB.khabar.hukm)}</p>
      <p class="saghir khafi">الأفعال من لِمم سورة يوسف بحسب المدوّنة، وما تتعدّى به له موضعٌ في السورة. أسماء الأعيان من عندك. واستعمال الفعل في شأنك قولُك أنت، لا معنى الآية.</p>
      <ul class="af3al-jadwal">${af3al}</ul></section>`;
}

// ——— الرسم ———
function rasmHifdh() {
  const N = { mahalli: 'تُحفظ الصحيفة في هذا المتصفح وحده.', khizana: 'تُحفظ الصحيفة في خزانة الصفحة وفي هذا المتصفح.', ta3adhdhar: 'تعذّر الحفظ في خزانة الصفحة؛ الصحيفة محفوظة في هذا المتصفح.' };
  $('#hifdh').innerHTML = `${N[S.hifdh]} <button type="button" class="zirr-khafi" data-fi3l="nuskha">نسخ الصحيفة</button>
    <details class="istirja3"><summary>استرجاع صحيفةٍ منسوخة</summary><form data-fi3l="istirja3"><textarea name="nass" rows="3" dir="ltr" aria-label="نصّ الصحيفة المنسوخة" required></textarea><button type="submit" class="zirr">استرجاع</button> <span id="istirja3-hal"></span></form></details>`;
}
function rasm() {
  document.body.className = 'wajh-' + S.wajh.slice(3);
  document.querySelectorAll('.wujuh a').forEach(a => a.dataset.wajh === S.wajh ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('#matn').innerHTML = !S.yusuf ? '<p class="intizar">يُفتح الديوان…</p>' : S.wajh === 'al-quran' ? quranHTML() : S.wajh === 'al-mudahat' ? mudahatHTML() : insanHTML();
}
function ila(wajh) { S.wajh = wajh; rasm(); scrollTo(0, 0); if (location.hash !== '#' + wajh) location.hash = wajh; }
function tamarrar(id) { requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })); }

// ——— الأفعال ———
function ayn(form) {
  const d = new FormData(form), ism = String(d.get('ism') || '').trim().replace(/\s+/g, ' ');
  if (!ism) return null;
  const sinf = d.get('sinf');
  let a = Object.values(S.a3yan).find(x => x.ism === ism);
  if (!a) {
    a = { id: mu3arrif(), ism, naw3: sinf === 'shay' ? 'shay' : 'shakhs', ...(sinf === 'shay' ? {} : { jins: sinf }) };
    S.a3yan[a.id] = a;
    kataba('a3yan', a);
  }
  return a;
}

const AF = {
  ikhtar(el) { S.ikhtiyarat.push(JSON.parse(el.dataset.c)); S.mustathna.clear(); rasm(); },
  taraja3() { S.ikhtiyarat.pop(); S.mustathna.clear(); rasm(); },
  imhu() { S.ikhtiyarat = []; S.mustathna.clear(); rasm(); },
  khuss(el) { el.checked ? S.mustathna.delete(el.dataset.id) : S.mustathna.add(el.dataset.id); },
  qayyid() {
    const s = sir(S.ikhtiyarat);
    if (!s.tamm) return;
    const q = { id: mu3arrif(), waqt: new Date().toISOString(), ...s.q };
    if (q.tarkib === 'khabar' && S.mustathna.size) q.yakhuss = mamsus(S.aqwal, q.hadath).map(x => x.fi).filter(id => !S.mustathna.has(id));
    S.aqwal.push(q); S.ikhtiyarat = []; S.mustathna.clear(); S.tasfiya = null;
    kataba('aqwal', q); rasm(); tamarrar('q-' + q.id);
  },
  ruju3(el) {
    const q = S.aqwal.find(x => x.id === el.dataset.id);
    if (!q) return;
    q.marju3 = new Date().toISOString(); kataba('aqwal', q); rasm();
  },
  tafsil(el) { S.tafsil.has(el.dataset.id) ? S.tafsil.delete(el.dataset.id) : S.tafsil.add(el.dataset.id); rasm(); },
  tasfiya(el) { S.tasfiya = el.dataset.miftah; if (S.wajh !== 'al-insan') ila('al-insan'); else rasm(); tamarrar('sahifa-ras'); },
  'la-tasfiya'() { S.tasfiya = null; rasm(); },
  nazir(el) { S.nazir = el.dataset.miftah; S.mukhtar = null; ila('al-quran'); const m = mawadi3(S.nazir)[0]; if (m) tamarrar(`k-${m[0]}-${m[1]}`); },
  kalima(el) { S.mukhtar = { a: +el.dataset.a, k: +el.dataset.k }; S.nazir = null; if (el.dataset.intaqil) { ila('al-quran'); tamarrar(`k-${S.mukhtar.a}-${S.mukhtar.k}`); } else rasm(); },
  ayah(el) {
    const a = +el.dataset.a, k = +el.dataset.k || 0;
    if (!el.dataset.ibqa) { S.mukhtar = k ? { a, k } : null; if (!k) S.nazir = null; }
    if (S.wajh !== 'al-quran') ila('al-quran'); else if (!el.dataset.ibqa) rasm();
    tamarrar(k ? `k-${a}-${k}` : `a-${a}`);
  },
  qawl(el) { S.tasfiya = null; ila('al-insan'); tamarrar('q-' + el.dataset.id); },
  tarkib(el) { ila('al-mudahat'); tamarrar('t-' + el.dataset.id); },
  ighlaq() { S.mukhtar = null; S.nazir = null; rasm(); },
  lawh() {
    const l = document.documentElement.dataset.lawh === 'layl' ? 'nahar' : 'layl';
    document.documentElement.dataset.lawh = l; $('#zirr-lawh').textContent = l === 'layl' ? 'نهار' : 'ليل';
    try { localStorage.setItem('diwan-lawh', l); } catch {}
  },
  async nuskha(el) {
    const nass = JSON.stringify({ a3yan: S.a3yan, aqwal: S.aqwal });
    try { await navigator.clipboard.writeText(nass); el.textContent = 'نُسخت الصحيفة'; } catch { el.textContent = 'تعذّر النسخ'; }
  },
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-fi3l]');
  if (!el || el.tagName === 'FORM' || el.type === 'checkbox') return;
  if (el.tagName === 'A') e.preventDefault();
  AF[el.dataset.fi3l]?.(el);
});
document.addEventListener('change', e => { if (e.target.dataset?.fi3l === 'khuss') AF.khuss(e.target); });
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[role="button"][data-fi3l]')) { e.preventDefault(); AF[e.target.dataset.fi3l]?.(e.target); }
});
document.addEventListener('submit', e => {
  const form = e.target.closest('form[data-fi3l]');
  if (!form) return;
  e.preventDefault();
  if (form.dataset.fi3l === 'ayn-jadida') {
    const a = ayn(form);
    if (a && form.dataset.ikhtar) S.ikhtiyarat.push({ t: '3ayn', id: a.id });
    rasm();
  } else if (form.dataset.fi3l === 'istirja3') {
    const hal = $('#istirja3-hal');
    try {
      const d = JSON.parse(new FormData(form).get('nass'));
      if (!d || typeof d.a3yan !== 'object' || !Array.isArray(d.aqwal)) throw 0;
      const qabl = S.aqwal.length;
      idmaj(Object.values(d.a3yan), d.aqwal.filter(q => q && TARAKIB[q.tarkib] && FI3L[q.hadath?.fi3l]));
      ihfadhKull(); rasm();
      hal.textContent = `أُضيف ${ma3dud(S.aqwal.length - qabl, M.qawl)}.`;
    } catch { hal.textContent = 'ليس هذا نصَّ صحيفة. الصق ما نسخه زرّ «نسخ الصحيفة».'; }
  }
});
addEventListener('hashchange', () => {
  const w = location.hash.slice(1);
  const jadid = ['al-insan', 'al-quran', 'al-mudahat'].includes(w) ? w : 'al-insan';
  if (jadid === S.wajh) return;
  S.wajh = jadid; rasm(); scrollTo(0, 0);
});

// ——— البدء ———
(async function bad2() {
  try { const l = localStorage.getItem('diwan-lawh') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'layl' : 'nahar'); document.documentElement.dataset.lawh = l; $('#zirr-lawh').textContent = l === 'layl' ? 'نهار' : 'ليل'; } catch {}
  const mahfudh = iqra();
  if (mahfudh) idmaj(Object.values(mahfudh.a3yan || {}), mahfudh.aqwal || []);
  const w = location.hash.slice(1);
  if (['al-insan', 'al-quran', 'al-mudahat'].includes(w)) S.wajh = w;
  rasmHifdh();
  try {
    S.yusuf = await (await fetch(new URL('../data/yusuf.json', import.meta.url))).json();
    $('#masadir').innerHTML = MASDAR;
  } catch {
    $('#matn').innerHTML = '<p class="farigh">تعذّر فتح نصّ السورة. أعد فتح الصفحة.</p>';
    return;
  }
  rasm();
  // خزانة الصفحة قد تتأخر أو تغيب؛ الصفحة تعمل بدونها
  khizana().then(async kh => {
    if (!kh) return;
    try {
      const [a, q] = await Promise.all([kh.jalb('a3yan'), kh.jalb('aqwal')]);
      const ba3id = new Set(q.map(x => x.id)), ba3idA = new Set(a.map(x => x.id));
      idmaj(a, q);
      S.khizana = kh; S.hifdh = 'khizana';
      for (const x of Object.values(S.a3yan)) if (!ba3idA.has(x.id)) kh.kataba('a3yan', x).catch(() => {});
      for (const x of S.aqwal) if (!ba3id.has(x.id)) kh.kataba('aqwal', x).catch(() => {});
      ihfadhKull(); rasmHifdh();
      if (!S.ikhtiyarat.length && !document.activeElement?.matches('input, textarea, select')) rasm();
    } catch { /* تبقى الصحيفة في المتصفح */ }
  });
})();
