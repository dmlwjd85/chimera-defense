"""조각한 동물의 모든 동작을 도트 장으로 냄 → art-src/pixellab/alpha/<종>_<단계>/drawn/<동작>/fNN.png + recipe.json
  python3 tools/sculpt/export.py wolf adult [동작,…]   그다음  python3 tools/build_pixellab_motions.py wolf --main"""
import importlib, json, os, sys
os.environ["OMP_NUM_THREADS"] = "1"      # 두 갈래로 나눠 그릴 때 서로 기다리다 멈추지 않게
from multiprocessing import Pool
from PIL import Image
W = 232; FOOT_PAD = 6      # 칸 크기와 발밑선(tools/build_pixellab_motions.py의 큰 동작 칸 규칙과 같음)
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'art-src', 'pixellab')
sp, st = sys.argv[1], sys.argv[2]; name = sp if st == 'adult' else f'{sp}_{st}'; animal = importlib.import_module(name)
moves = importlib.import_module(f'{name}_moves' if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), f'{name}_moves.py')) else 'moves')      # 종마다 자기 동작(<종>_moves.py), 없으면 네발 맹수 공통 동작
def one(a):
    m, i, P = a; w = Image.open(os.path.join(ROOT, f'{sp}_{st}.png')).width; ax = int(W * .40 - w / 2) + w // 2
    for _ in range(5):      # 팔꿈치·배가 땅 아래로 내려가면 몸을 그만큼 들고 다시 그림
        im = Image.fromarray(animal.draw(P, W=W, H=W, ox=ax + animal.D['anchor'], oy=W - FOOT_PAD - 1 - animal.D['sole'])); low = im.getbbox()[3] - 1 - (W - FOOT_PAD - 1)
        if low <= 0: break
        P = {**P, 'y': P.get('y', 0) + low * .8}; P.pop('lock', None)
    f = os.path.join(OUT, 'drawn', m, f'f{i:02d}.png'); os.makedirs(os.path.dirname(f), exist_ok=True); im.save(f)
    b = im.getbbox(); return m, i, b
def clip(a):
    """앞 장을 보며 차례로 그림(HOLD가 있는 종). 한 바퀴 도는 동작은 두 바퀴째 그림을 씀"""
    m, Ps, loop = a; w = Image.open(os.path.join(ROOT, f'{sp}_{st}.png')).width; ax = int(W * .40 - w / 2) + w // 2; prev = None; o = []
    for turn in range(2 if loop else 1):
        for i, P in enumerate(Ps):
            for _ in range(5):
                im = Image.fromarray(animal.draw(P, W=W, H=W, ox=ax + animal.D['anchor'], oy=W - FOOT_PAD - 1 - animal.D['sole'], prev=prev)); low = im.getbbox()[3] - 1 - (W - FOOT_PAD - 1)
                if low <= 0: break
                P = {**P, 'y': P.get('y', 0) + low * .8}; P.pop('lock', None)
            prev = animal.A.last
            if turn or not loop: f = os.path.join(OUT, 'drawn', m, f'f{i:02d}.png'); os.makedirs(os.path.dirname(f), exist_ok=True); im.save(f); o.append((m, i, im.getbbox()))
    return o
OUT = os.path.join(ROOT, 'alpha', f'{sp}_{st}')
if __name__ == '__main__':
    names = sys.argv[3].split(',') if len(sys.argv) > 3 else [*moves.LOOP, *moves.CLIPS]; rp = os.path.join(OUT, 'recipe.json')
    R = json.load(open(rp)) if os.path.exists(rp) else {'note': 'PixelLab 없이 tools/sculpt로 그린 동작(뼈대 입체 → 도트). 고칠 때는 tools/sculpt/moves.py · ' + sp + '.py를 고치고 export.py를 다시 돌림', 'clips': {}}
    jobs = []
    for m in names:
        fr, h = moves.frames(m); d = os.path.join(OUT, 'drawn', m)
        for f in (os.listdir(d) if os.path.isdir(d) else []): os.remove(os.path.join(d, f))
        Ps = [P for P, _ in fr]; Ps = animal.steady(Ps, m in moves.LOOP) if hasattr(animal, 'steady') else Ps
        jobs += [(m, i, P) for i, P in enumerate(Ps)]; c = {'hand': True, 'frames': [f'drawn/{m}/f{i:02d}' for i in range(len(fr))], 'durs': [round(x, 4) for _, x in fr]}
        if h is not None: c['hit'] = h; c['hold'] = moves.CLIPS[m][3]
        R['clips'][m] = c
    if hasattr(animal, 'SWAP'): R['swap'] = animal.SWAP
    if animal.A.HOLD < 1:
        by = {m: [P for n, _, P in jobs if n == m] for m in names}
        with Pool(2) as p: res = sum(p.map(clip, sorted(((m, by[m], m in moves.LOOP) for m in names), key=lambda a: -len(a[1]) * (1 + a[2])), 1), [])
    else:
        with Pool(2) as p: res = p.map(one, jobs, 4)
    cut = [r for r in res if r[2][0] <= 0 or r[2][2] >= W or r[2][1] <= 0 or r[2][3] >= W]; assert not cut, f'칸 밖으로 잘림 {cut[:3]}'
    for m in names: b = [r[2][3] - 1 for r in res if r[0] == m]; print(m, len(b), '발밑선', min(b), max(b), '(기준', W - FOOT_PAD - 1, ')')
    json.dump(R, open(rp, 'w'), ensure_ascii=False, indent=1)
