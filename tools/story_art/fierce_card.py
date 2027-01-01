# 강하게 다시 그린 키메라의 도감 카드: 배경 그림(고리·구름 8종) 위에 원화를 통째로 세우고, 발은 앞구름에 잠기게.
#   python3 tools/story_art/fierce_card.py <배경 시트 폴더: bd1·bd2> <큰 원화 폴더> [id …]
# 이름판·둥근 모서리는 boss_card.py, 다이아는 있던 키메라 카드에서 그대로. 찾기 전 실루엣(sil)도 같은 원화의 윤곽으로 만듦
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter
H = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(H, '..', '..'); sys.path[:0] = [H, os.path.join(ROOT, 'tools', 'carddot')]
import boss_card as B, dot, fierce_ids as FZ
from mark import clean
OUT = os.path.join(ROOT, 'public/assets/codex'); S = 1024
BG = {k: int(v) for k, v in (q.split(':') for q in '''auto_dog_rabbit:4 auto_bighorn_dog:0 auto_bear_dog:1 auto_dog_fox:2 auto_dog_tiger:6 auto_rabbit_tiger:0 auto_bear_rabbit:4 auto_dog_monkey:2 auto_bear_monkey:1
auto_monkey_rabbit:0 auto_bison_monkey:5 auto_dog_eagle:5 auto_eagle_monkey:2 auto_crow_monkey:7 auto_eagle_rabbit:6 auto_bighorn_crow:2 auto_ant_rabbit:3 auto_ant_dog:0 auto_fox_rooster:6 auto_bear_rooster:3 auto_rabbit_rooster:1
jackalope:1 auto_bighorn_monkey:4 auto_bighorn_fox:7 auto_dog_rooster:4 auto_bear_crow:5 auto_monkey_tiger:3 auto_frog_tiger:2 auto_bear_frog:7 auto_fox_frog:0 auto_frog_rabbit:4 auto_bighorn_frog:6 auto_dog_frog:5 auto_ant_frog:7
auto_frog_monkey:1 auto_grasshopper_tiger:7 auto_grasshopper_rabbit:0 auto_grasshopper_rooster:4 auto_bear_grasshopper:6 auto_frog_grasshopper:1 auto_dog_grasshopper:2 auto_grasshopper_monkey:5 auto_bighorn_grasshopper:0
auto_dog_snake:3 auto_monkey_snake:1 auto_snake_wolf:4 auto_rabbit_snake:7 auto_bear_snake:5 auto_bison_snake:2 auto_snake_tiger:3 auto_fox_snake:0 auto_bighorn_snake:1 auto_rooster_snake:2 auto_crow_snake:4 auto_frog_snake:0
auto_eagle_snake:5 auto_grasshopper_snake:7 auto_ant_snake:2 auto_bison_dog:1'''.split())}
GLOW = [(255, 196, 110), (255, 150, 60), (120, 230, 255), (120, 255, 170), (255, 90, 60), (255, 236, 170), (190, 236, 255), (255, 120, 235)]
def backs(d):
    L = []
    for f in ('bd1', 'bd2'):
        im = clean(Image.open(os.path.join(d, f + '.webp'))); h = im.width // 2
        for y in (0, 1):
            for x in (0, 1): L.append(im.crop((x * h + 6, y * h + 6, (x + 1) * h - 6, (y + 1) * h - 6)).resize((S, S), Image.LANCZOS))
    return L
def scene(bg, a, al, k, flip):
    """배경 + 몸 뒤의 빛 + 몸 + 앞구름"""
    bg = bg.transpose(Image.FLIP_LEFT_RIGHT) if flip else bg; h, w = al.shape; s = min(.76 * S / h, .86 * S / w); W, Hh = round(w * s), round(h * s)
    c = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((W, Hh), Image.LANCZOS); m = Image.fromarray((np.clip(al, 0, 1) * 255).astype(np.uint8)).resize((W, Hh), Image.LANCZOS); X, Y = (S - W) // 2, round(.805 * S) - Hh; M = Image.new('L', (S, S), 0); M.paste(m, (X, Y)); o = np.asarray(bg).astype(float)
    dk = np.asarray(M.filter(ImageFilter.GaussianBlur(34))).astype(float)[..., None] / 255; o *= 1 - .45 * dk      # 몸 둘레를 살짝 어둡게 눌러 윤곽이 서게
    g = np.asarray(M.filter(ImageFilter.GaussianBlur(13))).astype(float)[..., None] / 255; o = 255 - (255 - o) * (1 - .62 * g * np.array(GLOW[k]) / 255); o = Image.fromarray(o.clip(0, 255).astype(np.uint8)); o.paste(c, (X, Y), m)
    y = np.arange(S) / S; t = np.clip((y - .735) / .085, 0, 1); t = (t * t * (3 - 2 * t)); b = np.asarray(bg).astype(float); lum = b.max(2) / 255; v = t[:, None] * np.clip(.35 + lum * 1.1, 0, 1); z = np.asarray(o).astype(float); z = z * (1 - v[..., None]) + b * v[..., None]; return Image.fromarray(z.clip(0, 255).astype(np.uint8)), M
def gems(card, dia):
    """이름판 아래 다이아 셋: 있던 카드에서 다이아만 오려 옴(둘레 남색은 빼고)"""
    d = np.asarray(dia).astype(float); m = np.clip((np.abs(d - np.array(B.NAVY)).sum(2) - 26) / 60, 0, 1); c = np.asarray(card).astype(float); q = c[476:507, 196:316]; c[476:507, 196:316] = q * (1 - m[..., None]) + d * m[..., None]; return Image.fromarray(c.clip(0, 255).astype(np.uint8))
def save(im, f, top):
    for q in range(88, 48, -3):
        im.save(f, quality=q, method=6)
        if os.path.getsize(f) <= top: break
    return q
if __name__ == '__main__':
    bd, src = sys.argv[1:3]; ids = sys.argv[3:] or FZ.GREEN + FZ.MAGENTA; L = backs(bd); D = json.load(open('/tmp/rec.json')) if os.path.exists('/tmp/rec.json') else []; names = {d['id']: d['name'] for d in D}; dia = Image.open(f'{OUT}/card/chimera-auto_ant_bear.webp').convert('RGB').crop((196, 476, 316, 507))
    for n, i in enumerate(ids):
        a, al = dot.cut(os.path.join(src, i + '.png'), 'green' if i in FZ.GREEN else 'mag'); k = BG[i]; pic, M = scene(L[k], a, al, k, n % 2 == 1)
        big = B.fade(pic.resize((2048, 2048), Image.LANCZOS), .9, .965); card = B.plate(big, names[i], gem=False).resize((512, 512), Image.LANCZOS); card = gems(card, dia); card.putalpha(B.corner(512, 41)); q = save(card, f'{OUT}/card/chimera-{i}.webp', 49000)
        li = B.fade(pic.resize((768, 768), Image.LANCZOS), .92, .985).resize((192, 192), Image.LANCZOS); li.putalpha(B.corner(192, 20)); save(li, f'{OUT}/list/chimera-{i}.webp', 19500)
        sl = Image.new('RGBA', (160, 160), (0, 0, 0, 0)); sl.putalpha(M.resize((160, 160), Image.LANCZOS)); sl.save(f'{OUT}/sil/chimera-{i}.webp', quality=80, method=6); print(i, names[i], 'q', q, flush=True)
