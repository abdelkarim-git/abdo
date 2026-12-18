// صوغ القول: من البنية إلى اللفظ. لا يُحلَّل لفظٌ إلى بنية؛ القول يُركَّب اختيارًا فتُحفظ بنيته، ولفظه مرآتها.
import { ANA, FI3L, HURUF, TARTIB_ADWAR } from './mu3jam.js';

const ism = (a3yan, id) => (id === ANA ? 'أنا' : a3yan[id]?.ism ?? '؟');
const juz = (n, naw3, ...ids) => ({ n, naw3, ids });
const kalima = (...ajza) => ({ ajza });

// وصل الفعل بياء المتكلم: تسقط حركة آخره، والألف المقصورة تُمدّ
const wasl = lafz => lafz.replace(/[ُْ]$/, '').replace(/ى$/, 'ا');

export function sawghHadath(h, sigha, a3yan) {
  const out = [];
  if (!h || !h.fi3l) return out;
  const fi3l = FI3L[h.fi3l], ad = h.adwar || {};
  const fa = ad.fa3il;
  const shakhs = fa === ANA ? 0 : fa && a3yan[fa]?.jins === 'f' ? 2 : 1;
  const lafz = fi3l[sigha][shakhs];
  if (ad.maf3ul === ANA) out.push(kalima(juz(wasl(lafz), 'fi3l', h.fi3l), juz('ني', '3ayn', ANA)));
  else out.push(kalima(juz(lafz, 'fi3l', h.fi3l)));
  // الجارّ مع ضمير المتكلم يلي الفعل ويسبق الفاعل الظاهر: «يأذن لي يحيى»
  for (const d of TARTIB_ADWAR) if (HURUF[d] && ad[d] === ANA) out.push(kalima(juz(HURUF[d].damir, 'harf', d, ANA)));
  if (fa && fa !== ANA) out.push(kalima(juz(ism(a3yan, fa), '3ayn', fa)));
  for (const d of TARTIB_ADWAR) {
    const v = ad[d];
    if (v === undefined || v === null) continue;
    if (d === 'maf3ul' || d === 'maf3ul2') {
      if (v !== ANA) out.push(kalima(juz(ism(a3yan, v), '3ayn', v)));
      continue;
    }
    const harf = HURUF[d];
    if (v === ANA) continue;
    if (harf.muttasil) {
      let n = ism(a3yan, v);
      if (d === 'li' && n.startsWith('ال')) n = n.slice(1);   // ل + العرض = للعرض
      out.push(kalima(juz(harf.muttasil, 'harf', d), juz(n, '3ayn', v)));
    } else out.push(kalima(juz(harf.lafz, 'harf', d)), kalima(juz(ism(a3yan, v), '3ayn', v)));
  }
  return out;
}

const harf = id => kalima(juz(HURUF[id].lafz, 'harf', id));

// قولٌ تامّ أو مسودة: يُصاغ ما حضر منه
export function sawgh(q, a3yan) {
  const out = [];
  if (!q || !q.tarkib) return out;
  if (q.tarkib === 'khabar') return sawghHadath(q.hadath, 'madi', a3yan);
  if (q.tarkib === 'ta3liq') {
    out.push(harf('lan'), ...sawghHadath(q.hadath, 'mansub', a3yan));
    if (q.ghaya) out.push(harf('hatta'), ...sawghHadath(q.ghaya, 'mansub', a3yan));
  } else if (q.tarkib === 'mawthiq') {
    out.push(...sawghHadath(q.hadath, 'muakkad', a3yan));
    if (q.istithna) out.push(harf('illa'), harf('an'), ...sawghHadath(q.istithna, 'mansub', a3yan));
  } else if (q.tarkib === 'ju3l') {
    out.push(harf('liman'), ...sawghHadath(q.hadath, 'madi', a3yan));
    if (q.ju3l) out.push(kalima(juz(ism(a3yan, q.ju3l), '3ayn', q.ju3l)));
  }
  return out;
}

export const nass = kalimat => kalimat.map(k => k.ajza.map(j => j.n).join('')).join(' ');

// كل ما يذكره القول: أعيانه وأفعاله وحروفه
export function madhkurat(q, a3yan) {
  const s = new Set();
  for (const k of sawgh(q, a3yan)) for (const j of k.ajza) for (const id of j.ids) s.add(j.naw3 === '3ayn' || id === ANA ? '3ayn:' + id : j.naw3 + ':' + id);
  if (q.tarkib === 'mawthiq') s.add('harf:la');
  return s;
}
