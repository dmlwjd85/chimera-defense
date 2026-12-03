"""스테이지별 BGM 14곡 악보. 박(beat) 단위로 쓴다. 곡마다 맨 위 주석에 원곡과 공공 영역 근거를 적었다.
(근거 전체는 docs/에셋_출처.md 「배경음악」 절)"""
import numpy as np
from synth import *

L = melody_events


def tremolo(events, step=0.25):
    out = []
    for (t, d, m, *v) in events:
        vel = v[0] if v else 0.8
        k = max(1, int(round(d / step)))
        for i in range(k):
            out.append((t + i * step, step, m, vel))
    return out


def rain(tr, level=0.02, lo=3000, hi=9000):
    n = tr.N
    x = bp(noise(n), lo, hi)
    # 이음새 없게: 끝 0.1초를 처음과 섞음
    f = int(0.1 * SR)
    ramp = np.linspace(0, 1, f)
    x[:f] = x[:f] * ramp + x[-f:] * (1 - ramp)
    tr.buf += x * level


def drops(tr, scale_notes, count, seed, vel=0.25, inst='marimba'):
    r = np.random.default_rng(seed)
    for _ in range(count):
        t = r.random() * tr.bars * tr.bpb
        m = int(r.choice(scale_notes))
        tr.notes(inst, [(t, 0.3, m, vel * (0.6 + 0.8 * r.random()))], 1.0)


# ============================================================== 0. 제목·지도 — 환희의 송가
def t_title():
    # 원곡: 루트비히 판 베토벤 〈교향곡 9번〉 4악장 '환희의 송가' 주제(1824). 베토벤 사망 1827 → 사후 70년 지남(공공 영역).
    t = Track('title', 108, 4, 16, reverb=0.18, rev_time=1.3)
    A1 = "F#5 F#5 G5 A5 | A5 G5 F#5 E5 | D5 D5 E5 F#5 | F#5:1.5 E5:.5 E5:2"
    A2 = "F#5 F#5 G5 A5 | A5 G5 F#5 E5 | D5 D5 E5 F#5 | E5:1.5 D5:.5 D5:2"
    BR = "E5 E5 F#5 D5 | E5 F#5:.5 G5:.5 F#5 D5 | E5 F#5:.5 G5:.5 F#5 E5 | D5 E5 A4:2"
    pr = prog("D | D A | D | A | D | D A | D G | A D | Bm | G | Em | A | D | D A | D G | A D", 4)
    # 1~8마디 가볍게: 피리 + 마림바 + 밝은 북
    t.notes('flute', L(A1, 1, 0), 1.0)
    t.notes('flute', L(A2, 1, 16), 1.0)
    t.notes('bell', L(A1, 1, 0, 0.5, 12), 0.5, wet=1.0)
    t.notes('bell', L(A2, 1, 16, 0.5, 12), 0.5)
    t.notes('reed', L(BR, 1, 32), 0.8)
    t.notes('flute', L(BR, 1, 32, 0.7, 12), 0.5)
    t.notes('brass', L(A2, 1, 48, 0.9), 0.55)
    t.notes('flute', L(A1, 1, 48, 0.8), 0.7) if False else None
    t.notes('marimba', arp(pr, 0.5, [0, 1, 2, 1], 3, 0.5, 0.55), 0.8)
    t.notes('bass', bassline(pr, [(0, 1.5, 0), (2, 1.5, 7 - 12 + 12)], 1, vel=0.9), 0.9)
    t.notes('strings', pad(pr, 3, bars_from=8, vel=0.5), 0.7)
    t.drums({'k': 'x.......x.......', 'c': 'x.x.x.x.x.x.x.x.'}, 4, 0.8, 0, 8)
    t.drums({'k': 'x...x...x...x...', 's': '....x.......x...', 'c': 'xxxxxxxxxxxxxxxx'}, 4, 0.8, 8, 12)
    t.drums({'k': 'x...x...x...x...', 's': '....x...x...x..x', 'c': 'xoxoxoxoxoxoxoxo', 't': 'x.......x.......'}, 4, 0.9, 12, 16)
    return t, dict(echo=None)


