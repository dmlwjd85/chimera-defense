"""스킬셋 아이콘(2026-12-30): 스킬마다 제 이펙트 그림(ult_<종>.webp)의 한 장을 잘라 어두운 바탕과 테두리에 앉힘 → public/assets/ui/kit.webp
  칸 80px, 가로 = P Q W E R, 세로 = kits.json species 차례. 어떤 장을 쓸지는 kits.json의 icon [이펙트, 장], 필살기는 아래 ULT
  python3 tools/dotpaint/ult/kiticons.py [미리보기.png]"""
import json, os, sys, math, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..', '..'); sys.path[:0] = [os.path.join(HERE, '..', 'magic')]
from PIL import Image, ImageFilter
from spells import RAMP
N = 80; K = json.load(open(os.path.join(ROOT, 'public/data/kits.json')))['species']; t = open(os.path.join(ROOT, 'src/scenes/bossFxMeta.js')).read(); M = json.loads(t[t.index('{', t.index('export')):t.rindex('}') + 1])
ULT = dict(bear=('wave', 5), tiger=('blast', 4), fox=('flame', 9), rabbit=('moon', 0), rooster=('rune', 9), crow=('beam', 4), bison=('burst', 5), wolf=('down', 3), eagle=('rune', 9), bighorn=('dome', 7), frog=('geyser', 6), grasshopper=('flag', 2), ant=('spear', 10), dog=('rune', 9), monkey=('smoke', 5), snake=('eye', 5))
def piece(sp, k, i):
    m = M['ult_' + sp][k]; x, y, w, h, *_ = m[3][min(i, len(m[3]) - 1)]; im = Image.open(os.path.join(ROOT, 'public/assets/fx/bossart', f'ult_{sp}.webp')).convert('RGBA').crop((x, y, x + w, y + h)); return im, k
FIT = dict(beam=(0, .5, .62), staff=(1, .5, .5), song=(.4, .5, .7), ray=(0, .5, .7), aura=(.5, .8, .8), column=(.5, .75, .8), spear=(.5, .55, .8), bolt=(.5, .72, .62), geyser=(.5, .6, .8), flame=(.5, .72, .86), gust=(.5, .5, .75), crack=(.5, .5, .6), quake=(.5, .6, .74), ring=(.5, .5, .8), rune=(.5, .5, .86), dust=(.5, .6, .8), mist=(.5, .6, .8), smoke=(.5, .6, .8), wave=(.62, .5, .92))
def icon(sp, slot):
    k, i = ULT[sp] if slot == 'R' else K[sp][slot]['icon']; im, k = piece(sp, k, i); w, h = im.size; fx, fy, q = FIT.get(k, (.5, .5, 1.)); side = max(8, int(min(w, h) if q < 1 and min(w, h) / max(w, h) < .62 else max(w, h) * q)); side = max(side, int(max(w, h) * .42))
    cx, cy = w * fx, h * fy; x0 = min(max(cx - side / 2, 0), max(0, w - side)) if w > side else (w - side) / 2; y0 = min(max(cy - side / 2, 0), max(0, h - side)) if h > side else (h - side) / 2
    art = Image.new('RGBA', (side, side)); art.paste(im, (-int(x0), -int(y0))); S = N * 2; art = art.resize((S, S), Image.LANCZOS if side > S else Image.NEAREST)
    y, x = np.mgrid[0:S, 0:S] / (S - 1) * 2 - 1; r = np.hypot(x, y + .15); R = RAMP[sp]; bg = R(np.clip(.36 - .24 * r, .02, 1))[..., :3] * (1.0 - .35 * r)[..., None]; bg = np.clip(bg, 0, 1)
    A = np.asarray(art).astype(float) / 255; glow = np.asarray(art.filter(ImageFilter.GaussianBlur(7))).astype(float) / 255; o = bg + glow[..., :3] * glow[..., 3:] * .55; o = o * (1 - A[..., 3:]) + A[..., :3] * A[..., 3:]; o = np.clip(o * 1.06, 0, 1)
    if slot == 'P': d = np.hypot(x, y); edge = d - .93; aa = 1 - np.clip((d - .95) * 60, 0, 1)
    else: c = .22; dx, dy = np.maximum(np.abs(x) - (.95 - c), 0), np.maximum(np.abs(y) - (.95 - c), 0); d = np.hypot(dx, dy) - c; edge = d + .02; aa = 1 - np.clip(d * 60, 0, 1)
    rim = np.clip(1 - np.abs(edge + .055) / .05, 0, 1); lit = np.clip(.62 - .38 * (x * .5 + y), 0, 1.15); col = {'P': (.80, .86, 1.), 'R': (1., .84, .42)}.get(slot, (.93, .78, .52)); o = o * (1 - np.clip((edge + .11) / .06, 0, 1)[..., None] * .75); o = o * (1 - rim[..., None]) + np.array(col) * lit[..., None] * rim[..., None]
    out = Image.fromarray((np.dstack([np.clip(o, 0, 1), aa]) * 255).astype(np.uint8)); return out.resize((N, N), Image.LANCZOS)
if __name__ == '__main__':
    O = Image.new('RGBA', (N * 5, N * len(K)))
    for j, sp in enumerate(K):
        for i, s in enumerate('PQWER'): O.paste(icon(sp, s), (i * N, j * N))
    p = os.path.join(ROOT, 'public/assets/ui/kit.webp'); O.save(p, quality=86, alpha_quality=90, method=6); print(O.size, os.path.getsize(p) // 1024, 'KB', list(K))
    if len(sys.argv) > 1: P = Image.new('RGB', (N * 5 * 4 + 60, N * 4), (30, 34, 50)); [P.paste(O.crop((0, j * 4 * N, 400, j * 4 * N + 320)), (j * 420, 0), O.crop((0, j * 4 * N, 400, j * 4 * N + 320))) for j in range(4)]; P.save(sys.argv[1])
