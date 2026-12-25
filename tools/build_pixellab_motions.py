# PixelLab 동작(art-src/pixellab/anim/<종>_<단계>_<동작>/f*.png) → 전투용 동작 시트 + dot.json
#  - public/assets/dotm/<종>.png, <종>_spirit.png  (덱에 든 종만 전투에 들어갈 때 불러옴: 폰 메모리)
#  - public/data/dotm/<종>.dot.json, <종>_spirit.dot.json
# 정리(규칙 docs/동작_주문_규칙.md): 반투명 0, 외딴 점 0(작은 떨어진 덩어리 지움), 색은 확정 원화 팔레트(16색 이하)로만,
# 외곽선 #291a1f. 잘라 붙이기·늘리기·사이 장 합성은 하지 않음 — 장은 PixelLab이 몸 전체를 다시 그린 그대로.
# 쓰는 법: python3 tools/build_pixellab_motions.py [종,종...] [--main = 영물 시트는 그대로]   → 검수 표 qa/motions/<종>.json
import json, os, sys, glob
from PIL import Image
import sys as _sys; _sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from myth_recolor import recolor   # 신화급 털색 다듬기(tools/pixellab/myth_recolor.json)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pixellab'))
from motion_spec import BASE_DROP
from enemy_motion_spec import E as ENEMY, DROP as ENEMY_DROP   # 적(en_<id>): 단계 하나(adult), 칸 크기는 적마다
from chimera_motion_spec import C as CHIM, DROP as CHIM_DROP, STORY as CHIM_STORY     # 자동 키메라·슬라임(ch_<id>): 단계 하나(adult) → 시트 이름 auto_<짝> / slime

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'art-src', 'pixellab')
PUB = os.path.join(ROOT, 'public')
OUTLINE = (0x29, 0x1a, 0x1f)
SCALE = 0.5
CANVAS = {'baby': 96, 'teen': 112, 'adult': 128, 'myth': 160}   # 주문 때 쓴 칸(motion_spec.py와 같음)
FOOT_PAD = 6                                                   # 원화 발밑 = 칸 아래에서 7줄 위
STAGE_OF = {'baby': 'young', 'teen': 'teen', 'adult': 'adult', 'myth': 'spirit'}
# 동작 이름(게임) ← 주문 이름. 장 시간(초)
CLIP = {'idle': ('idle', 0.16), 'walk': ('move', 0.085), 'a1': ('attack', 0.065), 'a2': ('attack2', 0.065),
        'el': ('skill', 0.07), 'ult': ('ult', 0.07), 'hit': ('hit', 0.06), 'down': ('down', 0.08),
        # 돌파·막기(2026-11-27, tools/pixellab/intercept_spec.py): 점프 · 막아서기 · 다리걸기 · 발목잡기
        'leap': ('leap', 0.07), 'block': ('block', 0.075), 'sweep': ('sweep', 0.065), 'grab': ('grab', 0.07),
        'stagger': ('stagger', 0.05),   # 세게 맞고 몸이 들림(우두머리 동작, 2026-12-24)
        'run': ('run', 0.0333),   # 전투에서 달려가기(도트 조각기, 2026-12-25)
        'push': ('push', 0.11)}   # 힘싸움 밀기(2026-12-13, 반복)
ATTACKS = {'a1', 'a2', 'el', 'ult'}
FLYERS = {'eagle', 'crow'}
MIN_BLOB = 14   # 이보다 작은 떨어진 덩어리는 지움(외딴 점·찌꺼기)


def comps(im):
    """불투명 칸의 8방향 연결 덩어리들."""
    W, H = im.size; px = im.load(); seen = set(); out = []
    for y in range(H):
        for x in range(W):
            if px[x, y][3] == 0 or (x, y) in seen: continue
            st = [(x, y)]; seen.add((x, y)); c = []
            while st:
                p = st.pop(); c.append(p)
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        q = (p[0] + dx, p[1] + dy)
                        if 0 <= q[0] < W and 0 <= q[1] < H and q not in seen and px[q][3]:
                            seen.add(q); st.append(q)
            out.append(c)
    return out


def nearest(pal, far=None):
    """가장 가까운 팔레트 색. far(가중 거리)를 주면 원화에 없는 먼 색(PixelLab이 덧그린 빛·연기·휘두름 자국)은 None → 지움."""
    cache = {}
    def f(c):
        if c not in cache:
            r, g, b = c
            d, best = min(((2 * (p[0] - r) ** 2 + 4 * (p[1] - g) ** 2 + 3 * (p[2] - b) ** 2), p) for p in pal)
            cache[c] = None if far is not None and d > far else best
        return cache[c]
    return f