# ============================================================== 1. 숲 어귀 — 아침의 기분
def t_forest1():
    # 원곡: 에드바르 그리그 〈페르 귄트〉 중 '아침의 기분'(1875). 그리그 사망 1907 → 사후 70년 지남.
    t = Track('forest-1', 230, 6, 24, reverb=0.22, rev_time=1.5)
    M = "B4 G#4 F#4 E4 F#4 G#4"
    Q = "B4 G#4 B4 C#5 G#4 C#5"
    E = "B4 G#4 F#4 E4:3"
    unit = " ".join([M, M, Q, M, M, Q, Q, E])
    pr = prog("E | E | A | E | E | A | A | E", 6)
    pr3 = []
    for u in range(3):
        pr3 += [(s + u * 48, d, c) for (s, d, c) in pr]
    t.notes('flute', L(unit, 1, 0), 1.0)
    t.notes('reed', L(unit, 1, 48), 0.9)
    t.notes('flute', L(unit, 1, 96, 0.8), 0.8)
    t.notes('reed', L(unit, 1, 96, 0.6, -12), 0.55)
    t.notes('marimba', arp(pr3, 1, [0, 1, 2, 3, 2, 1], 3, 1, 0.5), 0.8)
    t.notes('bass', bassline(pr3, [(0, 2.5, 0), (3, 2.5, 7)], 1), 1.0)
    t.notes('strings', pad(pr3, 3, bars_from=8, vel=0.5), 0.6)
    t.drums({'c': 'xooxoo', 'k': 'x..o..'}, 1, 0.8, 0, 8)
    t.drums({'c': 'xooxoo', 'k': 'x..x..', 'm': '...o..'}, 1, 0.9, 8, 24)
    t.drums({'t': 'x.....'}, 1, 0.7, 16, 24)
    return t, {}


# ============================================================== 2. 비 오는 습지 — 그린슬리브스
def t_forest2():
    # 원곡: 영국 전래 선율 〈그린슬리브스〉(16세기, 작자 미상). 사용 선율은 전래 가락 그대로(공공 영역).
    t = Track('forest-2', 250, 6, 32, reverb=0.3, rev_time=1.9)
    V = ["G4:2 A4 B4:1.5 C5:.5 B4", "A4:2 F#4 D4:1.5 E4:.5 F#4", "G4:2 E4 E4:1.5 D#4:.5 E4", "F#4:2 D#4 B3:2 E4",
         "G4:2 A4 B4:1.5 C5:.5 B4", "A4:2 F#4 D4:1.5 E4:.5 F#4", "F#4:2 G4 F#4:1.5 E4:.5 D#4", "C#4:2 D#4 E4:3",
         "D5:2 D5 C#5 B4:2", "A4:2 F#4 D4:1.5 E4:.5 F#4", "G4:2 E4 E4:1.5 D#4:.5 E4", "F#4:2 D#4 B3:2 E4",
         "D5:2 D5 C#5 B4:2", "A4:2 F#4 D4:1.5 E4:.5 F#4", "F#4:2 G4 F#4:1.5 E4:.5 D#4", "C#4:1.5 D#4:.5 E4:2 D#4 E4"]
    tune = " ".join(V)
    ch = "Em | D | Em | B7 | Em | D | B7 | B7 Em | G | D | Em | B7 | G | D | B7 | B7 Em"
    pr = prog(ch + " | " + ch, 6)
    t.notes('pluck', L(tune, 1, 0), 1.0, bright=1.2)
    t.notes('reed', L(tune, 1, 96, 0.85), 0.85)
    t.notes('pluck', L(tune, 1, 96, 0.5, 12), 0.5, bright=1.5)
    t.notes('pluck', arp(pr, 1, [0, 2, 1, 2, 1, 2], 3, 1, 0.45), 0.8, bright=0.8)
    t.notes('bass', bassline(pr, [(0, 3, 0), (3, 3, 7)], 1), 0.9)
    t.notes('pad', pad(pr, 3, vel=0.55), 0.6)
    t.drums({'m': 'x..o..', 'c': 'x.xx.x'}, 1, 0.55, 16, 32)
    rain(t, 0.018)
    drops(t, [76, 79, 83, 86, 88, 91], 38, 11, vel=0.22)
    return t, {}


