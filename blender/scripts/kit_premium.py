"""30-qadam: dizaynli premium uylar (villa, shale, saroy) — uslub-v2.blend → kit modellari.

Manba: blender/uslub-v2.blend, sahna "Premium uylar", kolleksiyalar P1_villa, P2_shale, P3_saroy (egasi chizgan).
Har uy 30×42 villa uchastkasiga chizilgan (old tomoni −Y). Kirmaydi: maysa, g'isht devor, trotuar, yo'l (saytda chiziladi).
Kit uslubiga o'tkaziladi: qirra yumaloqlash (Bevel) olinmaydi — tekis qirrali qutilar; material → tekstura qatlami + niqob + rang.
Harakatli qismlar (tutun, bug', olov, favvora, basseyn suvi) alohida kichik modellar: sayt ularni kodda harakatlantiradi.
Natija joylashuvi (effektlar, uy balandligi) — packages/shared/data/premium.json ga yoziladi.
"""
import json
import os
import re

import bpy
from mathutils import Vector

from kit_core import LEAF, M_GLOW, M_NONE, M_SOFT, PLAIN, ROOF, STONE, WINDOW, WOOD, Model

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
BLEND = os.path.join(ROOT, 'blender', 'uslub-v2.blend')
DATA = os.path.join(ROOT, 'packages', 'shared', 'data', 'premium.json')

# Dizayn → kolleksiya va uchastka markazi (Blender'da uylar yonma-yon, har biri 40 m oraliqda).
DESIGNS = (('villa', 'P1_villa', 15.0), ('shale', 'P2_shale', 55.0), ('saroy', 'P3_saroy', 95.0))
# 50-qadam: 5 qavatli "Pog'onali villa" — alohida fayl (egasi tasdiqlagan), kolleksiya A2, uchastka markazi (120, 0).
UY5_BLEND = os.path.join(ROOT, 'blender', 'uy5qavat.blend')
UY5 = ('uy5', 'A2', Vector((120.0, 0.0, 0.0)))
# Saytda chiziladi: maysa, uchastka devori va darvoza (modelning darvoza ustunlari va ulardagi chiroqlar chiziqdan chiqadi).
UY5_EXCLUDE = re.compile(r'^(hovli|devor|darvoza_ust|lampa)(\.\d+)?$')
# Uzoq shakli (LOD): qavatlar, plitalar, oynalar, terrasa va tom asosiy yuzalari — ≤ 700 uchburchak.
UY5_LOD = re.compile(r'^(core|slab|glass|soffit|planter|rail|rail_yon|roof_slab|roof_deck|roof_pool|pool_rim|tom_rail_orqa|tom_rail_yon|perg_b|deck|hovuz|mashina_yoli|pav_pol|pav_tom|kirish_soyabon|sofa)(\.\d+)?$')
PLOT_D = 42.0
EXCLUDE = re.compile(r'(_maysa$|_d_|_trotuar$|_yol$)')
# Gullar zich: har to'p gulning yarmi qoladi (uchburchak tejash).
SPARSE_FLOWER = re.compile(r'_fl[135]$')
# Material → (qatlam, niqob). Rang — materialning o'z rangi (chiziqli).
LAYERS = {
    'pr_tom': (ROOF, M_NONE), 'pr_yogoch': (WOOD, M_NONE), 'pr_yogoch2': (WOOD, M_NONE),
    'pr_tosh': (STONE, M_NONE), 'pr_tosh2': (STONE, M_NONE), 'pr_kafel': (STONE, M_NONE),
    'pr_barg': (LEAF, M_NONE), 'pr_archa': (LEAF, M_NONE),
    # Oynalar — kit derazasi (oddiy uylardek: kunduzi ko'k oyna va ramka, tunda o'rtacha iliq yorug'lik);
    # LED/olov/suv o'z rangida yumshoq yonadi.
    'pr_oyna': (WINDOW, M_GLOW), 'pr_led': (PLAIN, M_SOFT), 'pr_yashil_led': (PLAIN, M_SOFT), 'pr_olov': (PLAIN, M_SOFT),
    'pr_suv': (PLAIN, M_SOFT), 'pr_suv2': (PLAIN, M_SOFT),
    # 50-qadam: "Pog'onali villa — 5 qavat" (uy5qavat.blend) materiallari.
    'a_oyna': (WINDOW, M_GLOW), 'a_lampa': (PLAIN, M_SOFT), 'g_suv': (PLAIN, M_SOFT),
    'a_yogoch': (WOOD, M_NONE), 'a_yogoch2': (WOOD, M_NONE), 'a_deck': (WOOD, M_NONE), 'a_tosh': (STONE, M_NONE), 'g_osimlik': (LEAF, M_NONE),
}
# Shaffof materiallar kitda shaffof emas — ochroq rang bilan.
LIGHTER = {'pr_shisha': 0.55, 'pr_bugu': 0.2, 'pr_tutun': 0.25, 'a_rail': 0.35}
# Harakatli qismlar: material yoki nom → effekt turi.
FX_MATERIAL = {'pr_tutun': 'smoke', 'pr_bugu': 'steam', 'pr_olov': 'fire'}
FX_NAME = (('saroy', re.compile(r'^p_jet\d+$'), 'jet'), ('villa', re.compile(r'^v_pool$'), 'water'))
# Saroyda yumaloq qismlar ko'p — katta qismlar soddalashtiriladi.
DECIMATE = {'saroy': (36, 0.45)}
MAX_TRIS = {'main': 6000, 'lod': 700}
LOD_MIN_SIZE = 4.5
MASS_HEIGHT = 3.0


