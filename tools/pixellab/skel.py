# PixelLab 뼈대 동작(animate-with-skeleton-v3): 뼈 자세로 몸을 다시 그림 → 다리 교차·과장·넘어짐을 정확히 시킬 수 있고 효과를 덧그리지 않음.
# 1) python3 skel.py rig  <종>                  : 원본에 뼈 세우기(estimate-custom-skeleton) → spirit_skel/<종>/rig.json
# 2) python3 skel.py write <종> <동작> <장수> [씨앗] : 글로 쓴 동작(write_motion_frames) → spirit_skel/<종>/<동작>_w<씨앗>/
# 3) python3 skel.py pose  <종> <이름> <keypoints.json> [씨앗] : 직접 만든 뼈 자세들로 → spirit_skel/<종>/<이름>/
import sys, os, json, base64, io, time
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'art-src', 'gemini_dot'); OUT = os.path.join(SRC, 'spirit_skel')
API = 'https://api.pixellab.ai/v2'
TOK = os.environ.get('PIXELLAB_API_TOKEN') or open('/home/claude/plab/.token').read().strip()
C = 192   # 캔버스(앞으로 내딛기·넘어짐 자리)
def req(method, path, body=None):
    import urllib.request, urllib.error, random
    for k in range(12):
        r = urllib.request.Request(API + path, method=method, data=json.dumps(body).encode() if body else None,
                                   headers={'Authorization': 'Bearer ' + TOK, 'Content-Type': 'application/json'})
        try:
            with urllib.request.urlopen(r, timeout=180) as f: return json.loads(f.read())
        except urllib.error.HTTPError as e:
            msg = e.read().decode()[:400]
            if e.code not in (429, 502, 503) or k == 11: raise RuntimeError(f'{e.code} {msg}')
            time.sleep(15 + 10 * k + random.random() * 10)
def wait(jid):
    for _ in range(120):
        time.sleep(6); s = req('GET', f'/background-jobs/{jid}')
        if s.get('status') in ('completed', 'failed', 'error'): return s
    return s
def b64(im): buf = io.BytesIO(); im.save(buf, 'PNG'); return base64.b64encode(buf.getvalue()).decode()
def canvas(sp):
    src = Image.open(os.path.join(SRC, f'spirit-{sp}.png')).convert('RGBA'); src = src.crop(src.getbbox())
    can = Image.new('RGBA', (C, C), (0, 0, 0, 0)); ox = int(C * 0.40 - src.width / 2); oy = C - src.height - 10
    can.alpha_composite(src, (ox, oy)); return can, (ox, oy)
from spirit_skel_spec import DESC
def rig(sp):
    can, off = canvas(sp); d = os.path.join(OUT, sp); os.makedirs(d, exist_ok=True); can.save(os.path.join(d, 'first.png'))
    j = req('POST', '/estimate-custom-skeleton', {'images': [{'type': 'base64', 'base64': b64(can), 'format': 'png'}], 'description': DESC[sp][0],
                                                  'action': 'walk, attack, get hit, fall down', 'direction': 'east', 'view': 'side'})
    s = wait(j['background_job_id']); lr = s.get('last_response') or {}
    json.dump({'rig': lr.get('rig'), 'kind': lr.get('kind'), 'frame0': (lr.get('frames') or [None])[0], 'offset': off}, open(os.path.join(d, 'rig.json'), 'w'), ensure_ascii=False, indent=1)
    print(sp, s.get('status'), lr.get('kind'), len(lr.get('rig') or []))
def kp0(R):
    f = R['frame0']; return f['keypoints'] if isinstance(f, dict) and 'keypoints' in f else f
def animate(sp, name, action, keypoints=None, nwrite=None, seed=0):
    d = os.path.join(OUT, sp); R = json.load(open(os.path.join(d, 'rig.json'))); can = Image.open(os.path.join(d, 'first.png'))
    out = os.path.join(d, name)
    if os.path.exists(os.path.join(out, 'meta.json')): print(sp, name, '있음'); return
    body = {'description': DESC[sp][0], 'action': action, 'direction': 'east', 'view': 'side', 'first_frame': {'type': 'base64', 'base64': b64(can), 'format': 'png'},
            'first_frame_keypoints': kp0(R), 'rig': R['rig'], 'template_id': 'dog' if R['kind'] == 'four-legged' else 'mannequin', 'seed': seed, 'no_background': True}
    if keypoints is not None: body['keypoints'] = keypoints
    else: body['write_motion_frames'] = nwrite
    bal0 = req('GET', '/balance')['subscription']['generations']
    j = req('POST', '/animate-with-skeleton-v3', body); s = wait(j['background_job_id']); lr = s.get('last_response') or {}
    os.makedirs(out, exist_ok=True)
    ims = lr.get('images') or []
    for i, im in enumerate(ims):
        data = im.get('base64') if isinstance(im, dict) else im
        Image.open(io.BytesIO(base64.b64decode(data))).convert('RGBA').save(os.path.join(out, f'f{i:02d}.png'))
    bal1 = req('GET', '/balance')['subscription']['generations']
    json.dump({'action': action, 'seed': seed, 'status': s.get('status'), 'detail': str(lr.get('detail') or '')[:300], 'keypoints': lr.get('keypoints') or keypoints,
               'motion_label': lr.get('motion_label'), 'used': bal0 - bal1, 'n': len(ims)}, open(os.path.join(out, 'meta.json'), 'w'), ensure_ascii=False)
    print(sp, name, s.get('status'), 'frames', len(ims), 'used', bal0 - bal1, 'left', bal1, str(lr.get('detail') or '')[:200])
if __name__ == '__main__':
    cmd, sp = sys.argv[1], sys.argv[2]
    if cmd == 'rig': rig(sp)
    elif cmd == 'write':
        act, n = sys.argv[3], int(sys.argv[4]); seed = int(sys.argv[5]) if len(sys.argv) > 5 else 1
        animate(sp, f'{act.split(":")[0]}_w{seed}', act.split(':', 1)[-1], nwrite=n, seed=seed)
    elif cmd == 'pose':
        nm, kf = sys.argv[3], sys.argv[4]; seed = int(sys.argv[5]) if len(sys.argv) > 5 else 1
        k = json.load(open(kf)); animate(sp, nm, k['action'], keypoints=k['keypoints'], seed=seed)
