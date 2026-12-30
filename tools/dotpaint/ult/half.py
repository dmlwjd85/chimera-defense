"""덱 대결(하늘섬)용 반 크기 필살기 그림: 열 마리가 한 화면에서 싸우므로 그림을 반으로 줄여 기억을 아낌(종마다 16MB → 4MB 안팎).
쓰는 법: python3 tools/dotpaint/ult/half.py → public/assets/pro/fx/<종>.webp + src/scenes/pro/fxMeta.js
연전도 그림 기억이 작은 기기에서는 이 반쪽 그림을 씀(scenes/fxSheet.js). 보스 이펙트를 바꿨으면:
  python3 tools/dotpaint/ult/half.py boss → public/assets/fx/bossart/m/<보스>.webp + src/scenes/bossFxHalf.js
진키메라 아우라(aura.py)를 바꿨으면: python3 tools/dotpaint/ult/half.py true"""
import json, os, re, subprocess, sys
import numpy as np, cv2
from PIL import Image
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..')); TRUE = sys.argv[1:2] == ['true']; BOSS = TRUE or sys.argv[1:2] == ['boss']; OUT = R + ('/public/assets/fx/bossart/m' if BOSS else '/public/assets/pro/fx'); os.makedirs(OUT, exist_ok=True)
M = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"import m from '{R}/src/scenes/bossFxMeta.js';console.log(JSON.stringify(Object.fromEntries(Object.entries(m).filter(([k])=>{'k.startsWith(`true_`)' if TRUE else 'k.startsWith(`ult_`)!==' + ('true' if BOSS else 'false')}))))"]))
meta = {}      # true = 진키메라 아우라(true_*)만 다시 만들고 나머지 보스 칸은 그대로 둠
if TRUE: s_ = open(R + '/src/scenes/bossFxHalf.js').read(); meta = json.loads(s_[s_.index('{'):s_.rindex('}') + 1])
for kind, E in M.items():
    im = np.array(Image.open(f"{R}/public/assets/fx/bossart/{kind}.{'png' if BOSS and not kind.startswith('true_') else 'webp'}").convert('RGBA')).astype(np.float32); cells = []
    for name, e in E.items():
        for i, (x, y, w, h, l, t) in enumerate(e[3]):
            pl, pt = l % 2, t % 2; W, H = (w + pl + 1) // 2 * 2, (h + pt + 1) // 2 * 2; c = np.zeros((H, W, 4), np.float32); c[pt:pt + h, pl:pl + w] = im[y:y + h, x:x + w]; a = c[..., 3:] / 255; c[..., :3] *= a; s = c.reshape(H // 2, 2, W // 2, 2, 4).mean((1, 3)); al = s[..., 3:] / 255; s[..., :3] = np.where(al > 0, s[..., :3] / np.maximum(al, 1e-4), 0); cells.append((name, i, np.clip(s + .5, 0, 255).astype(np.uint8), (l - pl) // 2, (t - pt) // 2))
    x = y = r = 0; SW = 1024; at = {}
    for k, (name, i, c, l, t) in sorted(enumerate(cells), key=lambda q: -q[1][2].shape[0]):
        h, w = c.shape[:2]
        if x + w > SW: x, y, r = 0, y + r + 1, 0
        at[(name, i)] = [x, y, w, h, l, t]; c_ = (x, y); cells[k] = (*cells[k], c_); x += w + 1; r = max(r, h)
    S = np.zeros((y + r, SW, 4), np.uint8)
    for name, i, c, l, t, (x, y) in cells: S[y:y + c.shape[0], x:x + c.shape[1]] = c
    id_ = kind if BOSS else kind[4:]; Image.fromarray(S).save(f'{OUT}/{id_}.webp', quality=70 if TRUE else 88, method=6, alpha_quality=70 if TRUE else 92)
    meta[id_] = {n: [e[0], e[1], e[2], [at[(n, i)] for i in range(len(e[3]))], *e[4:]] for n, e in E.items()}      # e[0]·e[1] = 원래 칸 너비 반(= 반 크기 그림의 칸 너비)
    print(id_, S.shape, os.path.getsize(f'{OUT}/{id_}.webp') // 1024, 'KB', flush=True)
open(R + ('/src/scenes/bossFxHalf.js' if BOSS else '/src/scenes/pro/fxMeta.js'), 'w').write('// tools/dotpaint/ult/half.py가 씀: [칸 너비, 칸 높이, 한 장 ms, 장들[x,y,w,h,왼쪽,위], 배율, 놓는 점 x, y]\nexport default ' + json.dumps(meta, separators=(',', ':')) + ';\n')
