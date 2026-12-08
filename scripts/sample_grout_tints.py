"""Bake aggregate tints from item-model textures. Supply client.jar and the three palette mods' jars."""
import io
import json
from pathlib import Path
import sys
from zipfile import ZipFile
from PIL import Image, ImageStat

root = Path(__file__).resolve().parents[1]
assets = {}
for filename in sys.argv[1:]:
    archive = ZipFile(filename)
    assets.update((p, archive) for p in archive.namelist() if p.startswith('assets/'))


def path(id_, kind, ext):
    ns, _, name = id_.rpartition(':')
    return f'assets/{ns or "minecraft"}/{kind}/{name}.{ext}'


def color(block):
    model = block.replace(':', ':item/')
    textures = {}
    while model:
        p = path(model, 'models', 'json')
        data = json.loads(assets[p].read(p))
        for k, v in data.get('textures', {}).items():
            textures.setdefault(k, v)
        model = data.get('parent')
        if model in ('builtin/generated', 'minecraft:builtin/generated'): break
    def texture(k):
        ref = textures[k]
        while ref.startswith('#'): ref = textures[ref[1:]]
        p = path(ref,'textures','png')
        im = Image.open(io.BytesIO(assets[p].read(p))).convert('RGBA')
        return im.crop((0,0,im.width,min(im.height,im.width)))
    for k in ('all','side','base','particle','top','layer0','end','texture'):
        if k not in textures: continue
        im = texture(k)
        if 'mask' in textures: im.alpha_composite(texture('mask'))
        rgb = ImageStat.Stat(im.convert('RGB'),im.getchannel('A')).mean
        return '#'+''.join(f'{round(c):02x}' for c in rgb)
    raise ValueError((block,textures))

palette = json.loads((root/'kubejs/data/kubejs/tags/items/grout_linings.json').read_text())['values']
out = {block:color(block) for block in palette}
(root/'kubejs/config/grout_tints.json').write_text(json.dumps(out,indent=2)+'\n')
