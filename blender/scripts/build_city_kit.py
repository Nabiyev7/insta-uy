"""Ishga tushirish: blender -b --factory-startup -P blender/scripts/build_city_kit.py -- <chiqish.glb> [<premium.glb>]

Premium (dizaynli) uylar alohida faylga — sayt ularni faqat kerak bo'lganda yuklaydi (30-qadam)."""
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True

from kit_center import all_center  # noqa: E402
from kit_city import city_models, new_buildings  # noqa: E402
from kit_decor import all_decor  # noqa: E402
from kit_houses import all_buildings  # noqa: E402
from kit_levels import all_levels  # noqa: E402
from kit_lux import lux_decor, lux_lods  # noqa: E402
from kit_premium import premium_models  # noqa: E402
from kit_pdecor import pdecor_models  # noqa: E402
from kit_props import all_props  # noqa: E402
from kit_yard import yard_decor  # noqa: E402

# Hovli 24x34 m, uy markazi orqaga 7.5 m surilgan: 1–6 level o'z o'lchamida, 7–10 esa 1.2 baravar turadi.
LOW_SIZE = {'x': 11.25, 'front': 11.0, 'back': 8.5}
HIGH_SIZE = {'x': 7.7, 'front': 8.0, 'back': 6.7}
LOW_LEVELS = 6
MAX_TRIS = {'level': 2500, 'palace': 3500, 'civic': 2500, 'tower': 1000, 'decor': 300, 'big_decor': 500, 'lux': 600, 'big_lux': 900, 'lod': 250, 'two_floors': 3000}
BIG_DECOR = ('dam_besedka', 'dam_basseyn')
BIG_LUX = ('lux_pavilyon', 'lux_basseyn')
TWO_FLOORS = 5
TOWERS = ('bank', 'agentlik', 'novostroyka')
PALACE_FROM = 9


def check_level(model, level):
    """Har level hovli uchastkasiga sig'ishi va uchburchak chegarasidan oshmasligi shart (PLAN.md §2.5, §12)."""
    size = LOW_SIZE if level <= LOW_LEVELS else HIGH_SIZE
    pts = [p for poly in model.polys for p in poly[0]]
    if max(abs(p.x) for p in pts) > size['x'] or min(p.y for p in pts) < -size['front'] or max(p.y for p in pts) > size['back']:
        raise ValueError(f'{model.name}: uchastkaga sig\'maydi')
    tris = sum(len(poly[0]) - 2 for poly in model.polys)
    if tris > MAX_TRIS['palace' if level >= PALACE_FROM else 'two_floors' if level == TWO_FLOORS else 'level']:
        raise ValueError(f'{model.name}: {tris} uchburchak — ko\'p')



def check_center(model):
    limit = MAX_TRIS['tower' if model.name in TOWERS else 'civic']
    tris = sum(len(poly[0]) - 2 for poly in model.polys)
    if tris > limit:
        raise ValueError(f'{model.name}: {tris} uchburchak > {limit}')


def decor_kind(name):
    if name.startswith('lux_'):
        return 'lod' if name.endswith('_lod') else 'big_lux' if name in BIG_LUX else 'lux'
    return 'big_decor' if name in BIG_DECOR else 'decor'


def check_decor(model):
    tris = sum(len(poly[0]) - 2 for poly in model.polys)
    limit = MAX_TRIS[decor_kind(model.name)]
    if tris > limit:
        raise ValueError(f'{model.name}: {tris} uchburchak > {limit}')


def main():
    out = sys.argv[sys.argv.index('--') + 1]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    total = 0
    levels = all_levels()
    for level, model in enumerate(levels, 1):
        check_level(model, level)
    center = all_center()
    for model in center:
        check_center(model)
    city = city_models()
    limited = {b.name for b in new_buildings()}
    for model in city:
        if model.name in limited:
            check_center(model)
    decor = all_decor() + yard_decor() + lux_decor() + lux_lods()
    for model in decor:
        check_decor(model)
    for model in levels + all_buildings() + center + city + all_props() + decor:
        obj = model.build()
        tris = sum(len(p.vertices) - 2 for p in obj.data.polygons)
        total += tris
        print(f'KIT {model.name}: {tris}')
    print(f'KIT jami: {total}')
    export(out)
    premium_out = sys.argv[sys.argv.index('--') + 2] if len(sys.argv) > sys.argv.index('--') + 2 else None
    if premium_out:
        for obj in list(bpy.context.scene.objects):
            bpy.data.objects.remove(obj, do_unlink=True)
        # 30-qadam uylari va 31-qadam premium bezaklari bitta faylda (sayt kerak bo'lganda yuklaydi).
        for model in [*premium_models(), *pdecor_models()]:  # uchburchak chegarasi o'zida tekshiriladi
            obj = model.build()
            print(f'KIT {model.name}: {sum(len(p.vertices) - 2 for p in obj.data.polygons)}')
        export(premium_out)


def export(path):
    bpy.ops.export_scene.gltf(
        filepath=path, export_format='GLB', export_yup=True, export_normals=True, export_texcoords=True,
        export_vertex_color='ACTIVE', export_materials='EXPORT', export_animations=False, export_apply=False,
    )


main()
