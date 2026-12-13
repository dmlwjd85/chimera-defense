# PixelLab generate-image-v2: 글 + 스타일 그림(우리 동물 원화) + 참고 그림으로 원화 후보를 뽑는다. (2026-12-13 다시 씀 — 예전 gen.py는 작업 폴더에만 있었음)
#  python3 tools/pixellab/gen.py --out <폴더> --w 112 --h 88 --style art-src/pixellab/tiger_adult.png --desc "..." [--ref 그림 --refnote "쓰임"]... [--seed N] [--keeppal]
#  → <폴더>/c00.png … (후보), meta.json. 토큰은 PIXELLAB_API_TOKEN 또는 PIXELLAB_TOKEN_FILE로만.
import sys, json, base64, io, time, urllib.request, urllib.error, argparse, os, random
from PIL import Image
API = 'https://api.pixellab.ai/v2'
TOK = os.environ.get('PIXELLAB_API_TOKEN') or open(os.environ['PIXELLAB_TOKEN_FILE']).read().strip()
def req(method, path, body=None):
    for k in range(12):
        r = urllib.request.Request(API + path, method=method, data=json.dumps(body).encode() if body else None, headers={'Authorization': 'Bearer ' + TOK, 'Content-Type': 'application/json'})
        try:
            with urllib.request.urlopen(r, timeout=180) as f: return json.loads(f.read())
        except urllib.error.HTTPError as e:
            if e.code not in (429, 502, 503) or k == 11: sys.stderr.write(e.read().decode()[:600]); raise
            time.sleep(15 + 10 * k + random.random() * 10)
def b64(path):
    im = Image.open(path).convert('RGBA'); buf = io.BytesIO(); im.save(buf, 'PNG')
    return {'type': 'base64', 'base64': base64.b64encode(buf.getvalue()).decode(), 'format': 'png'}, im.size
ap = argparse.ArgumentParser()
ap.add_argument('--out', required=True); ap.add_argument('--w', type=int, required=True); ap.add_argument('--h', type=int, required=True)
ap.add_argument('--style'); ap.add_argument('--desc', required=True); ap.add_argument('--ref', action='append', default=[]); ap.add_argument('--refnote', action='append', default=[])
ap.add_argument('--seed', type=int, default=0); ap.add_argument('--keeppal', action='store_true', help='스타일 그림의 색도 따라감(기본: 외곽선·명암·세밀함만)')
a = ap.parse_args()
bal0 = req('GET', '/balance')['subscription']['generations']
if bal0 < float(os.environ.get('PIXELLAB_FLOOR', '400')): print(f'floor: left {bal0}'); sys.exit(0)
body = {'description': a.desc, 'image_size': {'width': a.w, 'height': a.h}, 'seed': a.seed, 'no_background': True}
if a.style:
    img, (w, h) = b64(a.style); body['style_image'] = {'image': img, 'size': {'width': w, 'height': h}}
    body['style_options'] = {'color_palette': bool(a.keeppal), 'outline': True, 'detail': True, 'shading': True}
refs = []
for i, p in enumerate(a.ref):
    img, (w, h) = b64(p); r = {'image': img, 'size': {'width': w, 'height': h}}
    if i < len(a.refnote): r['usage_description'] = a.refnote[i]
    refs.append(r)
if refs: body['reference_images'] = refs
j = req('POST', '/generate-image-v2', body); jid = j.get('background_job_id')
for _ in range(90):
    time.sleep(5); s = req('GET', f'/background-jobs/{jid}')
    if s.get('status') in ('completed', 'failed', 'error'): break
imgs = (s.get('last_response') or {}).get('images') or []
os.makedirs(a.out, exist_ok=True)
for i, im in enumerate(imgs):
    data = im.get('base64') if isinstance(im, dict) else im
    Image.open(io.BytesIO(base64.b64decode(data))).convert('RGBA').save(f'{a.out}/c{i:02d}.png')
bal1 = req('GET', '/balance')['subscription']['generations']
json.dump({'n': len(imgs), 'desc': a.desc, 'seed': a.seed, 'w': a.w, 'h': a.h, 'style': a.style, 'refs': a.ref, 'used': bal0 - bal1}, open(f'{a.out}/meta.json', 'w'), ensure_ascii=False, indent=1)
print('status', s.get('status'), 'images', len(imgs), 'used', bal0 - bal1, 'left', bal1, str((s.get('last_response') or {}).get('detail') or '')[:200])
