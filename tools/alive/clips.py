"""종 → 어떤 동작 묶음을 쓰는지, 장마다의 자세(날갯짓·불꽃 박자 포함)"""
import os, sys, importlib; import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); sys.path[:0] = [HERE, os.path.join(HERE, '..', 'sculpt'), os.path.join(ROOT, 'tools', 'carddot')]
from moves import framer
import extra, biped, hop, specs, role, serpent, signa
import base, tiers, tiger_moves, moves
TAU = 2 * np.pi
SWIPE = set('auto_bear_snake auto_snake_tiger tiger bear monkey tiger_spirit bear_spirit bear_tiger auto_fox_tiger auto_ant_tiger auto_ant_bear auto_bear_bighorn auto_bear_rabbit auto_bear_bison auto_bison_tiger auto_dog_tiger auto_frog_tiger auto_rabbit_tiger auto_rooster_tiger auto_eagle_tiger auto_crow_tiger auto_tiger_wolf auto_frog_monkey auto_bison_monkey auto_grasshopper_tiger auto_bighorn_tiger auto_bear_dog'.split())      # 앞발로 후려치는 종(나머지는 무는 종)
BUTT = set('auto_bison_snake auto_bighorn_snake en_zombie bison bighorn bison_spirit bighorn_spirit auto_bighorn_bison auto_bison_dog auto_bison_fox auto_bison_rabbit auto_bison_rooster auto_bison_grasshopper auto_bison_crow auto_bighorn_eagle auto_bison_eagle auto_bighorn_grasshopper auto_bighorn_crow auto_bighorn_dog auto_bighorn_frog auto_ant_bighorn auto_bison_wolf'.split())      # 머리로 들이받는 종
for _S in (SWIPE, BUTT): _S |= {f'{q}_{w}' for q in list(_S) if '_' not in q for w in ('baby', 'teen')}      # 어린·성장기도 어른처럼 싸움
def faces(n):
    """표정 그림을 만들어 둠(art-src/card_art/fine/face). 원화가 바뀌면 저절로 다시. 눈·입 자리만 바꿨으면 지우고 다시"""
    import fine
    d = os.path.join(fine.OUT, 'face'); os.makedirs(d, exist_ok=True); f = fine.FACES.get(n)
    if not f: return {}
    L = [(j, 0) for j in (1, 2, 3) if f.get('mouth') is not None] + [(j, 1) for j in ((0, 1, 2) if f.get('mouth') is not None else (0,)) if f.get('eyes')]
    o = {('z' if z else '') + str(j): os.path.join(d, f'{n}_{"z" if z else ""}{j}.png') for j, z in L}; T = os.path.getmtime(os.path.join(fine.OUT, n + '.png')); miss = [q for q, k in zip(L, o) if not os.path.exists(o[k]) or os.path.getmtime(o[k]) < T]      # 새 원화보다 오래된 표정은 다시
    if miss:
        for (j, z), im in zip(miss, fine.faces(n, miss)): im.save(o[('z' if z else '') + str(j)])
    return o
def rig(n):
    """촘촘한 도트(art-src/card_art/fine) + 관절"""
    import rig as R
    r = R.Rig(os.path.join(ROOT, 'art-src', 'card_art', 'fine', n + '.png'), specs.SPEC[n] + (' | r gait .52 | r dip .35 | r sag .45' if n.endswith('_baby') else ' | r gait .8 | r sag .7' if n.endswith('_teen') else ''), faces(n), 1 if n in specs.FINE else 2); r.name = n; return r
def fx(n):
    """때리는 순간의 이펙트(src/scenes/alphaFx.js)와 덩치"""
    J = specs.SPEC[n]; k = 'claw' if n in SWIPE else 'horn' if n in BUTT else 'peck' if 'teeth beak' in J else 'slam' if J.startswith('biped') or '| hop' in J else 'kick' if n.split('_')[0] in ('rabbit', 'grasshopper') else 'bite'; return k, 1.1 if n.endswith('_spirit') or n in ('en_tough', 'en_mud', 'en_miniboss', 'en_zombie') else .8 if n.startswith('en_') else 1.0 if n.startswith('auto_') or n in ('bear', 'bison', 'tiger', 'bighorn') else .9
TOSS = {'monkey', 'rabbit', 'rabbit_baby', 'rabbit_teen', 'monkey_baby', 'monkey_teen'}      # 앞발로 던지는 종
SING = {'rooster_spirit', 'grasshopper_spirit', 'auto_crow_grasshopper'}      # 날개가 있어도 입(노래)으로 쏨
FAR, HELP = ('fox', 'crow', 'eagle', 'monkey', 'snake'), ('rabbit', 'rooster', 'grasshopper')
FOEFAR, FOEHELP = {'en_' + k for k in 'flying bat wisp pinecone toad cactus imp gargoyle'.split()}, {'en_healer', 'en_pumpkin'}      # 졸개: 뒷줄에서 쏘는 것 · 거드는 것
def WUP(J):
    """쉴 때 이미 날개를 치켜든 종은 덜 들어 올림(먼 쪽 날개가 얼굴을 가리지 않게), 내릴 때는 더 크게"""
    import re
    m = re.search(r'\| wn ([^|]+)', J + '|')
    if not m: return 1., 1.
    p = [tuple(map(float, q.split(','))) for q in m.group(1).split()]; a = np.degrees(np.arctan2(p[0][1] - p[-1][1], abs(p[0][0] - p[-1][0]))); return float(np.clip(1 - (a - 14) / 34, .22, 1)), float(np.clip((a + 30) / 45, 1, 1.8))
