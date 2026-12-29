"""네 발 보스(우람멧돼지·덤불멧돼지)의 몸틀(2026-12-30 새 디자인). 두 원화의 자세가 같아서 관절 자리도 하나.
몸짓은 ../boar/moves.py(2026-12-25 "크고 거칠고 사납게")의 말(neck·reach·bend·fn…)을 titan의 뼈로 옮기고, 때릴 때 눌렸다 튀는 몸(sq)과 더 큰 입을 더함. 때리는 때(초)는 그대로"""
from titan import *; import importlib.util
_s = importlib.util.spec_from_file_location('boar_moves', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'boar', 'moves.py')); M = importlib.util.module_from_spec(_s); _s.loader.exec_module(M)
SQ = dict(gore=[(0, 0), (.09, 6), (.20, 13), (.255, 10), (.305, -7), (.345, -13), (.45, -9), (.56, 0), (.63, 10), (.76, 0)], rip=[(0, 0), (.17, 9), (.235, -4), (.275, 7), (.42, 9), (.475, -5), (.515, -11), (.62, -6), (.72, 9), (.86, 0)],
          toss=[(0, 0), (.10, -4), (.19, -8), (.26, -6), (.30, 14), (.34, 11), (.41, 5), (.57, 5), (.645, 14), (.715, -14), (.83, -10), (.94, 10), (1.08, 0)], stomp=[(0, 0), (.09, 13), (.21, -9), (.31, -12), (.365, -8), (.40, 21), (.46, 15), (.55, 4), (.70, 0)],
          sweep=[(0, 0), (.21, 12), (.27, 4), (.31, 4), (.46, 3), (.58, 8), (.72, 0)], charge=[(0, 0), (.07, 4), (.36, 6), (.44, 16), (.50, 2), (.555, -9), (.605, 11), (.66, -4), (.76, -4), (.88, 9), (1.02, 0)],
          quake=[(0, 0), (.10, 14), (.22, -10), (.42, -13), (.475, -9), (.51, 25), (.56, 18), (.66, -3), (.80, 2), (.95, 0)], roar=[(0, 0), (.12, 8), (.27, 15), (.36, -8), (.96, -6), (1.10, 7), (1.22, 0)],
          hit=[(0, -3), (.05, -7), (.12, 9), (.22, 3), (.3, 0)], stagger=[(0, -4), (.08, -9), (.19, -5), (.30, 14), (.66, 9), (.8, 0)], down=[(0, -3), (.10, -9), (.24, -5), (.35, 12), (.42, 20), (.50, 14), (.60, 23), (.78, 25), (.9, 25)])
JAW = dict(idle=5, move=5, push=4)      # 되풀이 동작에서 입을 이만큼 더 벌림
def quad(S, **over):
    """still → 몸틀. 관절 자리는 원화 눈금"""
    bell = 'bell' in S.ORDER
    T = Titan(S, dict(pelvis=(290, 560), chest=(560, 505)), size=(430, 335), off=(115, 165), center=(560, 505), rel=(), thin=[k for k in ('tail', 'mane', 'ear') if k in S.ORDER],
              kids=dict(neck=('chest', (770, 430), 8), head=('neck', (900, 440), 16), jw=('head', (948, 655), 20), eN=('head', (866, 372), 16), tl=('pelvis', (196, 474), -14), t2=('tl', (156, 556), -14), **(dict(bl=('chest', (827, 716), 24)) if bell else {})),
              legs=dict(hn=('pelvis', (276, 590), (203, 790), (190, 893), 6), hf=('pelvis', (465, 640), (420, 790), (452, 872), -12), fn=('chest', (588, 650), (627, 822), (622, 925), 18), ff=('chest', (860, 660), (930, 805), (962, 893), 4)))
    cap, D = T.cap, T.D; O = dict(tail=dict(chain=['pelvis', 'tl', 't2'], z=-16, bulge=3, r=(5, 9), tip=(-.45, 1), ring=4), legHF=dict(chain=['pelvis', 'hf1', 'hf2', 'hf3'], z=-16, bulge=6, r=(9, 6, 4), more=[cap((462, 640), (425, 770), 66, 50)]), legFF=dict(chain=['chest', 'ff1', 'ff2', 'ff3'], z=0, bulge=8, r=(9, 6, 4), more=[cap((862, 640), (922, 780), 66, 56)]),
             body=dict(chain=['pelvis', 'chest', 'neck'], z=-4, bulge=18, r=(16, 12), tip=(.97, -.25), more=[D([(700, 330), (800, 260), (1040, 285), (1080, 390), (1095, 490), (1062, 600), (990, 690), (900, 745), (780, 745), (690, 600)]), D([(200, 480), (340, 470), (360, 640), (330, 760), (250, 790), (190, 720), (185, 560)]), D([(480, 560), (700, 560), (720, 760), (640, 805), (520, 775)])]),
             mane=dict(chain=['pelvis', 'chest', 'neck'], z=2, bulge=8, r=(16, 12), tip=(.97, -.25), more=[D([(740, 250), (1030, 230), (1045, 300), (960, 340), (860, 360), (740, 380)])]), legHN=dict(chain=['pelvis', 'hn1', 'hn2', 'hn3'], z=5, bulge=9, r=(11, 6, 4)), bell=dict(chain=['chest', 'bl'], z=24, bulge=5, r=2, tip=(0, 1), up=1), legFN=dict(chain=['chest', 'fn1', 'fn2', 'fn3'], z=15, bulge=9, r=(9, 6, 4)),
             ear=dict(chain=['head', 'eN'], z=16, bulge=3, r=6, tip=(-.75, -.66), ring=6), maw=dict(chain=['head', 'jw'], z=19, bulge=2, r=8, tip=(.2, 1), more=[D([(960, 600), (1090, 610), (1100, 740), (990, 750), (950, 680)])]), head=dict(chain=['head'], z=20, bulge=14), jaw=dict(chain=['jw'], z=22, bulge=5, ring=6))
    for k, v in over.items(): O[k] = {**O.get(k, {}), **v}
    T.all(**O); T.bell = bell; T.B.warp['mane'] = ripple(T.B, 0, *T.at(700, 430)[:2], 62, 36, .5, 1.2); return T