# ============================================================== 3. 달밤의 산길 — 엘리제를 위하여
def t_forest3():
    # 원곡: 베토벤 〈엘리제를 위하여〉 WoO 59(1810년 무렵). 베토벤 사망 1827 → 사후 70년 지남. 가운데 B부분은 새로 지음.
    t = Track('forest-3', 330, 6, 32, reverb=0.3, rev_time=2.0)
    a = ["E5 D#5 E5 B4 D5 C5", "A4:2 r C4 E4 A4", "B4:2 r E4 G#4 B4", "C5:2 r:2 E5 D#5"]
    a2 = ["E5 D#5 E5 B4 D5 C5", "A4:2 r C4 E4 A4", "B4:2 r E4 C5 B4", "A4:4 E5 D#5"]
    A = " ".join(a + a2)
    B = " ".join(["A4 C5 E5 A5 G#5 A5", "D5 F5 A5 G5 F5 D5", "B4 E5 G#5 E5 D5 B4", "C5:2 B4 A4 E5 D#5",
                  "A4 C5 E5 A5 G#5 A5", "D5 F5 A5 F5 D5 F5", "E5 G#5 B5 A5 G#5 E5", "A4:4 E5 D#5"])
    chA = "Am | Am | E | Am | Am | Am | E | Am"
    chB = "Am | Dm | E7 | Am | Am | Dm | E7 | Am"
    pr = prog(" | ".join([chA, chA, chB, chA]), 6)
    t.notes('musicbox', L(A, 1, 0), 1.0)
    t.notes('musicbox', L(A, 1, 48, 1.0), 0.9)
    t.notes('bell', L(A, 1, 48, 0.4, 12), 0.5)
    t.notes('flute', L(B, 1, 96, 0.8), 0.8)
    t.notes('musicbox', L(B, 1, 96, 0.6, 12), 0.5)
    t.notes('musicbox', L(A, 1, 144, 1.0), 0.9)
    t.notes('flute', L(A, 1, 144, 0.7), 0.7)
    t.notes('pluck', arp(pr, 1, [None, None, 0, 1, 2, 1], 3, 1, 0.45), 0.8, bright=0.7)
    t.notes('bass', bassline(pr, [(0, 5, 0)], 1, vel=0.8), 0.9)
    t.notes('pad', pad(pr, 3, bars_from=8, vel=0.45), 0.6)
    t.drums({'p': 'x.....'}, 1, 0.45, 16, 24)
    t.drums({'p': 'x..x..', 'x': '..x...'}, 1, 0.4, 24, 32)
    drops(t, [81, 84, 88, 93], 10, 3, vel=0.18, inst='bell')
    return t, {}


# ============================================================== 4. 메마른 고원 — 자작
def t_plateau():
    # 원곡 없음: 새로 지은 선율(스페인·중동풍 5음 위 '프리지아 도미넌트' 음계). 리듬 틀은 일반적인 하바네라풍 리듬(저작권 대상 아님).
    t = Track('stage-4', 96, 4, 16, reverb=0.16, rev_time=1.1)
    P1 = "A4:1.5 Bb4:.5 C#5 D5 | E5:1.5 F5:.5 E5 D5 | D5 F5 E5 D5 | C#5:1.5 Bb4:.5 A4:2"
    P2 = "F5:1.5 E5:.5 D5 E5 | F5:1.5 G5:.5 A5:2 | G5 F5 E5 D5 | C#5 E5 A4:2"
    P3 = "A4:1.5 Bb4:.5 C#5 D5 | E5:1.5 F5:.5 G5 F5 | E5 D5 C#5 Bb4 | A4:4"
    P4 = "A5:1.5 G5:.5 F5 E5 | D5:1.5 E5:.5 F5:2 | E5 D5 C#5 Bb4 | A4:1 Bb4:1 C#5:1 E5:1"
    pr = prog("Dm | Dm | Bb | A | Dm | Gm | Bb | A | Dm | Dm | Bb | A | Dm | Gm | Bb A | A", 4)
    t.notes('reed', L(P1, 1, 0), 1.0)
    t.notes('reed', L(P2, 1, 16), 1.0)
    t.notes('reed', L(P1, 1, 32, 0.9, 12), 0.7)
    t.notes('brass', L(P3, 1, 32, 0.8), 0.55)
    t.notes('reed', L(P4, 1, 48, 0.9), 0.9)
    t.notes('brass', L(P4, 1, 48, 0.7, -12), 0.5)
    t.notes('pluck', arp(pr, 0.5, [0, 2, 1, 2, 0, 2, 1, 2], 3, 0.5, 0.5), 0.8, bright=1.3)
    t.notes('sawbass', bassline(pr, [(0, 0.7, 0), (0.75, 0.25, 0), (1, 0.5, 0), (2, 0.7, 0), (2.75, 0.25, 7), (3, 0.5, 0)], 1, vel=0.85), 0.8)
    t.notes('pad', pad(pr, 3, bars_from=8, vel=0.4), 0.6)
    t.drums({'m': 'x..x..x.........', 'c': 'x.xxx.xxx.xxx.xx'}, 4, 0.7, 0, 16)
    t.drums({'k': 'x.......x.......', 'C': '....x.......x...'}, 4, 0.55, 8, 16)
    return t, {}


