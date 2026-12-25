#!/usr/bin/env python3
"""성장 단계 표시 크기 전후 비교 시안. 살아 있는 도트 대기 장을 실제 화면 배율로 세운다."""
import base64, json, math, struct
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT = Path('/opt/cursor/artifacts')
OUT.mkdir(parents=True, exist_ok=True)
FONT = '/usr/share/fonts/truetype/wqy/wqy-microhei.ttc'
UNIT = 0.374

OLD = {
    'adult': {'bison': 113, 'bear': 110, 'tiger': 104, 'wolf': 94, 'bighorn': 92, 'dog': 86, 'fox': 83, 'snake': 80, 'monkey': 81, 'eagle': 81, 'rabbit': 67, 'rooster': 65, 'frog': 63, 'crow': 59, 'ant': 54, 'grasshopper': 54},
    'stage': {'young': 0.62, 'teen': 0.8, 'adult': 1},
    'min': 40, 'spirit': 140, 'chimera': 115, 'mythH': None, 'slime': 65,
}
NEW = json.loads((ROOT / 'public/data/config.json').read_text())['gauntlet']['bodySize']


def load(name):
    return json.loads((ROOT / f'public/data/alive/{name}.json').read_text())


def still(o):
    W, H = o['w'], o['h']
    at = base64.b64decode(o['atlas'])
    v = memoryview(base64.b64decode(o['vert'])).cast('h')
    ix = memoryview(base64.b64decode(o['idx'])).cast('H')
    buf = [[255] * W for _ in range(H)]
    for s, n in o['rng']:
        for i in range(s, s + n, 6):
            p, q = ix[i] * 8, ix[i + 3] * 8
            x0, y0, tx0, ty0 = v[p], v[p + 1], v[p + 2], v[p + 3]
            x1, y1 = v[q], v[q + 1]
            for y, ty in zip(range(y0, y1), range(ty0, ty0 + (y1 - y0))):
                for x, tx in zip(range(x0, x1), range(tx0, tx0 + (x1 - x0))):
                    if 0 <= x < W and 0 <= y < H and 0 <= ty < o['ah'] and 0 <= tx < o['aw']:
                        k = at[ty * o['aw'] + tx]
                        if k != 255:
                            buf[y][x] = k
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    px = im.load()
    pal = o['pal']
    for y in range(H):
        for x in range(W):
            k = buf[y][x]
            if k == 255:
                continue
            c = pal[k]
            px[x, y] = (c[0], c[1], c[2], 255)
    # crop to opaque
    bbox = im.getbbox()
    return im.crop(bbox) if bbox else im, o['foot']


