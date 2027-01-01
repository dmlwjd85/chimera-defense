"""카드로 다시 그린 원화(art-src/card_art/<종>_<입>.webp) → 게임 도트.
쓰는 법: python3 tools/carddot/make.py <종> [입=closed]  → art-src/card_art/dot/<종>_<입>.png
눈은 칸이 몇 개뿐이라 EYES에 손으로 찍음((x, y, 글자 그림). K 먹 · Y 금색 눈 · w 흰색)."""
import os, sys; sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); ROOT = os.path.join(HERE, '..', '..'); import dot, face
C = {'V': (0xd9, 0xa8, 0xff), 'R': (0xb0, 0x38, 0x40), 'h': (0xff, 0xf6, 0xe0), 'K': (0x16, 8, 6), 'Y': (0xff, 0xc8, 0x30), 'w': (0xf5, 0xe7, 0xd6), 'o': (0xec, 0x8c, 0x28)}
W, H = 116, 92            # 가장 큰 칸 수(외곽선 뺀 크기)
SW, SH = 130, 106         # 영물은 조금 더 큼(옛 영물 도트 키 105칸에 맞춤)
WIDE = {'grasshopper': 130}      # 더듬이·뒷다리 때문에 몸이 작아지는 종은 가로를 더 줌
KEY = {'snake': 'mag', 'snake_spirit': 'mag', 'bighorn': 'mag', 'bighorn_spirit': 'mag', 'frog': 'magenta', 'grasshopper': 'magenta', 'grasshopper_spirit': 'magenta', 'frog_spirit': 'red'}      # 원화 배경색(없으면 초록)
TOL = {'rabbit_spirit': 60, 'bear_spirit': 60, 'frog_spirit': 110}      # 배경과 닮은 색이 있는 원화(초록 띠·쑥·금장식)
EDGE = {'fox_spirit': 5}
THIN = ('ant', 'grasshopper')      # 다리·더듬이가 가는 종
POP = {'snake': .35, 'snake_spirit': .3, 'crow_spirit': .8, 'dog_spirit': .7, 'monkey': .35, 'frog': .5, 'ant': .3, 'grasshopper': .5, 'dog': .3, 'crow': .25, 'eagle': .4, 'rabbit': .4, 'rooster': .5, 'tiger': 0, 'bear': .2, 'bighorn': .3, 'bison': .15}      # 명암 넓히기(기본 .6). 원화가 이미 또렷하면 낮게
MUST = {'bison': ((0x62, 0x5a, 0x66),), 'wolf_spirit': (C['V'], (0x8c, 0x2e, 0x2e), (0xe0, 0x78, 0x78)), 'rooster': ((0x1d, 0x4a, 0x40), (0x3c, 0x7a, 0x62)), 'eagle': ((0xf2, 0xb0, 0x20),),
        'tiger': ((0xb0, 0x58, 0x50), (0xd4, 0x50, 0x58), (0x7a, 0x1c, 0x28))}      # 코·혀·입속처럼 좁지만 꼭 있어야 하는 색
