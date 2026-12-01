"""31-qadam: 7 ta premium bezak — uslub-v2.blend, sahna "Premium bezaklar" → kit modellari (premium-kit.glb).

Kolleksiyalar B1_vertolyot … B7_mushak; har biri 12×12 m maydon markazida, old tomoni −Y (egasi chizgan).
Kirmaydi: maysa, render'da yashirilganlar, maydondan tashqaridagi adashgan qismlar, neon namunasidagi uy.
Harakatli qismlar (parrak, shar, nur, ekran, pol kataklari, salyut…) alohida kichik modellar: sayt ularni kodda harakatlantiradi.
Natija (o'lcham, effektlar joyi) — packages/shared/data/premium-decor.json.
"""
import json
import os
import re

import bpy
from mathutils import Vector

from kit_core import BRICK, M_NONE, M_SOFT, PLAIN, ROOF, STONE, WINDOW, WOOD, M_GLOW, Model
from kit_premium import BLEND, ROOT, _bbox, _color, _polys, _tris

DATA = os.path.join(ROOT, 'packages', 'shared', 'data', 'premium-decor.json')
SCENE = 'Premium bezaklar'
# id → (kolleksiya, maydon markazi x, y; neon — tom ustidagi taglik markazi va balandligi).
ITEMS = (
    ('vertolyot', 'B1_vertolyot', (0.0, 0.0, 0.0)), ('shar', 'B2_shar', (14.0, 0.0, 0.0)), ('neon', 'B3_neon', (28.0, 0.5, 3.2)),
    ('prozhektor', 'B4_prozhektor', (42.0, 0.0, 0.0)), ('kino', 'B5_kino', (0.0, 16.0, 0.0)), ('raqs', 'B6_raqs', (14.0, 16.0, 0.0)),
    ('mushak', 'B7_mushak', (28.0, 16.0, 0.0)),
)
FIELD_HALF = 6.5
EXCLUDE = re.compile(r'(_maysa$|^nn_uy$|^nn_tomsl$|^nn_oyna\d$)')
# Harakatli qismlar: (bezak, nom qolipi, tur, usul). group — hammasi bitta modelda; each — har biri o'z modeli; inst — birinchisining shakli har joyda.
FX = (
    ('vertolyot', re.compile(r'^hv_(parrak\d|mil)$'), 'rotor', 'group'),
    ('vertolyot', re.compile(r'^hv_dumdisk$'), 'tail', 'group'),
    ('vertolyot', re.compile(r'^hv_l\d+$'), 'blink', 'inst'),
    ('shar', re.compile(r'^hb_(shar|tomoq|ip\d)$'), 'float', 'group'),
    ('shar', re.compile(r'^hb_olov$'), 'fire', 'group'),
    ('neon', re.compile(r'^nn_yurak$'), 'heart', 'group'),
    ('prozhektor', re.compile(r'^pz_nur\d$'), 'beam', 'each'),
    ('kino', re.compile(r'^kn_ekran$'), 'screen', 'group'),
    ('raqs', re.compile(r'^dj_disko$'), 'disco', 'group'),
    ('raqs', re.compile(r'^dj_(t\d+|spotl\d)$'), 'tile', 'material'),
    ('mushak', re.compile(r'^ms_(u|iz)\d'), 'burst', 'material'),
)
# Rangi saytda beriladigan qismlar (raqs kataklari, kino ekrani) — oq, aks holda rang ko'paytirilib xiralashadi.
TINTED = {'tile', 'screen'}
# Salyut faqat tugma bosilganda ko'rinadi — uchburchak chegarasiga kirmaydi.
ON_DEMAND = {'burst'}
# Material → (qatlam, niqob). Yonadiganlari tunda o'z rangida (M_SOFT).
GLOW = {'pr_neon_s', 'pr_neon_p', 'pr_neon_k', 'pr_led', 'pr_yashil_led', 'pr_olov', 'pr_nur', 'pr_ekran', 'pr_pol1', 'pr_pol2', 'pr_pol3', 'pr_muj1', 'pr_muj2', 'pr_muj3', 'pr_disko'}
LAYERS = {'pr_tom': (ROOF, M_NONE), 'pr_yogoch2': (WOOD, M_NONE), 'pr_tosh2': (STONE, M_NONE), 'pr_gisht': (BRICK, M_NONE), 'pr_oyna': (WINDOW, M_GLOW)}
# Doimiy qism + doimiy effektlar chegarasi: lyuks bezak (≤ 900) × 1,5.
MAX_TRIS = 1350
# Ko'p uchburchakli yumaloq qismlar soddalashtiriladi: (bezak → (uchburchakdan ko'p bo'lsa, ulush)).
DECIMATE = {'vertolyot': (120, 0.5), 'shar': (200, 0.5), 'kino': (40, 0.5), 'raqs': (60, 0.5), 'mushak': (100, 0.5)}


def _load():
    names = [c for _, c, _ in ITEMS]
    with bpy.data.libraries.load(BLEND, link=False) as (src, dst):
        dst.collections = [c for c in src.collections if c in names]
    for col in dst.collections:
        bpy.context.scene.collection.children.link(col)
    return {c.name: c for c in dst.collections}


def _hidden(pts, ground):
    """Yerga tegib turgan pastki yuza ko'rinmaydi."""
    if len(pts) < 3 or max(q.z for q in pts) > ground + 0.05:
        return False
    n = (pts[1] - pts[0]).cross(pts[2] - pts[0])
    return n.length > 0 and n.normalized().z < -0.9


