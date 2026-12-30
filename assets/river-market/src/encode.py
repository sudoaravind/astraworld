import sys

sys.path.insert(0, "cache/lib")
from PIL import Image

a = Image.frombytes("RGB", (4096, 4096), open("cache/baked.rgb", "rb").read())
if sys.argv[1].endswith("skyline"):
    a = a.resize((1024, 1024), Image.Resampling.LANCZOS)
a.save("exports/" + sys.argv[1] + ".jpg", quality=91, subsampling=0)
