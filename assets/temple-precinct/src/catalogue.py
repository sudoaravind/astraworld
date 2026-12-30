"""Generate the offline contact sheet, optical checks and abstract dimension drawing."""

from pathlib import Path
from PIL import Image
import json, struct
import numpy as np

base = Path(__file__).resolve().parents[1]
files = base / "models"
checks = json.loads((base / "checks.json").read_text())
reports = json.loads((base / "validation.json").read_text())


def glb(name):
    b = (files / (name + ".glb")).read_bytes()
    assert b[:4] == b"glTF" and len(b) == struct.unpack_from("<I", b, 8)[0]
    end = 20 + struct.unpack_from("<I", b, 12)[0]
    g = json.loads(b[20:end])
    assert len(g["meshes"]) == 1 and len(g["images"]) == 1 and len(g["nodes"]) == 1
    assert (
        g["extensionsUsed"] == ["KHR_materials_unlit"] and "uri" not in g["images"][0]
    )
    assert not {"matrix", "translation", "rotation", "scale"}.intersection(
        g["nodes"][0]
    )
    m = g["meshes"][0]
    assert len(m["primitives"]) == 1
    attrib = m["primitives"][0]["attributes"]
    assert "COLOR_0" in attrib and "TEXCOORD_0" in attrib
    acc = g["accessors"][attrib["POSITION"]]
    assert acc["componentType"] == 5126
    view = g["bufferViews"][acc["bufferView"]]
    off = end + 8 + view.get("byteOffset", 0) + acc.get("byteOffset", 0)
    P = np.ndarray((acc["count"], 3), "<f4", b, off, (view.get("byteStride", 12), 4))
    assert np.isfinite(P).all() and P[:, 1].min() == 0
    assert (
        reports[name + ".glb"]["issues"]["numErrors"]
        == reports[name + ".glb"]["issues"]["numWarnings"]
        == 0
    )
    return P


measurement = {}
for key, data in checks.items():
    for far in [False, True]:
        tag = key + ("-far" if far else "")
        p = glb(tag)
        rec = data["far" if far else "near"]
        assert np.allclose(np.ptp(p, axis=0)[[0, 2, 1]], rec["dimensions"], atol=0.0001)
        assert (files / (tag + ".glb")).stat().st_size == rec["bytes"]
        measurement[tag] = {
            "min": p.min(0).round(5).tolist(),
            "max": p.max(0).round(5).tolist(),
        }
comparison = {}
for key in ("Crown", "Walk"):
    a, b = [
        np.asarray(
            Image.open(base / "views" / (key + "-" + suffix + ".png")), dtype=np.int16
        )
        for suffix in ["source", "proof"]
    ]
    comparison[key] = {
        "maxDifference": int(abs(a - b).max()),
        "meanDifference": float(abs(a - b).mean()),
        "pixels": a.shape[0] * a.shape[1],
    }
    assert comparison[key]["meanDifference"] < 0.1
