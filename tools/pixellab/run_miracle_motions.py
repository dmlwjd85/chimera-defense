# 키메라 동작 주문(2026-12-11 "키메라 모션 필요한거 픽셀랩으로 시작해줘"):
#  1) 기적 키메라 53종(동작 시트 없음): 대기·걷기·기본1·강타·기술·필살기·맞기·쓰러짐 — 원화 = 게임 정지 그림의 대기 장
#  2) 이미 동작이 있는 키메라: 필살기(ult)만 — 원화 = 그 키메라 대기 동작 첫 장
# 쓰는 법(저장소 맨 위에서): PIXELLAB_TOKEN_FILE=<토큰 파일> python3 tools/pixellab/run_miracle_motions.py [miracle|ult|all] [id,id]
#  → art-src/pixellab/anim/ch_<짝>_adult_<동작>/ (이미 있으면 건너뜀) → python3 tools/build_pixellab_motions.py ch_<짝>
import sys, os, json, subprocess, glob
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
sys.path.insert(0, HERE)
from chimera_motion_spec import C, MIRACLE, FRAMES, LAST, action
ANIM = os.path.join(ROOT, 'art-src', 'pixellab', 'anim'); PICK = os.path.join(ROOT, 'art-src', 'pixellab', 'pick')
MOTIONS = ['idle', 'walk', 'a1', 'a2', 'el', 'ult', 'hit', 'down']


def anchor(cid):
    """첫 장 그림 경로(없으면 만듦)."""
    os.makedirs(PICK, exist_ok=True)
    p = os.path.join(PICK, f'ch_{cid}.png')
    if os.path.exists(p): return p
    idle = os.path.join(ANIM, f'ch_{cid}_adult_idle')
    for f in ('first.png', 'f00.png'):
        if os.path.exists(os.path.join(idle, f)):
            im = Image.open(os.path.join(idle, f)).convert('RGBA'); im.crop(im.getbbox()).save(p); return p
    key = f'auto_{cid}'   # 게임 정지 그림(public/assets/dot)의 대기 첫 장
    d = json.load(open(os.path.join(ROOT, 'public', 'data', 'dot', f'{key}.dot.json')))
    sh = Image.open(os.path.join(ROOT, 'public', d['file'])).convert('RGBA')
    k = d['frames'].index(d['sets']['adult']['idle']['frames'][0]); W, H, c = d['frameW'], d['frameH'], d['cols']
    im = sh.crop(((k % c) * W, (k // c) * H, (k % c) * W + W, (k // c) * H + H)); im = im.crop(im.getbbox())
    im.save(p); return p


def run(job):
    cid, m = job
    out = os.path.join(ANIM, f'ch_{cid}_adult_{m}')
    if os.path.exists(f'{out}/meta.json') and json.load(open(f'{out}/meta.json'))['n'] > 0: return f'skip {out}'
    seed = 700 + sum(map(ord, cid + m + os.environ.get('SALT', ''))) % 300
    cmd = ['python3', os.path.join(HERE, 'anim.py'), '--src', anchor(cid), '--out', out, '--action', action(cid, m),
           '--frames', str(FRAMES[m]), '--canvas', str(C[cid][1] if m != 'ult' else 160), '--seed', str(seed)] + (['--last'] if m in LAST else [])
    r = subprocess.run(cmd, capture_output=True, text=True)
    return f'{os.path.basename(out)}: ' + (r.stdout.strip().splitlines() or ['?'])[-1] + (' ERR ' + r.stderr[-200:] if r.returncode else '')


if __name__ == '__main__':
    what = sys.argv[1] if len(sys.argv) > 1 else 'all'
    only = set(sys.argv[2].split(',')) if len(sys.argv) > 2 else None
    have_ult = {os.path.basename(d)[3:-10] for d in glob.glob(os.path.join(ANIM, 'ch_*_adult_ult'))}
    existing = sorted({os.path.basename(d)[3:].split('_adult_')[0] for d in glob.glob(os.path.join(ANIM, 'ch_*_adult_idle'))} - {'slime'})
    js = []
    if what in ('miracle', 'all'): js += [(c, m) for c in MIRACLE for m in MOTIONS]
    if what in ('ult', 'all'): js += [(c, 'ult') for c in existing if c not in MIRACLE and c not in have_ult]
    if only: js = [j for j in js if j[0] in only]
    print(len(js), 'jobs', flush=True)
    with ThreadPoolExecutor(int(os.environ.get('PAR', '4'))) as ex:
        for line in ex.map(run, js): print(line, flush=True)