def _add(model, polys, ground=None):
    for pts, mat in polys:
        if ground is not None and _hidden(pts, ground):
            continue
        name = mat.name if mat else ''
        layer, mask = LAYERS.get(name, (PLAIN, M_SOFT if name in GLOW else M_NONE))
        model.polys.append((pts, Model._box_uv(pts, layer), layer, mask, _color(mat), None))


def _fx_rule(item, name):
    return next(((kind, how) for i, p, kind, how in FX if i == item and p.match(name)), None)


def _site(v):
    """Blender (x o'ng, −y old, z yuqori) → sayt (x, y yuqori, z old)."""
    return {'x': round(v.x, 2), 'y': round(v.z, 2), 'z': round(-v.y, 2)}


def _pivot(kind, polys, lo, hi):
    """Aylanadigan qism o'qi: nur — eng past nuqtasi (chiroq), dum parragi — markazi, qolganlari — pastki markaz."""
    if kind == 'beam':
        pts = [q for p, _ in polys for q in p]
        low = [q for q in pts if q.z < lo.z + 0.3]
        return sum(low, Vector()) / len(low)
    if kind == 'tail':
        return (lo + hi) / 2  # dum parragi o'z markazida "aylanadi" (eni navbat bilan torayadi)
    return Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))


def _prepare(item, objs):
    limit = DECIMATE.get(item)
    for o in objs:
        for m in o.modifiers:
            if m.type == 'BEVEL':
                m.show_viewport = False
        if limit and sum(len(p.vertices) - 2 for p in o.data.polygons) > limit[0]:
            o.modifiers.new('kit_decimate', 'DECIMATE').ratio = limit[1]


def _in_field(lo, hi, origin):
    return lo.z > -1 and abs((lo.x + hi.x) / 2 - origin.x) < FIELD_HALF + 1 and abs((lo.y + hi.y) / 2 - origin.y) < FIELD_HALF + 1


def pdecor_models():
    cols = _load()
    models, info = [], {}
    for item, col_name, (cx, cy, cz) in ITEMS:
        origin = Vector((cx, cy, cz))
        objs = [o for o in cols[col_name].all_objects if o.type == 'MESH' and not o.hide_render and not EXCLUDE.search(o.name)]
        _prepare(item, objs)
        bpy.context.view_layer.update()
        depsgraph = bpy.context.evaluated_depsgraph_get()
        main = Model(f'pb_{item}')
        groups = {}
        for o in sorted(objs, key=lambda x: x.name):
            polys = _polys(o, depsgraph, origin)
            if not polys:
                continue
            lo, hi = _bbox(polys)
            rule = _fx_rule(item, o.name)
            # Nur maydondan tashqariga (osmonga) chiqadi; qolgan adashgan qismlar kirmaydi.
            if not rule and not _in_field(lo + origin, hi + origin, origin):
                continue
            if not rule:
                _add(main, polys, ground=-origin.z)
                continue
            kind, how = rule
            polys = [pm for pm in polys if not _hidden(pm[0], -origin.z)]
            if how == 'material':
                mat = polys[0][1]
                key = f'{kind}{(mat.name[-1] if mat and mat.name[-1].isdigit() else "")}'
            elif how == 'each':
                key = f'{kind}{len([k for k in groups if k.startswith(kind)])}'
            else:
                key = kind
            groups.setdefault(key, (kind, how, []))[2].append(polys)
        fx_out, fx_tris, solid = [], 0, [p[0] for p in main.polys]
        for key, (kind, how, parts) in sorted(groups.items()):
            fm = Model(f'pb_{item}_{key}')
            if how == 'inst':
                first = parts[0]
                lo, hi = _bbox(first)
                base = _pivot(kind, first, lo, hi)
                _add(fm, [([q - base for q in pts], m) for pts, m in first])
                for polys in parts:
                    plo, phi = _bbox(polys)
                    fx_out.append({'kind': kind, 'model': fm.name, **_site(_pivot(kind, polys, plo, phi))})
                fx_tris += _tris(fm) * len(parts)
            else:
                every = [pm for polys in parts for pm in polys]
                lo, hi = _bbox(every)
                base = _pivot(kind, every, lo, hi)
                _add(fm, [([q - base for q in pts], m) for pts, m in every])
                fx_out.append({'kind': kind, 'model': fm.name, **_site(base)})
                if kind not in ON_DEMAND:
                    fx_tris += _tris(fm)
                if kind not in ON_DEMAND and kind != 'beam':
                    solid += [pts for pts, _ in every]
            if kind in TINTED:
                fm.polys = [(pts, uv, layer, mask, (1.0, 1.0, 1.0), n) for pts, uv, layer, mask, _c, n in fm.polys]
            models.append(fm)
        total = _tris(main) + fx_tris
        if total > MAX_TRIS:
            raise ValueError(f'pb_{item}: {total} uchburchak > {MAX_TRIS}')
        lo, hi = _bbox([(pts, None) for pts in solid])
        models.append(main)
        info[item] = {
            'size': {'w': round(hi.x - lo.x, 2), 'd': round(hi.y - lo.y, 2)}, 'center': {'x': round((lo.x + hi.x) / 2, 2), 'z': round(-(lo.y + hi.y) / 2, 2)},
            'height': round(max(hi.z, max((f['y'] for f in fx_out), default=0)), 2), 'tris': total, 'fx': fx_out,
        }
    for col in cols.values():
        for o in list(col.all_objects):
            bpy.data.objects.remove(o, do_unlink=True)
        bpy.data.collections.remove(col)
    with open(DATA, 'w', encoding='utf-8') as f:
        json.dump(info, f, ensure_ascii=False, indent=2)
        f.write('\n')
    return models
