"""보스 대사 파일(/tmp/voice/out/vo_<짧은이름>_<때>.mp3/.ogg)을 게임에 넣고 sfx.json 에 등록.
쓰기: python3 tools/bossvoice/install.py bat shadow ..."""
import json, shutil, sys, pathlib
ID = {'boar': 'boss_boar', 'witch': 'boss_witch', 'overlord': 'overlord', 'miniboss': 'miniboss'}
KO = {'enter': '등장', 'ult': '필살기', 'down': '쓰러짐'}
if '--taunt' in sys.argv: KO = {'t1': '포탈 도발 1', 't2': '포탈 도발 2', 't3': '포탈 도발 3'}
root = pathlib.Path(__file__).resolve().parents[2]
src = pathlib.Path('/tmp/voice/out')
names = [a for a in sys.argv[1:] if '/' not in a and not a.startswith('--')]
p = root / 'public/data/sfx.json'; d = json.load(open(p)); S = d['sounds']
for short in names:
    bid = ID.get(short, 'boss_' + short)
    for k in KO:
        for ext in ('mp3', 'ogg'):
            shutil.copy(src / f'vo_{short}_{k}.{ext}', root / f'public/assets/sfx/voice/boss/vo_{short}_{k}.{ext}')
        S[f'vo_{bid}_{k}'] = {'files': [f'voice/boss/vo_{short}_{k}'], 'db': 0, 'ko': f'보스 대사 {KO[k]}'}
json.dump(d, open(p, 'w'), ensure_ascii=False, indent=2); open(p, 'a').write('\n')
print('ok', names)
