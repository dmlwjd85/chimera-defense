# 보스 도감 카드 만들기: 정사각형 카드 그림 → 목록 칸(192, 이름판 없음) + 큰 카드(512, 이름판·다이아)
#   python3 tools/story_art/boss_card.py <그림 폴더> [<id> ...]
# 그림 폴더: 받은 그림은 c_<id>.png(이름판 자리는 비워 둔 것), 저장해 둔 원화는 art-src/card_art/boss_card/<id>.webp. 이름은 enemies.json에서 읽음.
# 이름판·다이아·둥근 모서리는 영물 카드와 같은 자리·같은 모양(512칸 기준: 판 102~410 × 408~472, 다이아 y 491).
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mark import art
NAVY = (16, 25, 45); K = 4; FONT = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
names = {e['id']: e['name'] for e in json.load(open(os.path.join(ROOT, 'public/data/enemies.json')))}

def grad(size, stops):
    w, h = size; y = np.linspace(0, 1, h)[:, None]; xs = [s[0] for s in stops]
    a = np.stack([np.interp(y[:, 0], xs, [s[1][c] for s in stops]) for c in range(3)], -1)[:, None].repeat(w, 1)
    return Image.fromarray(a.round().astype(np.uint8))

def pill(size, box):
    m = Image.new('L', size, 0); ImageDraw.Draw(m).rounded_rectangle(box, radius=(box[3] - box[1]) / 2, fill=255); return m

def corner(size, r):
    m = Image.new('L', (size * 4, size * 4), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, size * 4 - 1, size * 4 - 1), radius=r * 4, fill=255); return m.resize((size, size), Image.LANCZOS)

def fade(im, y0, y1):
    """아래쪽을 도감 바탕 남색으로 스르르: 이름판 아래가 늘 같은 색이게"""
    w, h = im.size; a = np.asarray(im).astype(float); t = np.clip((np.arange(h) / h - y0) / (y1 - y0), 0, 1); t = (t * t * (3 - 2 * t))[:, None, None]
    return Image.fromarray((a * (1 - t) + np.array(NAVY) * t).round().astype(np.uint8))

def plate(card, name, gem=True):
    S = card.width; s = S / 512; big = card.convert('RGB'); sz = big.size
    sh = Image.new('L', sz, 0); ImageDraw.Draw(sh).rounded_rectangle((100 * s, 410 * s, 412 * s, 477 * s), radius=33 * s, fill=150); big.paste((6, 10, 22), (0, 0), sh.filter(ImageFilter.GaussianBlur(5 * s)))
    gold = grad(sz, [(0, (240, 210, 116)), (.797, (244, 214, 122)), (.86, (214, 168, 70)), (.92, (168, 116, 34)), (1, (168, 116, 34))])
    big.paste(gold, (0, 0), pill(sz, (102 * s, 408 * s, 410.4 * s, 471.8 * s))); big.paste((2, 3, 8), (0, 0), pill(sz, (106.4 * s, 412.4 * s, 406 * s, 467.4 * s)))
    big.paste(gold, (0, 0), pill(sz, (109.4 * s, 415.4 * s, 403 * s, 464.4 * s))); big.paste((9, 9, 18), (0, 0), pill(sz, (110.7 * s, 416.7 * s, 401.7 * s, 463.1 * s)))
    f = ImageFont.truetype(FONT, int(26 * s), index=1); d = ImageDraw.Draw(big); x0, y0, x1, y1 = d.textbbox((0, 0), name, font=f)
    while x1 - x0 > 262 * s: f = ImageFont.truetype(FONT, f.size - 2, index=1); x0, y0, x1, y1 = d.textbbox((0, 0), name, font=f)
    d.text((256 * s - (x0 + x1) / 2, 440 * s - (y0 + y1) / 2), name, font=f, fill=(255, 255, 255))
    for cx in (217, 256, 295) if gem else ():
        g = Image.new('L', sz, 0); ImageDraw.Draw(g).polygon([(cx * s, 475 * s), ((cx + 14) * s, 491 * s), (cx * s, 507 * s), ((cx - 14) * s, 491 * s)], fill=120); big.paste((92, 56, 8), (0, 0), g.filter(ImageFilter.GaussianBlur(2.2 * s)))
        p = [(cx * s, 477.5 * s), ((cx + 12) * s, 491 * s), (cx * s, 504.5 * s), ((cx - 12) * s, 491 * s)]
        m = Image.new('L', sz, 0); ImageDraw.Draw(m).polygon(p, fill=255); big.paste(grad(sz, [(0, (255, 214, 92)), (.93, (255, 214, 92)), (.96, (240, 178, 40)), (.985, (196, 132, 20)), (1, (196, 132, 20))]), (0, 0), m)
        d = ImageDraw.Draw(big); d.polygon([p[0], p[1], (cx * s, 491 * s)], fill=(236, 220, 160)); d.polygon([p[3], p[2], (cx * s, 491 * s)], fill=(236, 172, 40))
    return big

def build(src, i):
    f = os.path.join(src, f'c_{i}.png'); pic = art(f if os.path.exists(f) else os.path.join(src, i + '.webp')); w = min(pic.size); pic = pic.crop(((pic.width - w) // 2, (pic.height - w) // 2, (pic.width + w) // 2, (pic.height + w) // 2))
    big = fade(pic.resize((512 * K, 512 * K), Image.LANCZOS), .9, .965)
    card = plate(big, names[i]).resize((512, 512), Image.LANCZOS); card.putalpha(corner(512, 41))
    li = fade(pic.resize((768, 768), Image.LANCZOS), .92, .985).resize((192, 192), Image.LANCZOS); li.putalpha(corner(192, 20))
    out = os.path.join(ROOT, 'public/assets/codex'); a, b = f'{out}/card/boss-{i}.webp', f'{out}/list/boss-{i}.webp'
    for im, f, top in ((card, a, 49000), (li, b, 19500)):   # 시험(codexCards.test.js)의 무게 한도: 큰 카드 50KB, 목록 20KB
        for q in range(88, 50, -3):
            im.save(f, quality=q, method=6)
            if os.path.getsize(f) <= top: break
        print(i, names[i], im.width, 'q', q, os.path.getsize(f) // 1000, 'KB')

if __name__ == '__main__':
    src = sys.argv[1]; ids = sys.argv[2:] or [f[2:-4] if f.endswith('.png') else f[:-5] for f in sorted(os.listdir(src)) if (f.startswith('c_') and f.endswith('.png')) or f.endswith('.webp')]
    for i in ids: build(src, i)
