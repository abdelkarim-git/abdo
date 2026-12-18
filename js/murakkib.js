// المركِّب: نحوٌ يسير القولُ عليه اختيارًا بعد اختيار. في كل موضع لا يُعرض إلا ما يجيزه التركيب.
// الاختيارات تُحفظ قائمةً، والمسودة تُعاد من أولها عند كل اختيار؛ فالتراجع حذفُ آخرها.
import { FI3L } from './mu3jam.js';

function* dhayl(h, { fa3il, khawatim }) {
  const f = FI3L[h.fi3l];
  if (fa3il) h.adwar.fa3il = (yield { naw3: '3ayn', dawr: 'fa3il', h }).id;
  for (const d of f.lazim) h.adwar[d] = (yield { naw3: '3ayn', dawr: d, h }).id;
  for (;;) {
    const baqi = f.jaiz.filter(d => !(d in h.adwar));
    const c = yield { naw3: 'wasl', huruf: baqi, khawatim, h };
    if (c.t === 'khatm') return c.id;
    h.adwar[c.id] = (yield { naw3: '3ayn', dawr: c.id, h }).id;
  }
}

function* hadath(q, mawdi3, opts) {
  const c = yield { naw3: 'fi3l', mawdi3 };
  q[mawdi3] = { fi3l: c.id, adwar: {} };
  return yield* dhayl(q[mawdi3], opts);
}

function* nahw(q) {
  const c = yield { naw3: 'bad2' };
  if (c.t === 'fi3l') {
    q.tarkib = 'khabar';
    q.hadath = { fi3l: c.id, adwar: {} };
    yield* dhayl(q.hadath, { fa3il: true, khawatim: ['tamm'] });
  } else if (c.id === 'lan') {
    q.tarkib = 'ta3liq';
    yield* hadath(q, 'hadath', { fa3il: true, khawatim: ['hatta'] });
    q.ghaya = {};
    yield* hadath(q, 'ghaya', { fa3il: true, khawatim: ['tamm'] });
  } else if (c.id === 'la') {
    q.tarkib = 'mawthiq';
    const kh = yield* hadath(q, 'hadath', { fa3il: true, khawatim: ['illa', 'tamm'] });
    if (kh === 'illa') { q.istithna = {}; yield* hadath(q, 'istithna', { fa3il: true, khawatim: ['tamm'] }); }
  } else if (c.id === 'liman') {
    q.tarkib = 'ju3l';
    yield* hadath(q, 'hadath', { fa3il: false, khawatim: ['ju3l'] });
    q.ju3l = (yield { naw3: '3ayn', dawr: 'ju3l' }).id;
    yield { naw3: 'wasl', huruf: [], khawatim: ['tamm'] };
  }
}

// يعيد { q: المسودة, talab: ما يُنتظر اختياره, tamm }
export function sir(ikhtiyarat) {
  const q = {}, g = nahw(q);
  let r = g.next();
  for (const c of ikhtiyarat) { if (r.done) break; r = g.next(c); }
  return r.done ? { q, tamm: true } : { q, talab: r.value, tamm: false };
}
