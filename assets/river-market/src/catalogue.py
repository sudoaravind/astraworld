"""Create a portable review page and full-resolution JPEGs for the inline viewer."""

from pathlib import Path
import json, sys

sys.path.insert(0, "cache/lib")
from PIL import Image, ImageChops, ImageStat

root = Path.cwd()
cards = root / "cache" / "cards"
cards.mkdir(exist_ok=True)
for file in Path("renders").glob("*.png"):
    Image.open(file).convert("RGB").save(cards / (file.stem + ".jpg"), quality=91, subsampling=0)
diff = {}
for key in ["proof", "proof-close"]:
    a, b = [Image.open("renders/" + p + "-" + key + ".png").convert("RGB") for p in ["master", "glb"]]
    s = ImageStat.Stat(ImageChops.difference(a, b))
    diff[key] = dict(mean_abs_sRGB8_per_channel=s.mean, rms_sRGB8_per_channel=s.rms)
    assert max(s.mean) < 3
Path("exports/appearance.json").write_text(json.dumps(diff, indent=2))
views = [
    ("wharf", "The river market"),
    ("hall", "Under the tiled eaves"),
    ("aisle", "The hall passage"),
    ("trade", "Between stalls"),
    ("shade", "Looking out"),
    ("dock", "The landing"),
    ("landing", "At the waterline"),
    ("reach", "From the channel"),
    ("bank", "Waiting for a boat"),
    ("light", "Across the jar landing"),
    ("tide", "Tidal marks on granite"),
    ("float", "From the lotus pads"),
]
details = [
    ("egret", "The fishing egret"),
    ("joinery", "A lamp and tenon"),
    ("weave", "Plaited rim"),
    ("clay", "Painted slip"),
    ("lash", "Mooring line"),
    ("loom", "Dyed cotton"),
    ("mango", "A green threshold"),
    ("sari", "The celadon jar"),
]
studies = [
    "Paddy store",
    "Egret Hall",
    "Cotton merchant",
    "Celadon shop",
    "Pepper merchant",
    "Oil merchant",
    "Chandlery",
    "Panai jars",
    "Rice and measures",
    "Folded cloth",
    "Betel and fruit",
    "Bowls",
    "Oil and grain",
    "Quay and steps",
]
units = [("unit-%02d" % i, label) for i, label in enumerate(studies, 1)]
proofs = [
    ("master-proof", "Blender · isolated"),
    ("glb-proof", "GLB · reimported"),
    ("master-proof-close", "Blender · slipware"),
    ("glb-proof-close", "GLB · slipware"),
    ("glb-flight", "Flight model"),
    ("skyline-flight", "Skyline model"),
]
page = """<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Egret Hall • River market</title>
<style>
:root{color-scheme:dark}body{background:#10252a;color:#f6edd7;font:15px/1.52 system-ui;margin:0 auto;padding:30px 4%;max-width:1300px}
h1,h2{font:normal clamp(28px,4.3vw,52px)/1.1 Georgia,serif;margin:.18em 0 .38em}
h2{font-size:30px;margin-top:36px}section{margin-top:14px}
small{letter-spacing:.125em;color:#e9ad6b;font-size:12px}
p,figcaption{color:#c5d4cd;margin:6px 0 10px}a{color:inherit;text-underline-offset:3px}nav{display:flex;flex-wrap:wrap;gap:14px;margin:16px 0}
.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:16px}
img,video{display:block;width:100%;border-radius:4px}
figure{margin:0}figcaption{font-size:14px}figure.wide{grid-column:1/-1}
img{cursor:zoom-in}.pair{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
#detail{padding:0;border:0;color:#fff;background:transparent;max-width:96%;overflow:auto}
#detail::backdrop{background:#041012f5}#detail img{max-height:85vh;width:auto;max-width:100%;object-fit:contain;cursor:zoom-out}
button{padding:.5em 1em;border:1px solid #b9c8ba70;border-radius:24px;background:none;color:inherit;font:inherit;cursor:pointer}
button:hover{background:#fff2}footer{margin:32px 0;color:#a6c7c1}
@media(max-width:680px){.grid{grid-template-columns:1fr}}
</style>
<header><small>ASTRA WORLD &nbsp; / &nbsp; SOUTHERN VILLAGE</small><h1>Egret Hall and the river market</h1>
<p>Seven tiled buildings, six open stalls and a timber quay. The studio water, distant palms and mist stay behind in Blender. The painted light, textiles, mango leaves and landing travel with the model.</p>
<nav><a href="compare.html">Compare with the first pass</a><a href="#passage">Flight</a><a href="#buildings">Houses</a><a href="#stalls">Stalls</a><a href="#quay">Quay</a><a href="#details">Details</a><a href="#export">Export checks</a></nav></header>
"""


def grid(tiles, wide=False):
    return (
        '<div class="grid">'
        + "".join(
            f'<figure class="{"wide" if wide else ""}"><a href="renders/{k}.png"><img src="renders/{k}.png" alt="{label}"></a><figcaption>{label}</figcaption></figure>'
            for k, label in tiles
        )
        + "</div>"
    )


page += grid(views[:1], True)
page += '<h2 id="passage">Between the egrets</h2><p>Six seconds through the imported GLB. The camera starts at the north threshold and drops toward the river.</p><video controls playsinline muted loop preload="metadata" poster="renders/aisle.png" src="renders/passage.mp4"></video>'
page += grid(views[1:5])
page += grid([("palm", "The rice stall from the bank"), ("breeze", "The opening to water")])
page += (
    '<h2 id="buildings">Tiled buildings</h2>' + grid([units[1]], True) + grid(units[:1] + units[2:7])
)
page += '<h2 id="stalls">The six cloth roofs</h2>' + grid(units[7:13])
page += (
    '<h2 id="quay">Three fingers and a stone landing</h2>' + grid(units[13:], True) + grid(views[5:])
)
page += '<h2 id="details">Within arm’s reach</h2>' + grid(details)
page += (
    '<h2 id="export">The paint after export</h2><p>Each pair uses the same camera. Blue shows through where the studio floor and water were hidden.</p>'
    + grid(proofs)
)
page += '<footer><nav><a href="Egret.blend">Editable Blender study</a><a href="exports/Egret.glb">Flight GLB</a><a href="exports/Egret-skyline.glb">Skyline GLB</a><a href="README.md">Dimensions, sources and checks</a></nav></footer>'
page += """<dialog id="detail"><img alt=""><div class="pair"><button id="prev">Previous</button><button id="next">Next</button><span></span><button id="close">Close</button></div></dialog>
<script>
let list=[...document.querySelectorAll('figure img')],i=0,d=document.querySelector('dialog');
function show(n){i=(n+list.length)%list.length;let a=list[i],b=d.querySelector('img');b.src=a.src;b.alt=a.alt;d.querySelector('span').textContent=a.alt;if(!d.open)d.showModal()}
list.forEach((x,n)=>x.parentElement.onclick=e=>{e.preventDefault();show(n)})
document.querySelector('#prev').onclick=()=>show(i-1);document.querySelector('#next').onclick=()=>show(i+1);
d.onclick=e=>{if(e.target===d||e.target.tagName==='IMG'||e.target.id==='close')d.close()}
d.onkeydown=e=>{if(e.key==='ArrowRight')show(i+1);if(e.key==='ArrowLeft')show(i-1)}
</script></html>"""
Path("gallery.html").write_text(page)
