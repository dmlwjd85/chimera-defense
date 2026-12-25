"""아이콘 판 만들기: python3 export.py → public/assets/ui/dot-icons.png(색 256개 이하) + src/scenes/icoMap.js(글자 → 자리) + 큰 그림(icon-*.png)
  같은 그림을 여러 칸 수로 따로 찍어 둠: 글자 크기에 맞는 것을 골라 한 칸 = 화면 한 칸으로 찍음"""
import json, os, sys, numpy as np; from PIL import Image; from ink import Ico
import icons1, icons2
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); D = {**icons1.D, **icons2.D}; D['♡'] = lambda s: s.fill(s.heart(32, 33, 28), 'iron', 8, .4, -.5)
SIZES = [18, 22, 28, 34, 42, 52, 64]; W = 1024
def pack():
    fn, order, at = {}, [], {}
    for k, f in D.items():
        if len(k) > 2: continue
        if id(f) not in fn: fn[id(f)] = len(order); order.append(f)
        at[k] = fn[id(f)]
    y, rows, tiles = 0, [], []
    for S in SIZES:
        n = W // S; rows.append([S, y, n]); 
        for i, f in enumerate(order): s = Ico(S); f(s); tiles.append((i % n * S, y + i // n * S, s.out()))
        y += -(-len(order) // n) * S
    im = np.zeros((y, W, 4), np.uint8)
    for a, b, t in tiles: im[b:b + t.shape[0], a:a + t.shape[1]] = t
    cols, inv = np.unique(im.reshape(-1, 4), axis=0, return_inverse=True); print('색', len(cols), '크기', im.shape, '그림', len(order)); assert len(cols) <= 256
    p = Image.fromarray(inv.reshape(y, W).astype(np.uint8), 'P'); p.putpalette(cols[:, :3].tobytes()); tr = bytes(cols[:, 3].tolist()); out = os.path.join(ROOT, 'public/assets/ui/dot-icons.png'); p.save(out, transparency=tr, optimize=True); print(os.path.getsize(out) // 1024, 'KB')
    js = "// 글자(이모지) → 도트 아이콘 자리. tools/uidot/export.py가 만듦(손으로 고치지 않음)\nexport const ICO_ROWS = %s;   // [칸 수, 시작 y, 한 줄에 몇 개]\nexport const ICO_AT = %s;\n" % (json.dumps(rows), json.dumps(at, ensure_ascii=False)); open(os.path.join(ROOT, 'src/scenes/icoMap.js'), 'w').write(js)
def one(f, name, S): s = Ico(S); f(s); Image.fromarray(s.out()).save(os.path.join(ROOT, f'public/assets/ui/{name}.png'), optimize=True)
if __name__ == '__main__':
    pack(); one(D['🍖'], 'icon-meat', 84); one(D['relic'], 'icon-gem', 84); one(D['coins'], 'icon-coin', 84)
