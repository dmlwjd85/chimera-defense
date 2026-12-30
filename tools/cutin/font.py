# 붓글씨(동해독도, OFL) 가운데 게임이 큰 이름에 쓰는 글자만: public/fonts/CDBrush-Regular.woff2
#  python3 tools/cutin/font.py <EastSeaDokdo-Regular.ttf>   (구글 폰트 ofl/eastseadokdo)
import json, os, subprocess, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); D = lambda n: json.load(open(os.path.join(ROOT, 'public/data', n + '.json'), encoding='utf8')); T = set('0123456789%×·!?,.~+-—「」『』 “”‘’()/ⅠⅡⅢ삼봉월드키메라디펜스교전스테이지보스등장합체기필살기진영물탄생각성승리첫판새반응이음딱콤보깃발')
def walk(x, keys, on=False):
    if isinstance(x, dict):
        for k, v in x.items(): walk(v, keys, on or k in keys)
    elif isinstance(x, list): [walk(v, keys, on) for v in x]
    elif isinstance(x, str) and on: T.update(x)
walk(D('kits')['fuseNames'], (), True)
walk(D('config').get('genes', {}), ('names', 'name', 'cross', 'pairs'))
for n in ('units', 'recipes', 'enemies', 'stages', 'reactions', 'ultimates', 'raid', 'kits', 'slime'): walk(D(n), ('name', 'title', 'names', 'ultName', 'chimeraName'))
for n in ('crossRecipes', 'recipes'):
    try: walk(D(n), ('name',))
    except FileNotFoundError: pass
for f in ('src/logic/crossRecipes.js', 'src/logic/data.js', 'src/logic/genes.js', 'src/scenes/prologue.js', 'src/scenes/relayStage.js'):      # 코드 안에 적힌 이름
    p = os.path.join(ROOT, f)
    if os.path.exists(p): T.update(c for c in open(p, encoding='utf8').read() if '가' <= c <= '힣')
js = "import('%s/tests/helpers.js').then(({loadData})=>{const D=loadData();process.stdout.write(Object.values(D.recipeById).map(r=>r.name).join(''))})" % os.path.abspath(ROOT); T.update(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout)          # 키메라 120종의 이름
out = os.path.join(ROOT, 'public/fonts/CDBrush-Regular.woff2'); txt = '/tmp/brush.txt'; open(txt, 'w', encoding='utf8').write(''.join(sorted(T)))
subprocess.run(['pyftsubset', sys.argv[1], '--text-file=' + txt, '--flavor=woff2', '--layout-features=', '--no-hinting', '--desubroutinize', '--output-file=' + out], check=True); 
meta = os.path.join(ROOT, 'src/scenes/brushChars.js'); open(meta, 'w', encoding='utf8').write('// 만든 것: tools/cutin/font.py — 붓글씨 글꼴에 든 글자. 여기 없는 글자가 있으면 brushTitle이 보통 제목 글꼴로 그림\nexport const BRUSH = new Set(' + json.dumps(''.join(sorted(T)), ensure_ascii=False) + ');\n')
print(len(T), '글자', os.path.getsize(out) // 1024, 'kB')
