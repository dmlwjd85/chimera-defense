# 전투 효과음을 실제 녹음(CC0)으로: 원본에서 한 번 나는 소리만 잘라 짧게 다듬고, 바꾸는 plink 소리와 같은 세기로 맞춤.
# 원본(내려받기만 하면 됨, 저장소에는 안 넣음):
#   BigSoundBank.com(CC0)  https://bigsoundbank.com/UPLOAD/ogg/<번호>.ogg  → <SRC>/bsb/<번호>.ogg
#   OpenGameArt.org(CC0, rubberduck): 80-cc0-rpg-sfx · 75-cc0-breaking-falling-hit-sfx · 100-cc0-metal-and-wood-sfx · 40-cc0-water-splash-slime-sfx (zip 풀어서 <SRC>/<이름>/)
# 쓰는 법: python3 tools/build_real_sfx.py <SRC 폴더>   → public/assets/sfx/real/*.ogg, SOURCES.txt
import sys, os, subprocess, numpy as np

SR = 48000
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'public', 'assets', 'sfx', 'real')
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser('~/sfx_src')
OGA = {'rpg': '80-cc0-rpg-sfx', 'bfh': '75-cc0-breaking-falling-hit-sfx', 'mw': '100-cc0-metal-and-wood-sfx', 'wet': '40-cc0-water-splash-slime-sfx'}

# 소리 이름: (바꾼 plink 소리의 세기(가장 센 0.1초 RMS, 그 파일은 지움), 세기 보정 dB, 최대 길이 초, [(원본, 시작 초 또는 None=처음 소리, 표시)])
SPEC = {
    'hit':    (0.137, -1, 0.16, [('bsb/0444', 4.26, 'BSB #0444 Punch #2'), ('bsb/0444', 5.31, 'BSB #0444 Punch #2'), ('bsb/0444', 6.41, 'BSB #0444 Punch #2'), ('bsb/2463', None, 'BSB #2463 Punch #8')]),
    'slam':   (0.2931, 0, 0.34, [('bfh/bfh1_hit_02', None, 'OGA 75 CC0 breaking/falling/hit bfh1_hit_02'), ('bfh/bfh1_hit_07', None, 'OGA bfh1_hit_07')]),
    'slash':  (0.18, -1, 0.24, [('bsb/1795', None, 'BSB #1795 Whoosh #3'), ('bsb/1796', None, 'BSB #1796 Whoosh #4'), ('bsb/0128', None, 'BSB #0128 Sword Through the Air')]),
    'shoot':  (0.1384, -2, 0.12, [('bsb/0572', 6.57, 'BSB #0572 Whoosh #1'), ('bsb/0572', 7.57, 'BSB #0572 Whoosh #1'), ('bsb/0572', 8.58, 'BSB #0572 Whoosh #1')]),
    'hurt':   (0.1229, -1, 0.14, [('bsb/0806', 0.08, 'BSB #0806 Punch #3'), ('bsb/0806', 3.21, 'BSB #0806 Punch #3'), ('bsb/0806', 4.40, 'BSB #0806 Punch #3')]),
    'down':   (0.1704, 0, 0.45, [('bsb/2452', None, 'BSB #2452 Body Fall #1'), ('bsb/2454', None, 'BSB #2454 Body fall #3')]),
    'clash':  (0.1833, 0, 0.3, [('rpg/blade_01', None, 'OGA 80 CC0 RPG SFX blade_01'), ('bfh/bfh1_metal_hit_02', None, 'OGA bfh1_metal_hit_02')]),
    'dodge':  (0.1096, -2, 0.14, [('bsb/0573', 8.25, 'BSB #0573 Whoosh #2'), ('bsb/0573', 2.55, 'BSB #0573 Whoosh #2')]),
    'shatter': (0.13, 0, 0.5, [('bfh/bfh1_glass_breaking_01', None, 'OGA bfh1_glass_breaking_01'), ('bfh/bfh1_glass_breaking_02', None, 'OGA bfh1_glass_breaking_02')]),
    'matBone':  (0.137, -3, 0.12, [('bsb/0596', 3.88, 'BSB #0596 Bones cracking #1'), ('bsb/0596', 6.97, 'BSB #0596 Bones cracking #1')]),
    'matStone': (0.137, -3, 0.2, [('rpg/stones_01', None, 'OGA stones_01'), ('bfh/bfh1_rock_hit_01', None, 'OGA bfh1_rock_hit_01')]),
    'matMetal': (0.137, -4, 0.2, [('mw/metal_hit_01', None, 'OGA 100 CC0 metal and wood metal_hit_01'), ('bfh/bfh1_metal_hit_04', None, 'OGA bfh1_metal_hit_04')]),
    'matSoft':  (0.137, -3, 0.22, [('wet/slime_02', None, 'OGA 40 CC0 water/splash/slime slime_02'), ('wet/slime_04', None, 'OGA slime_04')]),
    'slimeSplit': (0.2556, -2, 0.4, [('wet/slime_03', None, 'OGA slime_03')]),
    'slimeReform': (0.2302, 0, 0.4, [('wet/slime_05', None, 'OGA slime_05')]),
    'swallow': (0.1596, 0, 0.45, [('rpg/creature_slime_01', None, 'OGA creature_slime_01')]),
    'weak':   (0.2752, 0, 0.4, [('rpg/creature_slime_03', None, 'OGA creature_slime_03')]),
    'coin':   (0.1174, 0, 0.35, [('rpg/item_coins_01', None, 'OGA item_coins_01')]),
}


