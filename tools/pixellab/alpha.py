# 우두머리 동작 만들기 — 동물 하나를 끝까지(2026-12-24). 표는 alpha_habits.py, 결과는 art-src/pixellab/alpha/<종>_<단계>/
#   1) python3 alpha.py big    <종> <a1,a2,stagger> [씨앗,씨앗]  큰 동작 16장 주문      → big/<동작>_s<씨앗>/f00..f16
#   2) python3 alpha.py tween  <종> <idle,walk,hit,down> [씨앗,…]  기본 동작 장 사이마다 새 그림 → tween/<동작>/<앞>-<뒤>_s<씨앗>/f00..f04
#      python3 alpha.py tween  <종> a1_s3 [씨앗,…] 11-12        큰 동작의 특정 두 장 사이만
#   3) python3 alpha.py recipe <종>    기본 동작은 가장 매끄러운 장을 저절로 골라 recipe.json에(손으로 고친 동작 "hand": true는 그대로 둠)
#   4) python3 alpha.py sheet  <종> <낼 그림> [배율]  지금 레시피대로 장을 늘어놓아 검수(새 장 = 노란 칸)
#   5) python3 tools/build_pixellab_motions.py <종> --main   시트·dot.json(이펙트 모양도 함께)
# 그림을 섞거나 늘려서 사이 장을 만들지 않음: 앞뒤 장을 주고 PixelLab이 몸 전체를 다시 그림(docs/동작_주문_규칙.md)
import sys, os, json, io, base64, time, random, glob, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import alpha_habits as HB
ROOT = os.path.abspath(os.path.join(HERE, '..', '..')); SRC = os.path.join(ROOT, 'art-src', 'pixellab')
API = 'https://api.pixellab.ai/v2'; ST = os.environ.get('ALPHA_STAGE', 'adult')
C, PADX, FOOT = 176, 0.40, 6      # 큰 동작 칸(앞으로 뛸 자리를 넉넉히), 원화 가운데 자리, 발밑 여백
LOOPS = ('idle', 'walk')
def adir(sp, st=None): return os.path.join(SRC, 'alpha', f'{sp}_{st or ST}')
def token(): return os.environ.get('PIXELLAB_API_TOKEN') or open(os.environ.get('PIXELLAB_TOKEN_FILE', '/home/claude/plab/.token')).read().strip()
def req(method, path, body=None):
    for k in range(12):
        r = urllib.request.Request(API + path, method=method, data=json.dumps(body).encode() if body else None,
                                   headers={'Authorization': 'Bearer ' + token(), 'Content-Type': 'application/json'})
        try:
            with urllib.request.urlopen(r, timeout=180) as f: return json.loads(f.read())
        except urllib.error.HTTPError as e:
            msg = e.read().decode()[:300]
            if e.code not in (429, 502, 503) or k == 11: raise RuntimeError(f'{e.code} {msg}')
            time.sleep(10 + 6 * k + random.random() * 8)
def left(): return req('GET', '/balance')['subscription']['generations']
def enc(im): b = io.BytesIO(); im.save(b, 'PNG'); return {'type': 'base64', 'base64': base64.b64encode(b.getvalue()).decode(), 'format': 'png'}
def canvas(sp):
    s = Image.open(os.path.join(SRC, f'{sp}_{ST}.png')).convert('RGBA'); s = s.crop(s.getbbox())
    c = Image.new('RGBA', (C, C), (0, 0, 0, 0)); c.alpha_composite(s, (int(C * PADX - s.width / 2), C - s.height - FOOT)); return c
def order(first, last, action, frames, seed, out, meta):
    if os.path.exists(os.path.join(out, 'meta.json')): return f'{os.path.relpath(out, SRC)} 있음'
    j = req('POST', '/animate-with-text-v3', {'first_frame': enc(first), 'last_frame': enc(last), 'action': action, 'frame_count': frames, 'seed': seed, 'no_background': True})
    for _ in range(150):
        time.sleep(4); s = req('GET', f"/background-jobs/{j['background_job_id']}")
        if s.get('status') in ('completed', 'failed', 'error'): break
    lr = s.get('last_response') or {}; ims = lr.get('images') or []; os.makedirs(out, exist_ok=True)
    for k, im in enumerate(ims): Image.open(io.BytesIO(base64.b64decode(im['base64'] if isinstance(im, dict) else im))).convert('RGBA').save(os.path.join(out, f'f{k:02d}.png'))
    if ims: json.dump({**meta, 'action': action, 'seed': seed, 'n': len(ims)}, open(os.path.join(out, 'meta.json'), 'w'), ensure_ascii=False)
    return f"{os.path.relpath(out, SRC)} {s.get('status')} {len(ims)} {str(lr.get('detail') or '')[:120]}"
def run(jobs):
    b0 = left()
    if b0 < float(os.environ.get('PIXELLAB_FLOOR', '400')): sys.exit(f'남은 횟수 적음 {b0}')
    with ThreadPoolExecutor(6) as ex:
        for r in ex.map(lambda j: order(*j), jobs): print(r, flush=True)
    b1 = left(); print('쓴 횟수', b0 - b1, '남음', b1, '주문', len(jobs))
def srcdir(sp, m): return os.path.join(adir(sp), 'big', m) if '_s' in m else os.path.join(SRC, 'anim', f'{sp}_{ST}_{m}')
def pairs(sp, m):
    n = len(glob.glob(os.path.join(srcdir(sp, m), 'f[0-9]*.png'))); p = [(k, k + 1) for k in range(1, n - 1)]   # f00 = 원화(시트에 안 들어감)
    return p + [(n - 1, 1)] if m in LOOPS else p
