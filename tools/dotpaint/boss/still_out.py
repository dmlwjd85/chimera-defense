"""시안을 art-src에 두고 초상화(units/enemy-<보스>.png)를 같은 그림으로 바꿈. python3 still_out.py bat boss_bat"""
import sys, importlib, os; from kit import *
m, b = sys.argv[1:3]; im = importlib.import_module(m + '_still').g.image(); im = im.crop(im.getbbox()); d = f'{ROOT}/art-src/dotpaint/{b}'; os.makedirs(d, exist_ok=True); im.save(f'{d}/{m}_t0.png'); n = max(im.size) + 8; o = Image.new('RGBA', (n, n)); o.paste(im, ((n - im.width) // 2, n - 4 - im.height)); k = max(2, round(400 / n)); o = o.resize((n * k, n * k), 0); o.quantize(32).save(f'{ROOT}/public/assets/units/enemy-{b}.png'); print(b, im.size, o.size)
