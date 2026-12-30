"""Timber, ceramic and stone primitives, measured in east, south, up order."""

import bpy, mathutils, json, struct, os, sys, subprocess
import numpy as np
from mathutils import Vector as V
from math import *
from random import Random
from pathlib import Path
from collections import defaultdict

root = Path(__file__).resolve().parent.parent
os.chdir(root)
args = sys.argv[sys.argv.index("--") + 1 :]
far = "far" in args
rgen = Random(157)
r = rgen.uniform
pick = rgen.choice
tiles = json.load(open("cache/marks.json"))
forms = defaultdict(list)
anchors = {}
q0 = [(0, 1), (1, 1), (1, 0), (0, 0)]


def unit(name, u, v, a=0, h=1.2):
    global key, c, s, o, part
    key = name
    part = "Structure"
    c, s = cos(a), sin(a)
    o = V(((u - 938) * 0.3, (v - 938) * 0.3, h))
    anchors[name] = [u, v, a, h]


def world(p):
    x, y, z = p
    return V((x * c - y * s, x * s + y * c, z)) + o


def section(name):
    global part
    part = name


def hue(k, f=1):
    if type(k) in [int, float]:
        return (k * f,) * 3
    if type(k) == str:
        return tuple(int(k[j : j + 2], 16) / 255 * f for j in [0, 2, 4])
    return tuple(v * f for v in k)


def grain(m, w, h):
    if m not in ["teak", "wash", "lime"]:
        return q0
    u = min(0.994, max(0.12, w / (5.4 if m == "teak" else 4.1)))
    v = min(0.994, max(0.043, h / (4.3 if m == "teak" else 3.6)))
    x, y = r(0, 1 - u), r(0, 1 - v)
    if r(0, 1) > 0.5:
        u = -u
        x += abs(u)
    return [(x, y + v), (x + u, y + v), (x + u, y), (x, y)]


def face(p, m="teak", k=1, uv=None, bake=0, flag=0):
    if len(p) == 3:
        p = [*p, p[2]]
    a, b, w, h = tiles[m]
    if uv == None:
        w1 = (V(p[1]) - V(p[0])).length
        h1 = (V(p[3]) - V(p[0])).length
        if h1 > w1 and m == "teak":
            uv = grain(m, h1, w1)
            uv = [uv[i] for i in (0, 3, 2, 1)]
        else:
            uv = grain(m, w1, h1)
    if len(uv) == 3:
        uv = uv + [uv[-1]]
    rec = []
    for v, (x, y) in zip(p, uv):
        rec.extend((*world(v), a + x * w, b + y * h))
    rec.extend((*hue(k), 0, 0, 0, 0, flag))
    forms[(key, part)].append((rec, bake))


def block(p, m, k, bake, flag):
    for i, j in enumerate([1, 2, 3, 0]):
        face(
            [p[i], p[j], p[j + 4], p[i + 4]],
            m,
            k,
            bake=bake if i in [1, 2, 3] and bake > 0 else 0,
            flag=flag,
        )
    face(p[4:], m, k, bake=abs(bake), flag=flag)
    face([p[3], p[2], p[1], p[0]], m, hue(k, 0.77), flag=flag)


