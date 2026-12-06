"""새 영물 동작 한꺼번에 뽑기(동시 4개). 쓰기: python3 run_spirit_v2.py bear,wolf [idle,walk,..] [seed]
결과: art-src/gemini_dot/spirit_motion/<종>/<동작>_s<seed>/"""
import sys, os, subprocess, itertools, time
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(__file__))
from spirit_v2_spec import S, actions, actions_soft, SOFT, actions_soft2, SOFT2
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
ids = sys.argv[1].split(',') if len(sys.argv) > 1 and sys.argv[1] != 'all' else list(S)
ms = sys.argv[2].split(',') if len(sys.argv) > 2 else ['idle', 'walk', 'attack', 'skill']
seed = int(sys.argv[3]) if len(sys.argv) > 3 else 5101
# 짝 목록(종:동작,…)으로도: python3 run_spirit_v2.py pairs bear:attack,frog:idle 5102
PAIRS = [tuple(x.split(':')) for x in sys.argv[2].split(',')] if len(sys.argv) > 1 and sys.argv[1] == 'pairs' else None
def one(job):
    sp, m = job; act, last = actions_soft2(sp, m) if seed >= 5104 and (sp, m) in SOFT2 else actions_soft(sp, m) if seed == 5103 and (sp, m) in SOFT else actions(sp)[m]
    out = os.path.join(ROOT, 'art-src', 'gemini_dot', 'spirit_motion', sp, f'{m}_s{seed}')
    if os.path.exists(os.path.join(out, 'meta.json')): return f'{sp} {m} 있음'
    cmd = ['python3', os.path.join(HERE, 'anim.py'), '--src', os.path.join(ROOT, 'art-src', 'gemini_dot', f'spirit-{sp}.png'), '--out', out,
           '--canvas', '160', '--frames', '8', '--seed', str(seed + hash(m) % 97), '--action', act] + (['--last'] if last else [])
    r = subprocess.run(cmd, capture_output=True, text=True)
    return f'{sp} {m} ' + (r.stdout.strip().splitlines()[-1] if r.stdout.strip() else r.stderr[-200:])
with ThreadPoolExecutor(4) as ex:
    for res in ex.map(one, PAIRS or [(sp, m) for sp in ids for m in ms]): print(res, flush=True)