def cmd_big(sp, ms, seeds):
    can = canvas(sp); run([(can, can, HB.order(sp, ST, m), 16, s, os.path.join(adir(sp), 'big', f'{m}_s{s}'), {'motion': m}) for m in ms for s in seeds])
def cmd_tween(sp, ms, seeds, only=None):
    jobs = []
    for m in ms:
        for i, j in only or pairs(sp, m):
            a, b = [Image.open(os.path.join(srcdir(sp, m), f'f{k:02d}.png')).convert('RGBA') for k in (i, j)]
            for s in seeds: jobs.append((a, b, f"{HB.H[sp]['who'][ST]} {HB.TWEEN[m.split('_')[0]]}. {HB.TKEEP}", 4, s, os.path.join(adir(sp), 'tween', m, f'{i:02d}-{j:02d}_s{s}'), {'from': i, 'to': j}))
    run(jobs)
# 장 이름(레시피): anim/<동작>/fNN · tween/<동작>/<앞>-<뒤>_s<씨앗>/fNN · big/<동작>_s<씨앗>/fNN
def path(sp, ref, st=None):
    return os.path.join(SRC, 'anim', f"{sp}_{st or ST}_{ref.split('/')[1]}", ref.split('/')[2] + '.png') if ref.startswith('anim/') else os.path.join(adir(sp, st), ref + '.png')
def cmd_recipe(sp):
    import numpy as np
    sys.path.insert(0, os.path.join(ROOT, 'tools')); import build_pixellab_motions as B
    f = os.path.join(adir(sp), 'recipe.json'); R = json.load(open(f)) if os.path.exists(f) else {'clips': {}}
    pfn = B.nearest(B.palette_of([os.path.join(SRC, f'{sp}_{s}.png') for s in ('baby', 'teen', 'adult')])); memo = {}
    def L(ref):
        if ref not in memo: memo[ref] = np.asarray(B.clean(Image.open(path(sp, ref)), pfn)).astype(int)
        return memo[ref]
    def D(x, y): u = (x[..., 3] > 0) | (y[..., 3] > 0); return np.abs(x - y).sum(-1)[u].mean()
    for m in ('idle', 'walk', 'hit', 'down'):
        if R['clips'].get(m, {}).get('hand') or not os.path.isdir(os.path.join(adir(sp), 'tween', m)): continue
        seq = []
        for i, j in pairs(sp, m):
            a, b = L(f'anim/{m}/f{i:02d}'), L(f'anim/{m}/f{j:02d}'); best = None
            for d in glob.glob(os.path.join(adir(sp), 'tween', m, f'{i:02d}-{j:02d}_s*')):
                for k in (1, 2, 3):   # 앞뒤 장에서 고르게 떨어져 있고(가운데), 무늬가 덜 튀는 장
                    ref = f'tween/{m}/{os.path.basename(d)}/f{k:02d}'; x = L(ref); q = D(a, x) + D(x, b) + 0.7 * abs(D(a, x) - D(x, b))
                    if best is None or q < best[0]: best = (q, ref)
            seq += [f'anim/{m}/f{i:02d}'] + ([best[1]] if best else [])
        if m not in LOOPS: seq.append(f'anim/{m}/f{pairs(sp, m)[-1][1]:02d}')
        R['clips'][m] = {'frames': seq}
    json.dump(R, open(f, 'w'), ensure_ascii=False, indent=1); print({k: len(v['frames']) for k, v in R['clips'].items()})
def cmd_sheet(sp, out, sc=1.0, per=12):
    R = json.load(open(os.path.join(adir(sp), 'recipe.json'))); rows = []
    for m, c in R['clips'].items():
        ims = [Image.open(path(sp, r)).convert('RGBA') for r in c['frames']]; bb = [i.getbbox() for i in ims]
        box = (min(b[0] for b in bb), min(b[1] for b in bb), max(b[2] for b in bb), max(b[3] for b in bb)); w, h = box[2] - box[0] + 3, box[3] - box[1] + 13
        for s in range(0, len(ims), per):
            row = Image.new('RGBA', (w * per, h), (235, 240, 230, 255)); d = ImageDraw.Draw(row)
            for k, im in enumerate(ims[s:s + per]):
                if c['frames'][s + k].startswith('tween'): d.rectangle([k * w, 0, k * w + w - 1, h - 1], fill=(255, 240, 190, 255))
                if c.get('hit') == s + k: d.rectangle([k * w, 0, k * w + w - 2, h - 1], outline=(255, 0, 0, 255))
                row.alpha_composite(im.crop(box), (k * w, 12)); d.text((k * w + 2, 0), f"{m if k == 0 else ''} {s + k}", fill=(200, 0, 0, 255))
            rows.append(row)
    W = max(r.width for r in rows); S = Image.new('RGBA', (W, sum(r.height for r in rows)), (235, 240, 230, 255)); y = 0
    for r in rows: S.alpha_composite(r, (0, y)); y += r.height
    S = S.resize((int(S.width * sc), int(S.height * sc)), Image.NEAREST); S.save(out); print(S.size)
if __name__ == '__main__':
    a = sys.argv[1:]; cmd, sp = a[0], a[1]
    seeds = lambda k: [int(x) for x in a[k].split(',')] if len(a) > k else [1, 2, 3]
    if cmd == 'big': cmd_big(sp, a[2].split(','), seeds(3))
    elif cmd == 'tween': cmd_tween(sp, a[2].split(','), seeds(3), [tuple(map(int, x.split('-'))) for x in a[4].split(',')] if len(a) > 4 else None)
    elif cmd == 'recipe': cmd_recipe(sp)
    elif cmd == 'sheet': cmd_sheet(sp, a[2], float(a[3]) if len(a) > 3 else 1.0)
