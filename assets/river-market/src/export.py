# Bake batches per structure. Keep part origins at the market datum or water level.
buf = bytearray()
doc = dict(
    asset=dict(version="2.0", generator="Astra World | Egret"),
    extensionsUsed=["KHR_materials_unlit"],
    nodes=[],
    meshes=[],
    scene=0,
    scenes=[dict(nodes=[])],
    bufferViews=[],
    accessors=[],
    textures=[dict(source=0)],
    materials=[
        dict(
            name="Indigo and fired clay",
            extensions={"KHR_materials_unlit": {}},
            doubleSided=True,
            pbrMetallicRoughness=dict(
                baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=1
            ),
        )
    ],
)


def view(raw, target=None):
    t = dict(buffer=0, byteOffset=len(buf), byteLength=len(raw))
    if target:
        t["target"] = target
    buf.extend(raw)
    buf.extend(b"\0" * (-len(buf) % 4))
    doc["bufferViews"].append(t)
    return len(doc["bufferViews"]) - 1


def acc(a, typ, kind, idx=False, color=False):
    t = dict(
        bufferView=view(a.tobytes(), 34963 if idx else 34962),
        componentType=typ,
        count=len(a),
        type=kind,
    )
    if color:
        t["normalized"] = True
    if kind == "VEC3":
        t.update(min=a.min(0).tolist(), max=a.max(0).tolist())
    doc["accessors"].append(t)
    return len(doc["accessors"]) - 1


img = (root / "exports" / f"{name}.jpg").read_bytes()
doc["images"] = [dict(bufferView=view(img), mimeType="image/jpeg")]
report = {}
for key, (u, v, a, h) in anchors.items():
    if key == "STUDY":
        continue
    ix = np.concatenate(
        [np.arange(sl.start, sl.stop) for (id, part), sl in sections.items() if id == key]
    )
    points = xyz[ix][:, :, [0, 2, 1]] - np.array([0.3 * (u - 938), h, 0.3 * (v - 938)], dtype="f")
    vertices = np.concatenate([points, uv[ix], np.round(col[ix] * 65535)], axis=2).reshape(-1, 8)
    tri = (np.arange(len(ix))[:, None, None] * 4 + np.array([[0, 2, 1], [0, 3, 2]])).reshape(-1, 3)
    a1, b1, c1 = vertices[tri, :3].transpose(1, 0, 2)
    tri = tri[np.linalg.norm(np.cross(b1 - a1, c1 - a1), axis=1) > 1e-9]
    raw = vertices[tri.ravel()]
    values, indices = np.unique(raw, axis=0, return_inverse=True)
    color = np.column_stack([values[:, 5:], np.full(len(values), 65535)]).astype("uint16")
    attrs = dict(
        POSITION=acc(values[:, :3], 5126, "VEC3"),
        TEXCOORD_0=acc(values[:, 3:5], 5126, "VEC2"),
        COLOR_0=acc(color, 5123, "VEC4", color=True),
    )
    short = len(values) < 65536
    prim = dict(
        attributes=attrs,
        indices=acc(
            indices.ravel().astype("uint16" if short else "uint32"),
            5123 if short else 5125,
            "SCALAR",
            True,
        ),
        material=0,
        mode=4,
    )
    doc["scenes"][0]["nodes"].append(len(doc["nodes"]))
    doc["nodes"].append(
        dict(
            name=key,
            mesh=len(doc["meshes"]),
            translation=[round((u - 938) * 0.3, 4), h, round((v - 938) * 0.3, 4)],
        )
    )
    doc["meshes"].append(dict(name=key, primitives=[prim]))
    report[key] = dict(
        anchor=anchors[key],
        bounds=np.round(
            np.array([values[:, :3].min(0), values[:, :3].max(0)]).astype(float), 4
        ).tolist(),
        triangles=len(tri),
        vertices=len(values),
    )
doc["buffers"] = [dict(byteLength=len(buf))]
payload = json.dumps(doc, separators=(",", ":")).encode()
payload += b" " * (-len(payload) % 4)
f = root / "exports" / f"{name}.glb"
f.write_bytes(
    struct.pack("<4sIII4s", b"glTF", 2, 28 + len(buf) + len(payload), len(payload), b"JSON")
    + payload
    + struct.pack("<I4s", len(buf), b"BIN\0")
    + buf
)
f.with_suffix(".json").write_text(json.dumps(report, indent=2))
print("GLB", f, sum(i["triangles"] for i in report.values()), f.stat().st_size, flush=True)
