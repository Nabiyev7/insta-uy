"""37-qadam: "PALMA OROL" kirishi va orol bezaklari — alohida palma-kit.glb (sayt orolga yaqinlashganda yuklaydi).

Modellar old tomoni −Y (saytda +Z). Haqiqiy brend/logo yo'q.
- palma_ark: ulkan darvoza-ark (≈30 m): 2 ta krem-marmar ustun (oltin vertikal chiziqlar), keng to'sin, ikki tomonda "PALMA OROL"
  oltin hajmli harflar, tepada kichik oltin palma; kechasi harflar va chiziqlar yumshoq yonadi, ustunlar tagidan yuqoriga yorug'lik.
- palma_ark_lod: uzoq ko'rinish.  palma_fonar: ko'prikdagi baland oltin fonar.  palma_panjara: ko'prik panjarasi (10 m).
- mayoq: mayoq.  monorels: estakada (ustun + 40 m to'sin).
- 40-qadam (shisha tunnel, `docs/palma-orol/tunnel/`): tunnel_halqa — oltin yarim halqa (har 6 m), tunnel_ayvon — kirish arkasi va
  yonib turadigan "PALMA OROL" lavhasi, marjon_a/b/c — suv osti marjonlari. Shisha, devorlar, baliqlar — saytda (`world/Tunnel.tsx`).
"""
import math

import bpy
from mathutils import Vector

from kit_core import CONCRETE, M_GLOW, M_NONE, M_SOFT, PLAIN, STONE, Model

CREAM, MARBLE, GOLD, DARK = '#efe6d4', '#f4efe6', '#d9a93a', '#2a2d33'
MAX_TRIS = {'palma_ark': 7000, 'palma_ark_lod': 300, 'palma_fonar': 260, 'palma_panjara': 260, 'mayoq': 700, 'monorels': 200,
             'tunnel_halqa': 160, 'tunnel_ayvon': 5000, 'marjon_a': 220, 'marjon_b': 200, 'marjon_c': 120}
ARCH = {'half': 22.0, 'pillar': 6.0, 'depth': 6.0, 'beam0': 22.0, 'beam1': 29.0}


def _text_polys(text, size, z, y, flip):
    """Blender matnini meshga aylantiradi → uchburchaklar (x markazda, harf yuzasi y tekisligida, oldi −Y yoki +Y)."""
    curve = bpy.data.curves.new('t', 'FONT')
    curve.body = text
    curve.size = size
    curve.extrude = 0.22
    curve.resolution_u = 2
    curve.align_x = 'CENTER'
    curve.space_character = 1.08
    obj = bpy.data.objects.new('t', curve)
    bpy.context.scene.collection.objects.link(obj)
    deps = bpy.context.evaluated_depsgraph_get()
    mesh = obj.evaluated_get(deps).to_mesh()
    out = []
    for poly in mesh.polygons:
        pts = [mesh.vertices[i].co.copy() for i in poly.vertices]
        out.append([Vector(((-p.x if flip else p.x), y + (p.z if flip else -p.z), z + p.y)) for p in pts])
    obj.evaluated_get(deps).to_mesh_clear()
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.curves.remove(curve)
    return out


def _fan(m, pts, color, mask):
    for i in range(1, len(pts) - 1):
        m.poly([pts[0], pts[i], pts[i + 1]], PLAIN, color, mask)


def _palm_icon(m, cx, z0, y):
    """Kichik oltin palma belgisi (to'sin ustida, ikki tomonga ko'rinadi)."""
    m.cbox(cx, y, z0, 0.5, 0.5, 3.4, PLAIN, GOLD, M_SOFT)
    top = z0 + 3.4
    for k in range(7):
        a = math.radians(-75 + k * 25)
        tip = (cx + math.sin(a) * 2.6, top + math.cos(a) * 1.6 - 0.6)
        for side in (-0.18, 0.18):
            m.poly([(cx, y + side, top), (cx + math.sin(a) * 1.2 + 0.25, y + side, top + 0.45), (tip[0], y + side, tip[1])], PLAIN, GOLD, M_SOFT)
            m.poly([(cx, y + side, top), (tip[0], y + side, tip[1]), (cx + math.sin(a) * 1.2 - 0.25, y + side, top - 0.1)], PLAIN, GOLD, M_SOFT)


