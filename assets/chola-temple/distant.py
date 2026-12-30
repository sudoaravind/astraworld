"""A single low-detail mesh for distant flight. Dimensions match the hero."""

import bpy, sys, pathlib

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
if not bpy.app.background:
    raise RuntimeError("Use a fresh background Blender")
bpy.ops.wm.read_factory_settings(use_empty=True)
from atelier import *

(ROOT / ".work").mkdir(exist_ok=True)

m = Cut()


def base(z, w, d):
    m.rect(
        0,
        0,
        z,
        w,
        d,
        [(0, 0), (0.48, 0.04), (0.55, 0.22), (1.38, 0.23), (1.59, 0.04), (2.29, 0.13), (2.52, 0)],
        [2, 4, 3, 0, 2, 1],
    )


base(0, 26, 26)
base(21.7, 20.36, 17.439)
base(33.397, 11.39, 5.95)
m.block(0, 2.52, 0, 21.7, 11.66, 21.7, 3)
for h in (2.52, 8.38):
    m.rect(0, h + 4.66, 0, 24.81, 24.81, [(0, 0.92), (0.76, 0), (0.87, 0), (1.16, 0.35)], [0, 1, 4])
    for a in angles:
        m.t = yaw(a)
        m.panel(0, h + 0.062, 10.876, 2.91, 4.6, 11)
        for s in sides:
            for x in (3.03, 6.53, 9.89):
                m.block(s * x, h, 11, 2.41, 4.67, 1.43, 0)
                m.panel(s * x, h + 0.41, 11.721, 1.49, 3.42, 33)
                m.block(s * x, h + 3.74, 11.51, 2.6, 0.42, 1.09, 1)
            for x in (1.55, 4.85, 8.24, 11.23):
                m.block(s * x, h, 11.21, 0.57, 4.65, 0.76, 4)
    m.t = I
y = 14.15
for i in range(10):
    dy = 3.52 - 0.135 * i
    a = 12.28 - 1.125 * i + 0.027 * i * i
    b = 12.28 - 1.125 * (i + 1) + 0.027 * (i + 1) ** 2
    m.rect(
        0,
        y,
        0,
        a * 2,
        a * 2,
        [(0, 0.05), (0.075 * dy, 0), (0.21 * dy, 1.1), (0.91 * dy, a - b + 0.66), (dy, a - b + 0.12)],
        [1, 0, 3, 0],
    )
    for ang in angles:
        m.t = tr(0, y, 0) @ yaw(ang)

        def cap(x, z, w, d, h):
            m.rect(
                x,
                0.15 * dy,
                z,
                w,
                d,
                [
                    (0, 0.04 * h),
                    (0.46 * h, 0.084 * h),
                    (0.548 * h, -0.024 * h),
                    (0.71 * h, -0.024 * h),
                    (h, 0.19 * h),
                ],
                [0, 4, 1, 4],
            )
            m.panel(x, 0.264 * dy, z + d / 2 - 0.086 * h, 0.45 * w, 0.34 * h, 3)
            m.panel(x, 0.15 * dy + 0.57 * h, z + d / 2 + 0.031 * h, 0.49 * h, 0.447 * h, 18)

        r = 0.76 * dy
        cap(a - r * 0.49, a - r * 0.49, r, r, r)
        cap(0, a - 0.37, 1.41 * dy, 0.592 * dy, dy * 0.925)
        m.panel(0, 0.703 * dy, a + 0.299 * dy, 0.522 * dy, 0.522 * dy, 19)
        count = 2 if i < 5 else 1 if i < 9 else 0
        for s in sides:
            for j in range(count):
                x = 0.99 * dy + (a - r - 0.99 * dy) * (j + 0.5) / count
                cap(s * x, a - 0.79, min(0.896 * dy, (a - r - 0.955 * dy) / count * 0.97), r * 0.61, dy * 0.712)
    m.t = I
    y += dy
