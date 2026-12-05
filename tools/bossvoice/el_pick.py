"""ElevenLabs 보스 대사 고르기·다듬기 (2026-12-06).
/tmp/elv/lines/<짧은이름>_<때>.<0|1>.mp3 두 후보를 음성 인식으로 들어 대사와 가장 맞고 되풀이가 없는 것을 고른 뒤,
앞뒤 침묵을 자르고 긴 쉼을 줄이고 보스별 울림을 얹어 /tmp/voice/out/vo_<짧은이름>_<때>.mp3/.ogg 로 낸다.
쓰기: python3 -I tools/bossvoice/el_pick.py [짧은이름 ...]"""
import sys, json, re, subprocess, difflib, pathlib
import numpy as np
sys.path.insert(0, '/tmp/elv')
from spec import B, KINDS
from faster_whisper import WhisperModel
ROOT = pathlib.Path(__file__).resolve().parents[2]
T = json.load(open(ROOT / 'public/data/text.json'))
FX = {   # 진짜 목소리라 가볍게: 공간감만
 'frost': 'aecho=0.8:0.7:90|210|380:0.32|0.22|0.12',
 'shadow': 'aecho=0.8:0.6:60:0.2',
 'lava': 'asetrate=44100*0.94,aresample=44100,aecho=0.8:0.7:60:0.18',
 'gate': 'chorus=0.7:0.9:40|55:0.5|0.4:0.25|0.3:2|1.5',
 'overlord': 'aecho=0.8:0.7:70|140:0.25|0.14',
 'knight': 'aecho=0.8:0.6:50:0.12',
 'lich': 'aecho=0.8:0.6:45:0.12',
}
m = WhisperModel('small', device='cpu', compute_type='int8')
def load(f):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32)
han = lambda s: re.sub(r'[^가-힣]', '', s)
def score(f, want):
    a = load(f); segs, _ = m.transcribe(a, language='ko', vad_filter=False)
    txt = ''.join(s.text for s in segs); h, w = han(txt), han(want)
    sim = difflib.SequenceMatcher(None, h, w).ratio()
    rep = max(0, len(h) / max(1, len(w)) - 1.6)   # 대사보다 훨씬 길면 되풀이
    return sim - rep - 0.01 * len(a) / 16000, txt, len(a) / 16000
out = pathlib.Path('/tmp/voice/out'); out.mkdir(parents=True, exist_ok=True)
report = {}
for k in (sys.argv[1:] or list(B)):
    eid = B[k][1]
    for kd in KINDS:
        want = T[f'bossVo.{eid}.{kd}']
        cands = sorted(pathlib.Path('/tmp/elv/lines').glob(f'{k}_{kd}.*.mp3'))
        if not cands: print('없음', k, kd); continue
        sc = [(score(str(c), want), c) for c in cands]
        (best, txt, dur), pick = max(sc, key=lambda x: x[0][0])
        report[f'{k}_{kd}'] = {'pick': pick.name, 'score': round(best, 2), 'asr': txt.strip(), 'want': want, 'dur': round(dur, 2)}
        fx = FX.get(k, '')
        af = ('silenceremove=start_periods=1:start_threshold=-45dB,'
              'silenceremove=stop_periods=-1:stop_duration=0.35:stop_threshold=-45dB,'
              + (fx + ',' if fx else '') +
              'areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,'
              'afade=t=in:d=0.02,apad=pad_dur=0.15,loudnorm=I=-16:TP=-1.5')
        for ext, codec in (('mp3', ['-c:a', 'libmp3lame', '-b:a', '64k']), ('ogg', ['-c:a', 'libvorbis', '-q:a', '3'])):
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(pick), '-af', af, '-ar', '24000', '-ac', '1', *codec, str(out / f'vo_{k}_{kd}.{ext}')], check=True)
        print(k, kd, report[f'{k}_{kd}']['score'], pick.name, '|', txt.strip()[:40], flush=True)
json.dump(report, open('/tmp/elv/pick_report.json', 'w'), ensure_ascii=False, indent=1)
