"""Only run as a factory-startup background job. Never in an interactive editor."""

import bpy, os, sys, runpy
from pathlib import Path

assert bpy.app.background and "--factory-startup" in sys.argv
base = Path(__file__).resolve().parents[1]
os.chdir(base)
sys.path.insert(0, str(base / "src"))
sys.dont_write_bytecode = True
args = sys.argv[sys.argv.index("--") + 1 :]
print("Precinct studio", bpy.app.version_string, base, args, flush=True)
if args[0] == "probe":
    import numpy, OpenImageIO

    print("CPU workers", bpy.context.scene.render.threads, "image and mesh tools available")
else:
    assert args[0] in ("studio", "check", "passage", "review", "bank", "reopen")
    runpy.run_path(str(base / "src" / (args[0] + ".py")), run_name="__main__")
