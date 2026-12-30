from PIL import Image
import numpy as np
from pathlib import Path
import json
def load(name):
 return np.array(Image.open('review/'+name+'.png').convert('RGB'),dtype=float)
out={}
for name in json.loads(Path('review/checks.json').read_text()):
 a,b=load(name+'-blender'),load(name+'-export')
 assert a.shape==b.shape
 ab=np.abs(a-b)
 out[name]=dict(size=[a.shape[1],a.shape[0]],MAE_8bit=round(ab.mean(),4),p99_8bit=float(np.percentile(ab,99)),changed_over_10=float(round((ab>10).mean(),6)))
 assert ab.mean()<2.5
print(out)
Path('review/comparison.json').write_text(json.dumps(out,indent=2)+'\n')
