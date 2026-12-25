"""구운 자료 검수: 게임과 같은 그래픽 칩 코드로 장들을 찍어, 몸에서 떨어져 떠다니는 조각을 찾음
쓰는 법: python3 tools/alive/check.py [이름…]  → 조각이 있는 종과 장"""
import base64, json, os, subprocess, sys; import numpy as np; from scipy.ndimage import label
from playwright.sync_api import sync_playwright
R = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); DIR = R + '/public/data/alive/'; ids = sys.argv[1:] or sorted(f[:-5] for f in os.listdir(DIR) if f.endswith('.json') and f != 'index.json')
js = f'/tmp/alive_check_{os.getpid()}.js'; subprocess.run([R + '/node_modules/.bin/esbuild', R + '/src/rig/alive/AliveGL.js', '--bundle', '--format=iife', '--global-name=A', '--outfile=' + js, '--log-level=error'], check=True)
html = '<script>' + open(js).read() + """</script><script>const c=document.createElement('canvas'),gl=c.getContext('webgl',{antialias:false}),G=new A.AliveGL(gl),T=G.target(480,480); window.go=(o,ks)=>{ const d=G.add(o), out=[]; for(const k of ks){ gl.bindFramebuffer(gl.FRAMEBUFFER,T.f); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); const R=G.draw(d,k,T,0,0),w=R[2],h=R[3],b=new Uint8Array(w*h*4); gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,b); const m=new Uint8Array(w*h); for(let i=0;i<m.length;i++) m[i]=b[i*4+3]?49:48; out.push([w,h,new TextDecoder().decode(m)]); } G.drop(o.id); return out; }</script>"""
def blobs(w, h, s): m = np.frombuffer(s.encode(), np.uint8).reshape(h, w) == 49; lb, k = label(m, np.ones((3, 3))); c = np.bincount(lb.ravel()); c[0] = 0; return sorted(int(x) for x in c if 0 < x < c.max())
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']); pg = b.new_page(); pg.set_content(html); bad = 0
    for n in ids:
        o = json.load(open(DIR + n + '.json')); ks = [(m, i, c['f'] + i) for m, c in o['clips'].items() for i in range(0, c['n'], 4 if c['n'] > 12 else 3)]; r = pg.evaluate('([o,k])=>go(o,k)', [o, [k for *_, k in ks]]); base = len(blobs(*r[0])); L = [(m, i, q) for (m, i, _), x in zip(ks, r) if len(q := blobs(*x)) > base]
        if L: bad += 1; print(n, f'{len(L)}/{len(ks)}장', *[f'{m}:{i}{q}' for m, i, q in L[:6]])
    b.close()
os.remove(js); print('조각 있는 종', bad, '/', len(ids))