def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def path_of(ref):
    kind, name = ref.split('/', 1)
    return os.path.join(SRC, 'bsb' if kind == 'bsb' else OGA[kind], name + '.ogg')


def onset(a, start):
    """start 근처(없으면 처음)에서 소리가 처음 커지는 곳(최댓값의 -18dB) 바로 앞."""
    i0 = int((start or 0) * SR) - (int(0.04 * SR) if start else 0)
    i0 = max(0, i0)
    x = np.abs(a[i0:i0 + int(0.6 * SR)])
    thr = x.max() * 10 ** (-18 / 20)   # 옷 스치는 소리 같은 앞소리는 건너뜀
    k = int(np.argmax(x > thr))
    return max(0, i0 + k - int(0.004 * SR))


def punch_rms(a):
    """가장 센 0.1초의 세기(귀에 들리는 때림 세기)."""
    w = int(0.1 * SR)
    if len(a) <= w: return float(np.sqrt((a ** 2).mean()) + 1e-9)
    c = np.concatenate([[0], np.cumsum(a.astype(np.float64) ** 2)])
    return float(np.sqrt((c[w:] - c[:-w]).max() / w) + 1e-9)


def cut(a, start, maxlen):
    i = onset(a, start)
    x = a[i:i + int(maxlen * SR)].copy()
    # 끝 30% 부드럽게 줄이고, 시작 2ms 페이드인(딸깍 소리 막기)
    n = len(x); f = max(1, int(n * 0.3)); x[-f:] *= np.linspace(1, 0, f) ** 1.5
    fi = min(n, int(0.002 * SR)); x[:fi] *= np.linspace(0, 1, fi)
    return x


os.makedirs(OUT, exist_ok=True)
lines = ['전투 효과음 실제 녹음(real/*.ogg) 출처 — 모두 CC0(퍼블릭 도메인). 한 번 나는 소리만 잘라 짧게 다듬고 바꾼 plink 소리와 세기를 맞춤.',
         '만든 도구: tools/build_real_sfx.py. BigSoundBank.com(CC0) · OpenGameArt.org rubberduck CC0 묶음 4개.', '']
files = {}
for name, (ref, gain, maxlen, srcs) in SPEC.items():
    target = ref * 10 ** (gain / 20)
    files[name] = []
    for k, (src, start, label) in enumerate(srcs, 1):
        x = cut(load(path_of(src)), start, maxlen)
        x *= target / punch_rms(x)
        pk = np.abs(x).max()
        if pk > 0.95: x *= 0.95 / pk
        out = os.path.join(OUT, f'{name}_{k}.ogg')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', '4', out], input=x.astype(np.float32).tobytes(), check=True)
        files[name].append(f'real/{name}_{k}')
        lines.append(f'{name}_{k}.ogg  ← {label}' + (f' ({start:.2f}초)' if start else ''))
        print(f'{name}_{k}: {len(x) / SR:.2f}s peak {np.abs(x).max():.2f}')
open(os.path.join(OUT, 'SOURCES.txt'), 'w').write('\n'.join(lines) + '\n')
import json
print(json.dumps(files, ensure_ascii=False))