def roles(n):
    """그 종에 필요한 역할 동작: shot 원거리 · aid 버프·응원. 영물·키메라는 태세를 바꿔 가며 싸워서 둘 다"""
    if n.startswith('en_'): return ('shot', 'aid') if n in FOEHELP else ('shot',) if n in FOEFAR else ()
    b = n.replace('_baby', '').replace('_teen', ''); return ('shot',) if b in FAR else ('shot', 'aid') if b in HELP or '_' in b or b in ('phoenix', 'thunderbird', 'jackalope', 'bullfrog') else ()
def lib(n):
    """동작 이름 → (자세 함수, 장마다 초, 닿는 때, 멈칫), 한 바퀴 도는 동작"""
    if specs.SPEC[n].startswith('serp'):      # 다리 없는 몸
        k = roles(n); L, C = dict(serpent.LOOP), dict(serpent.CLIPS); show = n.endswith('_spirit') or n.startswith('auto_')
        if 'shot' in k: C.update(serpent.SHOT)
        if 'aid' in k: C.update(serpent.AID)
        if 'grasshopper' in n: C['sig'] = (serpent.sing, role.T3(1.9), 1.33, 0)
        if show: C.update(serpent.SHOW); C.update({m: (serpent.ulti(*serpent.HIT[p]), signa.T(serpent.HIT[p][1], (serpent.HIT[p][0] * .85, serpent.HIT[p][0] + .3)), serpent.HIT[p][0], 0) for p, m in signa.ults(n).items() if p in serpent.HIT})
        C.update(tiers.clips(n, 'serp', C, 0, 0, 0)); return L, C
    J = specs.SPEC[n]; two = J.startswith('biped'); m = biped if two else tiger_moves if n in SWIPE else moves; L = dict(m.LOOP); C = {**m.CLIPS, 'down': extra.FALL, 'fall': extra.TRIP}
    if '| hop' in J: L.update(hop.LOOP)
    L.update(base.LOOPS(two)); C.update(base.clips(two, n in SWIPE)); k = roles(n)
    if 'shot' in k: C.update(role.SET['throw' if two else 'wing' if '| wn ' in J and n not in SING else 'toss' if n in TOSS else 'mouth'])
    if 'aid' in k: C.update({**role.AID(two), **role.sig(n, two)})
    if n.endswith('_spirit') or n.startswith('auto_') or n in ('bear_tiger', 'phoenix', 'jackalope', 'cheese_thief', 'thunderbird', 'wolf_in_sheep', 'bullfrog'): C.update({k: ((biped.witharm(k, v[0]),) + tuple(v[1:]) if two else v) for k, v in extra.CLIPS.items()})
    C.update(signa.clips(n, two)); C.update(tiers.clips(n, 'biped' if two else 'quad', C, n in SWIPE, n in BUTT, '| wn ' in J)); return L, C      # 시그니처 필살기: ult(첫 부위) · ult2(둘째 부위)
def frames(n, name):
    """[(자세, 초)…], 닿는 장, 멈칫 초"""
    L, C = lib(n); J = specs.SPEC[n]; fr, h = framer(L, C)(name); air, wings, butt = '| air' in J, '| wn ' in J, n in BUTT; loop = name in L; t = 0; o = []; f = (L[name][0] if loop else C[name][0]); D = sum(d for _, d in fr)
    for i, (q, d) in enumerate(fr):
        q = dict(q); tt = i / len(fr) if loop else t + d * .35; q['ph'] = TAU * tt if loop else TAU * 1.5 * tt; q['blaze'] = 1.2 if name in ('ult', 'ult2', 'quake', 'flip', 'shot2', 'buff', 'sig', 'el2', 's1', 'shot3') else 0
        if wings:
            e = .02; y = lambda s: f(s).get('y', 0); vy = (y(tt + e) - y(tt - e)) / (2 * e * (D if loop else 1)); down = name == 'down' or (name == 'fall' and t < .62); amp = (0 if down and t > .2 else 26 if air else 5) * (1.25 if name in ('run', 'walk') else 1); ph = q['ph'] * (2 if name == 'idle' and air and 0 else 1)
            q['wing'] = float(np.clip(amp * np.sin(ph) - .085 * np.clip(vy, -500, 500), -52, 46)) + (38 if down and t > .2 else 0); q['wing2'] = float(np.clip(amp * np.sin(ph - .9) - .06 * np.clip(vy, -500, 500), -50, 46)) + (30 if down and t > .2 else 0)
            if air and not (down and t > .2): q['y'] = q.get('y', 0) * (.75 if not loop else 1) + (5 if loop else 3) * np.sin(ph - 1.5 + np.pi) + (6 if not down else 0)
        if 'wg' in q: g = f(max(0, tt - .035)).get('wg', 0); c = WUP(J); q['wing'], q['wing2'] = (a * (c[0] if a > 0 else c[1]) for a in (q['wg'], g + .5 * (g - q['wg'])))
        if butt and name in ('a1', 'a2', 'flip', 'rush', 'quake', 'b1', 's1'): z = float(np.clip(q.get('zoom', 0) / .1, 0, 1)); hd = list(q.get('head', [0, 0, 0])) + [0, 0]; q['head'] = [hd[0] - 26 * z, hd[1], hd[2]]; q['jaw'] = q.get('jaw', 0) * .3
        if 'sway' not in q: q['sway'] = 2.5 * np.sin(q['ph'] - .8)
        o.append((q, d)); t += d
    return o, h, (0 if loop else C[name][3])
ALLCLIPS = ('idle', 'walk', 'run', 'a1', 'a2', 'el', 'hit', 'stagger', 'down', 'fall', 'flip', 'rush', 'quake', 'ult', 'ult2', 'shot', 'shot2', 'buff', 'cheer', 'sig', *base.NAMES, *tiers.NAMES)
