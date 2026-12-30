import json
import numpy as np
from PIL import Image
from pathlib import Path
out={}
for key in ('alone','bolster','throat'):
    a,b=[np.asarray(Image.open('views/'+key+i+'.png').convert('RGB'),dtype='f') for i in ('','-glb')]
    delta=np.abs(a-b)
    out[key]=dict(mean_rgb_error_8bit=round(float(delta.mean()),4),p99_rgb_error_8bit=round(float(np.percentile(delta,99)),3),pixel_fraction_any_channel_over_12=round(float((delta.max(axis=2)>12).mean()),5))
    assert delta.mean()<4
print(out)
Path('appearance.json').write_text(json.dumps(out,indent=2)+'\n')
