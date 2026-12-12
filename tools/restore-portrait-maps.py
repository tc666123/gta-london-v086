"""Restore licensed portrait maps from existing CC0 masters without changing meshes.
Usage: python restore-portrait-maps.py --maya path.glb --sam path.glb --out path
Requires Pillow. Hair/normal use lossless WebP exact=True, including hidden RGBA.
"""
from pathlib import Path
from PIL import Image
import argparse,struct,json,io,hashlib
p=argparse.ArgumentParser();p.add_argument('--maya',required=True);p.add_argument('--sam',required=True);p.add_argument('--out',required=True);a=p.parse_args();out=Path(a.out);out.mkdir(parents=True,exist_ok=True);records=[]
for profile,path,wanted in [('maya',a.maya,{'young_lightskinned_female_diffuse3':'skin','ponytail01_diffuse':'hair','female_casualsuit01_normal':'cloth-normal'}),('sam',a.sam,{'middleage_lightskinned_male_diffuse2':'skin'})]:
 b=Path(path).read_bytes();n=struct.unpack_from('<I',b,12)[0];g=json.loads(b[20:20+n]);start=20+n+8
 for image in g['images']:
  role=wanted.get(image.get('name'))
  if not role:continue
  v=g['bufferViews'][image['bufferView']];offset=start+v.get('byteOffset',0);im=Image.open(io.BytesIO(b[offset:offset+v['byteLength']]));im.thumbnail((2048,2048),Image.Resampling.LANCZOS);file=out/(profile+'-'+role+('.jpg' if role=='skin' else '.webp'))
  if role=='skin':im.convert('RGB').save(file,quality=95,optimize=True)
  else:
   im.save(file,lossless=True,exact=True,method=6)
   assert Image.open(file).convert('RGBA').tobytes()==im.convert('RGBA').tobytes()
  records.append(dict(file=file.name,sourceImage=image['name'],size=list(im.size),bytes=file.stat().st_size,sha256=hashlib.sha256(file.read_bytes()).hexdigest(),license='CC0-1.0',source=profile+' original GLB; see existing provenance manifest'))
(out/'manifest.json').write_text(json.dumps(records,indent=2)+'\n',encoding='utf-8')
