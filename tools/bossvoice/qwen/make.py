"""보스 목소리 만들기(Qwen3-TTS). 목소리 창고(voice-studio)의 도구를 빌려 씀: VS=<voice-studio 폴더> ~/.voice-studio/v/bin/python tools/bossvoice/qwen/make.py <차례> …
  design <보스>[_shout] [씨앗] [몇 개]   글로 새 목소리를 디자인 → 작업/try/<보스>-<씨앗>-<번호>.wav (사람이 들어 보고 고르는 것이 가장 좋음)
  adopt <보스>[_shout] <wav>     고른 목소리를 본보기로 저장소에 둠(art-src/voice/boss/, 읽은 글은 refs.json). 낮게 으르렁거린 것과 크게 외친 것 하나씩
  say [보스…]                    본보기 목소리로 여섯 줄씩 녹음(TAKES=3, 등장·필살기는 두 본보기로) → 작업/takes
  mix [보스…]                    괴물 목소리로 다듬음(wild.py, tone.json) → 작업/mix
  tag [보스…]                    소리 알아맞히는 모델로 포효·으르렁·고함에 가까운지 잼
  pick [보스…]                   가장 사나운 것부터 받아써 보고 말이 또렷하면 골라 public/assets/sfx/voice/boss/vo_<보스>_<때>.mp3/.ogg 로
글은 public/data/text.json 의 bossVo.* 그대로. 작업 폴더는 WORK(기본 ~/.voice-studio/boss)"""
import ctypes, gc, glob, json, os, re, subprocess, sys, zlib
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + '/../../..'); sys.path[:0] = [HERE, os.path.join(os.environ['VS'], 'scripts')]
import numpy as np, soundfile as sf, studio as U, wild as W
from voices import V, LOUD
WORK = os.path.expanduser(os.environ.get('WORK', '~/.voice-studio/boss')); REF = ROOT + '/art-src/voice/boss'; OUT = ROOT + '/public/assets/sfx/voice/boss'; KIND = ('enter', 'ult', 'down', 't1', 't2', 't3'); TONE = json.load(open(HERE + '/tone.json')); TEXT = json.load(open(REF + '/refs.json', encoding='utf8')) if os.path.exists(REF + '/refs.json') else {}
NAME = {'mini': 'miniboss'}; ID = lambda b: {'mini': 'miniboss', 'overlord': 'overlord', 'destroyer': 'destroyer'}.get(b, 'boss_' + b); LONG = dict(enter=4.8, ult=2.7, down=4.4, t1=4., t2=4., t3=4.)
T = json.load(open(ROOT + '/public/data/text.json', encoding='utf8')); D = lambda k: os.makedirs(f'{WORK}/{k}', exist_ok=True) or f'{WORK}/{k}'
SHOUT = lambda f: os.path.basename(f).split('.')[1] in ('shout', *os.environ.get('SHOUTS', '').split())      # 외치는 본보기로 뽑은 소리
line = lambda b, k: T[f'bossVo.{ID(b)}.{k}']
def read_as(b, k):      # 읽을 글: 줄임표는 쉼으로, 필살기는 힘껏 외치게
    t = re.sub(r'[~～]+([.!?]?)', lambda m: m[1] or '...', line(b, k).replace('…?', '?').replace('…', '... ')); return ' '.join((t.replace('!', '!!') if k == 'ult' else t).split())
def design(b, seed=1, n=4):
    import torch
    m = U.tts('design'); torch.manual_seed(int(seed) * 1000 + len(b)); d, t = LOUD.get(b[:-6]) or V[b[:-6]] if b.endswith('_shout') else V[b]
    for i, w in enumerate(U.speak(m, [t] * int(n), styles=[d] * int(n), cap=int(12.5 * (3 + len(t) * .34)))): f = f"{D('try')}/{b}-{seed}-{i}.wav"; sf.write(f, w, U.SR); print(f, f'{len(w) / U.SR:.1f}초 높이 {U.pitch(w)[0]}Hz 거침 {W.rough(w):.1f}')
