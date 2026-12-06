#!/usr/bin/env python3
"""새 영물(네 발 도안) 동작 시트·정지 도트 만들기 — 2026-12-06. 산군(tools/build_sangun_v2.py) 방식을 영물마다 쓰게 일반화.
- 대기 기본 = art-src/gemini_dot/spirit-<종>.png (제미나이 도트 원본 그대로, 160칸·16색)
- 숨쉬기 = 그 한 장을 통째로 1px 늘임(위쪽 몸만 1px 올림). 다른 그림을 잘라 붙이지 않음(동작 규칙)
- 깜빡임 = 눈 자리에만 감은 눈을 직접 찍음(EYE 표). 다른 픽셀은 원본과 같음
- 걷기·공격·기술 = PixelLab animate-with-text-v3(원본을 첫 장으로, 160칸) → 원본 16색·바깥선 #291a1f·떨어진 점 지움
  · 걷기는 가장 낮은 발을 발밑선에, 공격·기술은 첫 장과 같은 만큼만 옮겨 뛰어오름을 살림
- 맞기·쓰러짐 = 아직 그리지 않아 코드 대체 동작(움찔·가라앉기)
쓰기: python3 tools/build_spirit_v2.py fox
결과: public/assets/dotm/<종>_spirit_v2.png + public/data/dotm/<종>_spirit.dot.json, 정지 public/assets/dot/<종>_spirit.png + data/dot/<종>_spirit.dot.json
예전(의인화) 파일은 art-src/backup/<종>_spirit_anthro_20261206/ 에 둠."""
import json, os, sys, shutil
import numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'art-src', 'gemini_dot')
PUB = os.path.join(ROOT, 'public')
N4 = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], bool)
OUTC = np.array([0x29, 0x1a, 0x1f])

# 종마다: 눈 자리(x0,x1,y0,y1 원본 160칸), 숨쉬기 경계 줄 둘, PixelLab 폴더(art-src/gemini_dot/<dir>/), 쓰는 장, 때리는 장
SPEC = {
 'fox': {'dir': 'gumiho_motion', 'name': '구미호',
         'eye': (110, 120, 92, 96), 'eyeMode': 'keep', 'breathe': (104, 122),
         'idle': ('pixellab_idle_s4302', [0, 1, 2, 3, 4, 5, 6, 7]),   # 2026-12-06 "숨쉬기 너무 끊겨 보여" → 1px 늘이기 대신 PixelLab 숨쉬기(꼬리 살랑)
         'walk': ('pixellab_walk_s1', [0, 1, 2, 3, 4, 5, 6, 7]),
         'attack': ('pixellab_attack_s1', [0, 1, 2, 3, 4, 5, 6, 7]),
         'skill': ('pixellab_skill_s1', [0, 1, 2, 3, 4, 5, 6, 7])},
}
# 2026-12-06 나머지 13종: tools/pixellab/run_spirit_v2.py 결과(art-src/gemini_dot/spirit_motion/<종>/<동작>_s5101). 눈 상자는 원본 160칸 좌표(없으면 깜빡임 없음)
NAMES = {'ant': '개미 장군', 'bear': '웅녀', 'bighorn': '큰뿔양 영물', 'bison': '들소 영물', 'crow': '삼족오', 'dog': '케르베로스', 'eagle': '독수리 영물',
         'frog': '두꺼비 왕', 'grasshopper': '베짱이 영물', 'monkey': '손오공', 'rabbit': '옥토끼', 'rooster': '금계', 'wolf': '늑대 영물'}
EYES = {'ant': (70, 76, 79, 84), 'bear': (110, 115, 83, 87), 'bighorn': (100, 107, 84, 88), 'bison': (116, 124, 99, 105), 'crow': (96, 104, 92, 99),
        'dog': None, 'eagle': (100, 107, 88, 94), 'frog': (89, 100, 84, 95), 'grasshopper': (104, 114, 86, 98), 'monkey': ((78, 84, 84, 88), (90, 96, 84, 88)),
        'rabbit': (82, 89, 89, 95), 'rooster': (102, 107, 82, 87), 'wolf': (114, 120, 84, 89)}
ALL8 = [0, 1, 2, 3, 4, 5, 6, 7]
for _sp, _n in NAMES.items():
    SPEC[_sp] = {'dir': f'spirit_motion/{_sp}', 'name': _n, 'eye': EYES[_sp], 'breathe': (100, 120), **({'eyeFur': (93, 91)} if _sp == 'monkey' else {}),
                 **{k: (f'{k}_s5101', ALL8) for k in ('idle', 'walk', 'attack', 'skill')}}
