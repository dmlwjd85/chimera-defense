"""카드로 다시 그린 원화(art-src/card_art/<종>_<입>.webp) → 게임 도트.
쓰는 법: python3 tools/carddot/make.py <종> [입=closed]  → art-src/card_art/dot/<종>_<입>.png
눈은 칸이 몇 개뿐이라 EYES에 손으로 찍음((x, y, 글자 그림). K 먹 · Y 금색 눈 · w 흰색)."""
import os, sys; sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); ROOT = os.path.join(HERE, '..', '..'); import dot
C = {'V': (0xd9, 0xa8, 0xff), 'R': (0xb0, 0x38, 0x40), 'h': (0xff, 0xf6, 0xe0), 'K': (0x16, 8, 6), 'Y': (0xff, 0xc8, 0x30), 'w': (0xf5, 0xe7, 0xd6), 'o': (0xec, 0x8c, 0x28)}
W, H = 116, 92            # 가장 큰 칸 수(외곽선 뺀 크기)
SW, SH = 130, 106         # 영물은 조금 더 큼(옛 영물 도트 키 105칸에 맞춤)
WIDE = {'grasshopper': 130}      # 더듬이·뒷다리 때문에 몸이 작아지는 종은 가로를 더 줌
KEY = {'frog': 'magenta', 'grasshopper': 'magenta', 'grasshopper_spirit': 'magenta', 'frog_spirit': 'red'}      # 원화 배경색(없으면 초록)
TOL = {'rabbit_spirit': 60, 'bear_spirit': 60, 'frog_spirit': 110}      # 배경과 닮은 색이 있는 원화(초록 띠·쑥·금장식)
EDGE = {'fox_spirit': 5}
THIN = ('ant', 'grasshopper')      # 다리·더듬이가 가는 종
POP = {'crow_spirit': .8, 'dog_spirit': .7, 'monkey': .35, 'frog': .5, 'ant': .3, 'grasshopper': .5, 'dog': .3, 'crow': .25, 'eagle': .4, 'rabbit': .4, 'rooster': .5, 'tiger': 0, 'bear': .2, 'bighorn': .3, 'bison': .15}      # 명암 넓히기(기본 .6). 원화가 이미 또렷하면 낮게
MUST = {'rooster': ((0x1d, 0x4a, 0x40), (0x3c, 0x7a, 0x62)), 'eagle': ((0xf2, 0xb0, 0x20),),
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
    'eagle_spirit': [(69, 30, ['KKKKK..', '.KKKKKK', '..KYKK.', '...KK..'])],
    'dog_spirit': [(89, 13, ['KKK..', '.KYYK', '..YYK']), (74, 14, ['KK..', '.YYK', '..YK'])],
    'ant_spirit': [(48, 20, ['KKK...', 'KKKKK.', '.KYYYK', '..KYYK']), (57, 20, ['.KK', 'KYY', 'KYK'])],
    'frog_spirit': [(60, 18, ['..KKKKK..', '.KYYYYYK.', 'KKKKKKKKK', '.KYKKKYK.', '..YYYYY..']), (91, 19, ['.KKK.', 'KYYYK', 'KKKKK', '.YKY.'])],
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
    for e in EYES.get(k, []) if eyes else []: dot.eye(o, pal, *e, C)
    return dot.paint(o, pal)
CW, CH = 128, 104            # 키메라
CPOP, CTOL, CEDGE = {}, {}, {}
CFLIP = ('auto_ant_frog', 'auto_ant_grasshopper', 'auto_bear_grasshopper', 'auto_bighorn_frog', 'auto_crow_frog', 'auto_dog_grasshopper', 'auto_eagle_grasshopper', 'auto_grasshopper_monkey', 'auto_frog_tiger')      # 카드에서 왼쪽을 보는 키메라(아군은 오른쪽을 봄)
CTHIN = lambda c: 'ant_' in c.replace('auto_', '') or 'grasshopper' in c      # 더듬이·곤충 다리
def chimera(cid, key='green'):
    a, al = dot.cut(os.path.join(ROOT, 'art-src', 'card_art', 'chimera', cid + '.webp'), key, flip=cid in CFLIP, thin=CTHIN(cid), tol=CTOL.get(cid, 12)); h, w = al.shape; n = CH if w * CH / h <= CW else round(CW * h / w); a = dot.pop(a, al, CPOP.get(cid, .4)); pal = dot.palette(a, al, must=(C['Y'],)); o = dot.dots(a, al, pal, n, keep=0, thin=CTHIN(cid), edge=CEDGE.get(cid, 0))
    for e in EYES.get(cid, []): dot.eye(o, pal, *e, C)
    return dot.paint(o, pal)
if __name__ == '__main__' and sys.argv[1] == 'chimera':
    d = os.path.join(ROOT, 'art-src', 'card_art', 'dot', 'chimera'); os.makedirs(d, exist_ok=True)
    for c in sys.argv[3:]: im = chimera(c, sys.argv[2]); im.save(os.path.join(d, c + '.png')); print(c, im.size)
elif __name__ == '__main__':
    sp = sys.argv[1]; m = sys.argv[2] if len(sys.argv) > 2 else 'closed'; d = os.path.join(ROOT, 'art-src', 'card_art', 'dot'); os.makedirs(d, exist_ok=True); im = make(sp, m); im.save(os.path.join(d, f'{sp}_{m}.png')); print(sp, m, im.size)
