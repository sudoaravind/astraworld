"""Entry point for the isolated authoring process only."""
import bpy, sys, os, runpy
from pathlib import Path
root=Path(__file__).resolve().parents[1]
assert bpy.app.background and Path.cwd()==root
sys.dont_write_bytecode=True
sys.path.insert(0,str(root/'src'))
args=sys.argv[sys.argv.index('--')+1:]
def execute():
    os.nice(7)
    bpy.context.preferences.filepaths.save_version=0
    if args[0]=='probe':
        print('Studio process',bpy.app.version, bpy.app.background,Path.cwd(),flush=True)
        return
    runpy.run_path(str(root/'src'/(args[0]+'.py')),init_globals={'args':args[1:],'root':root})
execute()