def idle_metrics(o):
    raw = base64.b64decode(o['rect'])
    pad = o.get('pad', 4)
    rects = []
    for k in range(o['nf']):
        x, y, w, h = struct.unpack_from('<hhhh', raw, k * 8)
        rects.append((w - 2 * pad, h - 2 * pad))
    idle = o['clips']['idle']
    frames = list(range(idle['f'] + 1, idle['f'] + idle['n']))
    mid = lambda arr: sorted(arr)[len(arr) // 2]
    area = mid([math.sqrt(max(1, rects[i][0]) * max(1, rects[i][1])) for i in frames])
    height = mid([max(1, rects[i][1]) for i in frames])
    width = mid([max(1, rects[i][0]) for i in frames])
    return area, height, width


def screen(native, stage_scale=0.25):
    return native * 2 * (UNIT / 0.22) * stage_scale


def clamp(n, a, b):
    return max(a, min(b, n))


def old_fit(kind, species, stage, file):
    o = load(file)
    area, height, width = idle_metrics(o)
    a = screen(area)
    if kind == 'chimera':
        return 1.0  # 살아 있는 도트는 chimera 칸이 없어 예전 sizeFix가 건너뜀
    if stage == 'spirit':
        tgt = OLD['spirit']
    else:
        tgt = max(OLD['min'], OLD['adult'][species] * OLD['stage'][stage])
    return clamp(tgt / a, 0.3, 1.8) if a else 1


def new_fit(kind, species, stage, file):
    o = load(file)
    area, height, width = idle_metrics(o)
    a, h = screen(area), screen(height)
    B = NEW
    if kind == 'chimera' or stage == 'spirit':
        class_area = B['chimera'] if kind == 'chimera' else B['spirit']
        class_h = B['mythH']
        area_fit = clamp(class_area / a, 0.22, 1.8)
        height_fit = clamp(class_h / h, 0.22, 1.8)
        fit = 0.38 * area_fit + 0.62 * height_fit
        hh = h * fit
        if hh < class_h * 0.92:
            fit *= (class_h * 0.92) / hh
        if hh > class_h * 1.08:
            fit *= (class_h * 1.08) / hh
        return clamp(fit, 0.22, 1.8)
    adult = B['adult'][species]
    mul = B['stage'][stage]
    tgt = max(B['min'], adult * mul)
    area_fit = clamp(tgt / a, 0.22, 1.8)
    if mul >= 1:
        return area_fit
    ad = load(species)
    aa, ah, _ = idle_metrics(ad)
    adult_h = screen(ah) * clamp(adult / screen(aa), 0.22, 1.8)
    height_fit = clamp(adult_h * mul / h, 0.22, 1.8)
    fit = 0.42 * area_fit + 0.58 * height_fit
    hh = h * fit
    want = adult_h * mul
    if hh < want * 0.92:
        fit *= (want * 0.92) / hh
    if hh > want * 1.08:
        fit *= (want * 1.08) / hh
    return clamp(fit, 0.22, 1.8)


def scaled(file, fit):
    im, foot = still(load(file))
    # 화면 키 = 잘린 그림 키 * 도트px * 단계배율 * 보정
    k = 2 * (UNIT / 0.22) * 0.25 * fit
    w, h = max(1, round(im.width * k)), max(1, round(im.height * k))
    return im.resize((w, h), Image.NEAREST), h


def paste_row(canvas, items, y_feet, title, font, small):
    draw = ImageDraw.Draw(canvas)
    draw.text((36, y_feet - 168), title, fill=(255, 244, 214), font=font)
    n = len(items)
    span = 1180
    x0 = 70
    gap = span / n
    for i, (label, file, fit) in enumerate(items):
        spr, h = scaled(file, fit)
        x = int(x0 + gap * i + gap / 2)
        canvas.alpha_composite(spr, (x - spr.width // 2, y_feet - spr.height))
        # 발밑 원
        rw = max(18, int(28 * h / 96))
        draw.ellipse((x - rw, y_feet + 4, x + rw, y_feet + 14), outline=(255, 216, 77), width=2)
        draw.rectangle((x - 28, y_feet + 18, x + 28, y_feet + 24), fill=(20, 24, 32))
        draw.rectangle((x - 28, y_feet + 18, x + 10, y_feet + 24), fill=(80, 200, 120))
        tw = draw.textlength(label, font=small)
        draw.text((x - tw / 2, y_feet + 28), label, fill=(255, 255, 255), font=small)
        hw = draw.textlength(f'{h}px', font=small)
        draw.text((x - hw / 2, y_feet + 46), f'{h}px', fill=(255, 220, 140), font=small)


def main():
    bg = Image.open(ROOT / 'public/assets/bg/bg-garden.png').convert('RGBA').resize((1280, 720), Image.NEAREST)
    canvas = Image.new('RGBA', (1280, 980), (18, 22, 28, 255))
    canvas.paste(bg.resize((1280, 420), Image.NEAREST), (0, 70))
    canvas.paste(bg.resize((1280, 420), Image.NEAREST), (0, 530))
    font = ImageFont.truetype(FONT, 26)
    small = ImageFont.truetype(FONT, 16)
    title = ImageFont.truetype(FONT, 30)
    draw = ImageDraw.Draw(canvas)
    draw.rectangle((0, 0, 1280, 64), fill=(12, 16, 22, 230))
    draw.text((28, 16), '성장 단계 크기 비교  ·  어린 < 성장기 < 성체 < 영물 = 키메라', fill=(255, 236, 170), font=title)

    lineup = [
        ('어린 호랑이', 'tiger_baby', 'base', 'tiger', 'young'),
        ('성장기 호랑이', 'tiger_teen', 'base', 'tiger', 'teen'),
        ('성체 호랑이', 'tiger', 'base', 'tiger', 'adult'),
        ('영물 산군', 'tiger_spirit', 'base', 'tiger', 'spirit'),
        ('키메라 호가호위', 'auto_fox_tiger', 'chimera', 'auto_fox_tiger', 'adult'),
    ]
    before = [(lab, f, old_fit(k, sp, st, f)) for lab, f, k, sp, st in lineup]
    after = [(lab, f, new_fit(k, sp, st, f)) for lab, f, k, sp, st in lineup]
    paste_row(canvas, before, 430, '변경 전', font, small)
    paste_row(canvas, after, 890, '변경 후', font, small)

    path = OUT / '성장단계_크기_전후.png'
    canvas.convert('RGB').save(path, 'PNG')
    qa = ROOT / 'qa' / '성장단계_크기_전후.png'
    canvas.convert('RGB').save(qa, 'PNG')
    print(path)
    for lab, f, fit in before:
        print('before', lab, f, round(fit, 3), scaled(f, fit)[1])
    for lab, f, fit in after:
        print('after', lab, f, round(fit, 3), scaled(f, fit)[1])

    # 작은 종·다른 키메라 체급 확인
    extra = Image.new('RGBA', (1280, 720), (18, 22, 28, 255))
    extra.paste(bg.resize((1280, 520), Image.NEAREST), (0, 80))
    d2 = ImageDraw.Draw(extra)
    d2.rectangle((0, 0, 1280, 64), fill=(12, 16, 22, 230))
    d2.text((28, 16), '변경 후  ·  작은 종과 키메라 체급', fill=(255, 236, 170), font=title)
    extra_items = [
        ('어린 개미', 'ant_baby', new_fit('base', 'ant', 'young', 'ant_baby')),
        ('성장기 개미', 'ant_teen', new_fit('base', 'ant', 'teen', 'ant_teen')),
        ('성체 개미', 'ant', new_fit('base', 'ant', 'adult', 'ant')),
        ('영물 개미', 'ant_spirit', new_fit('base', 'ant', 'spirit', 'ant_spirit')),
        ('키메라 잭칼로프', 'jackalope', new_fit('chimera', 'jackalope', 'adult', 'jackalope')),
        ('키메라 호가호위', 'auto_fox_tiger', new_fit('chimera', 'auto_fox_tiger', 'adult', 'auto_fox_tiger')),
    ]
    paste_row(extra, extra_items, 560, '변경 후 줄', font, small)
    extra_path = OUT / '성장단계_크기_작은종_키메라.png'
    extra.convert('RGB').save(extra_path, 'PNG')
    extra.convert('RGB').save(ROOT / 'qa' / '성장단계_크기_작은종_키메라.png', 'PNG')
    print(extra_path)


if __name__ == '__main__':
    main()
