"""Blender sahnasidagi `scenery` kolleksiyasi -> packages/shared/data/scenery.json (26-qadam).

Obyekt nomi = model id (`tree_chinor`, `bench`, `special_statue`...; Blender qo'shgan `.001` kabi qo'shimcha olib tashlanadi).
Koordinatalar: Blender X -> sayt x, Blender -Y -> sayt z (glTF kabi), Z atrofidagi burilish -> r, X o'lcham -> s.

Ishga tushirish (loyiha ildizidan):
  blender blender/shahar.blend -b -P blender/scripts/scenery_export.py
Eksportdan keyin `node packages/shared/scripts/check-scenery.ts` ishlaydi: obyekt uchastka, yo'l yoki
markaziy bino ustiga tushsa yoki model noma'lum bo'lsa — fayl O'ZGARMAYDI va xato chiqadi.
"""
import json
import os
import re
import subprocess
import sys

import bpy

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'packages', 'shared', 'data', 'scenery.json')
TMP = OUT + '.tmp'
COLLECTION = 'scenery'


def num(v, digits):
    return round(v, digits) + 0.0  # -0.0 emas


def model_id(name):
    return re.sub(r'\.\d+$', '', name)


def items():
    col = bpy.data.collections.get(COLLECTION)
    if col is None:
        raise SystemExit(f"'{COLLECTION}' kolleksiyasi topilmadi")
    bpy.context.view_layer.update()  # fon rejimida matrix_world yangilansin
    out = []
    for ob in sorted(col.all_objects, key=lambda o: o.name):
        loc = ob.matrix_world.to_translation()
        out.append({
            'm': model_id(ob.name),
            'x': num(loc.x, 2),
            'z': num(-loc.y, 2),
            'r': num(ob.matrix_world.to_euler().z, 4),
            's': num(ob.matrix_world.to_scale().x, 3),
        })
    return out


def main():
    data = items()
    with open(TMP, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.write('\n')
    check = subprocess.run(['node', os.path.join(ROOT, 'packages', 'shared', 'scripts', 'check-scenery.ts'), TMP], cwd=ROOT)
    if check.returncode != 0:
        os.remove(TMP)
        print('SCENERY: xato — scenery.json o\'zgarmadi')
        sys.exit(1)
    os.replace(TMP, OUT)
    print(f'SCENERY: {len(data)} ta obyekt -> {OUT}')


main()
