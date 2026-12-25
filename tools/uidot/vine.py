"""패널 모서리 꽃덩굴(동화풍): 놋쇠 덩굴 + 비취 잎 + 매화. 모서리마다 빛을 새로 받게 네 번 따로 그림 → public/assets/ui/vine.png
  한 칸 = 모서리 하나. 가로 = 왼위·오른위·왼아래·오른아래, 세로 = 꽃 있는 것·잎만 있는 것. 첫 묶음 S=88(보통), 둘째 묶음 S=66(폰)"""
import math, os, numpy as np; from PIL import Image; from ink import Ico
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); C = 20.4      # 패널 바깥 모서리가 놓이는 자리(64칸 좌표)
def draw(S, sx, sy, bloom):
    s = Ico(S); X = lambda x, y: ((64 - x) if sx else x, (64 - y) if sy else y); P = lambda pts, *a: s.path([q if q == 'S' else X(*q) for q in pts], *a)
    def leaf(x, y, a, l, w, r='jade', b=.56):
        u, v = math.cos(math.radians(a)), math.sin(math.radians(a)); q = lambda p, k: (x + u * p - v * k, y + v * p + u * k); m = s.fill(P(['S', q(0, 0), q(l * .3, -w), q(l * .72, -w * .5), q(l, 0), q(l, 0), q(l * .72, w * .5), q(l * .3, w)]), r, 2.6, b, .9, 0, .15, sh=1); s.tone(P([q(l * .08, 0), q(l * .86, 0)], False, .9) & m, -.2)
    def flower(x, y, r, a0=-90, ramp='pink'):
        x, y = X(x, y)
        for k in range(5): a = math.radians(a0 + 72 * k); s.fill(s.circ(x + r * .62 * math.cos(a), y + r * .62 * math.sin(a), r * .56, r * .5, a0 + 72 * k), ramp, r * .5, .70, .75, 0, .1, sh=1 if k == 0 else 0)
        for k in range(5): a = math.radians(a0 + 72 * k); s.tone(s.path([(x + r * .24 * math.cos(a), y + r * .24 * math.sin(a)), (x + r * .66 * math.cos(a), y + r * .66 * math.sin(a))], False, r * .1), -.2)
        s.fill(s.circ(x, y, r * .3), 'gold', r * .3, .66, .8, 0, .2)
    def curl(pts, w=1.9): s.fill(P(['S'] + pts, False, w), 'gold', w * .55, .62, .85, 0, .15)
    c = C + 2.6
    # 덩굴: 위 띠·옆 띠를 따라 굽이치다 끝이 말림
    curl([(c, c), (c + 9, c - 4.4), (c + 18, c + .6), (c + 26, c - 3.6), (c + 33, c - .4), (c + 37.6, c - 3), (c + 37, c - 6.6), (c + 34, c - 6)]); curl([(c, c), (c - 4.4, c + 9), (c + .6, c + 18), (c - 3.6, c + 26), (c - .4, c + 33), (c - 3, c + 37.6), (c - 6.6, c + 37), (c - 6, c + 34)])
    curl([(c + 11, c - 4), (c + 13, c - 10), (c + 8.4, c - 12), (c + 7.6, c - 8.6)], 1.5); curl([(c - 4, c + 11), (c - 10, c + 13), (c - 12, c + 8.4), (c - 8.6, c + 7.6)], 1.5)
    for k in (0, 1):
        f = (lambda x, y, a: (x, y, a)) if k == 0 else (lambda x, y, a: (y, x, 90 - a)); L = [(c + 8, c - 3.6, -62, 12, 3.2), (c + 14, c - 1, 38, 8, 2.5), (c + 18, c + .2, -46, 11.5, 2.9), (c + 24, c - 3, 30, 8, 2.3), (c + 28, c - 3, -38, 9, 2.4), (c + 33, c - .6, 10, 7, 2)]
        for (x, y, a, l, w) in L: leaf(*f(x, y, a), l, w, 'jade' if a < 0 else 'leaf')
    leaf(c - 1, c - 1, 192, 17, 4.2); leaf(c - 1, c - 1, 258, 17, 4.2); leaf(c - 2, c - 2, 225, 17, 4.8, 'leaf', .6)
    if bloom:
        flower(c - .6, c - .6, 9.6, -90 + 12); flower(c + 12.6, c - 3.4, 5.6, -60); flower(c - 3.4, c + 12.6, 4.8, -100, 'snow')
        for q in ((c + 23.4, c - 5.2), (c - 5.6, c + 22.6)): s.fill(s.circ(*X(*q), 1.9), 'pink', 1.7, .6, .8, 0, .3)
    else:
        x, y = X(c - .4, c - .4); s.fill(s.circ(x, y, 6), 'gold', 3, .58, .9, 0, .25, sh=1); s.fill(s.circ(x, y, 3.8), 'red', 3.6, .52, .85, 0, .6); 
        for q in ((c + 12, c - 5), (c - 5, c + 12), (c + 23.4, c - 5.2), (c - 5.6, c + 22.6)): s.fill(s.circ(*X(*q), 1.8), 'pink', 1.6, .6, .8, 0, .3)
    return s.out()
if __name__ == '__main__':
    A, B = 88, 66; im = np.zeros((A * 2 + B * 2, A * 4, 4), np.uint8)
    for j in (0, 1):
        for k in range(4): im[j * A:j * A + A, k * A:k * A + A] = draw(A, k & 1, k >> 1, j == 0); im[2 * A + j * B:2 * A + j * B + B, k * B:k * B + B] = draw(B, k & 1, k >> 1, j == 0)
    p = os.path.join(ROOT, 'public/assets/ui/vine.png'); Image.fromarray(im).save(p, optimize=True); print(os.path.getsize(p) // 1024, 'KB')
    b = Image.new('RGB', (A * 4, A * 2), (40, 28, 48)); v = Image.fromarray(im[:A * 2]); b.paste(v, (0, 0), v); b.resize((A * 16, A * 8), 0).save('/tmp/bs/vine.png')
