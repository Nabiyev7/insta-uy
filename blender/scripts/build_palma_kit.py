"""37-qadam: blender -b --factory-startup -P blender/scripts/build_palma_kit.py -- <palma-kit.glb>"""
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True

from kit_palma import palma_models  # noqa: E402


def main():
    out = sys.argv[sys.argv.index('--') + 1]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for model in palma_models():
        obj = model.build()
        print(f'KIT {model.name}: {sum(len(p.vertices) - 2 for p in obj.data.polygons)}')
    bpy.ops.export_scene.gltf(
        filepath=out, export_format='GLB', export_yup=True, export_normals=True, export_texcoords=True,
        export_vertex_color='ACTIVE', export_materials='EXPORT', export_animations=False, export_apply=False,
    )


main()
