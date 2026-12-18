// الخزن: في هذا المتصفح دائمًا، وفي خزانة الصفحة إذا أتاحتها المنصّة. الصحيفة تُزاد ولا تُمحى.
const MIFTAH = 'diwan-lisan-yusuf-1';

export function iqra() {
  try { return JSON.parse(localStorage.getItem(MIFTAH)) || null; } catch { return null; }
}
export function ihfadh(hal) {
  try { localStorage.setItem(MIFTAH, JSON.stringify(hal)); return true; } catch { return false; }
}

// خزانة الصفحة (db): وثيقة لكل عين ولكل قول. يعيد null إذا لم تُتَح.
export async function khizana() {
  let db = null;
  try { db = await window.claude?.use?.('db'); } catch { db = null; }
  if (!db) return null;
  const jalb = async majmu3a => {
    const snap = await Promise.race([
      db.collection(majmu3a).get(),
      new Promise((_, rej) => setTimeout(() => rej(new Error('مهلة')), 10000)),
    ]);
    return snap.docs.map(d => d.data());
  };
  return {
    jalb,
    kataba: (majmu3a, shay) => db.doc(`${majmu3a}/${shay.id}`).set(shay),
  };
}
