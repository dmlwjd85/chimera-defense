"""덱·지도·초상화용 멈춘 그림: 촘촘한 도트를 반으로 줄여 모음(동작 자료를 안 불러온 화면에서도 전투와 같은 모습).
쓰는 법: python3 tools/carddot/stills.py → public/assets/units/stills.webp(동물·영물) · stills-mix.webp(키메라) + src/scenes/stillRows.js. 이름 = wolf · wolf_baby · wolf_teen · wolf_spirit · auto_… · cheese_thief"""
import json, os, sys; import numpy as np, cv2; from PIL import Image
R = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); F = os.path.join(R, 'art-src', 'card_art', 'fine'); P = 2
SP = 'ant bear bighorn bison crow dog eagle fox frog grasshopper monkey rabbit rooster snake tiger wolf'.split()
base = [s + t for s in SP for t in ('', '_spirit', '_teen', '_baby')]; mix = sorted(f[:-4] for f in os.listdir(F) if f.endswith('.png') and not f.startswith('en_') and f[:-4] not in base); out = {}
def sheet(names, file, page, W):
    L = []; at = {}; rows = []; x = y = P; row = 0
    for n in names:
        a = np.asarray(Image.open(os.path.join(F, n + '.png')).convert('RGBA')).astype(np.float32); ys, xs = np.nonzero(a[..., 3] > 0); a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; h, w = a.shape[:2]; k = .5 if h > 120 else .75
        H, V = round(h * k), round(w * k); al = a[..., 3:] / 255; z = cv2.resize(np.concatenate([a[..., :3] * al, a[..., 3:]], -1), (V, H), interpolation=cv2.INTER_AREA); b = np.concatenate([z[..., :3] / np.maximum(z[..., 3:] / 255, .004), z[..., 3:]], -1); L.append((n, np.clip(b, 0, 255).round().astype(np.uint8), k))
    L.sort(key=lambda t: -t[1].shape[0])
    for n, b, k in L:
        h, w = b.shape[:2]
        if x + w + P > W: x = P; y += row + P; row = 0
        at[n] = [x, y, w, h, page, k]; rows.append((x, y, b)); x += w + P; row = max(row, h)
    o = np.zeros((y + row + P, W, 4), np.uint8)
    for x, y, b in rows: o[y:y + b.shape[0], x:x + b.shape[1]] = b
    p = os.path.join(R, 'public', 'assets', 'units', file); Image.fromarray(o).save(p, quality=92, method=6, exact=False); print(file, o.shape, os.path.getsize(p) // 1024, 'kB', len(names)); out.update(at)
sheet(base, 'stills.webp', 0, 768); sheet(mix, 'stills-mix.webp', 1, 1024)
# 전설 그림자 퍼즐(도감): 칸(174×144)에 꼭 맞는 크기로
for f in sorted(os.listdir(os.path.join(R, 'public', 'assets', 'legend'))):
    a = Image.open(os.path.join(F, f)).convert('RGBA'); a = a.crop(a.getbbox()); k = min(174 / a.width, 144 / a.height); b = np.asarray(a.convert('RGBa').resize((round(a.width * k), round(a.height * k)), Image.BOX).convert('RGBa'), np.float32); al = b[..., 3:]; Image.fromarray(np.concatenate([np.clip(b[..., :3] * 255 / np.maximum(al, 1), 0, 255), al], -1).astype(np.uint8)).save(os.path.join(R, 'public', 'assets', 'legend', f), optimize=True)
open(os.path.join(R, 'src', 'scenes', 'stillRows.js'), 'w').write('// tools/carddot/stills.py가 만든 멈춘 그림 자리: 이름 → [x, y, 너비, 높이, 장(0 동물·영물, 1 키메라), 줄인 비율]\nexport const STILLS = ' + json.dumps({k: out[k] for k in sorted(out)}).replace('"', "'") + ';\n')
