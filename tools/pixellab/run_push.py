# 힘싸움 밀기 동작(push_spec.py)을 만든다(저장소 맨 위에서). 이미 만든 것은 건너뜀. 원화 = 그 단계 대기 동작 첫 장
#  PIXELLAB_TOKEN_FILE=<토큰 파일> python3 tools/pixellab/run_push.py [종,종]  → art-src/pixellab/anim/<종>_<단계>_push/ → tools/build_pixellab_motions.py <종>
import sys, subprocess, os, json
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import push_spec as S
from motion_spec import CANVAS
ANIM = os.path.join(HERE, '..', '..', 'art-src', 'pixellab', 'anim')
only = set(sys.argv[1].split(',')) if len(sys.argv) > 1 else None
def run(job):
    sp, st = job; out = os.path.join(ANIM, f'{sp}_{st}_push'); src = os.path.join(ANIM, f'{sp}_{st}_idle', 'f00.png')
    if os.path.exists(f'{out}/meta.json') and json.load(open(f'{out}/meta.json'))['n'] > 0: return f'skip {sp}_{st}'
    seed = 700 + sum(map(ord, sp + st + 'push' + os.environ.get('SALT', ''))) % 300
    cmd = ['python3', os.path.join(HERE, 'anim.py'), '--src', src, '--out', out, '--action', S.action(sp, st), '--frames', str(S.FRAMES), '--canvas', str(CANVAS[st]), '--seed', str(seed), '--last']
    r = subprocess.run(cmd, capture_output=True, text=True)
    return f'{sp}_{st}_push: ' + (r.stdout.strip().splitlines() or ['?'])[-1] + (' ERR ' + r.stderr[-200:] if r.returncode else '')
js = [j for j in S.jobs() if not only or j[0] in only]
print(len(js), 'jobs', flush=True)
with ThreadPoolExecutor(int(os.environ.get('PAR', '6'))) as ex:
    for line in ex.map(run, js): print(line, flush=True)
