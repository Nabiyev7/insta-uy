"""30-qadam: dizaynli uylar kartalari uchun rasm (kun, 3/4 burchak). Manba — uslub-v2.blend (kit_premium bilan bir xil).
Ishga tushirish: blender -b --factory-startup -P blender/scripts/render_premium.py -- <chiqish papkasi>"""
import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True

from kit_premium import DESIGNS, PLOT_D, _load  # noqa: E402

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
        pts = [o.matrix_world @ Vector(c) for o in cols[col_name].all_objects if o.type == 'MESH' and not o.hide_render for c in o.bound_box]
        xs, ys = [p.dot(right) for p in pts], [p.dot(up) for p in pts]
        centre = right * ((min(xs) + max(xs)) / 2) + up * ((min(ys) + max(ys)) / 2)
        cam.data.ortho_scale = max((max(xs) - min(xs)), (max(ys) - min(ys)) * W / H) * 1.04
        cam.location = centre + EYE * 200
        scene.render.filepath = os.path.join(OUT, f'p_{design}.png')
        bpy.ops.render.render(write_still=True)
    print(f'KIT premium rasmlar: {len(DESIGNS)} (uchastka {PLOT_D} m)')


main()
