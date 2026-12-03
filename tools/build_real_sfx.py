# 효과음을 모두 실제 녹음(CC0)으로(1차 전투, 2차 마법·영물·메뉴): 원본에서 한 번 나는 소리만 잘라 짧게 다듬고, 바꾸는 plink 소리와 같은 세기로 맞춤.
# 원본(내려받기만 하면 됨, 저장소에는 안 넣음):
#   BigSoundBank.com(CC0)  https://bigsoundbank.com/UPLOAD/ogg/<번호>.ogg  → <SRC>/bsb/<번호>.ogg
#   OpenGameArt.org(CC0, rubberduck): 80-cc0-rpg-sfx · 75-cc0-breaking-falling-hit-sfx · 100-cc0-metal-and-wood-sfx · 40-cc0-water-splash-slime-sfx (zip 풀어서 <SRC>/<이름>/)
#   Kenney Music Jingles(CC0): public/assets/sfx/win·lose 그대로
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

# 2차(2026-12-03): 마법·영물·키메라 탄생·메뉴·알림 소리. 다섯째 칸 = 더 다듬기 {'lp': 높은 소리 깎기 Hz, 'fade': 시작 페이드인 초}
SPEC2 = {
    'click':     (0.1253, -2, 0.08, [('bsb/0613', 0.29, 'BSB #0613 Pen click')]),
    'menuOpen':  (0.1679, -2, 0.35, [('bsb/0164', None, 'BSB #0164 Turned Page')]),
    'menuClose': (0.1602, -2, 0.25, [('bsb/1411', None, 'BSB #1411 Closed book #2')]),
    'page':      (0.1122, -2, 0.4, [('bsb/2212', 0.21, 'BSB #2212 Pages that Turn #5')]),
    'done':      (0.1734, 0, 0.6, [('bsb/2531', None, 'BSB #2531 Counter Bell #3')]),
    'hold':      (0.1969, -2, 0.5, [('bsb/1687', None, 'BSB #1687 Triangle #1')], {'lp': 9000}),
    'bigKill':   (0.2809, 0, 1.2, [('bsb/1483', None, 'BSB #1483 Gong, strong #1')]),
    'boss':      (0.231, 0, 1.5, [('bsb/1485', None, 'BSB #1485 Gong, very strong')]),
    'meteor':    (0.2493, 0, 0.7, [('bfh/bfh1_rock_falling_01', None, 'OGA bfh1_rock_falling_01')]),
    'chain':     (0.1803, 0, 0.9, [('bsb/3113', 3.97, 'BSB #3113 Thunder #2')], {'fade': 0.02}),
    'wall':      (0.1243, 0, 0.5, [('bsb/1299', None, 'BSB #1299 Broken twigs #1')]),
    'drum':      (0.2011, 0, 0.35, [('bsb/2338', None, 'BSB #2338 Bass Tom #1')]),
    'guard':     (0.2013, 0, 1.0, [('bsb/0920', None, 'BSB #0920 Glockenspiel')]),
    'hourglass': (0.1336, 0, 0.8, [('bsb/0464', 0.5, 'BSB #0464 Rain stick')], {'fade': 0.05}),
    'snare':     (0.0976, 0, 0.6, [('bsb/0554', 0.42, 'BSB #0554 Rope')]),
    'gust':      (0.1412, 0, 0.8, [('bsb/0155', 1.0, 'BSB #0155 Whistling of the Wind #2')], {'fade': 0.12}),
    'clear':     (0.1841, 0, 3.0, [('kenney/win', None, 'Kenney Music Jingles (CC0) win')]),
    'lose':      (0.1495, 0, 3.0, [('kenney/lose', None, 'Kenney Music Jingles (CC0) lose')]),
    'evolve':    (0.1897, 0, 1.2, [('bsb/1398', None, 'BSB #1398 Idea #1')]),
    'spirit1':   (0.1172, 0, 0.6, [('bsb/2087', 0.84, 'BSB #2087 Chimes "butterfly" #1')], {'lp': 8000}),
    'spirit2':   (0.1166, 0, 0.9, [('bsb/2089', None, 'BSB #2089 Chimes "butterfly" #3')], {'lp': 8000}),
    'spirit3':   (0.1723, 0, 1.4, [('bsb/0920', 4.86, 'BSB #0920 Glockenspiel')]),
    'spirit4':   (0.1481, 0, 1.4, [('bsb/2079', None, 'BSB #2079 Chimes "Dream" #1')], {'lp': 9000}),
    'spirit5':   (0.256, 0, 1.8, [('bsb/3067', None, 'BSB #3067 Metallophone')]),
    'chimera':   (0.2828, 0, 1.2, [('bsb/1399', None, 'BSB #1399 Idea #2')]),
    'kingSlime': (0.3029, 0, 0.6, [('rpg/creature_slime_04', None, 'OGA creature_slime_04')], {'lp': 7000}),
    'slimeCopy': (0.1977, 0, 0.4, [('wet/slime_06', None, 'OGA slime_06')]),
    'slimeGone': (0.1204, 0, 0.3, [('wet/splash_03', None, 'OGA splash_03')]),
    'crown':     (0.1044, 0, 1.0, [('bsb/0292', None, 'BSB #0292 Small Bell #1')], {'lp': 9000}),
    'respawn':   (0.122, 0, 1.0, [('bsb/2088', 0.86, 'BSB #2088 Chimes "Butterfly" #2')], {'lp': 8000}),
    'companion': (0.2556, 0, 0.9, [('bsb/2090', 1.28, 'BSB #2090 Chimes "Butterfly" #4')], {'lp': 8000}),
    'leak':      (0.1297, 0, 0.7, [('bsb/1102', None, 'BSB #1102 Bell Bike #5')]),
    'summon':    (0.1394, 0, 0.25, [('rpg/item_gem_01', None, 'OGA item_gem_01')]),
    'train':     (0.1187, 0, 0.2, [('mw/hammer_02', None, 'OGA hammer_02')]),
    'heal':      (0.1117, 0, 1.0, [('bsb/2084', None, 'BSB #2084 Chimes "dream" #6')], {'lp': 8000}),
    'wave':      (0.144, 0, 1.2, [('bsb/2406', None, 'BSB #2406 Drum roll 3 S')]),
    'shield':    (0.1657, 0, 0.5, [('rpg/metal_02', None, 'OGA metal_02')], {'lp': 9000}),
}