# ============================================================== 5. 얼어붙은 호수 — 파헬벨 캐논 화성
def t_lake():
    # 원곡: 요한 파헬벨 〈D장조 캐논〉(1680년대). 파헬벨 사망 1706 → 공공 영역. 첫 선율(F#-E-D-C#-B-A-B-C#)과 화성 진행만 쓰고 나머지 변주는 새로 지음.
    t = Track('stage-5', 84, 4, 16, reverb=0.35, rev_time=2.4, rev_damp=6000)
    ch = "D A | Bm F#m | G D | G A"
    pr = prog(" | ".join([ch] * 4), 4)
    TH = "F#5:2 E5:2 | D5:2 C#5:2 | B4:2 A4:2 | B4:2 C#5:2"
    t.notes('bell', L(TH, 1, 0), 1.0, decay=1.6)
    t.notes('pad', pad(pr, 3, bars_to=4, vel=0.5), 0.6)
    t.notes('bell', arp(pr, 0.5, [0, 1, 2, 3, 2, 1, 2, 1], 4, 0.5, 0.45)[:], 0.6, decay=2.6) if False else None
    # 둘째 바퀴: 8분음표 아르페지오
    t.notes('bell', arp(pr, 0.5, [0, 1, 2, 3, 2, 1, 2, 1], 4, 0.5, 0.5, 4, 8, 4), 0.7, decay=2.6)
    t.notes('pad', pad(pr, 3, 4, 8, 4, 0.5), 0.6)
    # 셋째 바퀴: 4분음표 멜로디 변주
    V3 = "A5 F#5 G5 E5 | F#5 D5 E5 C#5 | D5 B4 C#5 A4 | D5 B4 C#5 E5"
    t.notes('flute', L(V3, 1, 32, 0.8), 0.7)
    t.notes('bell', arp(pr, 1, [0, 2, 1, 2], 3, 1, 0.4, 8, 12, 4), 0.6, decay=2.4)
    t.notes('strings', pad(pr, 3, 8, 12, 4, 0.55), 0.8)
    # 넷째 바퀴: 주제 한 번 더(한 옥타브 위 종 + 현)
    t.notes('bell', L(TH, 1, 48), 0.9, decay=1.6)
    t.notes('bell', L(TH, 1, 48, 0.5, 12), 0.5, decay=1.6)
    t.notes('strings', L(TH, 1, 48, 0.8, -12), 0.8)
    t.notes('strings', pad(pr, 3, 12, 16, 4, 0.5), 0.7)
    t.notes('bass', bassline(pr, [(0, 1.8, 0)], 1, 4, 16, 4, 0.85), 0.8)
    t.drums({'x': 'x...x...x...x...'}, 4, 0.5, 0, 16)
    t.drums({'k': 'x.o.....x.o.....'}, 4, 0.5, 8, 16)
    return t, {}


# ============================================================== 6. 폭풍의 묘지 — 디에스 이레
def t_storm():
    # 원곡: 그레고리오 성가 〈디에스 이레(Dies irae)〉 선율(13세기, 작자 미상 / 1908 바티칸판 Graduale에 실린 가락). 공공 영역.
    t = Track('stage-6', 84, 4, 16, reverb=0.3, rev_time=2.0, rev_damp=4000)
    L1 = "F4 E4 F4 D4 | E4 C4 D4:2"
    L2 = "F4 F4 G4 F4 | E4 D4 C4 E4 | F4 E4 D4:2"
    L3 = "A3 C4 D4 D4 | D4 C4 E4 F4 | E4 D4:2 r"
    tune = " | ".join([L1, L2, L3])
    pr = prog("Dm | Gm A | Dm | Bb Gm | A Dm | Dm | Gm A | A7 Dm", 4)
    pr2 = [(s + 32, d, c) for (s, d, c) in pr]
    allp = pr + pr2
    t.notes('choir', L(tune, 1, 0), 1.0)
    t.notes('choir', L(tune, 1, 32, 0.9), 0.8)
    t.notes('brass', L(tune, 1, 32, 0.8, 12), 0.5)
    t.notes('strings', tremolo(pad(allp, 3, 0, 16, 4, 0.5)), 0.55, att=0.01, rel=0.08)
    t.notes('strings', pad(allp, 2, 0, 16, 4, 0.6), 0.6)
    t.notes('bass', bassline(allp, [(0, 3.5, 0)], 1, vel=0.8), 0.9)
    for b in range(16):
        t.drums({'p': 'x...'}, 1, 0.6 if b < 8 else 0.9, b, b + 1)
    t.drums({'p': 'xxxxxxxx'}, 2, 0.5, 7, 8)
    t.drums({'p': 'xxxxxxxx'}, 2, 0.6, 15, 16)
    t.drums({'t': 'x.......', 's': '....x...'}, 2, 0.55, 8, 15)
    for pos, v in [(0, 1.0), (22, 0.8), (44, 0.9), (58, 0.7)]:
        t.one(d_thunder(3.5, 0.5), pos, v)
    rain(t, 0.03, 2500, 8000)
    return t, {}