# Only arithmetic on extents. No scene or map is assembled here.
half = max(float(abs(glb(k)[:, 0]).max()) for k in ("Threshold", "Threshold-far"))
tankHalfWidth = max(float(abs(glb(k)[:, 0]).max()) for k in ("Pool", "Pool-far"))
gap = 2 * (18.2 - half)
bridge = (29.79 - half) - (21.43 + half)
room = round(0.3 * (1212 - 1178) - tankHalfWidth, 4)
assert gap > 31.18 and bridge > 5.7 and room > 8.1
# Use the documented width of the existing sanctuary and the offset of the eye.
results = dict(
    boundsGLB=measurement,
    comparison=comparison,
    mapClearances=dict(
        southWidth=gap,
        marginToTempleHalfWidth=gap / 2 - 15.59,
        marginToEye=gap / 2 - 15.25,
        bridgeOpening=bridge,
        tankRim=room,
    ),
)
(base / "audit.json").write_text(json.dumps(results, indent=2) + "\n")
print(comparison, results["mapClearances"])
names = {
    "Walk": "Peacock walk",
    "Quiet": "Plain bays",
    "Turn": "Hipped return",
    "Wall": "Outer wall",
    "Threshold": "Lotus threshold",
    "Crown": "Octagonal crown",
    "Vault": "Three finials",
    "Lotus": "Copper petals",
    "Square": "Square cap",
    "Pool": "Flower seat",
}
notes = {
    "Walk": "A single patch of sun crosses the eyes of a peacock. Paired fish mark the next bay.",
    "Quiet": "The same aisle and roof pitch with a quieter painted wall for longer runs.",
    "Turn": "Two adjacent open faces let a bird turn under one ridged canopy.",
    "Wall": "Iron oxide plaster and a lime cap over a granite foot.",
    "Threshold": "A single free-standing side pier. Use one on either side of the opening.",
    "Crown": "Northwest corner. A tall cut neck and one gilded pot.",
    "Vault": "Northeast corner. A stretched ridge with three finials.",
    "Lotus": "Southwest corner. Folded petals beneath an oxidised copper roof.",
    "Square": "Southeast corner. An oxide-red cap with stepped corners.",
    "Pool": "West of the tank. The little four-post shelter has a clear flight over the flowers.",
}
s = [
    """<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>The Peacock Walk · Lotus Court</title><style>
body{background:#111c20;color:#f7e9cd;font:16px/1.5 system-ui;margin:0 auto;width:92%;max-width:1360px;padding:34px 0 120px}
h1,h2,h3{font-family:Georgia,serif;font-weight:400;line-height:1.12;margin:10px 0}h1{font-size:clamp(44px,6vw,86px)}h2{font-size:clamp(30px,4.4vw,55px);margin-top:60px}h3{font-size:30px}small,nav{letter-spacing:.06em;color:#d9ae67}a{color:#f8c875;text-decoration-thickness:1px;text-underline-offset:4px}a:hover{color:white}
nav{display:flex;gap:22px;flex-wrap:wrap;margin:24px 0}img{display:block;width:100%;height:auto}figure{margin:0}section{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:32px 20px;margin-top:24px}p{max-width:80ch;margin:8px 0 12px;color:#cbd3cb}figcaption{margin:10px 0 19px;color:#cbd3cb}article{border-top:1px solid #455356;padding-top:14px}article img{background:#99b6b3;aspect-ratio:1.24;object-fit:contain}article.shrine img{aspect-ratio:1;object-fit:contain}a{overflow-wrap:anywhere}footer{margin-top:50px} .links{display:flex;gap:18px;flex-wrap:wrap} @media(max-width:700px){section{grid-template-columns:1fr}nav{gap:10px}}
</style><body><small>ASTRA WORLD  /  LOTUS COURT  /  STUDIO REVIEW</small><h1>The Peacock Walk</h1>
<p>Ten freestanding pieces for Lotus Court. Each water study shows a single exported model on an independent Blender set. The painted palms, lotus flowers and reflections live only in that set. Open any image for the full render.</p>
<nav><a href="map/gallery.html">In the game</a><a href="#light">Change in light</a><a href="#stone">Gallery and enclosure</a><a href="#court">Four shrines</a><a href="#pool">Tank</a><a href="#craft">Close studies</a><a href="#check">Export checks</a><a href="README.md">Notes</a></nav>"""
]


def im(key, alt):
    p = "views/" + key + ".png"
    assert (base / p).exists()
    return f'<a href="{p}"><img loading="lazy" src="{p}" alt="{alt}"></a>'


def pic(key, alt):
    return "<figure>" + im(key, alt) + f"<figcaption>{alt}</figcaption></figure>"


def item(key):
    a = checks[key]["near"]
    d = " × ".join(f"{x:.2f}" for x in a["dimensions"])
    s.append(
        f'<article class="{"shrine" if key in ("Crown", "Vault", "Lotus", "Square", "Pool") else ""}">'
        + im(key, names[key])
        + f'<h3>{names[key]}</h3><small>{d} m · {a["triangles"]:,} triangles</small><p>{notes[key]}</p><div class="links">'
    )
    for t, path in [
        ("Blender", "models/" + key + ".blend"),
        ("Flight GLB", "models/" + key + ".glb"),
        ("Skyline GLB", "models/" + key + "-far.glb"),
        ("Reimport", "views/" + key + "-proof.png"),
    ]:
        assert (base / path).exists()
        s.append(f'<a href="{path}">{t}</a>')
    if (base / ("views/" + key + "-bank.png")).exists():
        s.append(f'<a href="views/{key}-bank.png">Water-level study</a>')
    s.append("</div></article>")