def palma_ark():
    m = Model('palma_ark', max_face=4.0)
    h, p, d = ARCH['half'], ARCH['pillar'], ARCH['depth']
    for s in (-1, 1):
        x0, x1 = sorted((s * (h - p), s * h))
        m.box(x0 - 0.6, -d / 2 - 0.6, 0, x1 + 0.6, d / 2 + 0.6, 1.4, STONE, CREAM)          # taglik
        m.box(x0, -d / 2, 1.4, x1, d / 2, ARCH['beam0'], STONE, MARBLE)                   # ustun
        m.box(x0 - 0.3, -d / 2 - 0.3, ARCH['beam0'] - 1.2, x1 + 0.3, d / 2 + 0.3, ARCH['beam0'], STONE, CREAM)
        for fy in (-d / 2 - 0.04, d / 2 + 0.04):                                            # oltin vertikal chiziqlar
            for k in (0.28, 0.5, 0.72):
                x = x0 + (x1 - x0) * k
                m.box(x - 0.12, fy - 0.04, 2.0, x + 0.12, fy + 0.04, ARCH['beam0'] - 1.6, PLAIN, GOLD, M_SOFT)
        for fy in (-d / 2 - 0.9, d / 2 + 0.9):                                              # tagidan yuqoriga yorug'lik
            m.box(x0 + 1.2, fy - 0.3, 0, x1 - 1.2, fy + 0.3, 0.35, PLAIN, '#ffe7a8', M_GLOW)
    b0, b1 = ARCH['beam0'], ARCH['beam1']
    m.box(-h - 1.2, -d / 2 - 0.4, b0, h + 1.2, d / 2 + 0.4, b1, STONE, MARBLE)              # to'sin
    m.box(-h - 1.6, -d / 2 - 0.8, b1, h + 1.6, d / 2 + 0.8, b1 + 0.8, STONE, CREAM)
    for fy in (-d / 2 - 0.42, d / 2 + 0.42):                                                # to'sindagi oltin hoshiya
        for z in (b0 + 0.5, b1 - 0.5):
            m.box(-h, fy - 0.05, z - 0.12, h, fy + 0.05, z + 0.12, PLAIN, GOLD, M_SOFT)
    m.box(-h + p, -d / 2, b0 - 0.6, h - p, d / 2, b0, STONE, CREAM)                          # ark ostidagi tasma
    for flip, y in ((False, -d / 2 - 0.45), (True, d / 2 + 0.45)):
        for pts in _text_polys('PALMA OROL', 4.4, (b0 + b1) / 2 - 1.55, y, flip):
            if len(pts) == 4:
                m.poly(pts[:3], PLAIN, GOLD, M_SOFT)
                m.poly([pts[0], pts[2], pts[3]], PLAIN, GOLD, M_SOFT)
            else:
                _fan(m, pts, GOLD, M_SOFT)
    _palm_icon(m, 0, b1 + 0.8, 0)
    for s in (-1, 1):                                                                       # past dekorativ devor va gulzor
        x0, x1 = sorted((s * (h + 0.6), s * (h + 16)))
        m.box(x0, -1.0, 0, x1, 1.0, 1.1, STONE, CREAM)
        m.box(x0, -1.1, 1.1, x1, 1.1, 1.3, PLAIN, GOLD)
        for fy in (-2.4, 2.4):
            m.box(x0 + 0.4, fy - 1.0, 0, x1 - 0.4, fy + 1.0, 0.45, STONE, CREAM)
            for k in range(5):
                m.blob(x0 + 1.6 + k * (x1 - x0 - 3.2) / 4, fy, 0.75, 0.75, ('#e2574c', '#f5c451', '#e889b5', '#ffffff', '#e2574c')[k], seed=k + (1 if fy > 0 else 9) + (20 if s > 0 else 0), sub=1)
    return m


def palma_ark_lod():
    m = Model('palma_ark_lod', max_face=99)
    h, p, d = ARCH['half'], ARCH['pillar'], ARCH['depth']
    for s in (-1, 1):
        x0, x1 = sorted((s * (h - p), s * h))
        m.box(x0, -d / 2, 0, x1, d / 2, ARCH['beam0'], STONE, MARBLE)
    m.box(-h - 1.2, -d / 2 - 0.4, ARCH['beam0'], h + 1.2, d / 2 + 0.4, ARCH['beam1'] + 0.8, STONE, MARBLE)
    for fy in (-d / 2 - 0.45, d / 2 + 0.45):
        m.box(-15.5, fy - 0.05, ARCH['beam0'] + 1.6, 15.5, fy + 0.05, ARCH['beam1'] - 1.6, PLAIN, GOLD, M_SOFT)
    return m