EYES = {
    'tiger': [(78, 8, ['.wwwww..', 'KKKKKw..', '.KYKYKK.', '..KYYK..', '..wwwK..']), (91, 9, ['..www', '.KKK.', '.YKYK', '.KKw.'])],
    'wolf': [(86, 19, ['.KKK..', 'KKKKKK', '.KYKYK', '..YYYK']), (98, 20, ['KKKK', 'YKYK', 'YYK.'])],
    'fox': [(85, 25, ['KKKK....', '.KKYKK..', '..KYYKKK', '...KK...']), (96, 25, ['..KK', '.KKK', 'KYKY', '.KYK'])],
    'bighorn': [(48, 18, ['KKKK..', '.KKKKK', '..KYKY', '..KYYK']), (59, 18, ['.KK', 'KKK', 'YKK', 'YK.'])],
    'bison': [(76, 32, ['KKK.....', '.KKKKK..', '.KKYKYKK', '..KYYYK.']), (88, 34, ['...KK', '.KKKK', 'KYKYK', '.YYK.'])],
    'dog': [(73, 19, ['KK.....', 'KKKKK..', '.KYKYKK', '..YYYK.']), (83, 19, ['..KK', '.KKK', 'KYK.', '.YK.'])],
    'crow': [(75, 47, ['.KKKK.', 'KYKYYK', '.KYYK.', '..KK..'])],
    'eagle': [(73, 49, ['KKKKK..', '.KKKKKK', '..KYKYK', '...YYK.'])],
    'rooster': [(68, 12, ['.KKK.', 'KYKYK', 'KYYYK', '.KKK.'])],
    'rabbit': [(56, 32, ['..KKKK..', 'KKKKKKKK', '.KhKKYK.', '.KKKYYK.', '.KYYYYK.', '..KKKK..']), (72, 33, ['KK', 'hK', 'KK', 'YK', 'YK', 'K.'])],
    'monkey': [(70, 16, ['KKK....', '.KKKKK.', '..KYKYK', '..wYYK.']), (81, 17, ['...KK', '.KKKK', 'KYKY.', '.YYw.'])],
    'ant': [(71, 29, ['KKK....', 'KKKKK..', '.KYYKK.', '..KYYK.', '...KKK.']), (87, 30, ['.KK', 'KYK', 'YYK'])],
    # 키메라(원화에서 눈이 작아 뭉개진 것만)
    'auto_eagle_tiger': [(75, 50, ['KKKK...', '.KYKYKK', '..KYYK.']), (84, 52, ['..KK', '.KKK', 'KYKY', '.YK.'])],
    'auto_bison_eagle': [(70, 33, ['KKK....', '.KKKKK.', '.KwKYKK', '..KYYK.'])],
    'phoenix': [(65, 25, ['.KKKK.', 'KwKKKK', 'KYKYK.', '.KKK..'])],
    'auto_crow_tiger': [(51, 27, ['KKK..', 'KKKK.', 'YKYK.', '.YYK.']), (60, 26, ['...KKKK', '.KKYKYK', '.KYYYK.', '..KKK..'])],
    'auto_bear_eagle': [(52, 30, ['KKK.', '.KwK', '..K.']), (58, 31, ['.KK', 'KwK'])],
    'cheese_thief': [(63, 39, ['KKK....', '.KKKK..', '..KYKK.', '..KYYK.']), (70, 40, ['..KK', '.KKK', 'KYKY', '.KYK'])],
    'auto_ant_tiger': [(82, 32, ['KKKK...', '.KYKYKK', '.KYYYK.', '..KKK..'])],
    'bear_tiger': [(72, 14, ['KKKK..', '.KYKYK', '.KYYK.', '..KK..']), (82, 14, ['.KKK', 'KYKY', '.YK.'])],
    'auto_ant_bear': [(72, 32, ['KKK...', '.KKKK.', '.KwKYK', '..KYK.']), (84, 34, ['.KK', 'KYK', 'KK.'])],
    'auto_ant_bison': [(35, 48, ['.KKKK.', 'KKwKYK', '.KYYK.']), (48, 49, ['.KK', 'KwK', 'KYK'])],
    'auto_ant_crow': [(76, 34, ['.YYY.', 'YwKKY', 'YKKKY', '.YYY.'])],
    'auto_ant_dog': [(52, 29, ['.KKK.', 'KKwKK', 'KYKKK', 'KYYKK', '.KKK.']), (65, 28, ['KKK.', 'wKKK', 'KKYK', 'KYYK', '.KK.'])],
    'auto_ant_eagle': [(74, 46, ['KK...', 'KYKK.', 'KYwKK', '.YKKK', '..YYK'])],
    'auto_ant_fox': [(96, 32, ['.KKK...', 'KKYwKK.', '.KYKYKK', '..KYYK.'])],
    'auto_ant_monkey': [(41, 30, ['KKK..', 'KKKKK', '.YwKY', '.wYY.']), (48, 30, ['..KKK', 'KKKKK', 'YwKY.', '.YYw.'])],
    'auto_ant_rooster': [(64, 34, ['.KKK.', 'KYwKK', 'KYKKY', '.KYYK'])],
    'auto_ant_wolf': [(66, 31, ['KKK....', '.KKKKK.', '..KYwKK', '..KYYK.'])],
    'auto_bear_bighorn': [(68, 31, ['KKKK..', '.KKwKK', '.KYKYK']), (81, 31, ['...K', '.KKK', 'KYwK', '.KYK'])],
    'auto_bear_crow': [(69, 18, ['KKKKK.', '.KYYKK', '.YwKYK', '..YYK.'])],
    'auto_bear_fox': [(35, 16, ['KKK...', '.KKKK.', '.KYKYK', '..YYK.']), (44, 18, ['..KK', '.KKK', 'KYKY', '.YK.'])],
    'auto_bear_monkey': [(45, 30, ['.KK', 'KwK', 'KKK']), (53, 32, ['KK', 'wK', 'KK'])],
    'auto_bear_rooster': [(64, 18, ['.KKK.', 'KKwKK', 'KoKKK', 'KooKw', '.KKK.'])],
    'auto_bear_wolf': [(79, 8, ['..KKK', 'KKYKK', 'KYYK.'])],
    'auto_bighorn_bison': [(71, 44, ['KKKK..', 'KKYKYK', '.KYYK.']), (89, 45, ['..KK', 'KYKY', '.YYK'])],
    'auto_bighorn_crow': [(56, 20, ['.KKKK.', 'wKKwKw', 'wYKKYw', '.YYYY.'])],
    'auto_bighorn_dog': [(57, 22, ['.KKKK.', 'KKKwKK', '.oKKoK', '..oo..']), (69, 22, ['.KKK', 'KKwK', 'KoKo', '.oo.'])],
    'auto_bighorn_eagle': [(60, 34, ['KKKK..', '.KYwKK', '.KKKYK', '..YY..']), (68, 36, ['.KK', 'YKK', '.KK'])],
    'auto_bighorn_fox': [(46, 27, ['.KKK..', 'KKYwKK', '.YKKYK', '..YY..']), (57, 28, ['.KK', 'KwK', 'YKY', '.Y.'])],
    'auto_bighorn_rooster': [(66, 21, ['KKKK.', '.KwKK', '.YKYK', '..YY.'])],
    'auto_bighorn_tiger': [(54, 20, ['KKKK..', '.KYKYK', '..KYYK', '...KK.']), (66, 22, ['..KK', '.KKK', 'KYKY', '.KYK'])],
    'auto_bison_crow': [(80, 49, ['KKKK..', '.KYKYK', '..YYK.'])],
    'auto_bison_fox': [(84, 31, ['KKK...', '.KKKKK', '.KYKYK', '..YYK.']), (97, 33, ['.KK', 'KYK', 'YYK'])],
    'auto_bison_tiger': [(83, 36, ['KKKK..', 'KKYKYK', '.KYYYK', '..KKK.']), (96, 36, ['.KKK', 'KYKY', '.YYK'])],
    'auto_crow_rabbit': [(50, 32, ['.KKKK.', 'KYKwYK', 'KYKKYK', '.KYYK.'])],
    'auto_crow_monkey': [(26, 71, ['KKK..', 'KYKKK', '.YYK.']), (36, 71, ['..KKK', 'KKYKK', '.YYK.'])],
    'auto_crow_wolf': [(115, 25, ['KKKK..', '.KwwK.', '..wwwK'])],
    'auto_crow_rooster': [(63, 21, ['.KK.', 'KwKK', 'KKKK', '.KK.']), (72, 23, ['.K.', 'KwK', 'KKK'])],
    'auto_ant_grasshopper': [(70, 27, ['.KK..', 'KwwK.', 'KwKKK', 'KKKKK', '.KKK.'])],
    'auto_bear_frog': [(50, 14, ['KKKK.', 'KKwKK', 'KKKKK', '.KKK.'])],
    'auto_bighorn_grasshopper': [(70, 30, ['.KKK.', 'KKwKK', 'KoKKo', '.ooo.']), (81, 32, ['.KK', 'KwK', 'oKo'])],
    'auto_bison_grasshopper': [(90, 48, ['KKKK..', '.wwKKK', '.wKwKK', '..KKK.'])],
    'auto_crow_grasshopper': [(63, 31, ['.YYY.', 'YwKKY', 'YKKKY', '.YYY.'])],
    'auto_dog_grasshopper': [(84, 20, ['..KKK.', 'KKKwKK', '.oKKoK', '..oo..']), (97, 19, ['.KK', 'KwK', 'KKo'])],
    'auto_eagle_frog': [(58, 25, ['KKKK..', '.KKKKK', '.KYKYK', '..YYK.'])],
    'auto_eagle_grasshopper': [(77, 35, ['KKKK..', '.KKKKK', '.KYKYK', '..YYK.'])],
    'bullfrog': [(50, 18, ['.KKKK.', 'KYwKYK', 'KYKKYK', '.KYYK.']), (67, 19, ['..KK', '.KKK', 'KYwK', '.KYK'])],
    'auto_frog_monkey': [(76, 47, ['KKK', 'KwK', 'KKK']), (86, 47, ['KKK', 'KwK', 'KKK'])],
    'auto_dog_tiger': [(64, 32, ['.KKK..', 'KKwKK.', 'KYKYK.', '.YYK..']), (76, 29, ['.KKK.', 'KKwKK', 'KYKYK', '.YYK.'])],
    'auto_dog_rooster': [(71, 22, ['.KK.', 'KwKK', 'oKKo', '.oo.']), (81, 22, ['.K.', 'KwK', 'oKo'])],
    'auto_dog_wolf': [(73, 9, ['..KKK', '.KYwK', 'KYKK.', '.KK..'])],
    'auto_eagle_fox': [(75, 37, ['.KKKK.', 'KKYwKK', '.YKKY.'])],
    'auto_eagle_monkey': [(61, 30, ['.KKK.', 'KKwKK', 'oKKKo', '.oo..']), (69, 30, ['.KK', 'KwK', 'KKK', '.oo'])],
    'auto_eagle_rabbit': [(84, 41, ['.KK.', 'KwKK', 'KoKK', '.oK.'])],
    'auto_dog_eagle': [(80, 39, ['.KKK', 'KwKK', 'KKKK', '.KK.'])],
    'auto_dog_fox': [(67, 14, ['.KKK', 'KwKK', 'KKKK', '.KK.']), (79, 11, ['KKKK', 'KwKK', '.KKK'])],
    'auto_dog_rabbit': [(58, 38, ['ww', 'ww']), (75, 36, ['ww', 'ww'])],
    'auto_dog_monkey': [(88, 22, ['KK....', 'KKKK..', '.KYwKK', '.KKYKK', '..YYK.']), (99, 26, ['.KKK', 'KwKK', 'KYKK'])],
    'auto_eagle_wolf': [(75, 34, ['.KKK.', 'KYwKK', '.YKY.'])],
    'auto_fox_grasshopper': [(47, 37, ['.KKK..', 'KKwKK.', '.YKYKK', '..YY..']), (57, 39, ['..KKK.', '.KKwKK', 'KKYKY.', '..YY..'])],
    'auto_fox_monkey': [(48, 23, ['KKK...', '.KKKK.', '.KYwKK', '..YYK.']), (57, 25, ['.KK', 'KYw', 'KYK'])],
    'auto_fox_rabbit': [(83, 40, ['KKK...', '.KKKKK', '..RwKK', '...KK.'])],
    'auto_fox_wolf': [(31, 16, ['KKK...', '.KKKK.', '.KYwKK', '..YYK.']), (39, 19, ['.KK', 'KYK', 'YYK'])],
    'auto_monkey_rabbit': [(50, 39, ['.KKK.', 'KKwKK', 'KoKKK', '.KKK.']), (58, 40, ['.KK', 'KwK', 'KKK', '.K.'])],
    'auto_monkey_rooster': [(61, 60, ['KKK..', 'KYwKK', '.YKKK', '..YYK'])],
    'auto_monkey_tiger': [(48, 19, ['KKKKK', 'wKwKK', 'wwKKw', '.www.'])],
    'auto_monkey_wolf': [(45, 10, ['..KKK', '.K..K', 'K....'])],
    'auto_rabbit_rooster': [(77, 34, ['.KKK.', 'KYwKK', 'KYKYK', '.YYK.'])],
    'auto_rabbit_tiger': [(77, 43, ['.KKKKK..', 'KKKKwKK.', '.YYKKYYK', '.KYYYYKK', '..KKKK..']), (93, 45, ['.KK', 'KwK', 'KYK', '.YK'])],
    'auto_rabbit_wolf': [(51, 38, ['KKKK..', '.KKwKK', '.wKKwK', '...KKK']), (61, 39, ['.KKK', 'KKwK', 'wKK.'])],
    'auto_rooster_tiger': [(82, 15, ['KKKK.', '.KwKK', 'KYKYK', '.YYK.'])],
    'auto_rooster_wolf': [(73, 14, ['..KKK', '.K...', 'K....'])],
    'auto_tiger_wolf': [(95, 28, ['KKK...', '.KKKKK', '.KYKYK', '..YYK.']), (107, 29, ['.KKK', 'KKYK', 'KYYK'])],
    'auto_bear_dog': [(48, 10, ['.KKK.', 'KKwKK', '.KKK.'])],
    'auto_bear_rabbit': [(59, 53, ['KK....', 'KKKK..', '.KwKK.', '.KKKK.', '..oo..']), (75, 54, ['..KK', '.KKK', 'KwK.', 'KKo.'])],
    'auto_bison_rooster': [(66, 23, ['KKK...', '.KKKK.', '..KYKK', '..KKK.'])],
    'auto_bighorn_monkey': [(10, 67, ['.KK', 'KwK', 'KoK', '.K.']), (19, 67, ['.KK.', 'KwKK', 'KoKK', '.KK.'])],
    'jackalope': [(27, 34, ['.KKK.', 'KKwKK', 'KKKKK', '.KKK.']), (36, 36, ['.KK', 'KwK', 'KKK'])],
    'thunderbird': [(70, 31, ['KKKKK.', '.KYKYK', '.KYYK.'])],
    'wolf_in_sheep': [(77, 35, ['KKK...', '.KKKK.', '.KYKYK', '..KYYK']), (89, 36, ['..KK', '.KKK', 'KYKY', '.YYK'])],
    'auto_crow_dog': [(76, 32, ['.KKK.', 'KKwKK', 'KKKKK', '.KKK.'])],
    # 영물
    'tiger_spirit': [(82, 18, ['KKKKKKK', '.KYKYKK', '..KYYK.']), (96, 18, ['.KKK.', 'KYKYK', '.YYK.'])],
    'wolf_spirit': [(73, 10, ['.KKKKK', 'KVVKVK', '.KVVK.'])],
    'bear_spirit': [(92, 21, ['KKKK...', '.KKKKK.', '..KYKYK', '..KYYK.']), (107, 21, ['.KK', 'KKK', 'YKY', 'YYK'])],
    'fox_spirit': [(85, 50, ['KKKK....', '.KKKKK..', '..KYKYKK', '..RYYKK.', '........']), (95, 51, ['..KK', '.KKK', 'KYKY', '.KYK'])],
    'bighorn_spirit': [(46, 22, ['KKKKK..', '.KKKKK.', '..KYKYK', '...YYK.']), (58, 22, ['..KK', '.KKK', '.YKY', '.YYK'])],
    'crow_spirit': [(70, 33, ['.KKKK.', 'KYYKYK', '.KYYK.'])],
    'rooster_spirit': [(64, 28, ['KKKKK', '.KYYK', '.YYKK', '..YY.'])],
    'rabbit_spirit': [(45, 35, ['.KKKKK..', 'KKKKKKKK', '..KhKYK.', '..KKYYK.', '...KKK..'])],
    'monkey_spirit': [(44, 40, ['KKKK...', '.KKKKK.', '..YKYK.', '..wYw..']), (52, 40, ['..KK', 'KKKK', 'KYKY', '.Yw.'])],
    'eagle_spirit': [(70, 30, ['KKKK.', '.KwKK', '.YKYK', '..YY.'])],
    'bison_spirit': [(83, 35, ['KKK...', '.KKKK.', '..KYYK', '..KYKY', '...KK.']), (98, 39, ['..KKK', '.KKYY', 'KYKYK', '.KKK.'])],
    'dog_spirit': [(89, 13, ['KKK..', '.KYYK', '..YYK']), (52, 17, ['KK..', 'KYYK', '.wYY']), (60, 17, ['..KK', 'KYYK', 'YYw.']), (113, 36, ['KK..', 'wYYK', '.wYK'])],
    'ant_spirit': [(48, 20, ['KKK...', 'KKKKK.', '.KYYYK', '..KYYK']), (57, 20, ['.KK', 'KYY', 'KYK'])],
    'frog_spirit': [(62, 18, ['..KKKKK..', '.KwwKKKK.', 'KKwwKKKKK', 'KYKKKKKYK', 'KYYKKKYYK', 'KoYYYYYoK', '.KKoooKK.', '...KKK...']), (91, 19, ['.KKK.', 'KwKKK', 'KYKYK', '.KKK.'])],
    'bear': [(98, 16, ['KKK...', 'KKKKK.', '.KYKYK', '..YYK.']), (110, 16, ['.KK', 'KKK', 'KYK', 'YYK'])],
}
def make(sp, mouth='closed', eyes=True):
    """mouth: closed · roar(입 벌림) · spirit(영물: 갑옷·장신구 그대로)"""
    A = lambda m: os.path.join(ROOT, 'art-src', 'card_art', f'{sp}_{m}.webp'); k = f'{sp}_spirit' if mouth == 'spirit' else sp; bg = KEY.get(k, 'green'); thin = sp in THIN
    a, al = dot.cut(A(mouth), bg, thin=thin, tol=TOL.get(k, 12)); h, w = al.shape; mw, mh = (SW, SH) if mouth == 'spirit' else (WIDE.get(sp, W), H); n = mh if w * mh / h <= mw else round(mw * h / w); p = POP.get(k, .4 if mouth == 'spirit' else .6)
    if p: a = dot.pop(a, al, p)
    ref = a, al
    if mouth == 'roar': r, rl = dot.cut(A('closed'), bg, thin=thin); ref = (dot.pop(r, rl, p) if p else r), rl      # 색표는 입 다문 원화 것을 같이 씀
    pal = dot.palette(*ref, must=(*MUST.get(k, ()), C['Y'])); o = dot.dots(a, al, pal, n, keep=0 if mouth == 'spirit' else 1, thin=thin, edge=EDGE.get(k, 0))
    if mouth != 'roar': o = face.apply(k, o, pal, a, al, when='smooth')
    for e in EYES.get(k, []) if eyes else []: dot.eye(o, pal, *e, C)
    if mouth != 'roar': o = face.apply(k, o, pal, a, al)
    return dot.paint(o, pal)
