"""모든 동작을 찍어 게임 시트로 묶음 → public/assets/dotm/en_boss_boar{,_t1,_t2}.png + public/data/dotm/*.dot.json (난이도 셋은 같은 그림에 팔레트만 다름)
  python3 tools/dotpaint/boar/export.py"""
import json, os, sys
os.environ['OMP_NUM_THREADS'] = '1'
from multiprocessing import Pool
import numpy as np
from PIL import Image
import moves as M, puppet as Q
from variants import V
from kit import MID; from anim import mixhex, save_sheet, pack
ROOT = os.path.join(Q.HERE, '..', '..', '..', 'public'); Z = Q.Z; SOLE = int(Q.OY * Z) + int(np.nonzero((Q.PT.A >= 0).any(1))[0].max()) - Q.PT.PF; AX = round((Q.OX + 67) * Z)      # 발밑선(가장 앞에 디딘 발굽의 바닥)과 기준 x
MINI = os.environ.get('BOAR') == 'mini'; SP = 'en_miniboss' if MINI else 'en_boss_boar'
if MINI: from variants import VM as V      # 덤불멧돼지 난이도 옷
KEY = {n: 'bm_' + n for n in ('gore', 'rip', 'toss', 'stomp', 'sweep', 'charge', 'quake', 'roar', 'stagger')}      # 보스 기술 동작은 bm_ 를 붙임
def clip(n):
    fr, h = M.frames(n); loop = n in M.LOOP; Ps = Q.steady([p for p, _ in fr], loop); prev = None; o = []
    for turn in range(2 if loop else 1):
        for i, P in enumerate(Ps):
            for _ in range(6):
                a = Q.draw(P, prev, .62 if loop else .8); low = np.nonzero((a >= 0).any(1))[0].max() - SOLE
                if low <= 0: break
                up = round(low * .8) / Z or .5 / Z; P = {**P, 'y': P.get('y', 0) + up}      # 배나 턱이 땅에 잠기면 그만큼 들고 다시 찍음
                if 'lock' in P: P['lock'] = [P['lock'][0], P['lock'][1] - up]
            prev = Q.last
            if turn or not loop: o.append(a)
    assert all((a[:, 0] < 0).all() and (a[:, -1] < 0).all() and (a[0] < 0).all() for a in o), n + ' 칸 밖으로 잘림'
    return n, o, [d for _, d in fr], h
def main():
    names = [n for n in [*M.LOOP, *M.CLIPS] if not (MINI and n == 'toss')]
    with Pool(2) as p: res = {r[0]: r for r in p.map(clip, sorted(names, key=lambda n: -len(M.frames(n)[0])), 1)}
    cells, rects, sets = {}, {}, {'top': None}; sp = SP
    for n in names:
        _, fr, du, h = res[n]; ids = []
        for i, a in enumerate(fr):
            ys, xs = np.nonzero(a >= 0); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; k = f'{sp}_adult_{n}_{i:02d}'; cells[k] = a[y0:y1, x0:x1]; rects[k] = [0, 0, int(x1 - x0), int(y1 - y0), int(x0 - AX), int(y0 - SOLE - 1)]; ids.append(k)
        c = {'frames': ids, 'durs': [round(float(d), 4) for d in du]}
        if n in M.LOOP: c['loop'] = True
        if n == 'down': c['stay'] = True
        if h: t = np.r_[0, np.cumsum(du)]; sec = M.CLIPS[n][3]; c['hold'] = {'frame': h[0], 'sec': sec}; c['events'] = [[round(float(t[h[0]]) + .002, 4), 'hit']] + ([[round(float(t[h[1]]) + sec + .002, 4), 'hit2']] if len(h) > 1 else []); c['drawn'] = True
        sets[KEY.get(n, n)] = c
    g, st, ch = sets['bm_gore'], sets['bm_stomp'], sets['bm_charge']; sets['attack'] = g; sets['skill'] = {**st, 'events': [[st['events'][0][0] - .002, 'cast'], *st['events']]}; sets['bm_scrape'] = {'frames': ch['frames'][1:7], 'durs': ch['durs'][1:7], 'loop': True}      # 막대 시전 동안 앞발로 땅 긁기
    W, H = pack(cells, rects); sh = np.full((H, W), 255, np.uint8)
    for k, a in cells.items(): X, Y = rects[k][:2]; z = sh[Y:Y + a.shape[0], X:X + a.shape[1]]; z[a >= 0] = a[a >= 0]
    top = -min(r[5] for k, r in rects.items() if '_idle_' in k); fh = -min(r[5] for r in rects.values()) + 8; l, rr = -min(r[4] for r in rects.values()) + 4, max(r[4] + r[2] for r in rects.values()) + 4; sets['top'] = int(fh - 3 - top)
    for t in ('', '_t1', '_t2'):
        v_ = V[t[1:]] if t else {}; vc = lambda c: v_[c] if c in v_ else mixhex(vc(MID[c][0]), vc(MID[c][1])) if c in MID else c; pal = [vc(c) for c in Q.PAL]; s = sp + t; f_ = os.path.join(ROOT, 'assets', 'dotm', s + '.png')
        if t: os.path.exists(f_) and os.remove(f_)      # 난이도 옷은 그림이 같아 색판만 적어 둠(src/rig/plte.js)
        else: save_sheet(sh, pal, f_)
        ren = lambda k: k.replace(sp + '_', s + '_', 1); S2 = {n: ({**c, 'frames': [ren(f) for f in c['frames']]} if isinstance(c, dict) else c) for n, c in sets.items()}
        d = dict(note=('덤불멧돼지 새 도트(우람멧돼지 시안에서 털·덤불·눈을 다시 그림, 2026-12-25).' if MINI else '우람멧돼지 새 도트(도감 카드 원화를 보고 직접 찍음, 2026-12-25).') + ' 그림 1칸 = 화면 1px. 만든 도구 tools/dotpaint/boar', species=s, sheet='dot-m-' + s, file=f'assets/dotm/{sp}.png', **({'plte': pal} if t else {}), fine=Z, frameW=int(l + rr), frameH=int(fh), foot=int(fh - 3), cols=1, anchorX=int(l), palette=list(dict.fromkeys(pal)), rects={ren(k): r for k, r in rects.items()}, frames=[ren(k) for k in rects],
                 standing=[ren(k) for k in rects if '_idle_' in k], attacks=['attack', 'skill'], sets={'adult': S2}, stages={'adult': {'set': 'adult', 'scale': round(.55 / (1.6 if MINI else Z), 5)}})
        json.dump(d, open(os.path.join(ROOT, 'data', 'dotm', s + '.dot.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    print('장', len(cells), '시트', W, H, '칸', d['frameW'], d['frameH'], {n: len(res[n][1]) for n in names})
if __name__ == '__main__': main()