def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def path_of(ref):
    kind, name = ref.split('/', 1)
    if kind == 'kenney': return os.path.join(ROOT, 'public', 'assets', 'sfx', name + '.ogg')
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


def lowpass(x, hz):
    # 높은 쇳소리(풍경 등) 깎기: 주파수에서 hz 위를 부드럽게 줄임
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / np.sqrt(1 + (f / hz) ** 8)
    return np.fft.irfft(X, len(x)).astype(np.float32)


def cut(a, start, maxlen, opt=None):
    opt = opt or {}
    i = onset(a, start) if not opt.get('fade') else int((start or 0) * SR)
    x = a[i:i + int(maxlen * SR)].copy()
    if opt.get('lp'): x = lowpass(x, opt['lp'])
    if opt.get('fade'): fn = min(len(x), int(opt['fade'] * SR)); x[:fn] *= np.linspace(0, 1, fn)
    # 끝 30% 부드럽게 줄이고, 시작 2ms 페이드인(딸깍 소리 막기)
    n = len(x); f = max(1, int(n * 0.3)); x[-f:] *= np.linspace(1, 0, f) ** 1.5
    fi = min(n, int(0.002 * SR)); x[:fi] *= np.linspace(0, 1, fi)
    return x


os.makedirs(OUT, exist_ok=True)
lines = ['효과음 실제 녹음(real/*.ogg) 출처 — 모두 CC0(퍼블릭 도메인). 한 번 나는 소리만 잘라 짧게 다듬고 바꾼 plink 소리와 세기를 맞춤.',
         '만든 도구: tools/build_real_sfx.py. BigSoundBank.com(CC0) · OpenGameArt.org rubberduck CC0 묶음 4개.', '']
files = {}
for name, (ref, gain, maxlen, srcs, *more) in {**SPEC, **SPEC2}.items():
    opt = more[0] if more else None
    target = ref * 10 ** (gain / 20)
    files[name] = []
    for k, (src, start, label) in enumerate(srcs, 1):
        x = cut(load(path_of(src)), start, maxlen, opt)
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