# Kit derazasi rangi teksturadan (oq — o'zgarishsiz).
WHITE_MATERIALS = ('pr_oyna', 'a_oyna')


def _color(mat):
    if mat and mat.name in WHITE_MATERIALS:
        return (1.0, 1.0, 1.0)
    base = (0.8, 0.8, 0.8)
    if mat and mat.use_nodes:
        bsdf = mat.node_tree.nodes.get('Principled BSDF')
        if bsdf:
            base = tuple(bsdf.inputs['Base Color'].default_value[:3])
    k = LIGHTER.get(mat.name if mat else '', 0)
    return tuple(c + (1 - c) * k for c in base)


def _load(blend=BLEND, names=None):
    if not os.path.exists(blend):
        raise FileNotFoundError(f'{blend} yo\'q — premium uylar manbasi (egasining Blender fayli)')
    names = names or [c for _, c, _ in DESIGNS]
    with bpy.data.libraries.load(blend, link=False) as (src, dst):
        dst.collections = [c for c in src.collections if c in names]
    scene = bpy.context.scene
    for col in dst.collections:
        scene.collection.children.link(col)
    return {c.name: c for c in dst.collections}


def _fx_kind(design, obj):
    for d, pattern, kind in FX_NAME:
        if d == design and pattern.match(obj.name):
            return kind
    mats = {s.material.name for s in obj.material_slots if s.material}
    return next((FX_MATERIAL[m] for m in mats if m in FX_MATERIAL), None)


def _prepare(design, objs):
    """Bevel o'chiriladi; saroyda katta qismlarga Decimate qo'shiladi."""
    limit = DECIMATE.get(design)
    for o in objs:
        for m in o.modifiers:
            if m.type == 'BEVEL':
                m.show_viewport = False
        if limit and o.type == 'MESH' and sum(len(p.vertices) - 2 for p in o.data.polygons) > limit[0]:
            d = o.modifiers.new('kit_decimate', 'DECIMATE')
            d.ratio = limit[1]


def _polys(obj, depsgraph, origin):
    """Obyekt yuzalari → (nuqtalar, material) — uchastka markaziga nisbatan."""
    ev = obj.evaluated_get(depsgraph)
    me = ev.to_mesh()
    mw = ev.matrix_world
    out = []
    for p in me.polygons:
        slot = ev.material_slots[p.material_index] if ev.material_slots else None
        out.append(([mw @ me.vertices[i].co - origin for i in p.vertices], slot.material if slot else None))
    ev.to_mesh_clear()
    return out


def _add(model, polys):
    for pts, mat in polys:
        layer, mask = LAYERS.get(mat.name if mat else '', (PLAIN, M_NONE))
        model.polys.append((pts, Model._box_uv(pts, layer), layer, mask, _color(mat), None))


def _bbox(polys):
    pts = [q for pts, _ in polys for q in pts]
    lo = Vector((min(q.x for q in pts), min(q.y for q in pts), min(q.z for q in pts)))
    hi = Vector((max(q.x for q in pts), max(q.y for q in pts), max(q.z for q in pts)))
    return lo, hi


def _tris(model):
    return sum(len(p[0]) - 2 for p in model.polys)


