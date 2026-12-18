import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AF3AL, TARAKIB, HURUF, tajrid, ANA } from '../js/mu3jam.js';
import { sawgh, nass } from '../js/sarf.js';
import { taqwim, mamsus, yutabiq } from '../js/muharrik.js';
import { sir } from '../js/murakkib.js';

const yusuf = JSON.parse(readFileSync(new URL('../data/yusuf.json', import.meta.url), 'utf8'));
const kalima = (a, k) => yusuf.ayat[a - 1].k[k - 1];

const a3yan = {
  yahya: { id: 'yahya', ism: 'يحيى', naw3: 'shakhs', jins: 'm' },
  sally: { id: 'sally', ism: 'سالي', naw3: 'shakhs', jins: 'f' },
  ard:   { id: 'ard', ism: 'العرض', naw3: 'shay' },
  aqd:   { id: 'aqd', ism: 'العقد', naw3: 'shay' },
  alf:   { id: 'alf', ism: 'ألف جنيه', naw3: 'shay' },
};
const H = (fi3l, adwar) => ({ fi3l, adwar });
let n = 0;
const kh = (fi3l, adwar, more = {}) => ({ id: 'q' + ++n, tarkib: 'khabar', hadath: H(fi3l, adwar), ...more });
const lafz = q => nass(sawgh(q, a3yan));

// ——— المعجم على المدوّنة ———
test('كل فعل: شواهده في السورة تحمل لِمّته وجذره بحسب المدوّنة', () => {
  for (const f of AF3AL) for (const [a, k] of f.shawahid) {
    const w = kalima(a, k);
    assert.equal(w.p, 'V', `${f.id} ${a}:${k}`);
    assert.equal(tajrid(w.l), f.lem, `${f.id} ${a}:${k} لِمّة ${w.l}`);
    assert.equal(w.r, f.jidhr, `${f.id} ${a}:${k}`);
  }
});

test('كل حرف تعدية لفعلٍ له موضعٌ بعد ذلك الفعل في آيةٍ من السورة', () => {
  for (const f of AF3AL) for (const d of [...f.lazim, ...f.jaiz]) {
    if (!HURUF[d]) continue;
    const h = HURUF[d];
    const wujid = yusuf.ayat.some(ay => ay.k.some((w, i) => tajrid(w.l) === f.lem && ay.k.slice(i + 1, i + 3).some(x =>
      h.muttasil ? (x.s || []).includes(h.lem + '/P') : tajrid(x.l) === h.lem)));
    assert.ok(wujid, `${f.lem} + ${h.lafz}`);
  }
});

test('شواهد التراكيب: حروفها في مواضعها من الآية', () => {
  const lem = (a, k) => tajrid(kalima(a, k).l);
  assert.equal(lem(66, 2), 'لن'); assert.equal(lem(66, 5), 'حتّى');
  assert.equal(lem(80, 24), 'لن'); assert.equal(lem(80, 27), 'حتّى');
  assert.ok(kalima(66, 10).s.includes('ل/EMPH')); assert.equal(kalima(66, 10).n, 1);
  assert.equal(lem(66, 12), 'إلّا'); assert.equal(lem(66, 13), 'أن');
  assert.ok(kalima(72, 5).s.includes('ل/P')); assert.equal(lem(72, 5), 'من');
  for (const t of Object.values(TARAKIB)) for (const sh of t.shawahid) for (const k of sh.k) assert.ok(kalima(sh.a, k));
});

