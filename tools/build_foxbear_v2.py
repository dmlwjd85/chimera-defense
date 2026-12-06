#!/usr/bin/env python3
"""새 구미호(네 발 흰 여우·아홉 꼬리)·새 웅녀(네 발 갈색 곰) 동작 시트 — 2026-12-06. 산군(tools/build_sangun_v2.py)과 같은 방법.
- 대기 기본 = 제미나이 도트 원본(구미호는 빈 자리에 불꽃 꼬리 2개를 직접 찍어 9개로 센 base_9tails.png, 웅녀는 spirit-bear.png)
- 숨쉬기 = 한 장을 통째로 1px 늘임, 깜빡임 = 눈 자리에만 직접 찍음
- 걷기·공격·필살기 = PixelLab animate-with-text-v3(원본을 첫 장으로), 원본 16색·바깥선 #291a1f·떨어진 점 지움·발밑선 맞춤
- 맞는 장·시간은 예전 데이터(art-src/backup/<종>_anthro_20261206/data_dotm/)와 같게
결과: public/assets/dotm/<종>_v2.png, public/data/dotm/<종>.dot.json, 정지 도트 public/assets/dot/<종>.png
예전 사람 모양 그림·데이터: art-src/backup/fox_spirit_anthro_20261206/, bear_spirit_anthro_20261206/"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GD = os.path.join(ROOT, 'art-src', 'gemini_dot'); MO = os.path.join(GD, 'foxbear_motion'); PUB = os.path.join(ROOT, 'public')
N, FOOT = 176, 158
OUT = np.array([0x29, 0x1a, 0x1f]); N4 = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], bool)
O = (0x29, 0x1a, 0x1f, 255)

def load_base(p):
    r = np.zeros((N, N, 4), np.uint8); r[:160, :160] = np.asarray(Image.open(p).convert('RGBA')); r[r[..., 3] == 0] = 0; return r

def offset(base, canvas, padx):
    bb = Image.fromarray(base[:160, :160]).getbbox(); w, h = bb[2] - bb[0], bb[3] - bb[1]
    ox = (canvas - w) // 2 if padx is None else padx; return bb[0] - ox, bb[1] - (canvas - h - 6)

def clean(path, pal, off, W):
    a = np.asarray(Image.open(path).convert('RGBA')).astype(int); al = a[..., 3] > 127
    lab, n = ndimage.label(al, structure=np.ones((3, 3)))
    if n > 1:
        sz = ndimage.sum(al, lab, range(1, n + 1)); al = np.isin(lab, [i + 1 for i, v in enumerate(sz) if v >= 0.04 * sz.max()])
    q = pal[((a[..., :3][:, :, None, :] - pal[None, None]) ** 2).sum(-1).argmin(-1)]
    q[al & ~ndimage.binary_erosion(al, N4, border_value=0)] = OUT
    o = np.zeros(a.shape[:2] + (4,), np.uint8); o[..., :3] = q * al[..., None]; o[..., 3] = al * 255
    c = np.zeros((N, W, 4), np.uint8); dx, dy = off; h, w = o.shape[:2]
    y0, x0, y1, x1 = max(0, dy), max(0, dx), min(N, dy + h), min(W, dx + w)
    c[y0:y1, x0:x1] = o[y0 - dy:y1 - dy, x0 - dx:x1 - dx]
    fy = np.where(c[..., 3].any(1))[0].max(); return np.roll(c, FOOT - fy, axis=0)

def breathe(a, split):
    b = np.zeros_like(a); b[split:] = a[split:]; b[:split - 1] = a[1:split]; b[split - 1] = a[split - 1]; return b

def outline_fix(a):
    al = a[..., 3] > 0; e = al & ~ndimage.binary_erosion(al, N4, border_value=0); a[e] = O; return a

def eye_patch(fr, base, box, near):
    """감긴 눈 고침: 기준 장의 머리 둘레(near)와 가장 잘 맞는 자리를 찾아 그 자리에 기준 눈(box)을 옮겨 찍음."""
    x0, y0, x1, y1 = near; ref = base[y0:y1, x0:x1].astype(int); best = (1e9, 0, 0)
    for dy in range(-4, 5):
        for dx in range(-4, 5):
            win = fr[y0 + dy:y1 + dy, x0 + dx:x1 + dx].astype(int)
            d = (np.abs(win - ref).sum(-1) > 30).mean()
            if d < best[0]: best = (d, dx, dy)
    _, dx, dy = best; bx0, by0, bx1, by1 = box
    fr = fr.copy(); fr[by0 + dy:by1 + dy, bx0 + dx:bx1 + dx] = base[by0:by1, bx0:bx1]; return fr, (dx, dy, round(best[0], 3))

def fox_blink(a, kind):
    a = a.copy(); F = (0xfb, 0xf2, 0xe8, 255)
    if kind == 'half':
        for x in range(110, 118): a[92, x] = F; a[93, x] = O
    else:
        for y in (92, 93, 94, 95):
            for x in range(110, 119): a[y, x] = F
        a[93, 110] = O; a[93, 118] = O
        for x in range(111, 118): a[94, x] = O
    return a

def bear_blink(a, kind):
    a = a.copy(); F = (0x5b, 0x33, 0x30, 255)
    if kind == 'half':
        for x in range(109, 116): a[83, x] = F; a[84, x] = F; a[85, x] = O
    else:
        for y in range(83, 89):
            for x in range(109, 116): a[y, x] = F
        a[85, 109] = O; a[85, 115] = O
        for x in range(110, 115): a[86, x] = O
    return a

SPEC = {
 'fox_spirit': dict(p='fox', base=os.path.join(MO, 'fox', 'base_9tails.png'), splits=(112, 128), blink=fox_blink,
     walk=('fox_walk_3101', range(8)), atk='fox_atk_3111', ult='fox_ult_3121'),
 'bear_spirit': dict(p='bear', base=os.path.join(GD, 'spirit-bear.png'), splits=(108, 126), blink=bear_blink,
     walk=('bear_walk_3201', range(8)), atk='bear_atk_3211', ult='bear_ult_3221'),
}
OLD = lambda sp: json.load(open(os.path.join(ROOT, 'art-src', 'backup', f'{sp}_anthro_20261206', 'data_dotm', f'{sp}.dot.json')))['sets']['myth']

def build(sp):
    s = SPEC[sp]; p = s['p']; base = load_base(s['base'])
    pal = np.array(sorted({tuple(q[:3]) for q in base.reshape(-1, 4) if q[3] > 0}))
    d = os.path.join(MO, p); log = {}
    def pl(job, i, canvas, padx, W):
        return clean(os.path.join(d, job, f'f{i:02d}.png'), pal, offset(base, canvas, padx), W)
    F = {}
    F['idle_00'] = base; F['idle_01'] = breathe(base, s['splits'][0]); F['idle_02'] = breathe(base, s['splits'][1])
    F['blink_00'] = s['blink'](base, 'half'); F['blink_01'] = s['blink'](base, 'closed')
    wj, wr = s['walk']
    for i in wr: F[f'walk_{i:02d}'] = pl(wj, i, 128, None, N)
    for i in range(8): F[f'a_{i:02d}'] = pl(s['atk'], i, 160, 14, 240)
    for i in range(8): F[f'u_{i:02d}'] = pl(s['ult'], i, 160, 14, 240)
    if p == 'bear':
        for k in ('walk_01', 'walk_06'):   # PixelLab이 걷다가 눈을 감음 → 기준 눈을 옮겨 찍음
            F[k], log[k + '_eye'] = eye_patch(F[k], base, (108, 82, 117, 89), (96, 64, 132, 100))
        f = F['walk_03']; f[:60] = 0; F['walk_03'] = f   # 머리 위로 떨어져 붙은 반짝이 점
    else:
        f = F['a_05'].copy(); red = np.all(f[..., :3] == (0xd3, 0x3b, 0x45), -1); red[:, :134] = False; red[:128] = False; red[143:] = False
        f[red] = (0xfb, 0xf2, 0xe8, 255); log['a_05_redpaw'] = int(red.sum()); F['a_05'] = outline_fix(f)
    # 시트에 들어갈 장(이름 = <종 머리>_myth_<동작>_<번호>)
    P = f'{p}_myth'
    names = {}
    def use(kind, keys):
        out = []
        for k, key in enumerate(dict.fromkeys(keys)): pass
        for key in keys:
            n = f'{P}_{kind}_{key}'; names[n] = F[key]; out.append(n)
        return out
    idle_n = {k: f'{P}_{k}' for k in ('idle_00', 'idle_01', 'idle_02', 'blink_00', 'blink_01')}
    for k, n in idle_n.items(): names[n] = F[k]
    walk = []
    for i in wr: n = f'{P}_walk_{i:02d}'; names[n] = F[f'walk_{i:02d}']; walk.append(n)
    A = lambda ks: [f'{P}_atk_{k}' for k in ks]; U = lambda ks: [f'{P}_ult_{k}' for k in ks]
    for i in range(8): names[f'{P}_atk_{i:02d}'] = F[f'a_{i:02d}']
    for i in range(8): names[f'{P}_ult_{i:02d}'] = F[f'u_{i:02d}']
    old = OLD(sp)
    def mv(key, frames):
        o = old[key]; r = {'frames': frames, 'durs': list(o['durs'])}
        for k in ('hold', 'events'):
            if k in o: r[k] = o[k]
        assert len(frames) == len(o['durs']), (key, len(frames)); return r
    if p == 'fox':
        atk = A(['02', '03', '04', '05', '06', '07', '00', '00'])            # 맞는 장 2번(앞발 뻗음)
        sets = {'attack': mv('attack', atk), 'attack2': mv('attack2', atk),
                'skill': mv('skill', A(['01', '02', '03', '04', '05', '06', '07', '00'])),   # 3번
                # 필살기: 꼬리를 펼친 1·2번 장(녹은 3~6번 장은 안 씀)으로 기 모으기 → 공격 장, 맞는 장 11번
                'ult': mv('ult', U(['00', '01', '01', '02', '02', '02', '01', '02', '02']) + A(['02', '03', '04', '05', '06', '07', '00']))}
    else:
        sets = {'attack': mv('attack', A(['01', '02', '03', '04', '05', '06', '07', '00'])),   # 맞는 장 5번(앞발 가장 멀리)
                'attack2': mv('attack2', A(['02', '04', '05', '06', '07', '07', '00', '00'])),  # 3번
                'skill': mv('skill', U(['01', '03', '05', '06', '07', '08', '00', '00'])),    # 3번 = 두 앞발로 내리찍음
                'ult': mv('ult', U(['00', '01', '02', '03', '03', '04', '04', '03', '04', '05', '06', '07', '08', '00', '00', '00']))}  # 10번
        names[f'{P}_ult_08'] = clean(os.path.join(d, s['ult'], 'f08.png'), pal, offset(base, 160, 14), 240)
    used_names = set(idle_n.values()) | set(walk) | {n for v in sets.values() for n in v['frames']}
    frames = [(n, names[n]) for n in names if n in used_names]
    AX = 80; cut = []
    for n, a in frames:
        im = Image.fromarray(a); bb = im.getbbox(); cut.append((n, im.crop(bb), bb[0] - AX, bb[1] - (FOOT + 1)))
    order = sorted(range(len(cut)), key=lambda k: -cut[k][1].height)
    SW = 1024; x = y = rowh = 0; pos = {}
    for k in order:
        w, h = cut[k][1].size
        if x + w + 1 > SW: x = 0; y += rowh + 1; rowh = 0
        pos[k] = (x, y); x += w + 1; rowh = max(rowh, h)
    S = Image.new('RGBA', (SW, y + rowh), (0, 0, 0, 0)); rects = {}
    for k, (n, im, lx, ty) in enumerate(cut): S.alpha_composite(im, pos[k]); rects[n] = [*pos[k], im.width, im.height, lx, ty]
    L = max(-r[4] for r in rects.values()); R = max(r[2] + r[4] for r in rects.values())
    T = max(-r[5] for r in rects.values()); B = max(0, max(r[3] + r[5] for r in rects.values()))
    W, H, foot = L + R, T + B + 1, T - 1
    top = min(foot + 1 + r[5] for n, r in rects.items() if '_idle_' in n)
    S.save(os.path.join(PUB, 'assets', 'dotm', f'{sp}_v2.png'), optimize=True)
    used = sorted({'#%02x%02x%02x' % q[:3] for q in S.get_flattened_data() if q[3]})
    br = [idle_n['idle_00'], idle_n['idle_01'], idle_n['idle_02'], idle_n['idle_01']]
    sets['idle'] = {'frames': br * 3 + [idle_n['idle_00'], idle_n['blink_00'], idle_n['blink_01'], idle_n['blink_00']],
                    'durs': [0.32, 0.24, 0.36, 0.24] * 3 + [0.30, 0.05, 0.09, 0.05], 'loop': True}
    sets['move'] = {'frames': walk, 'durs': [0.085] * len(walk), 'loop': True}
    name = {'fox': '구미호(네 발 흰 여우·불꽃 끝 아홉 꼬리)', 'bear': '웅녀(네 발 갈색 곰·금 잎 관·옥구슬)'}[p]
    out = {
        'note': f'새 {name} 동작 도트 v2(2026-12-06). 대기·숨쉬기·깜빡임 = 제미나이 도트 원본, 걷기·공격·기술·필살기 = PixelLab(원본을 첫 장으로). 맞기·쓰러짐 등은 그리지 않아 코드 대체 동작(이 새 그림으로 움찔·가라앉기). 만든 도구 tools/build_foxbear_v2.py. 예전 사람 모양: art-src/backup/{sp}_anthro_20261206/',
        'species': sp, 'sheet': f'dot-m-{sp}_v2', 'file': f'assets/dotm/{sp}_v2.png',
        'frameW': W, 'frameH': H, 'foot': foot, 'cols': 1, 'anchorX': L, 'palette': used, 'rects': rects,
        'frames': [n for n, _ in frames], 'standing': [n for n in idle_n.values()],
        'attacks': ['attack', 'attack2'], 'sets': {'myth': {'top': max(0, top), **sets}},
        'stages': {'spirit': {'set': 'myth', 'scale': 0.5}},
    }
    json.dump(out, open(os.path.join(PUB, 'data', 'dotm', f'{sp}.dot.json'), 'w'), ensure_ascii=False, indent=1)
    fd = os.path.join(MO, p, 'frames'); os.makedirs(fd, exist_ok=True)
    for f in os.listdir(fd): os.remove(os.path.join(fd, f))
    for n, a in frames: Image.fromarray(a).save(os.path.join(fd, n + '.png'))
    static(sp, F['idle_00'])
    print(sp, 'sheet', S.size, 'box', (W, H), 'foot', foot, 'anchorX', L, 'colors', len(used), 'frames', len(frames), log)

def static(sp, a):
    """덱·지도용 정지 도트: 예전 칸 높이·발밑 줄 그대로, 너비만 새 그림에 맞춤(기준점 = 가운데)."""
    p = os.path.join(PUB, 'data', 'dot', f'{sp}.dot.json'); d = json.load(open(os.path.join(ROOT, 'art-src', 'backup', f'{sp}_anthro_20261206', 'data_dot', f'{sp}.dot.json')))
    FH, FT = d['frameH'], d['foot']
    ys, xs = np.where(a[..., 3] > 0); x0, x1, y1 = xs.min(), xs.max(), ys.max()
    FW = max(d['frameW'], x1 - x0 + 1 + 2); pad = (FW - (x1 - x0 + 1)) // 2
    cell = np.zeros((FH, FW, 4), np.uint8); top = y1 - FT
    src = a[max(0, top):y1 + 1, x0:x1 + 1]; cell[FT + 1 - src.shape[0]:FT + 1, pad:pad + src.shape[1]] = src
    Image.fromarray(cell).save(os.path.join(PUB, 'assets', 'dot', f'{sp}.png'), optimize=True)
    d['frameW'] = int(FW); d['anchorX'] = int(FW // 2)
    d['note'] = f'{sp.split("_")[0]} 신화급 도트(2026-12-06 새 네 발 모습, 새 동작 시트의 대기 장). 칸 높이·발밑 줄은 예전 그대로, 너비만 새 그림에 맞춤(예전 칸 너비는 backup 참고). 만든 도구 tools/build_foxbear_v2.py, 예전 그림 art-src/backup/{sp}_anthro_20261206/'
    d['palette'] = sorted({'#%02x%02x%02x' % tuple(q[:3]) for q in cell.reshape(-1, 4) if q[3]})
    d['sets']['myth']['top'] = int(np.where(cell[..., 3].any(1))[0].min())
    json.dump(d, open(p, 'w'), ensure_ascii=False, indent=1)
    print(' static', sp, 'cell', (FW, FH), 'foot', FT, 'anchorX', FW // 2, 'top', d['sets']['myth']['top'])

for sp in (sys.argv[1:] or SPEC): build(sp)