def ogg(x, f, q=3): r = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(U.SR), '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', str(q), 'file:' + f], input=x.astype('float32').tobytes(), capture_output=True); assert not r.returncode, r.stderr
def adopt(b, wav): os.makedirs(REF, exist_ok=True); ogg(U.tidy(U.read(wav), tail=.3)[0], f'{REF}/{b}.ogg', 6)      # b = boar(으르렁) 또는 boar_shout(외침)
def say(*B):      # 으르렁거리는 본보기로 여섯 줄 모두, 외치는 본보기로 등장·필살기를 한 번 더
    import torch
    J = [(b, k, f"{D('takes')}/{b}_{k}.{r}.{n}.wav", n, r) for b in B or V for k in KIND for r in ('growl', 'shout')[:2 if k in ('enter', 'ult') else 1] for n in range(int(os.environ.get('TAKES', 3)))]; J = sorted([j for j in J if not os.path.exists(j[2])], key=lambda j: (j[3], len(line(*j[:2])))); m = U.tts('base'); P = {}
    for i in range(0, len(J), 8):
        c = J[i:i + 8]; torch.manual_seed(zlib.crc32((os.path.basename(c[0][2]) + str(i)).encode()) % 2 ** 31)
        for b, _, _, _, r in c: q = b + ('_shout' if r == 'shout' else ''); P[b, r] = P.get((b, r)) or m.create_voice_clone_prompt(ref_audio=(U.read(f'{REF}/{q}.ogg'), U.SR), ref_text=TEXT[q])[0]
        L = [read_as(j[0], j[1]) for j in c]
        for j, w in zip(c, U.speak(m, L, prompts=[P[j[0], j[4]] for j in c], cap=int(12.5 * (3 + max(map(len, L)) * .5)))): sf.write(j[2], w, U.SR)
        gc.collect(); ctypes.CDLL('libc.so.6').malloc_trim(0); print(f'{i + len(c)}/{len(J)}', flush=True)      # 메모리가 불어나 모델이 밀려나면 아주 느려짐
