# 기본 동물 한 종의 동작(motion_spec.py)을 저장소 맨 위에서 만든다 — run_motions.py(작업 폴더용)의 저장소판. 이미 만든 것은 건너뜀.
#  PIXELLAB_TOKEN_FILE=<토큰 파일> python3 tools/pixellab/run_base_motions.py <종>[,<종>] [동작,동작] [단계,단계]
#  원화 = art-src/pixellab/<종>_<단계>.png → art-src/pixellab/anim/<종>_<단계>_<동작>/ → python3 tools/build_pixellab_motions.py <종>
import sys, subprocess, os, json
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from motion_spec import action, jobs, FRAMES, CANVAS, use_last
PL = os.path.join(HERE, '..', '..', 'art-src', 'pixellab')
species = sys.argv[1].split(',')
only = set(sys.argv[2].split(',')) if len(sys.argv) > 2 and sys.argv[2] else None
stages_only = set(sys.argv[3].split(',')) if len(sys.argv) > 3 and sys.argv[3] else None
def run(job):
    sp, st, m = job; out = os.path.join(PL, 'anim', f'{sp}_{st}_{m}')
    if os.path.exists(f'{out}/meta.json') and json.load(open(f'{out}/meta.json'))['n'] > 0: return f'skip {sp}_{st}_{m}'
    seed = 700 + sum(map(ord, sp + st + m + os.environ.get('SALT', ''))) % 300
    cmd = ['python3', os.path.join(HERE, 'anim.py'), '--src', os.path.join(PL, f'{sp}_{st}.png'), '--out', out, '--action', action(sp, st, m),
           '--frames', str(FRAMES[m]), '--canvas', str(CANVAS[st]), '--seed', str(seed)] + (['--last'] if use_last(sp, st, m) else [])
    r = subprocess.run(cmd, capture_output=True, text=True)
    return f'{sp}_{st}_{m}: ' + (r.stdout.strip().splitlines() or ['?'])[-1] + (' ERR ' + r.stderr[-200:] if r.returncode else '')
js = [j for j in jobs(species) if (not only or j[2] in only) and (not stages_only or j[1] in stages_only)]
print(len(js), 'jobs', flush=True)
with ThreadPoolExecutor(int(os.environ.get('PAR', '8'))) as ex:
    for line in ex.map(run, js): print(line, flush=True)
