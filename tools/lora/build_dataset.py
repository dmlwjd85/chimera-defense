# 리코스(ComfyUI, SDXL) 그림체 LoRA 학습 재료 만들기 — PixelLab 원화를 1024칸 판에 가운데 놓고(칸 그대로 확대) 설명 글을 붙인다.
# python3 tools/lora/build_dataset.py  → art-src/lora_ds/10_chmrpx/<이름>.png + .txt
import glob, os, json
from PIL import Image
TRIG = 'chmrpx'
OUT = 'art-src/lora_ds/10_' + TRIG
os.makedirs(OUT, exist_ok=True)
units = {u['id']: u for u in json.load(open('public/data/units.json'))}
EN = {'ant': 'ant', 'bear': 'bear', 'bighorn': 'bighorn sheep', 'bison': 'bison', 'crow': 'crow', 'dog': 'dog', 'eagle': 'eagle',
      'fox': 'fox', 'frog': 'frog', 'grasshopper': 'grasshopper', 'monkey': 'monkey', 'rabbit': 'rabbit', 'rooster': 'rooster',
      'tiger': 'tiger', 'wolf': 'wolf'}
STAGE = {'baby': 'baby', 'teen': 'young', 'adult': 'adult', 'myth': 'mythic humanoid'}
BASE = 'pixel art, chibi game sprite, side view, thick dark outline, cel shading, flat light background'
def put(src, name, cap):
    im = Image.open(src).convert('RGBA'); bb = im.getbbox(); im = im.crop(bb)
    k = max(1, min(820 // im.width, 820 // im.height))
    im = im.resize((im.width * k, im.height * k), Image.NEAREST)
    bg = Image.new('RGBA', (1024, 1024), (236, 236, 228, 255)); bg.alpha_composite(im, ((1024 - im.width) // 2, (1024 - im.height) // 2))
    bg.convert('RGB').save(f'{OUT}/{name}.png'); open(f'{OUT}/{name}.txt', 'w').write(f'{TRIG}, {cap}, {BASE}')
n = 0
for f in sorted(glob.glob('art-src/pixellab/*.png')):
    b = os.path.basename(f)[:-4]
    if b.startswith('ch_'):
        parts = b[3:].rsplit('_', 1)[0]
        if parts == 'slime': cap = 'a cute jelly slime creature'
        else:
            ps = parts.split('_')
            cap = (f'a chimera creature mixing {EN[ps[0]]} and {EN[ps[1]]}, one body' if len(ps) == 2 and all(p in EN for p in ps)
                   else f'a fantasy chimera creature {parts.replace("_", " ")}')
        cap += ', facing right'
    elif '_' in b and b.split('_')[0] in EN and b.split('_')[1] in STAGE:
        sp, st = b.split('_'); cap = f'a {STAGE[st]} {EN[sp]}, facing right'
    else: continue
    put(f, b, cap); n += 1
for f in sorted(glob.glob('public/assets/units/enemy-*.png')):
    b = os.path.basename(f)[6:-4]; cap = ('a fantasy boss monster ' if 'boss' in b or b == 'overlord' else 'a fantasy monster ') + b.replace('boss_', '').replace('_', ' ') + ', facing left'
    put(f, 'en_' + b, cap); n += 1
print(n, 'images →', OUT)
