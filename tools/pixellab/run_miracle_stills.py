# 기적 키메라 원화 후보(miracle_spec.M)를 저장소 맨 위에서 뽑는다: 스타일 = 아군 성체 호랑이, 색 = 두 부모 성체 원화. 이미 뽑은 것은 건너뜀.
#  PIXELLAB_TOKEN_FILE=<토큰 파일> python3 tools/pixellab/run_miracle_stills.py <짝에 든 종 이름 또는 a+b,...> [씨앗]
#  → art-src/pixellab/cand/ch_<a>_<b>/c00.png… → 고른 장을 clean_any.py로 정리해 art-src/pixellab/ch_<a>_<b>_adult.png → tools/build_miracle_dots.py
import sys, subprocess, os, json
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from miracle_spec import M
PL = os.path.join(HERE, '..', '..', 'art-src', 'pixellab')
COMMON = ("Drawn in exactly the same chibi casual pixel-art style as the style image (our animal heroes): big head, big glossy eyes, big paws, "
          "thick dark brown outline, 2-3 tone cel shading, same brightness and vividness, same pixel size. One single natural animal body that blends both parents "
          "(not two animals glued together, not humanoid, stands like an animal). Facing right in three-quarter side view, full body. No background, no ground shadow, no text, no props unless described.")
want = sys.argv[1].split(','); seed = sys.argv[2] if len(sys.argv) > 2 else '21'
keys = [k for k in M if k in want or any(w in k.split('+') for w in want)]
def run(k):
    name, look, d = M[k]; pair = k.replace('+', '_'); out = os.path.join(PL, 'cand', f'ch_{pair}_{seed}')
    if os.path.exists(f'{out}/meta.json'): return f'skip {pair}'
    cmd = ['python3', os.path.join(HERE, 'gen.py'), '--out', out, '--w', '112', '--h', '96', '--style', os.path.join(PL, 'tiger_adult.png'), '--seed', seed,
           '--desc', f'A chimera animal: {d}. ' + COMMON]
    for p in k.split('+'): cmd += ['--ref', os.path.join(PL, f'{p}_adult.png'), '--refnote', f'Role: color_material_light_only — the {p} parent as drawn in our game: copy its colors, fur/feather/scale texture and eye style only']
    r = subprocess.run(cmd, capture_output=True, text=True)
    return f'{pair}: ' + (r.stdout.strip().splitlines() or [r.stderr[-300:]])[-1][:160]
print(len(keys), 'jobs', flush=True)
with ThreadPoolExecutor(int(os.environ.get('PAR', '5'))) as ex:
    for line in ex.map(run, keys): print(line, flush=True)
