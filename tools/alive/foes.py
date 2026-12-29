"""졸개마다의 버릇과 동작 고르기(2026-12-29). 동작의 뼈대는 foe.py(두 발) · foe2.py(쏘기·돕기·별난 재주) · crawl.py(네 발·벌레·새)
G 싸움 자세(모든 한 번짜리 동작의 처음과 끝) · R 내딛는 거리 · hop 뛰는 높이 · amp 몸놀림의 크기(무거우면 작게) · off 다른 손의 균형 잡는 각
b1 b2 평타 · a1 a2 강타 · el 스킬(앞에 기 모으기를 넣어 el2가 됨) · s1 스킬 둘 · plan 흔들리는 것의 성질(spring.py) · jelly 말랑한 정도 · more 역할 동작"""
import crawl as Z, foe as X, foe2 as Y
from foe import D, F, N, S
G = lambda *L, **k: D(dict(x=0, y=-5, pitch=-3, bend=6, tw=0, neck=[4], hn=[-6, 0], hf=[6, 0]), *L, k)
SHOOT = lambda a, b, c: {'pop': a, 'shot': b, 'shot2': c}
FOES = {
 # 보라 꼬마 도깨비: 방망이를 어깨 뒤로 넘겨 들고 건들건들
 'normal': dict(G=G(N(-150, .8, 108), F(-26, .66), tw=-.2), R=22, hop=40, off=8, press2=(-26, .9), b1=X.chop, b2=X.rise, a1=X.twin, a2=X.smash, el=X.whirl, s1=X.burst, carry=(-152, .78, 118), press=(-58, .84, 14), plan={'tail': 'tail'}),
 # 그림자 여우 닌자: 낮게 웅크려 칼끝을 겨눔. 두건 자락과 꼬리가 늦게 따라옴
 'fast': dict(G=G(N(-22, .84, 26), F(-134, .74), y=-9, pitch=-9, bend=10, tw=.15, neck=[8], hn=[-9, 0], hf=[9, 0]), R=27, hop=48, off=-160, amp=1.15, tip=2, b1=X.stab, b2=X.slash, a1=X.flurry, a2=X.dive, el=X.whirl, s1=Y.flip, carry=(-40, .8, 30), trail=(-170, .95, -178), trail2=(-162, .92, 14), stride=15, lift=13, press=(-24, .86, 50), press2=(-10, .8), wall=(20, .8, 70), plan={'tail': 'tail', 'x2': 'cloth', 'x3': 'cloth'}),
 # 이끼 바위 거인: 맨주먹. 크게 감고 한 번에 온몸을 실음
 'tough': dict(G=G(N(-98, .92), F(-62, .93), y=-4, pitch=-6, bend=5, tw=-.1), R=20, hop=20, amp=.62, off=-80, aim=36, lean=-20, chin=12, px=-12, b1=X.hook, b2=X.backfist, a1=X.maul, a2=X.pound, el=X.quake, s1=X.quakeburst, carry=(-104, .95, 0), carry2=(-74, .95), sw1=14, sw2=20, stride=12, lift=8, pace=.055, rush=17, runlean=-26, trail=(-128, .95, 0), trail2=(-76, .95, 34), press=(-38, .62, 0), press2=(-58, .74), wall=(44, .8, 0), wall2=(38, .8)),
 # 해골 병사: 도끼는 앞으로, 방패는 가슴 앞에
 'skeleton': dict(G=G(N(16, .74, 82), F(-34, .7, -92), tw=.1), R=22, hop=34, off=-44, b1=X.chop, b2=X.bash, a1=X.twin, a2=X.smash, el=X.whirl, s1=X.burst, carry=(4, .74, 86), carry2=(-48, .74), sw2=10, trail=(-30, .8, 60), trail2=(-52, .8, 14), press=(20, .74, 96), press2=(-4, .9), wall=(-60, .6, 60), wall2=(4, .86), shade=(40, .8, 90)),
 # 도꼬마리 병정: 창과 방패. 스킬은 몸을 말아 데굴데굴
 'burr': dict(G=G(N(-14, .86, 24), F(-84, .9, 100), tw=.1), R=24, hop=34, off=-100, tip=2, b1=X.stab, b2=X.bash, a1=X.flurry, a2=X.dive, el=X.whirl, s1=lambda g: Y.tumble(g, 2), carry=(-10, .86, 62), carry2=(-100, .9), sw2=12, trail=(-24, .9, 8), trail2=(-110, .9, 14), stride=10, press=(4, .9, 80), press2=(-30, .9), wall=(-40, .8, 50), wall2=(-20, .95)),
 # 두더지 광부: 곡괭이. 스킬은 두 손으로 땅파기
 'miner': dict(G=G(N(0, .95, 72), F(-52, .72), y=-6), R=20, hop=30, amp=.85, off=-60, lean=-28, b1=X.chop, b2=X.backfist, a1=X.twin, a2=X.smash, el=X.whirl, s1=Y.dig, carry=(-4, .95, 74), carry2=(-88, .8), stride=8, lift=8, rush=13, trail=(-20, .86, 58), trail2=(-80, .8, 40), press=(-4, .84, 70), press2=(-46, .9), plan={'tail': 'stiff'}),
 # 진흙 괴물: 흐물흐물. 온몸이 출렁임
 'mud': dict(G=G(N(-86, .74), F(-36, .8), y=-4, bend=5), R=20, hop=24, amp=.8, off=-60, aim=16, lean=-22, chin=12, px=-8, b1=X.hook, b2=X.backfist, a1=X.maul, a2=X.pound, el=X.quake, s1=Y.stomp, carry=(-96, .8, 0), carry2=(-60, .8), sw1=14, sw2=24, stride=11, lift=8, pace=.055, rush=15, runlean=-24, trail=(-130, .85, 0), trail2=(-70, .85, 34), press=(-62, .78, 0), press2=(-44, .74), wall=(40, .8, 0), wall2=(36, .8), jelly=1.0),
 # 심술 눈사람: 빗자루. 눈덩이 몸이 통통 튐
 'snowman': dict(G=G(N(-96, .62, 40), F(14, .8), y=-4), R=20, hop=34, amp=.9, off=20, tip=6, b1=X.stab, b2=X.rise, a1=X.twin, a2=X.smash, el=X.whirl, s1=Y.stomp, carry=(-100, .62, 46), carry2=(-10, .82), sw2=24, stride=9, lift=8, rush=13, trail=(-130, .7, 24), trail2=(-150, .85, 14), press=(-60, .8, 62), press2=(6, .9), jelly=.8, plan={'x2': 'cloth', 'x3': 'cloth'}),
 # 꼬마 임프 마법사: 마법봉으로 쏘고, 책으로 때림
 'imp': dict(G=G(N(-6, .82, 52), F(-108, .92, 96), y=-3, tw=.1), R=20, hop=42, off=-104, aimf=34, tip=10, lean=-28, b1=Y.flick, b2=X.bash, a1=X.flurry, a2=X.smash, el=X.whirl, s1=X.burst, carry=(-16, .8, 58), carry2=(-108, .92), sw2=7, stride=8, lift=7, rush=14, trail=(-30, .9, 10), trail2=(-120, .92, 10), press=(-14, .9, 44), press2=(-86, .9), plan={'tail': 'tail', 'x3': 'hat'}, more=SHOOT(Y.flick, Y.cast, Y.cast2)),
 # 두꺼비 약장수: 물약을 던지고 배낭에서 새것을 꺼냄
 'toad': dict(G=G(N(-2, .84, 112), F(-84, .84), y=-6, bend=8), R=22, hop=46, amp=.9, off=-70, lean=-28, b1=Y.helm, b2=X.backfist, a1=X.maul, a2=X.pound, el=X.quake, s1=Y.stomp, carry=(0, .84, 112), carry2=(-96, .85), stride=11, rush=20, trail=(-14, .9, 100), trail2=(-110, .9, 34), press=(-16, .9, 96), press2=(-46, .92), jelly=.7, plan={'x2': 'pack'}, more=SHOOT(Y.lob1, Y.lob, Y.lob2)),
 # 선인장 총잡이: 손가락 권총
 'cactus': dict(G=G(N(4, .94), F(-122, .9), tw=.1), R=20, hop=34, off=-118, tip=0, lean=-28, b1=X.backfist, b2=X.stab, a1=X.maul, a2=X.smash, el=X.whirl, s1=X.burst, carry=(-30, .92, 0), carry2=(-112, .92), sw1=16, sw2=20, stride=12, trail=(-40, .94, 0), trail2=(-130, .92, 26), press=(-14, .94, 0), press2=(-52, .92), plan={'x1': 'cloth', 'x2': 'cloth'}, more=SHOOT(Y.bang1, Y.bang, Y.bang2)),
 # 솔방울 포병: 두 손 대포. 반동으로 뒤로 한 바퀴
 'pinecone': dict(G=G({'sw': 0, 'pn': [0, 0, 1], 'pf': [0, 0, 1]}), R=20, hop=36, off=0, b1=Y.butt, b2=Y.helm, a1=X.maul, a2=Y.stomp, el=X.quake, s1=lambda g: Y.tumble(g, 2), stride=9, lift=9, rush=15, more=SHOOT(Y.fire1, Y.fire, Y.fire2)),
 # 망토 유령: 등불을 휘두름. 걷지 않고 미끄러짐
 'ghost': dict(G=G(N(-22, .86, -62), F(-74, .84), y=0, pitch=-5, bend=4), R=24, hop=26, off=-60, wo=-108, lean=-28, b1=X.chop, b2=X.backfist, a1=X.twin, a2=X.smash, el=X.whirl, s1=X.burst, glide=1, trail=(-20, .92, -70), trail2=(-170, .95), press=(-14, .9, -70), press2=(-46, .92), plan={'tail': 'tail', 'x2': 'cloth', 'x1': ('lamp', 2)}),
 # 버섯 주술사: 지팡이를 세워 듦. 갓이 출렁
 'healer': dict(G=G(N(-168, .92, 102), F(-24, .86), y=-4), R=18, hop=34, amp=.9, off=-30, tip=30, b1=X.chop, b2=Y.helm, a1=X.twin, a2=X.smash, el=X.whirl, s1=X.burst, carry=(-168, .92, 100), carry2=(-60, .9), stride=10, lift=8, rush=14, trail=(-176, .95, 120), trail2=(-100, .9, 40), press=(-120, .8, 84), press2=(-22, .92), jelly=.55, plan={'x2': 'cloth', 'x3': 'cloth'}, more={**SHOOT(Y.flick, Y.cast, Y.cast2), 'buff': Y.buff, 'cheer': Y.hooray, 'sig': Y.spores}),
 # 호박 허수아비: 등불이 추처럼 흔들림. 팔다리가 건들건들
 'pumpkin': dict(G=G(N(4, .88), F(-120, .92), y=-4), R=20, hop=36, off=-110, b1=X.backfist, b2=Y.helm, a1=X.maul, a2=X.smash, el=X.whirl, s1=X.burst, carry=(0, .88, 0), carry2=(-120, .94), sw2=26, stride=13, lift=13, trail=(-10, .92, 0), trail2=(-150, .95, 24), press=(-6, .9, 0), press2=(-44, .92), plan={'x1': 'lamp', 'x2': 'hat'}, more={**SHOOT(Y.flick, Y.cast, Y.cast2), 'buff': Y.buff, 'cheer': Y.hooray, 'sig': Y.hypno}),
 # 도깨비불: 커다란 얼굴과 두 손. 입으로 뿜음
 'wisp': dict(G=G(N(-46, .95), F(-8, .95), y=11, pitch=-2, bend=2), R=22, hop=24, off=-10, b1=X.hook, b2=Y.helm, a1=X.maul, a2=X.pound, el=X.quake, s1=lambda g: Y.tumble(g, 2), glide=1, trail=(-160, .95, None), trail2=(-166, .95), press=(-30, .95, 0), press2=(-64, .95), jelly=.8, plan={'tail': 'cloth'}, more=SHOOT(Y.blow1, Y.blow, Y.blow2)),
 # ── 네 발·벌레·새(G 대신 W): 동물 묶음에 그 종만의 동작을 덮어씀(crawl.py)
 # 썩은 멧돼지: 먼 뒷다리를 끌며 비척비척, 엄니로 받아 올림
 'zombie': dict(W=dict(y=-3, neck=[-8], jaw=10, bend=3), R=24, loops=dict(idle=Z.zidle, walk=Z.zwalk, run=Z.zrun), clips=dict(b1=Z.gore, b2=Z.chomp, a1=Z.ram, a2=Z.trample, el=Z.frenzy), plan={'tail': 'tail'}),
 # 무당벌레: 세 발씩 쪼르르, 웅크려 데굴데굴
 'swarm': dict(W=dict(y=-1), R=20, loops=dict(idle=Z.bidle, walk=Z.bwalk, run=Z.brun), clips=dict(b1=Z.nibble, b2=Z.shellbash, a1=Z.rollout, a2=Z.bellybump, s1=Z.roll2), plan={'x1': 'ear'}),
 # 용암 도롱뇽: 낮게 스르르, 불 뿜기
 'salamander': dict(W=dict(y=-2, neck=[2]), R=22, loops=dict(idle=Z.lidle, walk=Z.lwalk, run=Z.lrun), clips=dict(b1=Z.snapbite, b2=Z.rake, a1=Z.rakebite, a2=Z.bellyflop, el=Z.firebreath), plan={'tail': (3.6, 3.2, .3, .45, 0., 13)}),
 # 전갈: 집게를 치켜들고, 꼬리침이 머리 위를 넘어옴
 'scorpion': dict(W=dict(y=-1, fn=[2, 4], ff=[3, 6, 2]), R=18, loops=dict(idle=Z.cidle, walk=Z.cwalk, run=Z.crun), clips=dict(b1=Z.pinch, b2=Z.pinch2, a1=Z.clawclaw, a2=Z.sting, el=Z.crush, s1=Z.stingrain, taunt=Z.brandish), plan={'tail': 'sting'}),
 # 박쥐: 뒤집히고 꽂히고 비명
 'bat': dict(W=dict(y=2), R=24, float=8, loops=dict(idle=Z.flit, walk=lambda g: Z.flit(g, 1.1, -10, 20, .04, 2), run=lambda g: Z.flit(g, 1.25, -24, 15, .0267, 5)), clips=dict(b1=Z.swoop, b2=Z.wingslap, a1=Z.corkscrew, a2=Z.divebomb, el=Z.screech, s1=Z.cocoonburst, pop=Z.puff1, shot=Z.puff, shot2=Z.puff2, down=Z.flutterdown, fall=Z.flutterfall)),
 # 나비: 큰 날개로 가루 바람
 'flying': dict(W=dict(y=2), R=20, float=8, loops=dict(idle=lambda g: Z.flit(g, 1., 0, 24, .05), walk=lambda g: Z.flit(g, 1.1, -7, 20, .045, 2), run=lambda g: Z.flit(g, 1.25, -18, 15, .031, 4)), clips=dict(b1=Z.gust, b2=Z.flitram, a1=Z.gust2, a2=Z.pirouette, el=Z.powder, s1=Z.typhoon, pop=Z.dust1, shot=Z.dust, shot2=Z.dust2, down=Z.flutterdown, fall=Z.flutterfall), plan={'x1': 'ear', 'x2': 'ear'}),
 # 돌 가고일: 날개로 떠서 할퀴고 내리꽂힘
 'gargoyle': dict(G=G(N(-104, .92), F(-58, .92), y=2, pitch=-6, bend=5), R=26, hop=34, amp=.8, off=-60, lean=-28, px=-6, b1=X.hook, b2=X.backfist, a1=X.maul, a2=X.pound, el=X.quake, s1=X.quakeburst, glide=1, trail=(-150, .95, None), trail2=(-140, .95), press=(-70, .86, 0), press2=(-44, .8), wall=(48, .8, 0), wall2=(40, .8), more=SHOOT(Y.blow1, Y.blow, Y.blow2)),
}
def lib(n):
    """두 발 졸개: 동작 이름 → (자세 함수, 장마다 초, 닿는 때, 멈칫), 한 바퀴 도는 동작"""
    import tiers
    g = dict(FOES[n[3:]]); g['id'] = n; pick = lambda k, d: g.get(k) if callable(g.get(k)) else d; gl = g.get('glide')
    L = {'idle': X.idle(g), 'walk': (Y.drift if gl else X.strut)(g), 'run': (Y.zoom if gl else X.dash)(g), 'push': X.shove(g), 'victory': X.cheer(g), 'rdy': X.ready(g), 'dz': X.dizzy(g)}
    C = {k: g[k](g) for k in ('b1', 'b2', 'a1', 'a2', 'el', 's1')}
    for k, f in dict(hit=X.hurt, hit2=X.hurt2, stagger=X.reel, toss=X.tossed, down=X.fallen, fall=X.trip, jab=X.jab, block=X.block, leap=X.leap, dodge=X.dodge, sweep=X.sweep, grab=X.grab, look=X.look, itch=X.stretch, taunt=X.taunt, rdy2=X.feint, sh=X.startle).items(): C[k] = pick(k, f)(g)
    C['el2'] = tiers.held(C['el'], .24)
    for k, f in g.get('more', {}).items(): C[k] = f(g)
    if 'shot2' in C: C['shot3'] = tiers.held(C['shot2'], .24, .46)
    return L, C
def wild(n, L, C):
    """네 발·벌레·새: 동물 묶음(L, C)을 더 잘게 나눠 찍고, 그 종만의 동작으로 덮어씀"""
    import tiers
    g = dict(FOES[n[3:]]); g['id'] = n; g['G'] = g['W']; L = dict(L); C = {k: Z.finer(v) for k, v in C.items()}
    for k, f in g['loops'].items(): L[k] = f(g)
    for k, f in g['clips'].items(): C[k] = f(g)
    if 'el' in g['clips']: C['el2'] = tiers.held(C['el'], .24)
    if 'shot2' in g['clips']: C['shot3'] = tiers.held(C['shot2'], .24, .46)
    return L, C