CW, CH = 128, 104            # 키메라
CPOP, CTOL, CEDGE = {'auto_bighorn_crow': .8, 'auto_crow_wolf': .15}, {}, {}
CMUST = {c: ((0x8c, 0x2e, 0x2e), (0xe0, 0x78, 0x78)) for c in ('auto_crow_tiger', 'auto_eagle_tiger', 'bear_tiger', 'auto_bison_wolf', 'auto_ant_bear', 'auto_bear_eagle', 'auto_eagle_wolf', 'auto_monkey_rooster', 'auto_ant_tiger', 'auto_bighorn_tiger', 'auto_crow_dog', 'auto_dog_wolf', 'auto_monkey_tiger')}      # 입 속과 혀는 붉게
CUT = {
    'ant_teen': '16.5,57.5 22.5,54 24.5,52.5 27,52.5 26.5,60 23.5,64 16.5,64',      # 일곱 번째 다리
    'frog': '74,63.5 91,62 91,73 64,73 64,69 72,67.5', 'frog_baby': '34,45 38.5,43 44,40.5 47.5,41 48.5,43.5 45,45.5 39,45.5', 'frog_teen': '42,54 49,51 53,48 57,44.5 60.5,46 61.5,52 65.5,57 64.5,60.5 57,61.5 49,59.5 44,57',      # 배 밑에 조각만 보이는 먼 뒷발      # 카드 그림에 꼬리가 둘이거나 다리가 하나 더 있는 것: 남는 쪽을 걷어 냄(칸 좌표 다각형)
    'auto_bighorn_fox': '60,64 88,64 88,107 57,107 57,97 60,90', 'auto_bison_crow': '8,73 19,73 21,78 21,94 8,94', 'auto_bison_dog': '0,46 15,47 19,52 18,60 14,69 0,69',
    'auto_rabbit_tiger': '20,40 44,40 44,53 36,55 24,57 21,52', 'auto_bison_monkey': '80,86 92,80 100,77 111,76 111,105 78,105'}
