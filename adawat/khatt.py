#!/usr/bin/env python3
"""يرسم «بسم الله الرحمن الرحيم» و«الحمد لله رب العالمين» خطوطًا من خط Amiri، لتُكتب على مهل.

المخرج ahwal/khatt.js على هيئة KHATT في الديوان: لكل عبارةٍ صندوقها ومسارها وحدود كلماتها،
وللبسملة نقطةُ بائها مسارًا مستقلًّا، لأنها تُكتب أولًا (المواصفة البصرية §١).
يحتاج: fontTools و uharfbuzz، وملف Amiri-Regular.ttf من نظام الهيئة.
"""
import json, os, sys
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

HUNA = os.path.dirname(os.path.abspath(__file__))


def ursum(tt, face, nass, afrid_nuqta):
    font = hb.Font(face)
    buf = hb.Buffer(); buf.add_str(nass); buf.guess_segment_properties(); hb.shape(font, buf)
    order, gs, glyf = tt.getGlyphOrder(), tt.getGlyphSet(), tt['glyf']
    pen, bp = SVGPathPen(gs, ntos=lambda v: f'{v:.0f}'), BoundsPen(gs)
    nuqta = None
    x = 0
    kalimat, bad2 = [], None
    infos = list(zip(buf.glyph_infos, buf.glyph_positions))
    awwal = min(i.cluster for i, _ in infos)
    for info, pos in infos:
        name = order[info.codepoint]
        if name == 'space':
            if bad2 is not None:
                kalimat.append([x, bad2]); bad2 = None
            x += pos.x_advance
            continue
        if bad2 is None:
            bad2 = x
        ox, oy = x + pos.x_offset, pos.y_offset
        flip = (1, 0, 0, -1, ox, -oy)
        g = glyf[name]
        if afrid_nuqta and info.cluster == awwal and g.isComposite():
            # الباء مركّبة من جسمها ونقطتها: تُرسم النقطة وحدها
            for c in g.components:
                t = (1, 0, 0, -1, ox + c.x, -(oy + c.y))
                bb = BoundsPen(gs); gs[c.glyphName].draw(bb)
                if c.y < 0 and nuqta is None:
                    np_ = SVGPathPen(gs, ntos=lambda v: f'{v:.0f}')
                    gs[c.glyphName].draw(TransformPen(np_, t))
                    x0, y0, x1, y1 = bb.bounds
                    nuqta = {'d': np_.getCommands(), 'cx': round(ox + c.x + (x0 + x1) / 2),
                             'cy': round(-(oy + c.y) - (y0 + y1) / 2)}
                else:
                    gs[c.glyphName].draw(TransformPen(pen, t))
                gs[c.glyphName].draw(TransformPen(bp, t))
        else:
            gs[name].draw(TransformPen(pen, flip)); gs[name].draw(TransformPen(bp, flip))
        x += pos.x_advance
    if bad2 is not None:
        kalimat.append([x, bad2])
    x0, y0, x1, y1 = bp.bounds
    h = 60
    # الكلمات من اليمين: [حدّها الأيمن، حدّها الأيسر]
    kalimat = [[round(a), round(b)] for a, b in reversed(kalimat)]
    out = {'nass': nass, 'box': [round(x0 - h), round(y0 - h), round(x1 - x0 + 2 * h), round(y1 - y0 + 2 * h)],
           'd': pen.getCommands(), 'words': kalimat}
    if nuqta:
        out['dot'] = nuqta
    return out


def main():
    khatt = sys.argv[1]
    tt = TTFont(khatt); face = hb.Face(open(khatt, 'rb').read())
    K = {'basmala': ursum(tt, face, 'بسم الله الرحمن الرحيم', True),
         'hamd': ursum(tt, face, 'الحمد لله رب العالمين', False)}
    if 'dot' not in K['basmala']:
        sys.exit('لم توجد نقطة الباء مركّبةً في هذا الخط')
    with open(os.path.join(HUNA, '..', 'ahwal', 'khatt.js'), 'w', encoding='utf-8') as f:
        f.write('/* مولَّد بـ adawat/khatt.py من خط Amiri (رخصة OFL). لا يُعدَّل باليد. */\n')
        f.write('window.KHATT=' + json.dumps(K, ensure_ascii=False, separators=(',', ':')) + ';\n')
    for k, v in K.items():
        print(k, v['box'], v['words'], v.get('dot', {}).get('cx'), len(v['d']))


if __name__ == '__main__':
    main()