m.rect(0, y, 0, 8, 8, [(0, 0), (0.36, -0.14), (0.79, 0.37)], 0)
m.lathe(
    0,
    y + 0.78,
    0,
    [
        (0, 3.6),
        (1.56, 3.36),
        (1.96, 4.46),
        (2.58, 4.24),
        (3.47, 3.97),
        (4.38, 3.31),
        (5.23, 2.13),
        (5.67, 0.98),
    ],
    [2, 0, 1, 4, 1, 1, 0],
    8,
)
m.lathe(0, y + 6.42, 0, [(0, 1.12), (0.68, 0.49), (1.32, 0.83), (1.93, 0.46), (3.17, 0)], 12, 8)
for z, w, d, h, xs, zs in [
    (21.7, 20.83, 17.87, 8.3, [-8.5, -5.22, -2.04, 2.04, 5.22, 8.5], [-7.01, -4.38, -1.75, 1.75, 4.38, 7.01]),
    (33.345, 11.8, 6.345, 7.654, [-4.39, -1.64, 1.64, 4.39], [-1.865, 1.865]),
]:
    m.rect(0, h - 0.32, z, w, d, [(0, 0.56), (0.67, 0), (0.83, 0), (1.37, 0.3), (1.72, 0.31)], [2, 0, 1, 4])
    for x in xs:
        for dz in zs:
            m.rect(
                x,
                2.52,
                z + dz,
                1.09,
                1.09,
                [(0, 0), (0.73, 0.064), (2.27, 0.167), (h - 3.78, 0.225), (h - 3.3, -0.1), (h - 2.83, -0.14)],
                [2, 0, 0, 1, 4],
            )
m.rect(0, 9.5, 21.7, 7.71, 14.1, [(0, 0), (0.94, 0.24), (1.18, -0.1), (1.681, 0.503)], [2, 0, 1])
for t, w in [(tr(0, 0, 36.378), 5.05)] + [(tr(s * 10.171, 0, 21.7) @ yaw(s * pi / 2), 3.28) for s in sides]:
    m.t = t
    for i in range(7):
        m.block(0, 0, (i + 0.5) * 0.708, w, 2.52 - 0.36 * i, 0.708, 0)
    for s in sides:
        m.block(s * (w / 2 + 0.255), 0, 4.956, 0.87, 0.846, 0.917, 0)
    m.t = t @ pitch(atan(0.18 / 0.354))
    for s in sides:
        m.block(s * (w / 2 + 0.255), 2.337, 1.593, 0.63, 0.438, 5.55, 4)
m.t = I
m.block(0, 0, 46, 3.24, 0.89, 4.96, 2)
m.t = tr(0, 0.89, 46) @ yaw(pi)
m.ball(0, 0.913, -0.117, 0.997, 0.886, 1.813, 11, 10, 6)
m.ball(0, 1.78, -0.041, 0.474, 0.491, 0.521, 11)
m.lathe(0, 0, 0.834, [(0.04, 0.507), (0.946, 0.849), (1.44, 0.782), (2.31, 0.523), (2.54, 0.491)], 11, 10)
m.ball(0, 2.472, 1.24, 0.586, 0.557, 0.67, 11)
m.ball(0, 2.406, 1.756, 0.426, 0.323, 0.453, 11)
for s in sides:
    m.ball(0.66 * s, 0.389, -1.05, 0.389, 0.397, 0.766, 11)
    m.ball(0.705 * s, 0.276, 0.851, 0.263, 0.291, 0.742, 11)
    m.sweep([(0.32 * s, 2.73, 1.08), (0.5 * s, 2.94, 0.96), (0.61 * s, 3.104, 0.91)], [0.18, 0.126, 0], 11)
    m.ball(s * 0.721, 2.51, 1.045, 0.263, 0.143, 0.126, 11)
m.rings(
    [
        [
            (
                1.033 * sin(a * tau / 18),
                0.934 + 0.468 * max(cos(a * tau / 18), 0) ** 3 + o,
                1.791 * cos(a * tau / 18) - 0.057,
            )
            for a in range(18)
        ]
        for o in [-0.207, 0.178]
    ],
    14,
    False,
)
m.t = I
for s in sides:
    m.lathe(
        5.412 * s,
        0,
        44.04,
        [(0, 0.81), (0.56, 0.46), (1.47, 0.18), (3.02, 0.18), (3.82, 1.02), (4.04, 0.15), (4.72, 0)],
        12,
        6,
    )
    m.lathe(3.85 * s, 0, 37.21, [(0, 0.62), (0.51, 0.17), (1.86, 0.15), (2.51, 0.64), (2.82, 0)], 12, 6)
for node in list(nt.nodes):
    if node.type == "NORMAL_MAP" or (node.type == "TEX_IMAGE" and node.image.name.startswith("chisel")):
        nt.nodes.remove(node)
tex = next(n for n in nt.nodes if n.type == "TEX_IMAGE")
tex.image.scale(512, 512)
tex.image.filepath_raw = str(ROOT / ".work" / "mini.png")
tex.image.file_format = "PNG"
tex.image.save()
tex.image = bpy.data.images.load(tex.image.filepath_raw)
obj = m.emit("Lotus Court • distant silhouette", "Map")
obj.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=str(ROOT / "temple-far.glb"), use_selection=True, export_yup=True, export_animations=False
)
