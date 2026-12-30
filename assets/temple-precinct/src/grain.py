"""Supply the flight shader with the physical grain of the original cuts."""

import json
import struct

import numpy as np


def directions(faces, name):
    p = faces[:, :12].reshape(-1, 4, 3).astype("d")
    pigment = faces[:, 12].copy().view("i")
    a, b, c, d = p.transpose(1, 0, 2)
    dx = b - a + c - d
    dy = c - b + d - a

    def unit(v):
        return v / np.maximum(1e-9, np.linalg.norm(v, axis=1, keepdims=True))

    along = unit(
        np.where(
            (np.linalg.norm(dx, axis=1) > np.linalg.norm(dy, axis=1))[:, None], dx, dy
        )
    )
    across = unit(np.cross(np.cross(dx, dy), along))
    # Project in metres, including on trapezoids and triangles. One brush
    # width has the same physical meaning on any cut. Offset adjacent boards.
    uv = np.zeros((len(p), 4, 4), dtype="d")
    for i, axis in enumerate((along, across)):
        uv[:, :, i] = (axis[:, None, :] * p).sum(-1)
        uv[:, :, i] -= uv[:, :, i].mean(axis=1)[:, None]
        uv[:, :, i] += (
            np.arange(len(p))[:, None] * (0.1323 + 0.3519 * i) % 1.27
        ) - 0.635
    material = np.ones(len(p))
    material[np.isin(pigment, [3, 10, 12, 17, 25])] = 2  # grain of wood
    material[np.isin(pigment, [7, 28])] = 3  # patinated copper
    material[np.isin(pigment, [13, 14, 15, 19])] = 6  # garlands
    material[np.isin(pigment, [5, 24])] = 7  # plaster
    material[np.isin(pigment, [6, 11])] = 8  # gold
    material[np.isin(pigment, [20, 21, 22, 23])] = 9  # picture fields
    # The clay courses must join ACROSS the facets. Evaluate the two
    # physical coordinates once per vertex, including the hip's taper.
    tile = pigment == 4
    if tile.any():
        material[tile] = 4
        x, y, z = p[tile].transpose(2, 0, 1)
        if name == "Turn":
            radial = np.abs(x).mean(axis=1) > np.abs(y).mean(axis=1)
            u = (3.31 - np.where(radial[:, None], abs(x), abs(y))) / 2.96
            v = np.where(radial[:, None], y, x)
        else:
            u = (3.167 - abs(y)) / 3.167
            v = x
        uv[tile, :, 0] = u * 9 * 0.383
        uv[tile, :, 1] = v
    if name in ("Walk", "Quiet"):
        cap = (pigment == 16) & (p[:, :, 2].min(axis=1) > 5.18)
        material[cap] = 5
        x, y, z = p[cap].transpose(2, 0, 1)
        uv[cap, :, 0] = x
        uv[cap, :, 1] = np.arctan2((z - 5.199).clip(min=0), y) * 0.18
    uv[:, :, 2] = material[:, None] * 0.5
    uv[:, :, 3] = np.minimum(np.ptp(uv[:, :, 1], axis=1)[:, None], 7.9)
    uv[pigment == 30] = 0  # studio floor is never exported
    assert np.max(abs(uv)) < 8.19
    return uv


def attach(path, size):
    # Keep Blender's position, UVs, colours, indices and JPEG byte for byte.
    # The exporter splits at UV seams, so find each corner by its unique
    # texel. Sub-texel ornament uses one white swatch and its vertex paint.
    name = path.stem
    work = path.parent.parent / ".work"
    faces = np.fromfile(work / (name + ".geo"), dtype="<f4").reshape(-1, 16)
    charts = np.fromfile(work / (name + ".uv"), dtype="<f4").reshape(-1, 7)
    assert size >= 1024
    st = charts[:, [0, 1, 2, 1, 2, 3, 0, 3]].reshape(-1, 4, 2).copy()
    st[:, :, 1] = 1 - st[:, :, 1]
    raw = path.read_bytes()
    end = 20 + struct.unpack_from("<I", raw, 12)[0]
    gltf = json.loads(raw[20:end])
    buf = raw[end + 8 :]
    attrs = gltf["meshes"][0]["primitives"][0]["attributes"]
    assert "_REED" not in attrs

    def attr(key, n):
        acc = gltf["accessors"][attrs[key]]
        view = gltf["bufferViews"][acc["bufferView"]]
        offset = view.get("byteOffset", 0) + acc.get("byteOffset", 0)
        return np.ndarray(
            (acc["count"], n), "<f4", buf, offset, (view.get("byteStride", n * 4), 4)
        )

    rawUV = attr("TEXCOORD_0", 2)
    position = attr("POSITION", 3)

    # .45 and .55 texel centres round to the original endpoint indices.
    def key(uv):
        col, row = np.floor(uv * size).astype("i").T
        return row * size + col

    vertex_keys = key(rawUV)
    face_keys = key(st.reshape(-1, 2))
    white = 5 * size + 5
    use = vertex_keys != white
    idx = np.argsort(face_keys)
    match = idx[np.searchsorted(face_keys, vertex_keys[use], sorter=idx)]
    assert np.all(face_keys[match] == vertex_keys[use])
    xyz = faces[:, :12].reshape(-1, 3)[match][:, [0, 2, 1]]
    xyz[:, 2] *= -1
    assert np.allclose(position[use], xyz, atol=1e-5)
    grain = np.zeros((len(position), 4), "f")
    grain[use] = directions(faces, name).reshape(-1, 4)[match]
    # Seamless projection across tiny shared, vertex-painted bevels.
    grain[~use, :2] = position[~use, :2] + position[~use, 2:3] * [0.46, -0.39]
    grain[~use, :2] = grain[~use, :2].clip(-8.19, 8.19)
    binary = np.rint(grain * 4000).astype("<i2").tobytes()
    attrs["_REED"] = len(gltf["accessors"])
    gltf["accessors"].append(
        {
            "bufferView": len(gltf["bufferViews"]),
            "componentType": 5122,
            "count": len(grain),
            "normalized": True,
            "type": "VEC4",
        }
    )
    gltf["bufferViews"].append(
        {
            "buffer": 0,
            "byteOffset": len(buf),
            "byteLength": len(binary),
            "target": 34962,
        }
    )
    buf += binary
    gltf["buffers"][0]["byteLength"] = len(buf)
    encoded = json.dumps(gltf, separators=(",", ":")).encode()
    encoded += b" " * (-len(encoded) % 4)
    path.write_bytes(
        struct.pack(
            "<4sIII4s", b"glTF", 2, len(buf) + 28 + len(encoded), len(encoded), b"JSON"
        )
        + encoded
        + struct.pack("<I4s", len(buf), b"BIN\0")
        + buf
    )