// ——— الصوغ ———
test('الصوغ', () => {
  const t = { id: 't', tarkib: 'ta3liq', hadath: H('arsala', { fa3il: ANA, maf3ul: 'ard' }), ghaya: H('adhina', { fa3il: 'yahya', li: ANA }) };
  assert.equal(lafz(t), 'لن أرسل العرض حتى يأذن لي يحيى');
  assert.equal(lafz(kh('adhina', { fa3il: 'yahya', li: ANA })), 'أذن لي يحيى');
  assert.equal(lafz(kh('arsala', { fa3il: ANA, maf3ul: 'ard', ila: 'sally' })), 'أرسلتُ العرض إلى سالي');
  assert.equal(lafz(kh('arsala', { fa3il: 'sally', maf3ul: ANA, ila: 'yahya' })), 'أرسلتني سالي إلى يحيى');
  assert.equal(lafz(kh('aata', { fa3il: 'yahya', maf3ul: ANA, maf3ul2: 'aqd' })), 'آتاني يحيى العقد');
  assert.equal(lafz(kh('awfa', { fa3il: ANA, maf3ul: 'aqd', li: 'ard' })), 'أوفيتُ العقد للعرض');
  const m = { id: 'm', tarkib: 'mawthiq', hadath: H('ata', { fa3il: ANA, bi: 'aqd', maf3ul: 'yahya' }), istithna: H('akhadha', { fa3il: 'sally', maf3ul: 'aqd' }) };
  assert.equal(lafz(m), 'لآتينّ يحيى بالعقد إلا أن تأخذ سالي العقد');
  const j = { id: 'j', tarkib: 'ju3l', hadath: H('jaa', { bi: 'aqd', maf3ul: ANA }), ju3l: 'alf' };
  assert.equal(lafz(j), 'لِمَن جاءني بالعقد ألف جنيه');
});

// ——— المحرّك ———
const T = () => ({ id: 'T', tarkib: 'ta3liq', hadath: H('arsala', { fa3il: ANA, maf3ul: 'ard' }), ghaya: H('adhina', { fa3il: 'yahya', li: ANA }) });

test('التعليق: موقوف ← ارتفع المانع ← مضى؛ ولكل حالٍ سببها', () => {
  const idhn = kh('adhina', { fa3il: 'yahya', li: ANA }), irsal = kh('arsala', { fa3il: ANA, maf3ul: 'ard', ila: 'sally' });
  assert.equal(taqwim([T()]).T.hal, 'mawquf');
  let r = taqwim([T(), idhn]);
  assert.equal(r.T.hal, 'irtafa3');
  assert.deepEqual(r.T.asbab, [{ qawl: idhn.id, hal: 'irtafa3' }]);
  assert.deepEqual(r[idhn.id].athar, [{ fi: 'T', hal: 'irtafa3' }]);
  r = taqwim([T(), idhn, irsal]);
  assert.equal(r.T.hal, 'mada');
  assert.deepEqual(r.T.asbab.map(s => s.qawl), [idhn.id, irsal.id]);
});

test('التعليق: الفعل قبل الغاية مخالفة، ولا يرفعها إذنٌ لاحق', () => {
  const irsal = kh('arsala', { fa3il: ANA, maf3ul: 'ard' }), idhn = kh('adhina', { fa3il: 'yahya', li: ANA });
  assert.equal(taqwim([T(), irsal, idhn]).T.hal, 'khulif');
});

test('لا يمسّ التعليقَ خبرٌ سبقه، ولا إذنُ غير المعيَّن، ولا إرسالُ غير المعيَّن', () => {
  const idhn = kh('adhina', { fa3il: 'yahya', li: ANA });
  assert.equal(taqwim([idhn, T()]).T.hal, 'mawquf');
  assert.equal(taqwim([T(), kh('adhina', { fa3il: 'sally', li: ANA })]).T.hal, 'mawquf');
  assert.equal(taqwim([T(), kh('arsala', { fa3il: ANA, maf3ul: 'aqd' })]).T.hal, 'mawquf');
});

test('الاختصاص: إذنٌ واحد يطابق تعليقين، فيخصّه صاحبه بأحدهما', () => {
  const T2 = { ...T(), id: 'T2', hadath: H('arsala', { fa3il: ANA, maf3ul: 'aqd' }) };
  const h = H('adhina', { fa3il: 'yahya', li: ANA });
  assert.deepEqual(mamsus([T(), T2], h).map(x => x.fi), ['T', 'T2']);
  const r = taqwim([T(), T2, kh('adhina', h.adwar, { yakhuss: ['T2'] })]);
  assert.equal(r.T.hal, 'mawquf'); assert.equal(r.T2.hal, 'irtafa3');
});

