import sys, numpy as np; from PIL import Image; from ink import Ico
import importlib; D = {}
for m in sys.argv[2].split(','): D.update(importlib.import_module(m).D)
S = int(sys.argv[3]) if len(sys.argv) > 3 else 48; z = int(sys.argv[4]) if len(sys.argv) > 4 else 2; keys = list(D); only = sys.argv[5:] ; keys = [k for k in keys if not only or k in only]; n = 16 if not only else 8; c = S * z + 6
W = Image.new('RGB', (n * c, -(-len(keys) // n) * c), (54, 40, 58))
for i, k in enumerate(keys):
    s = Ico(S); D[k](s); a = Image.fromarray(s.out()).resize((S * z, S * z), 0); W.paste(a, (i % n * c + 3, i // n * c + 3), a)
W.save(sys.argv[1]); print(len(keys), W.size)