def palma_fonar():
    """Ko'prikdagi baland oltin fonar (≈7,5 m), ikki chiroqli."""
    m = Model('palma_fonar')
    m.cyl(0, 0, 0, 0.6, 0.42, 0.34, 8, STONE, CREAM)
    m.cyl(0, 0, 0.6, 6.6, 0.13, 0.1, 8, PLAIN, GOLD, cap=False)
    m.cyl(0, 0, 2.2, 2.5, 0.2, 0.2, 8, PLAIN, GOLD)
    for s in (-1, 1):
        m.box(min(0, s * 1.3), -0.06, 6.45, max(0, s * 1.3), 0.06, 6.6, PLAIN, GOLD, bottom=True)
        m.cyl(s * 1.3, 0, 5.75, 6.45, 0.26, 0.3, 6, PLAIN, '#fff1c2', M_GLOW)
        m.cyl(s * 1.3, 0, 6.45, 6.75, 0.34, 0.05, 6, PLAIN, GOLD)
    m.cyl(0, 0, 6.6, 7.4, 0.12, 0.02, 6, PLAIN, GOLD)
    return m


def palma_panjara():
    """Ko'prik panjarasi: past krem ustunchalar, oltin hoshiya (10 m)."""
    m = Model('palma_panjara')
    m.box(-5, -0.25, 0, 5, 0.25, 0.25, STONE, CREAM)
    for k in range(6):
        x = -5 + k * 2
        m.box(x - 0.18, -0.18, 0.25, x + 0.18, 0.18, 1.05, STONE, CREAM)
    for k in range(5):
        x = -4 + k * 2
        for j in (-0.5, 0.5):
            m.cyl(x + j, 0, 0.25, 0.9, 0.07, 0.07, 5, STONE, MARBLE, cap=False)
    m.box(-5, -0.22, 0.9, 5, 0.22, 1.05, STONE, CREAM)
    m.box(-5, -0.12, 1.05, 5, 0.12, 1.12, PLAIN, GOLD)
    return m


def mayoq():
    """Ochiq yo'lak yonidagi mayoq (≈24 m): oq-qizil minora, ayvon, yonadigan chiroq xonasi."""
    m = Model('mayoq')
    m.cyl(0, 0, 0, 1.2, 4.2, 4.0, 10, STONE, '#cfc6b6')
    rows = 6
    for i in range(rows):
        z0, z1 = 1.2 + i * 3.1, 1.2 + (i + 1) * 3.1
        r0, r1 = 3.0 - i * 0.25, 3.0 - (i + 1) * 0.25
        m.cyl(0, 0, z0, z1, r0, r1, 12, PLAIN, '#ffffff' if i % 2 == 0 else '#d8453a', cap=False)
    top = 1.2 + rows * 3.1
    m.cyl(0, 0, top, top + 0.35, 2.6, 2.6, 12, PLAIN, DARK)
    for k in range(12):
        a = 2 * math.pi * k / 12
        m.cyl(math.cos(a) * 2.45, math.sin(a) * 2.45, top + 0.35, top + 1.3, 0.05, 0.05, 4, PLAIN, DARK, cap=False)
    m.cyl(0, 0, top + 0.35, top + 2.6, 1.3, 1.3, 10, PLAIN, '#fff6c8', M_GLOW, cap=False)
    m.cyl(0, 0, top + 2.6, top + 4.0, 1.6, 0.2, 10, PLAIN, '#d8453a')
    m.cyl(0, 0, top + 4.0, top + 4.8, 0.08, 0.02, 4, PLAIN, GOLD)
    m.box(-0.7, -3.05, 1.2, 0.7, -2.9, 3.4, PLAIN, '#8a6a48')
    return m


def monorels():
    """Monorels estakadasi: T-ustun va 40 m to'sin (y bo'ylab), hozircha poyezdsiz."""
    m = Model('monorels', max_face=99)
    m.cbox(0, 0, 0, 1.4, 1.4, 6.6, CONCRETE, '#e9e3d6')
    m.box(-1.6, -1.1, 6.6, 1.6, 1.1, 7.3, CONCRETE, '#e9e3d6', bottom=True)
    m.box(-0.6, -20, 7.3, 0.6, 20, 8.5, CONCRETE, '#f3efe6', bottom=True)
    for s in (-0.66, 0.66):
        m.box(s - 0.05, -20, 7.6, s + 0.05, 20, 8.2, PLAIN, GOLD, M_SOFT)
    return m


def _arch(m, r0, r1, y0, y1, color, mask, n=14):
    """Yarim halqa (X-Z tekisligida, asosi z=0): ichki r0, tashqi r1, qalinligi y0..y1."""
    def pt(r, k, y):
        a = math.pi * k / n
        return (math.cos(a) * r, y, math.sin(a) * r)
    for k in range(n):
        for (ra, ya), (rb, yb) in (((r0, y0), (r1, y0)), ((r1, y0), (r1, y1)), ((r1, y1), (r0, y1)), ((r0, y1), (r0, y0))):
            m.poly([pt(ra, k, ya), pt(rb, k, yb), pt(rb, k + 1, yb), pt(ra, k + 1, ya)], PLAIN, color, mask)
    for k in (0, n):
        m.poly([pt(r0, k, y0), pt(r1, k, y0), pt(r1, k, y1), pt(r0, k, y1)][:: (1 if k else -1)], PLAIN, color, mask)