import json as _j, os as _o
_pk = _o.path.join(_o.path.dirname(_o.path.abspath(__file__)), '..', 'art-src', 'gemini_dot', 'spirit_motion', 'picks.json')
if _o.path.exists(_pk):   # 검수 뒤 고른 씨앗·장(종 → 동작 → [폴더, 장 목록])
    for _sp, _m in _j.load(open(_pk)).items():
        for _k, _v in _m.items(): SPEC[_sp][_k] = tuple(_v)

def load(p):
    a = np.zeros((176, 176, 4), np.uint8); im = np.asarray(Image.open(p).convert('RGBA')); a[:im.shape[0], :im.shape[1]] = im; a[a[..., 3] == 0] = 0; return a

def breathe(a, split):
    b = np.zeros_like(a); b[split:] = a[split:]; b[:split - 1] = a[1:split]; b[split - 1] = a[split - 1]; return b

def blink(a, eye, kind, pal):
    """눈 자리: 어두운 눈동자·흰자 칸을 둘레 털색으로 덮고, 감은 눈은 가운데 아래 줄에 바깥선 한 줄."""
    x0, x1, y0, y1 = eye; a = a.copy()
    box = a[y0:y1 + 1, x0:x1 + 1]
    lum = box[..., :3].astype(int).sum(-1)
    # 털색 = 눈 둘레(위아래 6줄)에서 가장 흔한 밝은 색(무늬·눈썹 색을 피함)
    from collections import Counter
    near = a[max(0, y0 - 6):y1 + 7, max(0, x0 - 4):x1 + 5].reshape(-1, 4)
    cnt = Counter(tuple(q) for q in near if q[3] and int(q[0]) + int(q[1]) + int(q[2]) > 500)
    fur = np.array(cnt.most_common(1)[0][0], np.uint8) if cnt else a[y1 + 2, (x0 + x1) // 2].copy()
    rows = range(y0, y1 + 1) if kind == 'closed' else range(y0, (y0 + y1) // 2 + 1)
    for y in rows:
        for x in range(x0, x1 + 1):
            r_, g_ = int(a[y, x, 0]), int(a[y, x, 1])
            if a[y, x, 3] and lum[y - y0, x - x0] < 520 and not (r_ > 170 and g_ < 90): a[y, x] = fur   # 붉은 무늬는 남김
    ly = (y0 + y1 + 1) // 2 + (1 if kind == 'closed' else 0)
    for x in range(x0 + 1, x1):
        if a[ly, x, 3]: a[ly, x, :3] = OUTC; a[ly, x, 3] = 255
    return a

def blink_fill(a, eye, kind, furxy=None):
    """눈 자리 상자를 둘레(한 칸 바깥 테)에서 가장 흔한 색(바깥선 제외)으로 덮고, 감은 눈은 아래쪽에 바깥선 한 줄. 어두운 털에도 맞음."""
    from collections import Counter
    x0, x1, y0, y1 = eye; a = a.copy()
    ring = [tuple(a[y, x]) for y in range(y0 - 2, y1 + 3) for x in range(x0 - 2, x1 + 3)
            if (y < y0 or y > y1 or x < x0 or x > x1) and a[y, x, 3] and tuple(a[y, x, :3]) != tuple(OUTC)]
    fur = np.array(Counter(ring).most_common(1)[0][0], np.uint8) if furxy is None else a[furxy[1], furxy[0]].copy()
    ys = range(y0, y1 + 1) if kind == 'closed' else range(y0, y0 + (y1 - y0 + 1) // 2)
    for y in ys:
        for x in range(x0, x1 + 1):
            if a[y, x, 3]: a[y, x] = fur
    ly = y0 + (y1 - y0) * 2 // 3 if kind == 'closed' else y0 + (y1 - y0 + 1) // 2
    for x in range(x0 + 1, x1):
        if a[ly, x, 3]: a[ly, x, :3] = OUTC
    return a

def blinkf(ref, S, kind, pal):
    if S.get('eye') is None: return None
    if S.get('eyeMode') == 'keep': return blink(ref, S['eye'], kind, pal)
    out = ref
    for e in (S['eye'] if isinstance(S['eye'][0], (list, tuple)) else [S['eye']]): out = blink_fill(out, e, kind, S.get('eyeFur'))
    return out

def to_pal(path, pal):
    a = np.asarray(Image.open(path).convert('RGBA')).astype(int)
    al = a[..., 3] > 127
    lab, n = ndimage.label(al, structure=np.ones((3, 3)))
    if n > 1:
        sz = ndimage.sum(al, lab, range(1, n + 1)); al = np.isin(lab, [i + 1 for i, v in enumerate(sz) if v >= 0.04 * sz.max()])
    al &= ndimage.convolve(al.astype(int), np.array([[0, 1, 0], [1, 0, 1], [0, 1, 0]]), mode='constant') > 0   # 위아래옆이 빈 외딴 점 빼기
    q = pal[((a[..., :3][:, :, None, :] - pal[None, None]) ** 2).sum(-1).argmin(-1)]
    q[al & ~ndimage.binary_erosion(al, N4, border_value=0)] = OUTC
    o = np.zeros(a.shape[:2] + (4,), np.uint8); o[..., :3] = q * al[..., None]; o[..., 3] = al * 255
    return o

LM, TM = 48, 72   # 왼쪽·위 여유(뒤로 넘어짐·뛰어오름이 잘리지 않게)
def place(o, dx, dy, W=340, H=176 + 72):
    c = np.zeros((H, W, 4), np.uint8); h, w = o.shape[:2]
    ys, xs = slice(max(0, dy), min(H, dy + h)), slice(max(0, dx), min(W, dx + w))
    c[ys, xs] = o[ys.start - dy:ys.stop - dy, xs.start - dx:xs.stop - dx]; return c

def main(sp):
    S = SPEC[sp]; base = os.path.join(SRC, S['dir'])
    ref = load(os.path.join(SRC, f'spirit-{sp}.png'))
    pal = np.array(sorted({tuple(p[:3]) for p in ref.reshape(-1, 4) if p[3] > 0}))
    FOOT = int(np.where(ref[..., 3].any(1))[0].max())
    # PixelLab 첫 장(first.png) ↔ 원본 위치 차이(모든 장에 같은 만큼)
    SKB = os.path.join(SRC, 'spirit_skel', sp)   # 뼈대 동작(skel:이름) 폴더
    def fdir(folder): return os.path.join(SKB, folder[5:]) if folder.startswith('skel:') else os.path.join(base, folder)
    def offset(folder):
        f = np.asarray(Image.open(os.path.join(SKB, 'first.png') if folder.startswith('skel:') else os.path.join(base, folder, 'first.png')).convert('RGBA'))
        fy, fx = np.where(f[..., 3] > 0); ry, rx = np.where(ref[..., 3] > 0)
        return int(rx.min() - fx.min()), int(ry.max() - fy.max())
    if 'idle' in S:   # PixelLab 숨쉬기(원본이 첫 장) + 원본에서 깜빡임
        frames = [(f'{sp}_myth_blink_00', blinkf(ref, S, 'half', pal)), (f'{sp}_myth_blink_01', blinkf(ref, S, 'closed', pal)), (f'{sp}_myth_base_00', ref)]
        frames = [(n, a) for n, a in frames if a is not None]
    else:
        frames = [(f'{sp}_myth_idle_00', ref), (f'{sp}_myth_idle_01', breathe(ref, S['breathe'][0])), (f'{sp}_myth_idle_02', breathe(ref, S['breathe'][1])),
                  (f'{sp}_myth_blink_00', blink(ref, S['eye'], 'half', pal)), (f'{sp}_myth_blink_01', blink(ref, S['eye'], 'closed', pal))]
    frames = [(n, place(a[:176, :176], LM, TM)) for n, a in frames]
    groups = {}
    for kind in ('idle', 'walk', 'attack', 'skill', 'hit', 'fall', 'block', 'victory'):
        if kind not in S: continue
        folder, picks = S[kind][:2]; dx, dy = offset(folder); names = []
        for k, i in enumerate(picks):
            o = to_pal(os.path.join(fdir(folder), f'f{i:02d}.png'), pal)
            c = place(o, dx + LM, dy + TM)
            if kind in ('walk', 'idle', 'hit', 'fall', 'block'):   # 땅에 붙은 동작: 가장 낮은 점을 발밑선에
                fy = np.where(c[..., 3].any(1))[0].max(); c = np.roll(c, FOOT + TM - fy, axis=0)
            else:   # 뛰기·공격: 땅 밑으로 파고들지 않게만
                fy = np.where(c[..., 3].any(1))[0].max()
                if fy > FOOT + TM: c = np.roll(c, FOOT + TM - fy, axis=0)
            n = f'{sp}_myth_{kind}_{k:02d}'; frames.append((n, c)); names.append(n)
        groups[kind] = names
    AX = int((np.where(ref[..., 3].any(0))[0].min() + np.where(ref[..., 3].any(0))[0].max()) / 2) + LM
    cut = []
    for n, a in frames:
        im = Image.fromarray(a); bb = im.getbbox(); cut.append((n, im.crop(bb), bb[0] - AX, bb[1] - (FOOT + TM + 1)))
    order = sorted(range(len(cut)), key=lambda k: -cut[k][1].height)
    SW = 1024; x = y = rowh = 0; pos = {}
    for k in order:
        w, h = cut[k][1].size
        if x + w + 1 > SW: x = 0; y += rowh + 1; rowh = 0
        pos[k] = (x, y); x += w + 1; rowh = max(rowh, h)
    sheet = Image.new('RGBA', (SW, y + rowh), (0, 0, 0, 0)); rects = {}
    for k, (n, im, lx, ty) in enumerate(cut):
        sheet.alpha_composite(im, pos[k]); rects[n] = [*pos[k], im.width, im.height, lx, ty]
    L = max(-r[4] for r in rects.values()); R = max(r[2] + r[4] for r in rects.values())
    T = max(-r[5] for r in rects.values()); B = max(0, max(r[3] + r[5] for r in rects.values()))
    W, H, foot = L + R, T + B + 1, T - 1
    top = min(foot + 1 + r[5] for n, r in rects.items() if '_idle_' in n)
    # 예전(의인화) 파일 백업 한 번
    bk = os.path.join(ROOT, 'art-src', 'backup', f'{sp}_spirit_anthro_20261206');
    if not os.path.exists(bk):
        os.makedirs(bk)
        for p in (f'data/dotm/{sp}_spirit.dot.json', f'data/dot/{sp}_spirit.dot.json', f'assets/dot/{sp}_spirit.png'):
            if os.path.exists(os.path.join(PUB, p)): shutil.copy(os.path.join(PUB, p), os.path.join(bk, p.replace('/', '__')))
    sheet.save(os.path.join(PUB, 'assets', 'dotm', f'{sp}_spirit_v2.png'), optimize=True)
    used = sorted({'#%02x%02x%02x' % p[:3] for p in sheet.get_flattened_data() if p[3]})
    if 'idle' in groups:   # 숨쉬기 8장 두 번(장마다 0.14초 = 한 숨 1.1초) 뒤 원본 장에서 한 번 깜빡임
        I = groups['idle']; b0 = f'{sp}_myth_base_00'
        if S.get('eye') is None: idle = {'frames': I, 'durs': [0.14] * len(I), 'loop': True}
        else: idle = {'frames': I * 2 + [b0, f'{sp}_myth_blink_00', f'{sp}_myth_blink_01', f'{sp}_myth_blink_00'], 'durs': [0.14] * (2 * len(I)) + [0.12, 0.05, 0.09, 0.05], 'loop': True}
    else:
        i0, i1, i2 = (f'{sp}_myth_idle_0{k}' for k in range(3))
        br, bd = [i0, i1, i2, i1], [0.32, 0.24, 0.36, 0.24]
        idle = {'frames': br * 3 + [i0, f'{sp}_myth_blink_00', f'{sp}_myth_blink_01', f'{sp}_myth_blink_00'], 'durs': bd * 3 + [0.30, 0.05, 0.09, 0.05], 'loop': True}
    myth = {'top': max(0, top), 'idle': idle}
    if 'walk' in groups: myth['move'] = {'frames': groups['walk'], 'durs': [0.1] * len(groups['walk']), 'loop': True}
    if 'attack' in groups:
        A = groups['attack']
        # 때리는 장 = 몸이 가장 앞(오른쪽)으로 나간 장
        hitk = max(range(len(A)), key=lambda k: rects[A[k]][0] * 0 + rects[A[k]][2] + rects[A[k]][4])
        if len(S['attack']) > 2: hitk = S['attack'][2]   # picks.json에서 때리는 장을 직접 정한 경우
        durs = [0.06] * len(A); durs[max(0, hitk - 1)] = 0.10; durs[hitk] = 0.07
        t = sum(durs[:hitk]) + 0.01
        myth['attack'] = {'frames': A, 'durs': durs, 'hold': {'frame': hitk, 'sec': 0.09}, 'events': [[round(t, 3), 'hit']]}
        myth['attack2'] = dict(myth['attack'])
    if 'skill' in groups:
        K = groups['skill']; mid = len(K) // 2
        durs = [0.08] * len(K); durs[mid] = 0.22
        myth['skill'] = {'frames': K, 'durs': durs, 'events': [[round(sum(durs[:mid]) + 0.05, 3), 'cast']]}
        myth['ult'] = {'frames': K, 'durs': [d * 1.3 for d in durs], 'events': [[round(sum(durs[:mid]) * 1.3 + 0.05, 3), 'hit']]}
    elif 'attack' in myth: myth['skill'] = {**myth['attack'], 'events': [[myth['attack']['events'][0][0], 'cast']]}
    # 2026-12-06 뼈대 동작(PixelLab animate-with-skeleton): 맞기·넘어짐(→누움→일어남)·쓰러짐(누운 채)·막기·승리(깡충)
    if 'hit' in groups: myth['hit'] = {'frames': groups['hit'], 'durs': [0.06, 0.07, 0.08, 0.09][:len(groups['hit'])] + [0.08] * max(0, len(groups['hit']) - 4)}
    if 'fall' in groups:
        F = groups['fall']; fd = [0.06, 0.07, 0.07, 0.09, 0.07, 0.6, 0.12, 0.12, 0.12][:len(F)]
        myth['fall'] = {'frames': F, 'durs': fd}
        dn = F[:6]; myth['down'] = {'frames': dn, 'durs': [0.06, 0.07, 0.07, 0.09, 0.07, 0.4][:len(dn)], 'stay': True}
    if 'block' in groups: B_ = groups['block']; myth['block'] = {'frames': B_, 'durs': [0.06] * (len(B_) - 1) + [0.36]}
    if 'victory' in groups:
        V = groups['victory']; myth['victory'] = {'frames': V, 'durs': [0.09] * len(V), 'loop': True}
        myth['leap'] = {'frames': V, 'durs': [0.07] * len(V)}
    d = {'note': f"새 {S['name']}(네 발 도안) 동작 도트 v2. 대기·숨쉬기·깜빡임 = 제미나이 도트 원본(art-src/gemini_dot/spirit-{sp}.png)에서, 기술 = PixelLab 글 동작(art-src/gemini_dot/{S['dir']}/), 걷기·공격·맞기·넘어짐·막기·승리 = PixelLab 뼈대 동작(art-src/gemini_dot/spirit_skel/{sp}/, tools/pixellab/skel*.py). 만든 도구 tools/build_spirit_v2.py. 예전 의인화: art-src/backup/{sp}_spirit_anthro_20261206/",
         'species': f'{sp}_spirit', 'sheet': f'dot-m-{sp}_spirit_v2', 'file': f'assets/dotm/{sp}_spirit_v2.png',
         'frameW': W, 'frameH': H, 'foot': foot, 'cols': 1, 'anchorX': L, 'palette': used, 'rects': rects,
         'frames': [n for n, _ in frames], 'standing': [n for n, _ in frames if '_idle_' in n or '_blink_' in n or '_base_' in n],
         'attacks': ['attack', 'attack2'], 'sets': {'myth': myth}, 'stages': {'spirit': {'set': 'myth', 'scale': 0.5}}}
    json.dump(d, open(os.path.join(PUB, 'data', 'dotm', f'{sp}_spirit.dot.json'), 'w'), ensure_ascii=False, indent=1)
    out = os.path.join(base, 'frames'); os.makedirs(out, exist_ok=True)
    for n, a in frames: Image.fromarray(a).save(os.path.join(out, n + '.png'))
    # 정지 도트(덱·지도·도감): 원본 대기 장을 꼭 맞는 칸에, 발밑 = 맨 아래 줄 - 2
    ys, xs = np.where(ref[..., 3] > 0); cell = ref[ys.min() - 1:ys.max() + 3, xs.min():xs.max() + 1]
    Image.fromarray(cell).save(os.path.join(PUB, 'assets', 'dot', f'{sp}_spirit.png'), optimize=True)
    p = os.path.join(PUB, 'data', 'dot', f'{sp}_spirit.dot.json'); s = json.load(open(p))
    s.update({'note': f"{sp} 신화급 도트(2026-12-06 새 {S['name']}: 네 발 도안, 원본 대기 장). 그림 1칸 = 화면 1px. 만든 도구 tools/build_spirit_v2.py",
              'frameW': int(cell.shape[1]), 'frameH': int(cell.shape[0]), 'foot': int(cell.shape[0] - 3), 'anchorX': int(cell.shape[1] // 2),
              'palette': sorted({'#%02x%02x%02x' % tuple(q[:3]) for q in cell.reshape(-1, 4) if q[3]})})
    s['sets']['myth']['top'] = 1
    json.dump(s, open(p, 'w'), ensure_ascii=False, indent=1)
    print(sp, 'sheet', sheet.size, 'box', (W, H), 'foot', foot, 'anchorX', L, 'colors', len(used), 'top', top, 'hit', myth.get('attack', {}).get('hold'), 'static', cell.shape)

if __name__ == '__main__':
    for sp in (sys.argv[1:] or list(SPEC)): main(sp)
