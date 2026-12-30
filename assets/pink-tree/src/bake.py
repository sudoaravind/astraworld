"""Unwrap the wood, then blend continuous brush projections across each fork."""

import sys
from pathlib import Path

home = Path(__file__).resolve().parents[1]
sys.path.append(str(home / ".work/lib"))
sys.path.insert(0, str(home / "src"))
import numpy as np
import xatlas
from mathutils import Vector
from PIL import Image
from scipy.ndimage import distance_transform_edt, map_coordinates
from scipy.spatial import cKDTree

from wood import illuminate
from scaffold import leaders, roots, spline


def charts(pts, faces):
    atlas = xatlas.Atlas()
    atlas.add_mesh(pts.astype("f"), faces.astype("uint32"))
    pack = xatlas.PackOptions()
    pack.padding = 8
    pack.resolution = 2048
    atlas.generate(pack_options=pack)
    orig, idx, uv = atlas[0]
    assert np.array_equal(orig[idx], faces)
    return uv[idx]


def frame(path, points, num):
    q = spline(path, 24)
    axis = np.gradient(q[:, :3], axis=0)
    axis /= np.linalg.norm(axis, axis=1)[:, None]
    A = Vector(axis[0]).orthogonal().normalized()
    records = []
    distance = num * 0.57
    for k, D in enumerate(axis):
        t = Vector(D)
        A = (A - t * A.dot(t)).normalized()
        if k:
            distance += np.linalg.norm(q[k, :3] - q[k - 1, :3])
        records.append((tuple(A), tuple(t.cross(A)), distance))
    U, W, D = [np.array(col) for col in zip(*records)]
    ds, ii = cKDTree(q[:, :3]).query(points, k=6)
    i = ii[np.arange(len(points)), np.argmin(ds - q[ii, 3], axis=1)]
    d = points - q[i, :3]

    def proj(a):
        return np.sum(a[i] * d, axis=1)

    u = np.arctan2(proj(W), proj(U)) / (2 * np.pi)
    v = (D[i] + proj(axis)) / 3.58
    error = np.linalg.norm(d, axis=1) - q[i, 3]
    return np.stack([u, v, error], axis=1)


def bake(pts, faces):
    size = 2048
    uv = charts(pts, faces)
    tracks = np.array([frame(path, pts, j) for j, path in enumerate(leaders + roots())])
    # Partition of unity on the connected surface, so bark changes direction at a fork.
    weight = np.exp(-16 * tracks[:, :, 2])
    weight /= np.sum(weight, axis=0, keepdims=True)
    tex = np.array(Image.open(home / "textures/Cambium.png")).astype("f")
    pixels = np.zeros((size, size, 3), "f")
    xy = uv.copy()
    xy[:, :, 1] = 1 - xy[:, :, 1]
    xy = xy * size - 0.5
    normals = np.zeros_like(pts)
    a, b, c = pts[faces].transpose(1, 0, 2)
    for j in range(3):
        np.add.at(normals, faces[:, j], np.cross(b - a, c - a))
    normals /= np.maximum(1e-6, np.linalg.norm(normals, axis=1)[:, None])
    # Rasterize in batches to keep peak memory predictable during a rebuild.
    for offset in range(0, len(xy), 512):
        st = xy[offset : offset + 512]
        tri = faces[offset : offset + 512]
        lo = np.maximum(0, np.floor(st.min(axis=1)).astype(int))
        hi = np.minimum(size - 1, np.ceil(st.max(axis=1)).astype(int))
        w, h = (hi - lo + 1).T
        count = w * h
        fi = np.repeat(np.arange(len(st)), count)
        j = np.arange(len(fi)) - (np.cumsum(count) - count)[fi]
        px = lo[fi, 0] + j % w[fi]
        py = lo[fi, 1] + j // w[fi]
        P = np.stack([px, py, np.ones_like(py)], axis=1)
        interp = np.linalg.pinv(np.concatenate((st, np.ones((*st.shape[:2], 1))), axis=2))
        bary = np.einsum("ij,ijk->ik", P, interp[fi])
        hit = np.min(bary, axis=1) >= -1e-5
        fi = fi[hit]
        bary = bary[hit]
        rgb = np.zeros((len(fi), 3), "f")
        for ch, amt in zip(tracks, weight):
            share = amt[tri]
            ok = np.max(share, axis=1)[fi] > 0.002
            if not ok.any():
                continue
            ids = fi[ok]
            corners = ch[tri, :2]
            corners[:, :, 0] -= np.rint(corners[:, :, 0] - corners[:, 0:1, 0])
            U, V = np.einsum("ij,ijk->ik", bary[ok], corners[ids]).T
            blend = np.sum(bary[ok] * share[ids], axis=1)
            coords = [(1 - V) * len(tex), U * len(tex)]
            rgb[ok] += (
                np.stack(
                    [map_coordinates(x, coords, mode="grid-wrap", order=1) for x in tex.transpose(2, 0, 1)],
                    axis=1,
                )
                * blend[:, None]
            )
        pos = np.einsum("ij,ijk->ik", bary, pts[tri[fi]])
        normal = np.einsum("ij,ijk->ik", bary, normals[tri[fi]])
        pixels[py[hit], px[hit]] = illuminate(pos, normal, rgb)
    hole = pixels[:, :, 0] == 0
    iy, ix = distance_transform_edt(hole, return_distances=False, return_indices=True)
    pixels[hole] = pixels[iy[hole], ix[hole]]
    Image.fromarray(np.uint8(pixels.clip(0, 255))).save(home / "textures/Heartwood.png")
    np.save(home / ".work/uv.npy", uv)
    print("Baked brush map", size)
    return uv


if __name__ == "__main__":
    bank = np.load(home / ".work/heart.npz")
    bake(bank["p"], bank["f"])