def clean(im, pal_fn):
    im = im.convert('RGBA'); px = im.load(); W, H = im.size
    for y in range(H):
        for x in range(W):
            r, g, b, a = px[x, y]
            q = pal_fn((r, g, b)) if a >= 128 else None
            px[x, y] = (*q, 255) if q else (0, 0, 0, 0)
    cs = comps(im)
    if cs:
        big = max(len(c) for c in cs)
        for c in cs:
            if len(c) < max(MIN_BLOB, big * 0.25):   # 몸에서 떨어진 연기·김·물음표 조각(효과는 코드가 그림, 2026-11-26 0.08→0.25)
                for p in c: px[p] = (0, 0, 0, 0)
    # 상하좌우로 이웃이 하나도 없는 점(대각선으로만 붙은 점)도 외딴 점 → 지움
    for _ in range(2):
        lone = [(x, y) for y in range(H) for x in range(W) if px[x, y][3] and not any(0 <= x + dx < W and 0 <= y + dy < H and px[x + dx, y + dy][3] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
        for p in lone: px[p] = (0, 0, 0, 0)
    # 몸 가장자리(투명과 닿은 칸)가 밝은 주색이면 외곽선으로(외곽선 끊김 막기). 흰색·노랑 빛은 그대로.
    edge = []
    for y in range(H):
        for x in range(W):
            if px[x, y][3] == 0: continue
            if any(not (0 <= x + dx < W and 0 <= y + dy < H) or px[x + dx, y + dy][3] == 0 for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                c = px[x, y][:3]
                if c not in ((255, 255, 255), (255, 225, 90)) and sum(c) > 150: edge.append((x, y))
    for p in edge: px[p] = (*OUTLINE, 255)
    return im


def palette_of(paths):
    cols = set()
    for p in paths:
        for c in Image.open(p).convert('RGBA').get_flattened_data():
            if c[3]: cols.add(c[:3])
    cols.add(OUTLINE)
    return sorted(cols)


def hit_frame(ims, ref=None, lo_frac=0.0):
    """타격 순간 = 원화(ref)보다 앞(오른쪽)으로 가장 많이 뻗은 장. 몸 가운데가 앞으로 나간 만큼 + 앞 끝이 나간 만큼으로 잼.
    첫 장·마지막 1/4은 제외(준비·되돌아오기). 앞으로 안 나가는 동작(울기·소리치기)은 원화와 가장 많이 달라진 장.
    2026-11-26: 예전엔 '오른쪽 끝이 가장 먼 장'만 봐서 60개 중 21개가 첫 장(0)으로 잡혀 체력이 휘두르기 전에 깎였음"""
    ref = ref or ims[0]
    def stat(im):
        px = im.load(); W, H = im.size; xs = []; 
        for y in range(H):
            for x in range(W):
                if px[x, y][3]: xs.append(x)
        bb = im.getbbox() or (0, 0, 0, 0)
        return (sum(xs) / len(xs) if xs else 0), bb[2]
    cx0, r0 = stat(ref)
    lo, hi = max(1, int(len(ims) * lo_frac)), max(2, int(len(ims) * 0.75))   # 필살기(2026-12-12): 웅크림·솟구침 뒤 덮치는 장에서 찾음(lo_frac 0.45)
    cand = list(range(lo, min(hi, len(ims))))
    if not cand: return 0
    scores = []
    for i in cand:
        cx, r = stat(ims[i]); scores.append((cx - cx0) + (r - r0) * 0.6)
    best = max(range(len(cand)), key=lambda k: scores[k])
    if scores[best] >= 1.5: return cand[best]
    import numpy as np
    a0 = np.asarray(ref.convert('RGBA'), dtype=int)
    diffs = [np.abs(np.asarray(ims[i].convert('RGBA'), dtype=int) - a0).sum() for i in cand]
    return cand[int(np.argmax(diffs))]


def build(sp, spirit=True):
    report = {'species': sp, 'motions': {}}
    enemy = sp.startswith('en_'); chim = sp.startswith('ch_')
    one = enemy or chim
    groups = {'main': ['adult']} if one else {'main': ['baby', 'teen', 'adult'], 'spirit': ['myth']}
    if not spirit: groups.pop('spirit', None)   # 영물 시트는 따로 다듬은 것이 많음(산군·새 도안 14종) → --main이면 안 건드림
    for gname, stages in groups.items():
        pal = palette_of([os.path.join(SRC, f'{sp}_{st}.png') for st in stages])
        for a, b in (alpha_recipe(sp, stages[-1]) or {}).get('swap', {}).items(): pal = [tuple(int(b[i:i + 2], 16) for i in (1, 3, 5)) if '#%02x%02x%02x' % tuple(c) == a else c for c in pal]      # 거의 같은 두 색을 합치고 빈자리에 혀 색을 넣음(레시피 swap)
        assert len(pal) <= 16, f'{sp} {gname} palette {len(pal)}'
        # 적: PixelLab이 맞기·쓰러짐에 덧그리는 빛·연기·휘두름 자국이 잦아서, 원화 팔레트에서 먼 색은 지움(2026-11-26)
        pfn = nearest(pal, far=9 * 40 ** 2 if one else None)
        frames = []          # (이름, 칸 그림(주문 칸 크기), 단계)
        sets = {}
        for st in stages:
            src = Image.open(os.path.join(SRC, f'{sp}_{st}.png'))
            C = ENEMY[sp[3:]][1] if enemy else CHIM[sp[3:]][1] if chim else CANVAS[st]; ox = (C - src.width) // 2; oy = C - src.height - FOOT_PAD
            foot_c, anchor_c = oy + src.height - 1, ox + src.width // 2
            ref_h = src.getbbox()[3] - src.getbbox()[1]
            # PixelLab이 발을 1~3줄 옮겨 그려서, 그 단계 대기 장들의 발 높이(가운데값)를 발밑선으로 삼음(뛰는 장은 그대로 뜸)
            idle_fs = sorted(glob.glob(os.path.join(SRC, 'anim', f'{sp}_{st}_idle', 'f[0-9]*.png')))[1:]
            if idle_fs:
                bots = sorted(Image.open(f).getbbox()[3] - 1 for f in idle_fs); foot_c = bots[len(bots) // 2]
            sset = {'top': None}
            rec = None if one else alpha_recipe(sp, st)
            for d in sorted(glob.glob(os.path.join(SRC, 'anim', f'{sp}_{st}_*'))):
                m = d.rsplit('_', 1)[1]
                if m not in CLIP or rec and m in rec['clips']: continue
                fs = sorted(glob.glob(os.path.join(d, 'f[0-9]*.png')))[1:]   # f00 = 넣은 원화와 같은 장 → 뺌
                if one:   # 덧그린 번쩍임이 있는 장 빼기(enemy_motion_spec.DROP / chimera_motion_spec.DROP)
                    dr = set((ENEMY_DROP if enemy else CHIM_DROP).get((sp[3:], m), [])); fs = [f for i, f in enumerate(fs) if i not in dr]
                else:   # 기본 동물도 덧그림 장 빼기(motion_spec.BASE_DROP, 2026-12-13)
                    dr = set(BASE_DROP.get((sp, st, m), [])); fs = [f for i, f in enumerate(fs) if i not in dr]
                ims = [clean(Image.open(f), pfn) for f in fs]
                if st == 'myth': ims = [recolor(im, sp) for im in ims]
                if not ims: continue
                if m == 'push' and len(ims) >= 7: ims = ims[2:6] + [ims[4], ims[3]]   # 밀기: 일어서고 앉는 앞뒤 장은 빼고 미는 장만 오가며 반복
                if m == 'down':   # 가장 낮게 누운 장까지만 쓰고 거기서 멈춤(다시 일어서는 장 버림)
                    hs = [(im.getbbox() or (0, 0, 0, 0))[3] - (im.getbbox() or (0, 0, 0, 0))[1] for im in ims]
                    ims = ims[:hs.index(min(hs)) + 1]
                name, dur = CLIP[m]
                q = []
                for i, im in enumerate(ims):
                    bb = im.getbbox(); h = bb[3] - bb[1]
                    q.append({'h%': round(100 * (h - ref_h) / ref_h, 1), 'foot': bb[3] - 1 - foot_c})
                    frames.append((f'{sp}_{st}_{m}_{i:02d}', im, st, anchor_c, foot_c))
                clip = {'frames': [f'{sp}_{st}_{m}_{i:02d}' for i in range(len(ims))], 'durs': [dur] * len(ims)}
                if m in ('idle', 'walk', 'push'): clip['loop'] = True
                if m == 'down':
                    clip['stay'] = True
                    # 다시 뽑아도 눕지 않고 주저앉는 데서 끝난 것(대기 키의 80%보다 높음)은 코드로 살짝 가라앉혀 쓰러진 느낌을 보탬
                    lo = min((im.getbbox()[3] - im.getbbox()[1]) for im in ims)
                    if lo > 0.8 * ref_h: clip['fx'] = {'sink': 3}
                if m in ATTACKS:
                    hf = hit_frame(ims, lo_frac=0.45 if m == 'ult' else 0.0)
                    # 장 시간(2026-11-26 프레임 보강 B): 준비 장은 길게(움츠림), 때리는 장은 멈칫, 되돌아가는 장은 빠르게 → 같은 장 수로도 묵직하게
                    durs = [round(dur * (0.9 if i < hf - 1 else 1.6 if i == hf - 1 else 1.0 if i == hf else 0.75), 3) for i in range(len(ims))]
                    clip['durs'] = durs; clip['hold'] = {'frame': hf, 'sec': 0.09 if m != 'ult' else 0.14}
                    t_hit = round(sum(durs[:hf]) + 0.01, 3)
                    clip['events'] = [[t_hit, 'cast' if m in ('el', 'ult') else 'hit']]
                    if m in ('el', 'ult'): clip['events'].append([round(t_hit + 0.01, 3), 'hit'])
                sset[name] = clip
                report['motions'][f'{st}_{m}'] = {'n': len(ims), 'max|h%|': max(abs(r['h%']) for r in q), 'foot±': max(abs(r['foot']) for r in q)}
            if rec:
                sset.update(alpha_clips(sp, st, rec, frames, pfn, anchor_c, foot_c))
                for k, c in rec['clips'].items(): report['motions'][f'{st}_{k}'] = {'n': len(c['frames']), '새 장': sum(not r.startswith('anim/') for r in c['frames'])}
            # 보스 단계 그림(en_<id>_t1/_t2)은 대기·공격·기술·쓰러짐만 주문함 → 걷기·맞기는 자기 대기 장을 그대로 씀(새 장 없음, 맞기는 번쩍임을 코드로)
            if enemy and sp[-3:] in ('_t1', '_t2') and ('idle' in sset or 'move' in sset):
                idf = (sset.get('idle') or sset['move'])['frames']
                if 'move' not in sset: fr = (idf * 4)[:max(4, len(idf))]; sset['move'] = {'frames': fr, 'durs': [0.12] * len(fr), 'loop': True}
                if 'hit' not in sset: sset['hit'] = {'frames': idf[:1], 'durs': [0.22]}
            # 넘어짐(다리걸기·발목잡기 당함): 자기 쓰러짐 장을 앞으로 → 가장 낮은 장에서 멈춤 → 거꾸로(일어남). 새 장을 만들지 않고 순서만 씀
            if 'down' in sset and 'fall' not in sset:
                dfr = sset['down']['frames']
                if len(dfr) >= 3:
                    seq = dfr + dfr[-2::-1]
                    k = 7 / (len(dfr) - 1) if rec and len(dfr) > 8 else 1   # 사이 그림을 넣어 장이 늘어도 넘어지는 빠르기는 그대로
                    t2 = (lambda d: round(max(2, round(d * 60)) / 60, 4)) if rec else (lambda d: d)
                    durs = [t2(0.06 * k)] * (len(dfr) - 1) + [0.5] + [t2(0.05 * k)] * (len(dfr) - 1)
                    sset['fall'] = {'frames': seq, 'durs': durs}
            # 나는 새(아기·성장기·성체)는 하늘에 떠 있는 동안 늘 날갯짓: 대기 = 날기 장을 조금 느리게
            if (sp in FLYERS and st != 'myth' or enemy and ENEMY[sp[3:]][2] or chim) and 'move' in sset and 'idle' not in sset:   # 키메라: 대기 장이 검수에서 빠진 나는 키메라(치즈 도둑)도
                sset['idle'] = {**sset['move'], 'durs': [0.1] * len(sset['move']['frames']), 'loop': True}
            sets[st] = sset
        # 장마다 그림만 잘라(빈 곳 버림) 촘촘히 묶음: 폰 메모리. rects[이름] = [x, y, w, h, 왼쪽, 위] (왼쪽·위 = 기준점(가운데·발밑) 대비 칸 위치)
        cut = []
        for n, im, st, a, f in frames:
            bb = im.getbbox(); cut.append((n, im.crop(bb), st, bb[0] - a, bb[1] - (f + 1)))
        order = sorted(range(len(cut)), key=lambda k: -cut[k][1].height)
        SW = 2048; x = y = rowh = 0; pos = {}
        for k in order:
            w, h = cut[k][1].size
            if x + w + 1 > SW: x = 0; y += rowh + 1; rowh = 0
            pos[k] = (x, y); x += w + 1; rowh = max(rowh, h)
        S = Image.new('RGBA', (SW, y + rowh), (0, 0, 0, 0))
        rects = {}
        for k, (n, im, st, lx, ty) in enumerate(cut):
            S.alpha_composite(im, pos[k]); rects[n] = [*pos[k], im.width, im.height, lx, ty]
        L = max(-r[4] for r in rects.values()); R = max(r[2] + r[4] for r in rects.values())
        T = max(-r[5] for r in rects.values()); B = max(0, max(r[3] + r[5] for r in rects.values()))
        W, H, foot = L + R, T + B + 1, T - 1
        tops = {}
        for n, im, st, lx, ty in cut:
            if '_idle_' in n: tops[st] = min(tops.get(st, 99999), foot + 1 + ty)   # 머리 높이(체력바 자리)는 대기 장으로
        key = sp if gname == 'main' else f'{sp}_spirit'
        if chim: key = 'slime' if sp == 'ch_slime' else sp[3:] if sp[3:] in CHIM_STORY else 'auto_' + sp[3:]   # 게임 쪽 이름(자동 키메라 = auto_<짝>, 이야기 키메라 = recipes.json id)
        os.makedirs(os.path.join(PUB, 'assets', 'dotm'), exist_ok=True)
        S.save(os.path.join(PUB, 'assets', 'dotm', f'{key}.png'), optimize=True)
        used = sorted({'#%02x%02x%02x' % p[:3] for p in S.get_flattened_data() if p[3]})
        for st in stages: sets[st]['top'] = max(0, tops.get(st, 0))
        d = {
            'note': f'{sp} 동작 도트(PixelLab animate-with-text-v3, 원화를 첫 장으로 몸 전체를 다시 그림). 그림 1칸 = 화면 1px. 원본 art-src/pixellab/anim, 만든 도구 tools/build_pixellab_motions.py',
            'species': key, 'sheet': f'dot-m-{key}', 'file': f'assets/dotm/{key}.png',
            'frameW': W, 'frameH': H, 'foot': foot, 'cols': 1, 'anchorX': L, 'palette': used, 'rects': rects,
            'frames': [n for n, *_ in frames], 'standing': [n for n, *_ in frames if '_idle_' in n],
            'attacks': ['attack', 'attack2'],
            **({'noAttack': True} if enemy and not ENEMY[sp[3:]][3] else {}),
            'sets': {st: sets[st] for st in stages},
            # 적: 졸병은 성체 동물과 키가 맞게 크게(0.62, 전장 크기 비교 2026-11-26), 보스는 원화가 이미 큼(0.55)
            'stages': {STAGE_OF[st]: {'set': st, 'scale': (0.55 if ENEMY[sp[3:]][1] >= 176 else 0.62) if enemy else SCALE} for st in stages},
            **({'chimera': sp[3:]} if chim else {}),
        }
        os.makedirs(os.path.join(PUB, 'data', 'dotm'), exist_ok=True)
        json.dump(d, open(os.path.join(PUB, 'data', 'dotm', f'{key}.dot.json'), 'w'), ensure_ascii=False, indent=1)
        report[gname] = {'sheet': S.size, 'box': (W, H), 'frames': len(frames), 'colors': len(used), 'px': S.size[0] * S.size[1]}
    os.makedirs(os.path.join(ROOT, 'qa', 'motions'), exist_ok=True)
    json.dump(report, open(os.path.join(ROOT, 'qa', 'motions', f'{sp}.json'), 'w'), ensure_ascii=False, indent=1)
    return report


def alpha_recipe(sp, st):
    """우두머리 동작 레시피(art-src/pixellab/alpha/<종>_<단계>/recipe.json, 만드는 법 tools/pixellab/alpha.py). 없으면 None"""
    p = os.path.join(SRC, 'alpha', f'{sp}_{st}', 'recipe.json')
    return json.load(open(p)) if os.path.exists(p) else None


def alpha_clips(sp, st, R, frames, pfn, anchor_c, foot_c):
    """레시피의 동작들을 장 목록에 더하고 클립을 돌려줌. 같은 장을 여러 동작이 쓰면 한 번만 넣음."""
    import alpha_habits as HB
    src = Image.open(os.path.join(SRC, f'{sp}_{st}.png')); have = {}; out = {}
    tick = lambda d: max(2, round(d * 60)) / 60   # 한 장 = 화면이 바뀌는 횟수의 정수배(아니면 2번·3번이 섞여 드르륵거림, 2026-12-25)
    def add(ref, shift=0):
        if ref in have: return have[ref]
        kind, m, *_ = ref.split('/'); f = ref.split('/')[-1]
        path = os.path.join(SRC, 'anim', f'{sp}_{st}_{m}', f + '.png') if kind == 'anim' else os.path.join(SRC, 'alpha', f'{sp}_{st}', ref + '.png')
        raw = Image.open(path).convert('RGBA')
        for x0, y0, x1, y1 in R.get('erase', {}).get(ref, []): raw.paste((0, 0, 0, 0), (x0, y0, x1, y1))   # 몸에 붙은 효과 선(PixelLab 덧그림)만 지움. 몸은 안 건드림
        im = clean(raw, pfn); W = im.width
        if W == CANVAS[st]: a, ft = anchor_c, foot_c                                   # 예전 장·그 사이 장
        else: a, ft = int(W * 0.40 - src.width / 2) + src.width // 2, W - FOOT_PAD - 1   # 큰 동작 칸(alpha.py canvas)
        tag = f[1:] if kind == 'anim' else 'g' + f[1:] if kind == 'gait' else kind[0] + ''.join(c for c in ref.split('/', 2)[2] if c.isalnum()) if kind == 'tween' else 'b' + f[1:]
        n = f"{sp}_{st}_{'walk' if kind == 'gait' else m.split('_s')[0]}_{tag}"
        ft -= shift   # 장 통째로 한 칸 올리고 내림(걷기 몸통 높이가 꺾이지 않게)
        frames.append((n, im, st, a, ft)); have[ref] = n
        return n
    for m, c in R['clips'].items():
        name, dur = CLIP[m]; fr = [add(r, k) for r, k in zip(c['frames'], c.get('shift') or [0] * len(c['frames']))]; n = len(fr)
        old = len(sorted(glob.glob(os.path.join(SRC, 'anim', f'{sp}_{st}_{m}', 'f[0-9]*.png')))) - 1
        d = c.get('durs') or [round(tick(dur * old / n), 4)] * n   # 사이 그림만 넣은 동작은 전체 길이 그대로(빨라지거나 느려지지 않게)
        clip = {'frames': fr, 'durs': d}
        if m in ('idle', 'walk', 'run', 'push'): clip['loop'] = True
        if m == 'run' or (m == 'walk' and c['frames'][0].split('/')[0] in ('gait', 'drawn')): clip['steady'] = True   # 그림에 몸통 오르내림이 이미 있음 → 게임 코드의 통통 튀기를 줄임(frontline.js footwork)
        if m == 'down': clip['stay'] = True
        if 'hit' in c:
            clip['hold'] = {'frame': c['hit'], 'sec': c.get('hold', 0.09)}; t = round(sum(d[:c['hit']]) + 0.01, 3)
            clip['events'] = [[t, 'cast' if m in ('el', 'ult') else 'hit']] + ([[round(t + 0.01, 3), 'hit']] if m in ('el', 'ult') else [])
            fx = HB.H[sp]['a2' if m in ('a2', 'el', 'ult') else 'a1'][0]
            clip['alpha'] = {'fx': fx, 'power': 1 if m == 'a1' else 1.45, 'weight': HB.H[sp]['weight']}   # 닿는 순간 이펙트(src/logic/alphaImpact.js)
        out[name] = clip
    return out


def write_index():
    keys = sorted(os.path.basename(f)[:-9] for f in glob.glob(os.path.join(PUB, 'data', 'dotm', '*.dot.json')))
    json.dump({'note': '동작 시트가 있는 종(전투에 들어갈 때 덱에 든 종만 불러옴)', 'species': keys}, open(os.path.join(PUB, 'data', 'dotm', 'index.json'), 'w'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    sps = sys.argv[1].split(',') if len(sys.argv) > 1 else sorted({(os.path.basename(d).split('_adult_')[0] if os.path.basename(d).startswith('en_') else os.path.basename(d).split('_')[0]) for d in glob.glob(os.path.join(SRC, 'anim', '*'))})
    for sp in sps:
        r = build(sp, '--main' not in sys.argv)
        print(sp, r['main'], r.get('spirit'))
        for k, v in r['motions'].items(): print('  ', k, v)
    write_index()
