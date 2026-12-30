"""Run builds sequentially, each in its own throwaway, CPU-limited Blender."""
import bpy,subprocess,sys
from pathlib import Path
assert bpy.app.background
root=Path(__file__).resolve().parent.parent
for step in ' '.join(sys.argv[sys.argv.index('--')+1:]).split(','):
 script,*args=step.strip().split()
 subprocess.run([bpy.app.binary_path,'--background','--factory-startup','-t','3','--python-exit-code','1','--python',str(root/'src'/(script+'.py')),'--',*args],cwd=root,check=True)