def tunnel_halqa():
    """Shisha tunnelning oltin halqasi (ichki r 6.6), saytda har 6 m da; rampada kattalashtirib (ayvon qovurg'asi)."""
    m = Model('tunnel_halqa', max_face=99)
    _arch(m, 6.6, 7.0, -0.22, 0.22, GOLD, M_NONE)  # tunda yonmaydi (LED yo'q, ichkari to'q)
    return m


def tunnel_ayvon():
    """Rampa ustidagi ayvon kirishi: qalin oltin arka, ustida "PALMA OROL" lavhasi (kunduzi yumshoq, tunda iliq yonadi)."""
    m = Model('tunnel_ayvon', max_face=99)
    _arch(m, 7.0, 7.9, -0.45, 0.45, GOLD, M_SOFT, n=18)
    for s in (-1, 1):
        m.box(s * 7.0 - (0 if s > 0 else 1.0), -0.6, -1.0, s * 7.0 + (1.0 if s > 0 else 0), 0.6, 0.2, STONE, CREAM)
        m.box(s * 2.6 - 0.18, -0.18, 7.6, s * 2.6 + 0.18, 0.18, 8.7, PLAIN, GOLD, M_SOFT)
    m.box(-7.2, -0.32, 8.7, 7.2, 0.32, 10.9, STONE, '#c9a14a')
    m.box(-7.4, -0.36, 10.9, 7.4, 0.36, 11.15, PLAIN, GOLD, M_SOFT)
    m.box(-7.4, -0.36, 8.45, 7.4, 0.36, 8.7, PLAIN, GOLD, M_SOFT)
    for y, flip in ((-0.34, False), (0.34, True)):
        for pts in _text_polys('PALMA OROL', 1.25, 9.35, y, flip):
            if len(pts) == 4:
                m.poly(pts[:3], PLAIN, '#fff3cf', M_GLOW)
                m.poly([pts[0], pts[2], pts[3]], PLAIN, '#fff3cf', M_GLOW)
            else:
                _fan(m, pts, '#fff3cf', M_GLOW)
    return m


def marjon_a():
    """Shoxli marjon (pushti): bir nechta qiya shox."""
    m = Model('marjon_a', max_face=99)
    for k in range(6):
        a = k * 1.05
        h = 1.2 + (k % 3) * 0.45
        tx, ty = math.cos(a) * 0.55, math.sin(a) * 0.55
        m.cyl(tx * 0.3, ty * 0.3, 0, h, 0.16, 0.07, 5, PLAIN, ('#f08aa8', '#ff9f7a', '#e879b6')[k % 3])
    m.cyl(0, 0, 0, 0.35, 0.55, 0.4, 7, PLAIN, '#c76a8f')
    return m


def marjon_b():
    """Yumaloq "miya" marjon (binafsha/sariq)."""
    m = Model('marjon_b', max_face=99)
    m.blob(0, 0, 0.45, 0.75, '#b89cf0', seed=3, squash=0.7, layer=PLAIN, sub=1, smooth=False, noise=0.12)
    m.blob(0.7, 0.3, 0.3, 0.45, '#ffd27a', seed=5, squash=0.7, layer=PLAIN, sub=1, smooth=False, noise=0.12)
    return m


def marjon_c():
    """Yelpig'ich marjon (zangori), ikki tomondan ko'rinadi."""
    m = Model('marjon_c', max_face=99)
    pts = [(0, 0, 0)] + [(math.cos(a) * 1.3, 0, 0.25 + math.sin(a) * 1.5) for a in [math.pi * (0.15 + 0.7 * k / 6) for k in range(7)]]
    _fan(m, pts, '#5fd0c4', M_NONE)
    _fan(m, [pts[0]] + pts[1:][::-1], '#5fd0c4', M_NONE)
    m.cyl(0, 0, 0, 0.3, 0.2, 0.15, 5, PLAIN, '#3e9e93')
    return m


def palma_models():
    models = [palma_ark(), palma_ark_lod(), palma_fonar(), palma_panjara(), mayoq(), monorels(), tunnel_halqa(), tunnel_ayvon(), marjon_a(), marjon_b(), marjon_c()]
    for model in models:
        tris = sum(len(p[0]) - 2 for p in model.polys)
        if tris > MAX_TRIS[model.name]:
            raise ValueError(f'{model.name}: {tris} uchburchak > {MAX_TRIS[model.name]}')
    return models
