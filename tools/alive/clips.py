"""종 → 어떤 동작 묶음을 쓰는지"""
import os, sys, importlib
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sculpt'))
from moves import framer
import extra
CAT = {'tiger', 'tiger_spirit', 'auto_fox_tiger'}
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); sys.path.insert(0, os.path.join(ROOT, 'tools', 'carddot'))
def rig(n):
    """촘촘한 도트(art-src/card_art/fine) + 관절"""
    import rig as R, specs, make
    k = 1 if n in specs.FINE else 2; E = specs.EYES.get(n) or [((x - 2) * 2 + 2, (y - 2) * 2 + 2, [''.join(c * 2 for c in r) for r in rows for _ in (0, 1)]) for x, y, rows in make.EYES.get(n, ())]
    return R.Rig(os.path.join(ROOT, 'art-src', 'card_art', 'fine', n + '.png'), specs.SPEC[n], E, k)
def lib(n):
    m = importlib.import_module('tiger_moves' if n in CAT else 'moves'); C = {**m.CLIPS, 'down': extra.FALL}
    if '_spirit' in n or n.startswith('auto_'): C.update(extra.CLIPS)
    return m.LOOP, C, framer(m.LOOP, C)