# ============================================================== 7. 불의 산 기슭 — 자작
def t_volcano():
    # 원곡 없음: 새로 지은 선율(미 프리지아 선법). 리듬은 일반적인 8비트 북 연주.
    t = Track('stage-7', 120, 4, 16, reverb=0.14, rev_time=1.0)
    ch = "Em | Em | F | Em | Em | Em | F G | Em"
    pr = prog(ch + " | " + ch, 4)
    M1 = "E4:1.5 F4:.5 G4 E4 | B4:1.5 A4:.5 G4 F4 | A4:1.5 G4:.5 F4 E4 | F4:1 E4:1 E4:2"
    M2 = "B4:.5 B4:.5 C5 B4 G4 | A4:.5 A4:.5 B4 A4 F4 | G4 A4 B4 C5 | B4:2 E5:2"
    t.notes('brass', L(M1, 1, 0), 0.9)
    t.notes('brass', L(M2, 1, 16), 1.0)
    t.notes('brass', L(M1, 1, 32, 0.95), 0.9)
    t.notes('reed', L(M1, 1, 32, 0.7, 12), 0.5)
    t.notes('brass', L(M2, 1, 48, 1.0), 1.0)
    t.notes('reed', L(M2, 1, 48, 0.7, 12), 0.55)
    t.notes('sawbass', bassline(pr, [(0, 0.5, 0), (0.5, 0.5, 0), (1, 0.5, 0), (1.5, 0.5, 3 if False else 0), (2, 0.5, 0), (2.5, 0.5, 0), (3, 0.5, 7), (3.5, 0.5, 5)], 1, vel=0.8), 0.8)
    t.notes('strings', tremolo(pad(pr, 3, 4, 16, 4, 0.45), 0.5), 0.5, att=0.01, rel=0.08)
    t.drums({'t': 'x.....x.x.......', 'k': 'x.......x.x.....', 'C': '........x.......'}, 4, 0.9, 0, 16)
    t.drums({'h': 'x.x.x.x.x.x.x.x.'}, 4, 0.7, 4, 16)
    t.drums({'s': '........x.......'}, 4, 0.8, 8, 16)
    return t, {}


# ============================================================== 8. 안개 늪 — 자작
def t_fog():
    # 원곡 없음: 새로 지은 선율(라 도리아 5음). 안개 느낌을 위해 메아리를 걸었음.
    t = Track('stage-8', 66, 4, 12, reverb=0.4, rev_time=2.8, rev_damp=3000)
    ch = "Am | Am | F | G | Am | Dm | Am | E | F | G | Am | Am E"
    pr = prog(ch, 4)
    M = "E5:2 C5:1 D5:1 | E5:1 G5:1 E5:2 | A5:2 G5:1 E5:1 | D5:3 r | C5:1 E5:1 D5:1 C5:1 | D5:2 F5:1 E5:1 | C5:2 A4:2 | B4:1 G#4:1 B4:2 | A4:2 C5:2 | D5:1 E5:1 G5:2 | E5:2 D5:1 C5:1 | A4:6 r:2"
    t.notes('flute', L(M, 1, 0, 0.75), 0.9)
    t.notes('pad', pad(pr, 3, vel=0.7), 0.9)
    t.notes('choir', pad(pr, 4, 4, 12, 4, 0.4), 0.6)
    t.notes('bass', bassline(pr, [(0, 3.9, 0)], 1, vel=0.7), 0.9)
    t.notes('bell', arp(pr, 2, [0, 2, 1, 3], 4, 2, 0.3), 0.7, decay=2.8)
    t.drums({'p': 'x...............'}, 4, 0.35, 0, 12)
    t.drums({'x': '..x...x...x.....'}, 4, 0.5, 4, 12)
    t.buf += bp(noise(t.N), 300, 1200) * 0.004
    return t, dict(echo=(0.6, 0.45))