CSOFT = ('auto_crow_wolf',)      # 가장 밝은 색이 몸에 흰 줄로 남는 것: 그 색을 한 단계 어두운 색으로(눈은 그 뒤에 찍음)
CFLIP = ('auto_crow_tiger', 'auto_rabbit_rooster', 'auto_fox_rooster', 'auto_fox_rabbit', 'auto_dog_rabbit', 'auto_dog_rooster', 'auto_dog_tiger', 'auto_bison_monkey', 'auto_bison_rabbit', 'auto_bison_rooster', 'auto_bison_tiger', 'auto_bison_dog', 'auto_bear_rooster', 'auto_bighorn_bison', 'auto_ant_dog', 'auto_ant_eagle', 'auto_ant_rooster', 'auto_ant_tiger', 'auto_ant_wolf', 'auto_ant_frog', 'auto_ant_grasshopper', 'auto_bighorn_frog', 'auto_dog_grasshopper', 'auto_eagle_grasshopper', 'auto_grasshopper_monkey', 'auto_frog_tiger')      # 카드에서 왼쪽을 보는 키메라(아군은 오른쪽을 봄)
CTHIN = lambda c: 'ant_' in c.replace('auto_', '') or 'grasshopper' in c      # 더듬이·곤충 다리
import fierce_ids as FZ      # 다시 그린 키메라는 옛 그림에 맞춘 손질을 안 씀
for _t in (CPOP, CTOL, CEDGE, CMUST, CUT, EYES):
    for _n in FZ.IDS: _t.pop(_n, None)
