# 제미나이 그림 오른쪽 아래의 반짝이 표식(흰빛, 반투명 0.5)을 거꾸로 섞어 원래 그림으로 되돌림.
# 표식 자리·크기는 그림 크기와 상관없이 늘 같음(오른쪽·아래에서 162칸, 100칸짜리). 모양 = mark.png(단색 바탕 그림에서 잰 것)
import os
import numpy as np
from PIL import Image
M = np.asarray(Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'mark.png')).convert('L')).astype(float) / 255 * .51

def clean(im):
    a = np.asarray(im.convert('RGB')).astype(float); H, W = a.shape[:2]; y, x = H - 162, W - 162; r = a[y:y + 100, x:x + 100]; al = np.where(M > .012, M, 0)[..., None]
    a[y:y + 100, x:x + 100] = np.clip((r - 255 * al) / (1 - al), 0, 255); return Image.fromarray(a.round().astype(np.uint8))

def art(path):
    """받은 그림(.png)은 표식을 지우고, 저장해 둔 원화(.webp)는 이미 지운 것이라 그대로"""
    im = Image.open(path).convert('RGB'); return clean(im) if path.endswith('.png') else im
