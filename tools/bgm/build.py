"""사용: python tools/bgm/build.py [곡이름 ...]  → public/assets/bgm/<이름>.ogg + data/bgm.json 의 길이 갱신, 미리듣기는 --draft 폴더."""
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from tracks import TRACKS
from synth import write_wav, encode_ogg, SR
import numpy as np

root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
out = os.path.join(root, 'public', 'assets', 'bgm')
draft = os.environ.get('BGM_DRAFT', '/workspace/cd-dot/research/bgm-draft')
os.makedirs(out, exist_ok=True); os.makedirs(draft, exist_ok=True)
want = set(a for a in sys.argv[1:])
info = {}
for (name, fn, ko, src) in TRACKS:
    if want and name not in want:
        continue
    t0 = time.time()
    tr, opt = fn()
    wav = os.path.join(draft, name + '.wav')
    tr.finish(wav, target_lufs=-21.0, echo=opt.get('echo'))
    ogg = os.path.join(out, name + '.ogg')
    encode_ogg(wav, ogg, 1)
    info[name] = dict(seconds=round(tr.seconds, 3), bytes=os.path.getsize(ogg))
    print(f"{name:10s} {tr.seconds:6.2f}s {os.path.getsize(ogg)/1024:6.0f}KB  ({time.time()-t0:.1f}s)", flush=True)
json.dump(info, open(os.path.join(draft, 'build-info.json'), 'a' if False else 'w'), ensure_ascii=False, indent=1)