CFLIP, CSOFT = tuple(n for n in CFLIP if n not in FZ.IDS), tuple(n for n in CSOFT if n not in FZ.IDS)
def chimera(cid, key='green'):
    h = os.path.join(ROOT, 'art-src', 'card_art', 'hand', cid + '.png')
    if os.path.exists(h): from PIL import Image; return Image.open(h)      # 카드 그림 자체가 틀려서(꼬리 둘 등) 직접 고쳐 그린 것은 그대로 씀
    a, al = dot.cut(os.path.join(ROOT, 'art-src', 'card_art', 'chimera', cid + '.webp'), key, flip=cid in CFLIP, thin=CTHIN(cid), tol=CTOL.get(cid, 12)); h, w = al.shape; n = CH if w * CH / h <= CW else round(CW * h / w)
    if cid in CUT: import numpy as np, cv2; al = al.astype(np.float32).copy(); cv2.fillPoly(al, [np.array([[(float(v) - 2) * h / n for v in q.split(',')] for q in CUT[cid].split()]).round().astype(np.int32)], 0.)
    a = dot.pop(a, al, CPOP.get(cid, .4)); pal = dot.palette(a, al, must=(*CMUST.get(cid, ()), C['Y'])); o = dot.dots(a, al, pal, n, keep=0, thin=CTHIN(cid), edge=CEDGE.get(cid, 0))
    if cid in CSOFT: L = dot.lab(pal[:-1])[:, 0].argsort(); o[(o == L[-1]) | (o == L[-2])] = L[-3]
    o = face.apply(cid, o, pal, a, al, when='smooth')
    for e in EYES.get(cid, []): dot.eye(o, pal, *e, C)
    o = face.apply(cid, o, pal, a, al)      # 코·입·얼굴 테두리
    return dot.paint(o, pal)
if __name__ == '__main__' and sys.argv[1] == 'chimera':
    d = os.path.join(ROOT, 'art-src', 'card_art', 'dot', 'chimera'); os.makedirs(d, exist_ok=True)
    for c in sys.argv[3:]: im = chimera(c, sys.argv[2]); im.save(os.path.join(d, c + '.png')); print(c, im.size)
elif __name__ == '__main__':
    sp = sys.argv[1]; m = sys.argv[2] if len(sys.argv) > 2 else 'closed'; d = os.path.join(ROOT, 'art-src', 'card_art', 'dot'); os.makedirs(d, exist_ok=True); im = make(sp, m); im.save(os.path.join(d, f'{sp}_{m}.png')); print(sp, m, im.size)
