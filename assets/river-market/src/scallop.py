"""Sweep the corners, including all the rafters and returns.
Split long, horizontal perimeter pieces so the lip and its supporting timber agree.
"""


def scarf(id, W, D, H):
    # Lift is local to the last few courses along the hip.
    w, d = W * 0.5, D * 0.5

    def deform(v):
        x, y, z = (v[0] - o.x) * c + (v[1] - o.y) * s, (v[1] - o.y) * c - (v[0] - o.x) * s, v[2] - o.z
        a = min(1, max(0, (abs(x) - w + 3.6) / 3.6))
        b = min(1, max(0, (abs(y) - d + 2.48) / 2.48))
        f = min(1, max(0, (z - H + 0.93) / 0.67))
        v[2] += f * (0.43 * a * a * b * b + 0.105 * a * a + 0.031 * sin(x * 1.51 + y * 0.8) * b)
        return v

    for k, group in list(forms.items()):
        if k[0] != id:
            continue
        revised = []
        for rec, density in group:
            pts = [rec[i * 5 : i * 5 + 5] for i in range(4)]

            def length(i, j):
                return hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1])

            if (
                min(p[2] for p in pts) < o.z + H - 0.91
                or max(length(0, 1), length(0, 3)) < 1.36
                or pts[2] == pts[3]
            ):
                revised.append((sum([deform(p) for p in pts], []) + rec[20:], density))
                continue
            # Only subdivide long, narrow pieces. The roof skin uses its own grid.
            L, B = length(0, 1), length(0, 3)
            if L < B:
                pts = pts[1:] + pts[:1]
            # Skip extra rings on straight portions of a hip, and on round staves.
            if max(L, B) < 2.4 and k[1] != "Tilework":
                revised.append((sum([deform(p) for p in pts], []) + rec[20:], density))
                continue
            N = (
                ceil(max(L, B) / (1.28 if far else 0.76))
                if min(L, B) < 0.34 or k[1] == "Tilework" and density == 0
                else 1
            )

            def lerp(a, b, i):
                return deform([x + (y - x) * i / N for x, y in zip(a, b)])

            a, b, e, g = pts
            for j in range(N):
                revised.append(
                    (
                        lerp(a, b, j)
                        + lerp(a, b, j + 1)
                        + lerp(g, e, j + 1)
                        + lerp(g, e, j)
                        + rec[20:],
                        density,
                    )
                )
        forms[k] = revised
