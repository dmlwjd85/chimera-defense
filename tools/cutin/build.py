# 얼굴 컷(키메라 탄생 · 합체기 · 필살기 띠)에 쓰는 그림: 원본 art-src/cut_in/<id>.webp(1792×1008, 제미나이) → public/assets/cut/<id>.webp, 반쪽 public/assets/cut/m/<id>.webp
#  얼굴 가운데(FACE, 1280×720 기준)가 늘 그림의 x=380 자리에 오게 자름. 세로는 그대로(얼굴 높이는 cutMeta.js에 적음)
#  python3 tools/cutin/build.py
#  작은 얼굴 16칸(정비 화면의 운명의 짝 등): public/assets/cut/faces.webp(4×4칸, 한 칸 128, 이름 차례)
from PIL import Image, ImageDraw
import os, json
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); SRC = os.path.join(ROOT, 'art-src/cut_in'); OUT = os.path.join(ROOT, 'public/assets/cut')
FACE = dict(ant=(716, 352), bear=(818, 340), bighorn=(822, 356), bison=(838, 330), crow=(826, 318), dog=(800, 262), eagle=(826, 322), fox=(838, 322), frog=(782, 344), grasshopper=(790, 330), monkey=(828, 328), rabbit=(816, 366), rooster=(778, 280), snake=(820, 318), tiger=(864, 316), wolf=(822, 330))
L, R, S = 380, 356, 1.2      # 얼굴 왼쪽·오른쪽으로 남기는 너비, 배율(1280 기준에서)
os.makedirs(os.path.join(OUT, 'm'), exist_ok=True); tot = 0
def mark(im):
    """잘라 낸 조각에 제미나이 별 표시가 걸리면 그 자리만 둘레 그림으로 메움(원본은 그대로 둠)"""
    import cv2, numpy as np
    a = np.array(im); m = np.zeros(a.shape[:2], np.uint8); w, h = im.size; cv2.rectangle(m, (w - 112, h - 112), (w - 38, h - 38), 255, -1); return Image.fromarray(cv2.inpaint(a, m, 9, cv2.INPAINT_TELEA))
FR, FS = 190, 128; faces = Image.new('RGBA', (FS * 4, FS * 4), (0, 0, 0, 0)); disc = Image.new('L', (FS * 4, FS * 4), 0); ImageDraw.Draw(disc).ellipse((2, 2, FS * 4 - 3, FS * 4 - 3), fill=255); disc = disc.resize((FS, FS), Image.LANCZOS)
for k, (x, y) in FACE.items():
    im = Image.open(os.path.join(SRC, k + '.webp')).convert('RGB'); f = im.width / 1280; im = mark(im) if (x + R) * f > im.width - 112 else im; box = [round((x - L) * f), 0, round((x + R) * f), im.height]; assert box[0] >= 0 and box[2] <= im.width, (k, box, im.size)
    c = im.crop(box).resize((round((L + R) * S), round(720 * S)), Image.LANCZOS); p = os.path.join(OUT, k + '.webp'); c.save(p, quality=80, method=6); tot += os.path.getsize(p)
    q = im.crop((round((x - FR) * f), round((y - FR) * f), round((x + FR) * f), round((y + FR) * f))).resize((FS, FS), Image.LANCZOS); i = sorted(FACE).index(k); faces.paste(q, ((i % 4) * FS, (i // 4) * FS), disc)
    h = c.resize((c.width // 2, c.height // 2), Image.LANCZOS); h.save(os.path.join(OUT, 'm', k + '.webp'), quality=80, method=6)
faces.save(os.path.join(OUT, 'faces.webp'), quality=86, method=6)
open(os.path.join(ROOT, 'src/scenes/cutMeta.js'), 'w').write('// 만든 것: tools/cutin/build.py — 얼굴 컷 그림에서 얼굴 가운데의 높이(1280×720 기준). 가로는 늘 FACE_X\nexport const FACE_X = %d, CUT_W = %d, CUT_H = 720;\nexport const FACE_Y = %s;\n/** 작은 얼굴 그림(cut/faces.webp, 한 칸 128)의 차례 */\nexport const FACE_ORDER = %s;\n' % (L, L + R, json.dumps({k: v[1] for k, v in FACE.items()}).replace('"', ''), json.dumps(sorted(FACE)).replace('"', "'")))
print(len(FACE), '장', round(tot / 1024), 'kB')
