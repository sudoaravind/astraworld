"""Measure the same doorway, camera, lens and frame in Blender and WebGL."""
from pathlib import Path
import json
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parent
def read(path):
    with Image.open(path) as image:
        return np.asarray(image.convert('RGB'), dtype=np.int16)

studio = read(root.parent / 'review/Threshold.png')
game = read(root / 'threshold.png')
assert game.shape == studio.shape == (996, 1590, 3)
delta = np.abs(studio - game)
result = {
    'size': [game.shape[1], game.shape[0]],
    'mean_absolute_rgb_channel_error_8bit': round(float(delta.mean()), 4),
    'p99_absolute_rgb_channel_error_8bit': float(np.percentile(delta, 99)),
    'fraction_of_pixels_over_10_in_any_channel': round(float((delta.max(axis=2) > 10).mean()), 6),
}
print(result)
(root / 'threshold.json').write_text(json.dumps(result, indent=2)+'\n')
