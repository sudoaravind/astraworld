"""Prepare and run one crossing at a time in isolated Blender processes."""
from pathlib import Path
import os,sys,subprocess,json,bpy
assert bpy.app.background and '--factory-startup' in sys.argv
here=Path(__file__).resolve().parents[1]
os.chdir(here)
args=sys.argv[sys.argv.index('--')+1:]
log=here/'.work'
types=['west','east','south']
def launch(script,route,*options):
    print('Running',script,route,*options,flush=True)
    subprocess.run([bpy.app.binary_path,'-b','--factory-startup','-t','3','--python-exit-code','1','-P','src/'+script+'.py','--',route,*options],check=True)
if 'audit' in args:
    print(bpy.app.version_string,sys.executable)
    import OpenImageIO
    print(OpenImageIO.VERSION_STRING)
    print([p.identifier for p in bpy.ops.export_scene.gltf.get_rna_type().properties if 'color' in p.identifier])
else:
    subprocess.run(['c++','-O3','-std=c++17','src/clearing.cpp','-o','.work/clearing'],check=True)
    with open(log/'clearing.rgb','wb') as image:subprocess.run(['.work/clearing'],stdout=image,check=True)
    if 'check' not in args:
        subprocess.run(['c++','-O3','-std=c++17','src/pigment.cpp','-o','.work/pigment'],check=True)
        subprocess.run(['node','src/draw.cjs'],check=True)
    for route in types:
        if route in args or 'all' in args:
            if 'finish' in args:
                launch('build',route,'far','save','final','proof')
                launch('build',route,'save','final','reach','profile','under','pass','joint','detail','proof','walk','capital','leap','landing')
                if 'film' in args:launch('verify',route,'film')
            else:
                launch('verify' if 'check' in args else 'build',route,*[x for x in args if x not in types+['all','check']])
print('SESSION COMPLETE',flush=True)
