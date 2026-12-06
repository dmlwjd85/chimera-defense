# 영물 뼈대 동작 한꺼번에(동시 6개). python3 skel_run.py sp,sp motion,motion
import sys, os, subprocess, json
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from spirit_skel_spec import DESC, ATTACK, VICTORY, BLOCK
SK = os.path.join(HERE, '..', '..', 'art-src', 'gemini_dot', 'spirit_skel')
sps = sys.argv[1].split(',') if sys.argv[1] != 'all' else list(DESC); ms = sys.argv[2].split(',')
seed = int(sys.argv[3]) if len(sys.argv) > 3 else 1
def one(job):
    sp, m = job
    if m in ('walk', 'hit', 'fall'):
        subprocess.run(['python3', os.path.join(HERE, 'skel_pose.py'), sp, m], capture_output=True)
        cmd = ['python3', os.path.join(HERE, 'skel.py'), 'pose', sp, f'{m}_p{seed}', os.path.join(SK, sp, f'kp_{m}.json'), str(seed)]
    else:
        act = {'attack': ATTACK[sp], 'victory': VICTORY, 'block': BLOCK}[m]; n = {'attack': 10, 'victory': 8, 'block': 4}[m]
        cmd = ['python3', os.path.join(HERE, 'skel.py'), 'write', sp, f'{m}:{act}', str(n), str(seed)]
    r = subprocess.run(cmd, capture_output=True, text=True)
    return (r.stdout.strip().splitlines() or [''])[-1] + r.stderr[-300:]
with ThreadPoolExecutor(6) as ex:
    for res in ex.map(one, [(sp, m) for m in ms for sp in sps]): print(res, flush=True)