# ============================================================== 9. 달 없는 묘지 — 쇼팽 장송 행진곡
def t_graveyard():
    # 원곡: 프레데리크 쇼팽 〈피아노 소나타 2번〉 3악장 '장송 행진곡' Op.35(1837, 초판 1840). 쇼팽 사망 1849 → 공공 영역. 리듬은 단순하게 줄였고 선율 음높이는 piano.org 악보 표기와 같음.
    t = Track('stage-9', 54, 4, 10, reverb=0.35, rev_time=2.6, rev_damp=3500)
    rows = ["r:3 Db4:.75 C4:.25", "C4:1 Bb3:1.5 Bb3:.5 Bb3:.5 Bb3:.5", "Db4:1 Db4:.5 Db4:.5 Db4:1 F4:.5 Eb4:.5", "Eb4:1.5 Db4:.5 Db4:.5 Db4:.5 Db4:1",
            "Bb4:1 Ab4:.5 Gb4:.5 F4:1 F4:.5 Db4:.5", "Bb4:1 Ab4:.5 Gb4:.5 F4:1 F4:.5 Db4:.5", "r:3 Db4:.75 C4:.25", "C4:1 Bb3:1.5 Bb3:.5 Bb3:.5 Bb3:.5"]
    M = " | ".join(rows)
    pr = [(b * 4, 4, 'Bbm') for b in range(10)]
    t.notes('reed', L(M, 1, 8, 0.9), 1.0)
    t.notes('strings', L(M, 1, 24, 0.8, 0), 0.7)
    t.notes('organ', L(M, 1, 24, 0.8, -12), 0.6)
    for b in range(10):
        o = b * 4
        t.notes('organ', [(o, 1.5, 46, 0.9), (o, 1.5, 53, 0.8), (o, 1.5, 58, 0.8), (o + 1.5, 0.5, 42, 0.8), (o + 1.5, 0.5, 49, 0.7), (o + 1.5, 0.5, 54, 0.7),
                          (o + 2, 1.5, 46, 0.9), (o + 2, 1.5, 53, 0.8), (o + 2, 1.5, 58, 0.8), (o + 3.5, 0.5, 42, 0.8), (o + 3.5, 0.5, 49, 0.7), (o + 3.5, 0.5, 54, 0.7)], 0.55)
    for b in range(0, 10, 2):
        t.notes('bell', [(b * 4, 6, 46, 1.0)], 0.9, decay=0.9)
    t.drums({'p': 'x...x...'}, 2, 0.35, 2, 10)
    t.buf += bp(noise(t.N), 200, 900) * 0.002
    return t, {}