def conv(T, f, sq=None, jaw=0., j0=10., jd=5.6, gain=1.14):
    """moves.py의 자세 → titan의 자세"""
    def h(t):
        P = f(t); g = lambda k: P.get(k, 0.); v = lambda k: (list(np.ravel(P.get(k, [0, 0, 0]))) + [0, 0, 0])[:3]; bend, n, a, r, c, d, tl = g('bend'), v('neck'), v('head'), v('reach'), v('cape'), v('drape'), v('tail'); side = n[1] + a[1]; k = float(np.clip((np.clip(g('yaw') + side, -36, 26) - g('yaw')) / side, 0, 1)) if abs(side) > 1 else 1.; pt = g('pitch') + .5 * bend
        j = 1 - (g('jaw') + jaw) / j0; j = max(-1.45, min(.72, j)) if j > -.6 else -.6 - .5 * min(1.7, -.6 - j); s = float(np.interp(t, *zip(*sq))) if sq else g('sq') * -.5
        up = pt + n[0] + a[0]; cut = max(0, up - 26) * .62; n[0] -= cut * .6; a[0] -= cut * .4      # 얼굴은 하늘까지 젖히지 않음(눈이 보이게)
        o = dict(x=g('x') * gain, y=g('y'), pitch=g('pitch') - .5 * bend, yaw=g('yaw'), zoom=g('zoom') * 1.25, sq=s, chest=[bend, 0, 0], neck=[n[0], n[1] * k, 0], head=[a[0], a[1] * k, 0], head_t=[r[0], r[1], 0], jw_t=[.10 * jd * j, jd * j, 0], jw=[5.5 * j, 0, 0], eN=[g('ear') * .95, 0, 0], tl=[-tl[0], 0, 0], t2=[-tl[1], 0, 0])
        if T.bell: o['bl'] = [float(np.clip(-.8 * pt - 1.1 * d[0], -62, 62)), 0, 0]
        for q in ('hn', 'hf', 'fn', 'ff'): u = v(q); o[q] = [u[0] * gain, u[1], u[2]]
        return o
    return h
def sets(T, drop=()):
    B = T.B; L = {k: (flow(conv(T, f, jaw=JAW.get(k, 0)), 0, 1.), n, d) for k, (f, n, d) in M.LOOP.items()}; w = lambda f: (lambda t: {**f(t), 'wv': 2 * TAU * t, 'wa': 1.3}); L = {k: (w(f), n, d) for k, (f, n, d) in L.items()}
    return Set(B, L, {k: (flow(conv(T, f, SQ[k]), 10., 1.5), *r) for k, (f, *r) in M.CLIPS.items() if k not in drop}, None)