def _is_lod(o, polys, lo, hi):
    """Uzoq shakliga: katta qism (barglarsiz)."""
    return max(hi.x - lo.x, hi.y - lo.y, hi.z - lo.z) >= LOD_MIN_SIZE and not any(m and m.name in ('pr_barg', 'pr_archa') for _, m in polys)


def _design(design, objs, origin, is_lod=_is_lod, is_mass=None):
    """Bitta dizayn: asosiy model, LOD, effekt modellari va premium.json yozuvi."""
    _prepare(design, objs)
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    models = []
    main, lod = Model(f'premium_{design}'), Model(f'premium_{design}_lod')
    fx = {}
    top = 0.0
    mass = []  # uyning asosiy qismi (to'qnashish qutisi va nik yorlig'i joyi)
    for o in sorted(objs, key=lambda x: x.name):
        polys = _polys(o, depsgraph, origin)
        if not polys:
            continue
        kind = _fx_kind(design, o)
        lo, hi = _bbox(polys)
        if kind:
            fx.setdefault(kind, []).append((o.name, polys, lo, hi))
            continue
        _add(main, polys)
        top = max(top, hi.z)
        if (is_mass(o) if is_mass else hi.z >= MASS_HEIGHT and max(hi.x - lo.x, hi.y - lo.y) >= LOD_MIN_SIZE):
            mass += [lo, hi]
        if is_lod(o, polys, lo, hi):
            _add(lod, polys)
    fx_out = []
    for kind, parts in sorted(fx.items()):
        # Bir turdagi qismlar bitta modelga (birinchisining shakli), har biri o'z joyida harakatlanadi.
        name, polys, lo, hi = parts[0]
        base = Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
        fm = Model(f'premium_{design}_{kind}')
        _add(fm, [([q - base for q in pts], m) for pts, m in polys])
        models.append(fm)
        for _, _p, plo, phi in parts:
            # Kit koordinatasi → sayt: x o'ng, z old (−y), y yuqori.
            fx_out.append({'kind': kind, 'model': fm.name, 'x': round((plo.x + phi.x) / 2, 2), 'y': round(plo.z, 2), 'z': round(-(plo.y + phi.y) / 2, 2)})
    for m, limit in ((main, MAX_TRIS['main']), (lod, MAX_TRIS['lod'])):
        if _tris(m) > limit:
            raise ValueError(f'{m.name}: {_tris(m)} uchburchak > {limit}')
    models += [main, lod]
    mlo = Vector((min(v.x for v in mass), min(v.y for v in mass), 0))
    mhi = Vector((max(v.x for v in mass), max(v.y for v in mass), 0))
    solid = {'x': round((mlo.x + mhi.x) / 2, 2), 'z': round(-(mlo.y + mhi.y) / 2, 2), 'hx': round((mhi.x - mlo.x) / 2, 2), 'hz': round((mhi.y - mlo.y) / 2, 2)}
    return models, {'height': round(top, 2), 'tris': _tris(main), 'solid': solid, 'fx': fx_out}


def _drop(cols):
    """Manba obyektlari eksportga tushmasin."""
    for col in cols.values():
        for o in list(col.all_objects):
            bpy.data.objects.remove(o, do_unlink=True)
        bpy.data.collections.remove(col)


def premium_models():
    """Har dizayn: asosiy model, uzoq ko'rinish (LOD) va effekt modellari. premium.json ham yoziladi."""
    cols = _load()
    models, info = [], {}
    for design, col_name, cx in DESIGNS:
        objs = [o for o in cols[col_name].all_objects if o.type == 'MESH' and not EXCLUDE.search(o.name) and not SPARSE_FLOWER.search(o.name)]
        part, info[design] = _design(design, objs, Vector((cx, PLOT_D / 2, 0)))
        models += part
    _drop(cols)
    # 50-qadam: 5 qavatli uy — o'z faylidan.
    design, col_name, origin = UY5
    cols = _load(UY5_BLEND, [col_name])
    objs = [o for o in cols[col_name].all_objects if o.type == 'MESH' and not UY5_EXCLUDE.match(o.name)]
    # Uy qutisi — faqat qavatlar va plitalar (orqa hovlidagi ayvon kirmaydi).
    part, info[design] = _design(design, objs, origin, lambda o, _p, _lo, _hi: bool(UY5_LOD.match(o.name)), lambda o: bool(re.match(r'^(core|slab)(\.\d+)?$', o.name)))
    models += part
    _drop(cols)
    with open(DATA, 'w', encoding='utf-8') as f:
        json.dump(info, f, ensure_ascii=False, indent=2)
        f.write('\n')
    return models