# ============================================================== 10. 마계의 문턱 — 토카타와 푸가
def t_gate():
    # 원곡: 요한 제바스티안 바흐 〈토카타와 푸가 d단조〉 BWV 565 첫머리 선율(작곡 18세기 초). 바흐 사망 1750 → 공공 영역. 이어지는 화음 연주는 새로 지음.
    t = Track('stage-10', 88, 4, 14, reverb=0.4, rev_time=2.2, rev_damp=5000)
    O1 = "A4:.25 G4:.25 A4:3.5 | r G4:.5 F4:.5 E4:.5 D4:.5 C#4:.5 D4:.5 | D4:4"
    O2 = "D4:.25 C4:.25 D4:3.5 | r C4:.5 Bb3:.5 A3:.5 G3:.5 F#3:.5 G3:.5 | G3:4"
    t.notes('organ', L(O1, 1, 0), 1.0)
    t.notes('organ', L(O1, 1, 0, 0.8, -12), 0.9)
    t.notes('organ', L(O1, 1, 0, 0.5, 12), 0.5)
    t.notes('organ', L(O2, 1, 32), 1.0)
    t.notes('organ', L(O2, 1, 32, 0.8, -12), 0.9)
    t.notes('organ', L(O2, 1, 32, 0.5, 12), 0.5)
    # 가운데: 줄임7화음 아르페지오 소나기(새로 지음)
    ch = prog("C#dim7 | Bdim | G#dim7 | A", 4)
    runs = []
    for (s, d, c) in ch:
        tones = chord_tones(c, 4)
        for i in range(int(d / 0.25)):
            k = (len(tones) * 2 - 1) - (i % (len(tones) * 2))
            m = tones[k % len(tones)] + 12 * (k // len(tones))
            runs.append((s + i * 0.25 + 12, 0.25, m, 0.7))
    t.notes('organ', runs, 0.6)
    pr = prog("Dm | Dm | Dm A | Dm | Gm | Gm | Gm D | Gm A | Dm | Dm", 4)
    t.notes('organ', bassline(pr, [(0, 3.9, 0)], 2, vel=0.9), 0.6)
    t.notes('organ', pad(prog("Dm | Dm | Dm | Dm | Gm | Gm | Gm | A | Dm | Dm", 4), 3, vel=0.55), 0.5) if False else None
    t.drums({'t': 'x.......x.......', 'm': '....x...........'}, 4, 0.55, 3, 14)
    t.drums({'p': 'x...............'}, 4, 0.7, 0, 3)
    t.notes('bell', [(0, 6, 62, 0.6), (32, 6, 55, 0.6), (48, 6, 51, 0.6)], 0.5, decay=1.2)
    return t, {}


# ============================================================== 11. 땅속 길 — 산왕의 궁전에서
def t_cave():
    # 원곡: 에드바르 그리그 〈페르 귄트〉 중 '산왕의 궁전에서'(1875). 그리그 사망 1907 → 공공 영역. 선율 음높이는 pianolune·piano.org 악보 표기와 같음.
    t = Track('stage-11', 240, 8, 16, reverb=0.2, rev_time=1.2)
    S = "D5 E5 F#5 D5 F#5:2 E#5 C#5 | E#5:2 E5 B#4 E5:2 B4 C#5 | D5 E5 F#5 D5 F#5 B5 A5 F#5 | D5:1 F#5:1 A5:2 r:2 B4 C#5"
    S3 = "A#4 B4 C#5 A#4 C#5:2 D5 A#4 | D5:2 C#5 A#4 C#5:2 F#4 G#4 | A#4 B4 C#5 A#4 C#5:2 D5 A#4 | D5:2 C#5:2 r:2 B4 C#5"
    chS = "Bm | Bm | Bm | Bm F#"
    pr = prog(" | ".join([chS, chS, "F# | F# | F# | F#", chS]), 8)
    first = "B4 C#5"
    # 한 번 더 앞: 곡 처음 두 음은 마지막 마디의 B4 C#5 가 이어짐
    t.notes('reed', L(S, 1, 0, 0.8, -12), 0.9)
    t.notes('reed', L(S, 1, 32, 0.9, 0), 0.8)
    t.notes('strings', L(S, 1, 32, 0.8, 0), 0.5)
    t.notes('brass', L(S3, 1, 64, 0.9, 0), 0.65)
    t.notes('strings', L(S3, 1, 64, 0.8, 12), 0.5)
    t.notes('brass', L(S, 1, 96, 1.0, 0), 0.8)
    t.notes('strings', L(S, 1, 96, 0.8, 12), 0.6)
    t.notes('reed', L(S, 1, 96, 0.7, 12), 0.45)
    t.notes('pluck', bassline(pr, [(0, 1, 0), (2, 1, 0), (4, 1, 0), (6, 1, 0)], 2, 0, 16, 8, 0.8), 0.9, bright=0.9)
    t.notes('bass', bassline(pr, [(0, 7.5, 0)], 1, 4, 16, 8, 0.6), 0.7)
    t.drums({'t': 'x...............', 'm': '....x.......x...'}, 2, 0.5, 4, 8)
    t.drums({'t': 'x.......x.......', 'k': 'x...x...x...x...', 'C': '....x.......x...'}, 2, 0.8, 8, 16)
    return t, {}


# ============================================================== 12. 지구의 심장 — 자작
def t_heart():
    # 원곡 없음: 새로 지은 선율(미 단조). 심장 박동 리듬(쿵-쿵)을 바탕으로 쌓음.
    t = Track('stage-12', 90, 4, 16, reverb=0.3, rev_time=2.0, rev_damp=4000)
    ch = "Em | C | D | B7 | Em | C | D G | B7"
    pr = prog(ch + " | " + ch, 4)
    M1 = "E4:1 B4:1 E5:2 | E5:1 C5:1 G5:2 | F#5:1 D5:1 A4:2 | B4:1 D#5:1 F#5:2"
    M2 = "E5:.5 F#5:.5 G5:1 B5:2 | A5:.5 G5:.5 E5:1 C5:2 | D5:1 F#5:1 A5:1 F#5:1 | B5:2 F#5:1 D#5:1"
    t.notes('choir', L(M1, 1, 0), 0.9)
    t.notes('choir', L(M1, 1, 16, 1.0), 1.0)
    t.notes('brass', L(M1, 1, 16, 0.9, 0), 0.6)
    t.notes('brass', L(M2, 1, 32, 1.0), 0.9)
    t.notes('choir', L(M2, 1, 32, 0.9), 0.9)
    t.notes('brass', L(M1, 1, 48, 1.0, 12), 0.7)
    t.notes('choir', L(M1, 1, 48, 1.0), 0.9)
    t.notes('strings', tremolo(pad(pr, 3, 0, 16, 4, 0.45), 0.5), 0.5, att=0.01, rel=0.08)
    t.notes('sawbass', bassline(pr, [(0, 0.5, 0), (0.75, 0.25, 0), (1, 0.5, 0), (2, 0.5, 0), (2.75, 0.25, 7), (3, 0.5, 5)], 1, vel=0.8), 0.7)
    t.notes('pad', pad(pr, 2, vel=0.7), 0.8)
    t.drums({'k': 'x.o.............'}, 4, 1.0, 0, 16)
    t.drums({'k': '........x.o.....'}, 4, 0.9, 0, 16)
    t.drums({'t': 'x.......x.......'}, 4, 0.7, 4, 16)
    t.drums({'s': '....x.......x...', 'h': 'x.x.x.x.x.x.x.x.'}, 4, 0.6, 8, 16)
    return t, {}


# ============================================================== 13. 보스 — 운명 동기
def t_boss():
    # 원곡: 베토벤 〈교향곡 5번〉 1악장 '운명' 동기(1808): 솔-솔-솔-미♭ / 파-파-파-레. 베토벤 사망 1827 → 공공 영역. 이어 붙이는 반주·변형은 새로 지음.
    t = Track('boss', 144, 4, 18, reverb=0.2, rev_time=1.3)
    A = "r:.5 G4:.5 G4:.5 G4:.5 Eb4:2 | r:.5 F4:.5 F4:.5 F4:.5 D4:2"
    B = "r:.5 Eb4:.5 Eb4:.5 Eb4:.5 C4:2 | r:.5 D4:.5 D4:.5 D4:.5 B3:2"
    C = "r:.5 G4:.5 G4:.5 G4:.5 Eb5:2 | r:.5 F5:.5 F5:.5 F5:.5 D5:2"
    D = "r:.5 Eb5:.5 Eb5:.5 Eb5:.5 C5:2 | r:.5 D5:.5 D5:.5 D5:.5 G4:2"
    prA = prog("Cm | G7 | Cm | G7 | Ab | Fm | G7 | Cm", 4)
    # 마디 0~8: 주제 / 8~16: 더 높게 / 16~18 마무리
    t.notes('strings', L(A, 1, 0), 1.0)
    t.notes('brass', L(A, 1, 0, 0.9, -12), 0.7)
    t.notes('strings', L(B, 1, 8), 1.0)
    t.notes('brass', L(B, 1, 8, 0.9, -12), 0.7)
    t.notes('brass', L(C, 1, 16), 1.0)
    t.notes('strings', L(C, 1, 16, 0.9, 0), 0.8)
    t.notes('brass', L(D, 1, 24), 1.0)
    t.notes('strings', L(D, 1, 24, 0.9, 0), 0.8)
    t.notes('brass', L(A, 1, 32, 1.0, 12), 0.8)
    t.notes('strings', L(A, 1, 32, 0.9, 0), 0.8)
    t.notes('brass', L(B, 1, 40, 1.0, 12), 0.8)
    t.notes('strings', L(B, 1, 40, 0.9, 0), 0.8)
    t.notes('brass', L("r:.5 G4:.5 G4:.5 G4:.5 Eb4:2 | r:.5 F4:.5 F4:.5 F4:.5 D4:2 | C4:4 | r:4", 1, 64, 1.0), 0.9)
    t.notes('strings', L("r:.5 G4:.5 G4:.5 G4:.5 Eb4:2 | r:.5 F4:.5 F4:.5 F4:.5 D4:2 | C4:4 | r:4", 1, 64, 0.9), 0.8)
    # 달리는 8분음표 저음
    bas = []
    for b in range(18):
        root = [36, 31, 36, 31, 32, 29, 31, 36, 36, 31, 36, 31, 32, 29, 31, 36, 36, 36][b]
        for i in range(8):
            bas.append((b * 4 + i * 0.5, 0.5, root + (12 if i % 4 == 3 else 0), 0.8))
    t.notes('sawbass', bas, 0.55)
    t.drums({'p': 'x...x...x...x...', 't': 'x.......x.......'}, 4, 0.9, 0, 18)
    t.drums({'k': 'x.......x.......', 's': '....x.......x...', 'h': 'x.x.x.x.x.x.x.x.'}, 4, 0.8, 4, 18)
    t.drums({'C': '....x.......x.x.'}, 4, 0.6, 8, 16)
    return t, {}


TRACKS = [
    ('title', t_title, '제목·지도·도감', '환희의 송가'),
    ('forest-1', t_forest1, '1 · 숲 어귀', '아침의 기분'),
    ('forest-2', t_forest2, '2 · 비 오는 습지', '그린슬리브스'),
    ('forest-3', t_forest3, '3 · 달밤의 산길', '엘리제를 위하여'),
    ('stage-4', t_plateau, '4 · 메마른 고원', '자작'),
    ('stage-5', t_lake, '5 · 얼어붙은 호수', '캐논 화성'),
    ('stage-6', t_storm, '6 · 폭풍의 묘지', '디에스 이레'),
    ('stage-7', t_volcano, '7 · 불의 산 기슭', '자작'),
    ('stage-8', t_fog, '8 · 안개 늪', '자작'),
    ('stage-9', t_graveyard, '9 · 달 없는 묘지', '쇼팽 장송 행진곡'),
    ('stage-10', t_gate, '10 · 마계의 문턱', '토카타와 푸가'),
    ('stage-11', t_cave, '11 · 땅속 길', '산왕의 궁전에서'),
    ('stage-12', t_heart, '12 · 지구의 심장', '자작'),
    ('boss', t_boss, '보스 전투·덱 대결', '운명 동기'),
]
