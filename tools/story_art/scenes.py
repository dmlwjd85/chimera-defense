# 이야기 그림 넣기: 제미나이 원화(2688×1512) → 게임 크기
#   python3 tools/story_art/scenes.py <그림 폴더> [<이름> ...]     받은 그림 f1i.png 들을 넣음
#   python3 tools/story_art/scenes.py art-src/story              저장해 둔 원화로 다시 만듦
# 이름표(SCENES): 받은 파일 이름 → 게임 그림. 사연 그림은 webp 두 벌(PC 1920×1080, 폰·태블릿 1600×900),
# 제목과 오프닝은 예전처럼 jpg + 폰용 반쪽(half_art.py와 같은 크기. 그 도구는 다른 그림까지 다시 만들어 여기서 바로 냄).
import os, sys
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mark import art
SCENES = {'f1i': 'forest-1-intro-3', 'f1o': 'forest-1-outro-1', 'f2i': 'forest-2-intro-3', 'f2o': 'forest-2-outro-1', 'f3i': 'forest-3-intro-3', 'f3o': 'forest-3-outro-1',
          **{f's{n}{k[0]}': f'stage-{n}-{k}' for n in range(4, 14) for k in ('intro-3', 'outro-1')}}
BIG = {'title': ('bg/bg-title-c.jpg', (2560, 1440), 79), 'op3': ('bg/story-op-3.jpg', (1920, 1080), 81), 'op4': ('bg/story-op-4.jpg', (1920, 1080), 82)}
A = os.path.join(ROOT, 'public/assets')

def fit(im, size):
    """16:9로 가운데를 잘라 크기 맞춤"""
    w, h = im.size; W = min(w, round(h * 16 / 9)); H = min(h, round(w * 9 / 16)); x, y = (w - W) // 2, (h - H) // 2
    return im.crop((x, y, x + W, y + H)).resize(size, Image.LANCZOS)

KEPT = {**SCENES, 'title': 'title', 'op3': 'op-3', 'op4': 'op-4'}   # art-src/story 안의 이름

def find(src, k): return next((f for f in (os.path.join(src, k + '.png'), os.path.join(src, KEPT[k] + '.webp')) if os.path.exists(f)), None)

def put(src, k):
    im = art(find(src, k))
    if k in BIG:
        path, size, q = BIG[k]
        for f, z, v in ((os.path.join(A, path), size, q), (os.path.join(A, 'm', path), (size[0] // 2, size[1] // 2), 86)): fit(im, z).save(f, quality=v, optimize=True, progressive=True); print(k, z, os.path.getsize(f) // 1024, 'KB')
        return
    n = SCENES[k]
    for d, size, q in (('story', (1920, 1080), 80), ('m/story', (1600, 900), 76)):
        os.makedirs(os.path.join(A, d), exist_ok=True); f = os.path.join(A, d, n + '.webp'); fit(im, size).save(f, quality=q, method=6); print(k, d, n, os.path.getsize(f) // 1024, 'KB')

if __name__ == '__main__':
    src = sys.argv[1]
    for k in sys.argv[2:] or [k for k in KEPT if find(src, k)]: put(src, k)
