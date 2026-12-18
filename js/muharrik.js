// محرّك العلاقات: دالّة خالصة من الصحيفة إلى أحوال أقوالها.
// القاعدة: لا حال إلا ولها سببٌ لفظي، هو قولٌ بعينه في الصحيفة يُرجع إليه.
import { ANA } from './mu3jam.js';

// يطابق الحدثُ النمطَ إذا اتحد الفعل ووافق كلَّ دورٍ عيّنه النمط. ما سكت عنه النمط لا يُشترط.
export function yutabiq(namat, hadath) {
  if (!namat || !hadath || namat.fi3l !== hadath.fi3l) return false;
  for (const [d, v] of Object.entries(namat.adwar || {})) {
    if (v === undefined || v === null) continue;
    if (hadath.adwar?.[d] !== v) return false;
  }
  return true;
}

export const HAL_AWWAL = { ta3liq: 'mawquf', mawthiq: 'qaim', ju3l: 'mabdhul' };

// انتقال حال العلاقة r بالخبر kh. يعيد الحال الجديدة أو undefined.
function intiqal(r, st, kh) {
  const h = kh.hadath;
  if (r.tarkib === 'ta3liq') {
    if (st.hal === 'mawquf') {
      if (yutabiq(r.hadath, h)) return 'khulif';        // وقع الفعل قبل الغاية
      if (yutabiq(r.ghaya, h)) return 'irtafa3';         // وقعت الغاية: ارتفع المانع، ولا يجب الفعل
    } else if (st.hal === 'irtafa3' && yutabiq(r.hadath, h)) return 'mada';
  } else if (r.tarkib === 'mawthiq') {
    if (st.hal === 'qaim') {
      if (yutabiq(r.hadath, h)) return 'wufiya';
      if (r.istithna && yutabiq(r.istithna, h)) return 'mustathna';
    }
  } else if (r.tarkib === 'ju3l') {
    if (st.hal === 'mabdhul') {
      const fa = h.adwar?.fa3il;
      if (fa && fa !== ANA && yutabiq(r.hadath, h)) { st.mustahiqq = fa; return 'ustuhiqq'; }
    } else if (st.hal === 'ustuhiqq') {
      if (yutabiq({ fi3l: 'aata', adwar: { fa3il: ANA, maf3ul: st.mustahiqq, maf3ul2: r.ju3l } }, h)) return 'uddiya';
    }
  }
}

// تقويم الصحيفة: { [id]: { hal, asbab: [{ qawl, hal }], athar: [{ fi, hal }], mustahiqq? } }
export function taqwim(aqwal) {
  const res = {}, alaqat = [];
  for (const q of aqwal) {
    if (q.marju3) { res[q.id] = { hal: 'marju3', asbab: [], athar: [] }; continue; }
    if (q.tarkib !== 'khabar') {
      res[q.id] = { hal: HAL_AWWAL[q.tarkib], asbab: [], athar: [] };
      alaqat.push(q);
      continue;
    }
    res[q.id] = { hal: 'waqa3', asbab: [], athar: [] };
    for (const r of alaqat) {
      if (q.yakhuss && !q.yakhuss.includes(r.id)) continue;   // صاحب القول خصّه بعلاقاتٍ دون غيرها
      const st = res[r.id], jadid = intiqal(r, st, q);
      if (!jadid) continue;
      st.hal = jadid;
      st.asbab.push({ qawl: q.id, hal: jadid });
      res[q.id].athar.push({ fi: r.id, hal: jadid });
    }
  }
  return res;
}

// ما يمسّه خبرٌ لم يُقيَّد بعد: يُعرض على صاحبه قبل القيد ليخصّ أو يعمّ
export function mamsus(aqwal, hadath) {
  const tajriba = { id: '\u0000', tarkib: 'khabar', hadath };
  return taqwim([...aqwal, tajriba])[tajriba.id].athar;
}