s += [
    pic(
        "Crown-bank",
        "A break in the canopy catches the stone above the porch. The doors sit in the reflected green of the bank.",
    ),
    '<div class="links"><a href="Crown-bank.blend">Packed waterside study</a><a href="models/Crown.blend">Shrine alone</a><a href="models/Crown.glb">Flight model</a></div><br>',
    pic(
        "underwing",
        "Three connected cloister sections. A small pool of light catches the peacock and the flowers below it.",
    ),
    '<a href="Passage.blend">Open the packed 43.2 m study</a>',
    '<h2 id="light">The same lens</h2><p>Each pair uses the same camera position, focal length and display settings. The left column is the first pass. In the new paint on the right, stone in shadow shares the colour of the water.</p><section>',
]
for k, l in [
    ("Crown", "Octagonal shrine"),
    ("gold-hour", "Deep gallery"),
    ("pool-eye", "Flower seat"),
]:
    if (base / f"first-pass/views/{k}.png").exists():
        s.append(
            pic("../first-pass/views/" + k, l + " · first pass").replace(
                "views/../first-pass/", "first-pass/"
            )
        )
        s.append(pic(k, l + " · new paint"))
s += [
    "</section>",
    '<h2 id="stone">Shelter and passage</h2>',
    pic(
        "Walk-bank",
        "The peacock seen from the water. The low tiled eave keeps the rest of the wall in shade.",
    ),
    "<section>",
]
for k in ["Walk", "Quiet", "Turn", "Wall", "Threshold"]:
    item(k)
s += [
    pic("clay", "The staggered lip and rolled profile of the rain tiles."),
    "</section>",
    pic(
        "long-walk",
        "At 51 cm above the paving, looking through three reimported sections.",
    ),
    '<h2 id="court">Four small shrines</h2><section>',
    pic("Crown-bank", "Octagonal crown"),
    pic("Vault-bank", "Barrel roof and three pots"),
    pic("Lotus-bank", "Petals in copper"),
    pic("Square-bank", "Square stone roof with a red shoulder"),
    "</section><section>",
]
for k in ["Crown", "Vault", "Lotus", "Square"]:
    item(k)
s += [
    '</section><h2 id="pool">The west bank</h2>',
    pic("Pool-bank", "Four open sides around a flower offering."),
    '<a href="Pool-bank.blend">Open the packed water study</a><section>',
]
item("Pool")
s += [
    pic("pool-eye", "Skimming the stair towards the offerings."),
    '</section><h2 id="craft">Close studies</h2><section>',
]
for k, caption in [
    ("monsoon", "Mineral colours on the long wall"),
    ("wings", "Approach at 63 cm above the court"),
    ("scroll", "Horseshoe arches on the cornice"),
    ("vault-roof", "Neck, barrel roof and three finials"),
    ("bud", "A flower on the carved base"),
    ("offering", "Studded wooden doors"),
    ("niche", "Side panel in reflected light"),
    ("back", "Copper petals seen from behind"),
    ("from-shade", "Looking out of the long walk"),
    ("passage", "A single module from below the rafters"),
    ("gold-hour", "Where the paint catches the light"),
    ("light", "A string of flowers in shade"),
]:
    s.append(pic(k, caption))
s.append(
    '</section><h2 id="check">The exported paint</h2><p>Identical camera, Standard colour and no studio floor. Left shows the reopened Blender file. Right shows the independent GLB import.</p><section>'
)
for k in ["Crown", "Walk"]:
    s.extend(
        [
            pic(k + "-source", names[k] + " · packed source"),
            pic(k + "-proof", names[k] + " · flight GLB"),
        ]
    )
for k, c in [
    ("monsoon-proof", "Reimported mural"),
    ("offering-proof", "Reimported door"),
    ("Crown-far-proof", "Skyline shrine shown enlarged"),
    ("Walk-far-proof", "Skyline walk shown enlarged"),
]:
    s.append(pic(k, c))
s.append(
    '</section><footer><a href="studio.json">Reopened water studies</a> · <a href="checks.json">Clearance tests</a> · <a href="validation.json">Khronos reports</a> · <a href="audit.json">Image comparisons and bounds</a> · <a href="README.md">Dimensions, map anchors and sources</a></footer></body></html>'
)
(base / "gallery.html").write_text("\n".join(s))
tri = byte = mem = 0
for k in names:
    d = checks[k]
    a = d["near"]
    f = d["far"]
    tri += a["triangles"]
    byte += a["bytes"]
    mem += d["size"][0] ** 2 * 16 / 3
    print(
        f"| [{names[k]}](models/{k}.blend) | {a['dimensions'][0]:.2f} × {a['dimensions'][1]:.2f} × {a['dimensions'][2]:.2f} | {d['size'][0]} | [{a['triangles']:,}](models/{k}.glb) | {a['bytes'] / 1e6:.2f} | [{f['triangles']:,}](models/{k}-far.glb) | {f['bytes'] / 1e6:.2f} |"
    )
print(tri, byte, mem / 2**20)
