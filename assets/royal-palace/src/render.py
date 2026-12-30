import bpy,studio
draft='draft' in args
bpy.ops.wm.open_mainfile(filepath=str(root/('cache' if draft else '.')/'Palace.blend'))
s=bpy.context.scene
studio.shots(s,[a.replace('_',' ') for a in args if a not in ('draft','test')],'cache' if 'test' in args or draft else 'render','',850 if 'test' in args or draft else 0,3 if 'test' in args or draft else 12)