def box(x, y, z, w, d, h, m="teak", k=1, bake=0, flag=0):
    block(
        [
            (x + i * w / 2, y + j * d / 2, Z)
            for Z in [z, z + h]
            for i, j in [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        ],
        m,
        k,
        bake,
        flag,
    )


def axes(a, b):
    d = (b - a).normalized()
    side = V((-d.y, d.x, 0)).normalized() if abs(d.z) < 0.99999 else V((1, 0, 0))
    return side, d.cross(side)


def bar(p, q, w, h=None, m="teak", k=1, flag=0):
    a, b = V(p), V(q)
    side, top = axes(a, b)
    if not h:
        h = w
    block(
        [
            pt + side * (i * w * 0.5) + top * (j * h * 0.5)
            for j in (-1, 1)
            for pt, i in [(a, -1), (b, -1), (b, 1), (a, 1)]
        ],
        m,
        k,
        0,
        flag,
    )


def rod(p, q, radius, m="teak", k=1, n=8, rr=None, cap=True, flag=0):
    a, b = V(p), V(q)
    side, top = axes(a, b)
    if rr is None:
        rr = radius
    v = [side * cos(t * tau / n) + top * sin(t * tau / n) for t in range(n)]
    for i in range(n):
        p = a + v[i - 1] * radius
        q = a + v[i] * radius
        t = b + v[i] * rr
        u = b + v[i - 1] * rr
        face([p, q, t, u], m, k, [(0, 1), (0, 0), (1, 0), (1, 1)] if m == "rope" else None, flag=flag)
        if cap and i > 1:
            face([a + v[0] * radius, q, p], m, k, flag=flag)
            face([b + v[0] * rr, u, t], m, k, flag=flag)


def turn(x, y, profile, m="teak", k=1, n=12, flag=0, a=0):
    rows = [
        [(x + R * cos(a + tau * i / n), y + R * sin(a + tau * i / n), z) for i in range(n)]
        for z, R in profile
    ]
    z0 = min(p[0] for p in profile)
    h = max(p[0] for p in profile) - z0
    for j, (row, nextrow) in enumerate(zip(rows, rows[1:])):
        v, b = [1 - (p[0] - z0) / h for p in profile[j : j + 2]]
        if abs(v - b) < 0.0001:
            b += 0.001
        for i in range(n):
            l = i / n
            u = (i + 1) / n
            p = [row[i - 1], row[i], nextrow[i], nextrow[i - 1]]
            uv = [(l, v), (u, v), (u, b), (l, b)]
            if m == "teak":
                uv = [(t, 0.27 + 0.6 * s) for s, t in uv]
            if p[0] == p[1]:
                p = p[1:]
                uv = uv[1:]
            if p[2] == p[-1] and len(p) == 4:
                p = p[:3]
                uv = uv[:3]
            face(p, m, k, uv, flag=flag)


def band(x, y, z, R, h, m="wash", k=1, n=10):
    turn(x, y, [(z, R * 0.82), (z + h * 0.25, R), (z + h * 0.75, R), (z + h, R * 0.82)], m, k, n)


def cord(points, t=0.016, m="rope", k=1, n=5):
    pts = [V(p) for p in points]
    a, b = axes(pts[0], pts[1])
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(0, i - 1)]).normalized()
        b = d.cross(a).normalized()
        a = b.cross(d)
        row = [p + (a * cos(tau * j / n) + b * sin(tau * j / n)) * t for j in range(n)]
        if i:
            for j in range(n):
                face(
                    [last[j - 1], last[j], row[j], row[j - 1]], m, k, [(0, 1), (0, 0), (1, 0), (1, 1)]
                )
        last = row


def panel(x, y, z, w, h, m, k=1, flip=False, flag=0, bake=0):
    uv = [(1 - u, v) for u, v in q0] if flip else q0
    face(
        [(x + w * (u - 0.5), y, z + h * (1 - v)) for u, v in q0][::-1],
        m,
        k,
        uv[::-1],
        flag=flag,
        bake=bake,
    )


def plank(x, y, z, w, d, m, k=1, flag=0):
    face([(x + (u - 0.5) * w, y + (v - 0.5) * d, z) for u, v in q0[::-1]], m, k, q0[::-1], flag=flag)


def ring(x, y, z, R, t, m="rope", k=1, N=18):
    cord([(x + R * cos(tau * i / N), y + R * sin(tau * i / N), z) for i in range(N + 1)], t, m, k)


ivory = "ffe7bf"
ochre = "ffa943"
red = "cc4631"
blue = "277779"
ink = "383445"
slate = "867e82"
gold = "ffbb47"
