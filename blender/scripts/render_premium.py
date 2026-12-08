"""30-qadam: dizaynli uylar kartalari uchun rasm (kun, 3/4 burchak). Manba — uslub-v2.blend (kit_premium bilan bir xil).
Ishga tushirish: blender -b --factory-startup -P blender/scripts/render_premium.py -- <chiqish papkasi>"""
import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True

from kit_premium import DESIGNS, PLOT_D, UY5, UY5_BLEND, UY5_EXCLUDE, _load  # noqa: E402
import kit_pdecor  # noqa: E402

OUT = sys.argv[sys.argv.index('--') + 1]
W, H = 640, 400
EYE = Vector((0.75, -1.0, 0.8)).normalized()
# Kartada uchastka maysasi ko'rinadi; yo'l va trotuar — yo'q.
HIDE = ('_trotuar', '_yol')


def setup():
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE'
    scene.render.resolution_x, scene.render.resolution_y = W, H
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.view_settings.view_transform = 'Standard'
    scene.eevee.taa_render_samples = 32
    world = bpy.data.worlds.new('osmon')
    world.use_nodes = True
    bg = next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs['Color'].default_value = (0.9, 0.95, 1.0, 1)
    bg.inputs['Strength'].default_value = 0.8
    scene.world = world
    sun = bpy.data.lights.new('quyosh', 'SUN')
    sun.energy, sun.angle = 3.0, math.radians(5)
    light = bpy.data.objects.new('quyosh', sun)
    light.rotation_euler = (math.radians(40), math.radians(10), math.radians(-35))
    scene.collection.objects.link(light)
    cam = bpy.data.objects.new('kamera', bpy.data.cameras.new('kamera'))
    cam.data.type, cam.data.clip_end = 'ORTHO', 1000
    cam.rotation_euler = (-EYE).to_track_quat('-Z', 'Y').to_euler()
    scene.collection.objects.link(cam)
    scene.camera = cam
    return scene, cam


def _shot(scene, cam, right, up, col, name):
    """Kolleksiya kadrga to'liq sig'adigan qilib suratga olinadi."""
    pts = [o.matrix_world @ Vector(c) for o in col.all_objects if o is not None and o.type == 'MESH' and not o.hide_render for c in o.bound_box]
    xs, ys = [p.dot(right) for p in pts], [p.dot(up) for p in pts]
    centre = right * ((min(xs) + max(xs)) / 2) + up * ((min(ys) + max(ys)) / 2)
    cam.data.ortho_scale = max((max(xs) - min(xs)), (max(ys) - min(ys)) * W / H) * 1.04
    cam.location = centre + EYE * 200
    scene.render.filepath = os.path.join(OUT, f'{name}.png')
    bpy.ops.render.render(write_still=True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene, cam = setup()
    cols = _load()
    for o in bpy.data.objects:
        for m in o.modifiers:
            if m.type == 'BEVEL':
                m.show_viewport = m.show_render = False
        if o.name.endswith(HIDE) or '_d_' in o.name:
            o.hide_render = True
    turn = cam.rotation_euler.to_matrix()
    right, up = turn @ Vector((1, 0, 0)), turn @ Vector((0, 1, 0))
    for design, col_name, cx in DESIGNS:
        for name, col in cols.items():
            col.hide_render = name != col_name
        _shot(scene, cam, right, up, cols[col_name], f'p_{design}')
    # 50-qadam: 5 qavatli uy — o'z faylidan (hovli maysasi va devori kartaga tushmaydi).
    for col in cols.values():
        col.hide_render = True
    design, col_name, _origin = UY5
    uy5 = _load(UY5_BLEND, [col_name])[col_name]
    for o in [x for x in uy5.all_objects if x is not None]:
        if UY5_EXCLUDE.match(o.name) or o.type != 'MESH':
            o.hide_render = True
    _shot(scene, cam, right, up, uy5, f'p_{design}')
    uy5.hide_render = True
    print(f'KIT premium rasmlar: {len(DESIGNS) + 1} (uchastka {PLOT_D} m)')
    render_pdecor(scene, cam, right, up)


# ---------- 31-qadam: premium bezaklar — kunduzi va tunda (do'kon kartasi) ----------
NIGHT_SKY, NIGHT_SUN = (0.05, 0.08, 0.2, 1), 0.25
# Kunduzi ko'rinmaydigan qismlar: prozhektor nuri (faqat tunda).
DAY_HIDE = ('pz_nur',)


def _glow(on):
    """Tunda yonadigan materiallar o'z rangida nur sochadi."""
    for m in bpy.data.materials:
        if m.name not in kit_pdecor.GLOW or not m.use_nodes:
            continue
        bsdf = m.node_tree.nodes.get('Principled BSDF')
        if bsdf:
            bsdf.inputs['Emission Color'].default_value = bsdf.inputs['Base Color'].default_value
            bsdf.inputs['Emission Strength'].default_value = 4.0 if on else 0.0


def render_pdecor(scene, cam, right, up):
    cols = kit_pdecor._load()
    for o in bpy.data.objects:
        for m in o.modifiers:
            if m.type == 'BEVEL':
                m.show_viewport = m.show_render = False
        if o.type == 'MESH' and (kit_pdecor.EXCLUDE.search(o.name) and not o.name.endswith('_maysa')):
            o.hide_render = True
    world = scene.world.node_tree.nodes['Background']
    sun = bpy.data.objects['quyosh'].data
    day = (tuple(world.inputs['Color'].default_value), world.inputs['Strength'].default_value, sun.energy)
    for item, col_name, (cx, cy, _cz) in kit_pdecor.ITEMS:
        for name, col in cols.items():
            col.hide_render = name != col_name
        # Maydondan uzoqdagi adashgan qismlar (kabel, pilik) chizilmaydi.
        for o in [x for x in cols[col_name].all_objects if x is not None and x.type == 'MESH']:
            c = o.matrix_world @ (sum((Vector(b) for b in o.bound_box), Vector()) / 8)
            if not o.name.startswith(DAY_HIDE) and (c.z < -1 or abs(c.x - cx) > 8 or abs(c.y - cy) > 8):
                o.hide_render = True
        objs = [o for o in cols[col_name].all_objects if o is not None and o.type == 'MESH' and not o.hide_render and not o.name.startswith(DAY_HIDE)]
        pts = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
        xs, ys = [p.dot(right) for p in pts], [p.dot(up) for p in pts]
        centre = right * ((min(xs) + max(xs)) / 2) + up * ((min(ys) + max(ys)) / 2)
        cam.data.ortho_scale = max((max(xs) - min(xs)), (max(ys) - min(ys)) * W / H) * 1.08
        cam.location = centre + EYE * 200
        for time in ('kun', 'tun'):
            is_night = time == 'tun'
            for o in [x for x in cols[col_name].all_objects if x is not None]:
                if o.name.startswith(DAY_HIDE):
                    o.hide_render = not is_night
            world.inputs['Color'].default_value = NIGHT_SKY if is_night else day[0]
            world.inputs['Strength'].default_value = 0.35 if is_night else day[1]
            sun.energy = NIGHT_SUN if is_night else day[2]
            _glow(is_night)
            scene.render.filepath = os.path.join(OUT, f'pb_{item}{"-tun" if is_night else ""}.png')
            bpy.ops.render.render(write_still=True)
    print(f'KIT premium bezak rasmlar: {len(kit_pdecor.ITEMS)} × 2')


main()
