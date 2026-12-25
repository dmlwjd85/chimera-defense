"""졸개 초상화(도감·다음 적 미리보기): 촘촘한 도트를 2배로 키워 384×384 가운데 아래에 놓음. 모두 오른쪽을 봄(화면에서 뒤집음).
쓰는 법: python3 tools/carddot/foe_face.py <id…>  → public/assets/units/enemy-<id>.png + manifest.json"""
import json, os, sys; from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); M = os.path.join(R, 'public', 'assets', 'manifest.json')
raw = open(M, encoding='utf8').read(); man = json.loads(raw); new = []
for n in sys.argv[1:]:
    a = Image.open(os.path.join(R, 'art-src', 'card_art', 'fine', f'en_{n}.png')).convert('RGBA'); k = min(2, 372 / a.width, 372 / a.height)
    b = a.resize((a.width * 2, a.height * 2), 0) if k == 2 else a.resize((a.width * 6, a.height * 6), 0).resize((round(a.width * k), round(a.height * k)), Image.BOX); c = Image.new('RGBA', (384, 384)); c.alpha_composite(b, ((384 - b.width) // 2, 384 - 6 - b.height)); c.quantize(64, method=Image.FASTOCTREE).save(os.path.join(R, 'public', 'assets', 'units', f'enemy-{n}.png'))
    if 'enemy-' + n not in man['images']: new.append(n)
if new:      # 목록은 줄 모양을 지키려고 글자로 끼워 넣음
    i = raw.index('"enemy-normal"'); ind = raw[raw.rindex('\n', 0, i) + 1:i]; raw = raw[:i] + ''.join(f'"enemy-{n}": "assets/units/enemy-{n}.png",\n{ind}' for n in new) + raw[i:]; json.loads(raw); open(M, 'w', encoding='utf8').write(raw)
print(len(sys.argv) - 1, '장, 새 이름', new)