def short(x, longest):      # 말 사이의 긴 쉼을 줄임
    n = int(.02 * U.SR); e = np.sqrt(np.convolve(x ** 2, np.ones(n) / n, 'same')); q = np.r_[0, (e < e.max() * .02).astype(int), 0]; s, t = np.nonzero(np.diff(q) == 1)[0], np.nonzero(np.diff(q) == -1)[0]; k = int(longest * U.SR); keep = np.ones(len(x), bool)
    for a, b in zip(s, t):
        if b - a > k: keep[a + k // 2:b - k // 2] = False
    return x[keep]
def aim(b, k, f, x):      # 쓰러질 때는 덜 으르렁. 몸집(울림통)은 보스마다 늘 같게, 목소리 높이는 줄마다 재어 그 보스의 높이로
    p = dict(TONE[b]); lo, hi = p.pop('hz'); st = p.pop('size'); t = hi if k == 'ult' or SHOUT(f) else lo * (1.15 if k == 'enter' else 1); q = U.pitch(x)[0] or t; p['gr'] *= .75 if k == 'down' else 1; return dict(p, st=st, hold=float(np.clip(12 * np.log2(t / q) * .88 - st, -7, 3)))
def mix(*B):
    note = WORK + '/mixed.json'; seen = json.load(open(note)) if os.path.exists(note) else {}
    for f in sorted(glob.glob(D('takes') + '/*.wav')):
        n = os.path.basename(f); b, k = n.split('.')[0].split('_'); g = f"{D('mix')}/{n}"
        if B and b not in B or os.path.exists(g) and os.path.getmtime(g) > os.path.getmtime(f) and seen.get(n) == TONE[b]: continue
        x = short(U.tidy(U.read(f))[0], .34); p = aim(b, k, f, x); p['tempo'] *= min(1.22, max(1, len(x) / U.SR / p['tempo'] / LONG[k]))      # 너무 긴 줄은 조금 빠르게
        sf.write(g, U.tidy(W.monster(x, **p), tail=.2)[0], U.SR); seen[n] = TONE[b]; json.dump(seen, open(note, 'w'))
KEY = lambda f: f'{os.path.basename(f)}@{os.path.getmtime(f):.0f}'
WILD, FAKE = ['Roar', 'Growling', 'Bellow', 'Grunt', 'Shout', 'Yell', 'Roaring cats (lions, tigers)', 'Groan', 'Screaming'], ['Scrape', 'Zipper (clothing)', 'Crackle', 'Speech synthesizer', 'Distortion', 'Rub']
def tag(*B):      # 소리 알아맞히는 모델(AST, 527가지 소리)이 듣기에 포효·으르렁·고함에 얼마나 가깝고, 긁는 소리·기계 소리로 들리지는 않는지
    import scipy.signal as sg, torch
    from huggingface_hub import snapshot_download
    from transformers import ASTFeatureExtractor, ASTForAudioClassification
    d = snapshot_download('MIT/ast-finetuned-audioset-10-10-0.4593', local_dir=U.HOME + '/m/ast', ignore_patterns=['*.bin']); E, m = ASTFeatureExtractor.from_pretrained(d), ASTForAudioClassification.from_pretrained(d).eval(); N = {v: int(k) for k, v in m.config.id2label.items()}
    note = WORK + '/tags.json'; H = json.load(open(note)) if os.path.exists(note) else {}; F = [f for f in sorted(glob.glob(D('mix') + '/*.wav')) if (not B or os.path.basename(f).split('_')[0] in B) and KEY(f) not in H]
    for i in range(0, len(F), 6):
        c = F[i:i + 6]
        with torch.no_grad(): P = torch.sigmoid(m(**E([sg.resample_poly(U.read(f), 2, 3).astype(np.float32) for f in c], sampling_rate=16000, return_tensors='pt')).logits).numpy() * 100
        for f, q in zip(c, P): H[KEY(f)] = [round(float(q[[N[k] for k in K]].sum()), 1) for K in (WILD, FAKE)]
        json.dump(H, open(note, 'w'))
def pick(*B):
    F = [f for f in sorted(glob.glob(D('mix') + '/*.wav')) if not B or os.path.basename(f).split('_')[0] in B]; note = WORK + '/heard.json'; H = json.load(open(note)) if os.path.exists(note) else {}; G = json.load(open(WORK + '/tags.json')); X = {f: U.read(f) for f in F}; I = {}
    for f in F: b, k = os.path.basename(f).split('.')[0].split('_'); g, q = G[KEY(f)]; I.setdefault((b, k), []).append((round(min(g, 40) - 1.3 * q + .8 * W.rough(X[f]), 1), f))
    left = {k: sorted(v, reverse=True) for k, v in I.items()}; best = {}
    while True:      # 사나운 것부터 받아써 보고, 말이 흐린 만큼(8%를 넘는 몫) 깎음. 남은 것이 지금 고른 것을 못 이기면 그만
        ask = [(k, v[0]) for k, v in left.items() if v and v[0][0] > best.get(k, (-1e9,))[0]]
        if not ask: break
        new = [(KEY(f), X[f], line(*k)) for k, (_, f) in ask if KEY(f) not in H]
        for i in range(0, len(new), 40): H.update(U.hear(new[i:i + 40])); json.dump(H, open(note, 'w'))
        for k, (s, f) in ask: left[k].pop(0); e = H[KEY(f)]; best[k] = max(best.get(k, (-1e9,)), (round(s - 1.2 * max(0, e - 8) - (60 if e > 20 else 0), 1), e, f))
    for (b, k), (s, e, f) in sorted(best.items()): g = f'{OUT}/vo_{NAME.get(b, b)}_{k}'; U.save(X[f], g + '.mp3', 64); ogg(X[f], g + '.ogg'); print(f'{b}_{k} 틀림 {e}% 사나움 {G[KEY(f)][0]} 기계 {G[KEY(f)][1]} 점수 {s} {len(X[f]) / U.SR:.1f}초 {os.path.basename(f)}')
if __name__ == '__main__': globals()[sys.argv[1]](*sys.argv[2:])