test('الموثق: قائم بلا أجل؛ يُوفّى بالفعل، ويسقط بالمستثنى إذا سبق', () => {
  const M = () => ({ id: 'M', tarkib: 'mawthiq', hadath: H('ata', { fa3il: ANA, maf3ul: 'yahya', bi: 'aqd' }), istithna: H('akhadha', { fa3il: 'sally', maf3ul: 'aqd' }) });
  const fi3l = kh('ata', { fa3il: ANA, maf3ul: 'yahya', bi: 'aqd' }), mani3 = kh('akhadha', { fa3il: 'sally', maf3ul: 'aqd' });
  assert.equal(taqwim([M()]).M.hal, 'qaim');
  assert.equal(taqwim([M(), fi3l]).M.hal, 'wufiya');
  assert.equal(taqwim([M(), mani3]).M.hal, 'mustathna');
  assert.equal(taqwim([M(), fi3l, mani3]).M.hal, 'wufiya');
});

test('الجُعل: مبذول ← استُحقّ لأول من جاء به ← أُدّي بالإيتاء', () => {
  const J = { id: 'J', tarkib: 'ju3l', hadath: H('jaa', { maf3ul: ANA, bi: 'aqd' }), ju3l: 'alf' };
  const maji = kh('jaa', { fa3il: 'yahya', maf3ul: ANA, bi: 'aqd' }), thani = kh('jaa', { fa3il: 'sally', maf3ul: ANA, bi: 'aqd' });
  let r = taqwim([J, maji, thani]);
  assert.equal(r.J.hal, 'ustuhiqq'); assert.equal(r.J.mustahiqq, 'yahya');
  assert.equal(taqwim([J, maji, kh('aata', { fa3il: ANA, maf3ul: 'sally', maf3ul2: 'alf' })]).J.hal, 'ustuhiqq');
  assert.equal(taqwim([J, maji, kh('aata', { fa3il: ANA, maf3ul: 'yahya', maf3ul2: 'alf' })]).J.hal, 'uddiya');
});

test('الرجوع عن قول: يبقى في الصحيفة ويزول أثره', () => {
  const idhn = kh('adhina', { fa3il: 'yahya', li: ANA }, { marju3: '2026-12-18' });
  const r = taqwim([T(), idhn]);
  assert.equal(r.T.hal, 'mawquf'); assert.equal(r[idhn.id].hal, 'marju3');
});

test('المطابقة: ما سكت عنه النمط لا يُشترط', () => {
  assert.ok(yutabiq(H('arsala', { maf3ul: 'ard' }), H('arsala', { fa3il: ANA, maf3ul: 'ard', ila: 'sally' })));
  assert.ok(!yutabiq(H('arsala', { maf3ul: 'ard', ila: 'yahya' }), H('arsala', { fa3il: ANA, maf3ul: 'ard', ila: 'sally' })));
});

// ——— المركِّب ———
test('المركِّب: يسير بالاختيار، ولا يعرض إلا ما يجيزه التركيب', () => {
  const F = id => ({ t: 'fi3l', id }), A = id => ({ t: '3ayn', id }), Hf = id => ({ t: 'harf', id }), K = id => ({ t: 'khatm', id });
  const ikh = [Hf('lan'), F('arsala'), A(ANA), A('ard')];
  let s = sir(ikh);
  assert.equal(s.talab.naw3, 'wasl');
  assert.deepEqual(s.talab.huruf, ['ila', 'ma3']); assert.deepEqual(s.talab.khawatim, ['hatta']);
  assert.equal(lafz(s.q), 'لن أرسل العرض');
  s = sir([...ikh, K('hatta')]);
  assert.equal(s.talab.naw3, 'fi3l'); assert.equal(lafz(s.q), 'لن أرسل العرض حتى');
  s = sir([...ikh, K('hatta'), F('adhina'), A('yahya'), A(ANA)]);
  assert.deepEqual(s.talab.khawatim, ['tamm']);
  s = sir([...ikh, K('hatta'), F('adhina'), A('yahya'), A(ANA), K('tamm')]);
  assert.ok(s.tamm);
  assert.deepEqual(s.q, { tarkib: 'ta3liq', hadath: H('arsala', { fa3il: ANA, maf3ul: 'ard' }), ghaya: H('adhina', { fa3il: 'yahya', li: ANA }) });
  assert.equal(sir([]).talab.naw3, 'bad2');
  assert.equal(sir([Hf('liman'), F('jaa'), A('aqd')]).talab.khawatim[0], 'ju3l');
});
