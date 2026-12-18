'use strict';
/* مواقيت الصلاة (حساب الهيئة المصرية: الفجر ١٩٫٥°، العشاء ١٧٫٥°).
   منقولةٌ من mawaqit.js في الديوان: الحساب وحده، بلا اختيار الموضع. المكان: القاهرة.
   عند ضمّ هذا الباب إلى الديوان يُحذف هذا الملف ويُؤخذ ملف الديوان نفسه. */
const MAKAN = { lat: 30.0444, lng: 31.2357, tz: 'Africa/Cairo', ism: 'القاهرة' };
function qahira(d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: MAKAN.tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map(x => [x.type, x.value]));
  return { yawm: `${p.year}-${p.month}-${p.day}`, daqiqa: +p.hour * 60 + +p.minute };
}
const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI, dawrM = (a, b) => { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; };
function shams(jd) { const N = jd - 2451545, g = dawrM(357.529 + 0.98560028 * N, 360), q = dawrM(280.459 + 0.98564736 * N, 360), L = dawrM(q + 1.915 * Math.sin(rad(g)) + 0.020 * Math.sin(rad(2 * g)), 360), e = 23.439 - 0.00000036 * N, RA = dawrM(deg(Math.atan2(Math.cos(rad(e)) * Math.sin(rad(L)), Math.cos(rad(L)))) / 15, 24); return { mayl: deg(Math.asin(Math.sin(rad(e)) * Math.sin(rad(L)))), ta3dil: q / 15 - RA }; }
function mawaqit(yawm) {
  const LAT = MAKAN.lat, LNG = MAKAN.lng, [y, m, d] = yawm.split('-').map(Number); let Y = y, M = m; if (M <= 2) { Y--; M += 12; }
  const A = Math.floor(Y / 100), B = 2 - A + Math.floor(A / 4), jd = Math.floor(365.25 * (Y + 4716)) + Math.floor(30.6001 * (M + 1)) + d + B - 1524.5 - LNG / 360;
  const zawal = t => dawrM(12 - shams(jd + t).ta3dil, 24);
  const zawiya = (a, t, qabl) => { const dc = shams(jd + t).mayl, T = deg(Math.acos((-Math.sin(rad(a)) - Math.sin(rad(dc)) * Math.sin(rad(LAT))) / (Math.cos(rad(dc)) * Math.cos(rad(LAT))))) / 15; return zawal(t) + (qabl ? -T : T); };
  const asr = t => -deg(Math.atan(1 / (1 + Math.tan(rad(Math.abs(LAT - shams(jd + t).mayl))))));
  const kham = [zawiya(19.5, 5 / 24, true), zawal(.5) + 1 / 60, zawiya(asr(13 / 24), 13 / 24, false), zawiya(0.833, 18 / 24, false), zawiya(17.5, 18 / 24, false)];
  const u = new Date(yawm + 'T12:00:00Z'), farq = qahira(u).daqiqa / 60 - 12 - LNG / 15;
  return kham.map(h => Math.round(dawrM(h + farq, 24) * 60));
}
