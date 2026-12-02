# 아이들 키메라 원화: python3 run_kids.py <id..|all>  → out/ch_<id>_kid/c*.png
import sys, subprocess, os
from concurrent.futures import ThreadPoolExecutor
from kids_spec import K
COMMON = ("Drawn in exactly the same chibi casual pixel-art style as the style image (our animal heroes): big head, big glossy eyes, big paws, "
          "thick dark brown outline, 2-3 tone cel shading, same brightness and vividness, same pixel size. One single natural animal body that blends both parents "
          "(not two animals glued together, not humanoid, stands like an animal). Facing right in three-quarter side view, full body. No background, no ground shadow, no text, no props unless described.")
def one(k):
    name, parents, g, w, h, d = K[k][:6]
    out = f'out/ch_{k}_kid' + (('_' + os.environ['SALT']) if os.environ.get('SALT') else '')
    cmd = ['python3', 'gen.py', '--out', out, '--w', str(w), '--h', str(h), '--style', 'style_2.png', '--desc', d + '. ' + COMMON,
           '--ref', f'gem_kids/{g}.png', '--refnote', "Role: shape_pose — the confirmed design of this chimera (a child's idea, redrawn): body shape, pose and which parts come from which parent. Redraw it in the style image's pixel style with a big chibi head."]
    for p in parents: cmd += ['--ref', f'final/{p}_adult.png', '--refnote', f'Role: color_material_light_only — the {p} parent as drawn in our game: copy its fur or feather texture and eye style only']
    r = subprocess.run(cmd, capture_output=True, text=True)
    return k + ' ' + ((r.stdout.strip().splitlines() or [r.stderr[-300:]])[-1][:90])
ids = list(K) if sys.argv[1:] == ['all'] else sys.argv[1:]
with ThreadPoolExecutor(3) as ex:
    for line in ex.map(one, ids): print(line, flush=True)
