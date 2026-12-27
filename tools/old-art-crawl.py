"""옛 그림 검수: 모든 화면과 모든 키메라·동물·적을 실제로 띄워 보고, 새 그림 대신 예전 그림을 꺼내 쓴 자리를 적음(src/scenes/artWatch.js).
쓰는 법: npx vite --port 4181 &  →  python3 tools/old-art-crawl.py [scenes|mixes|foes|all] [http://127.0.0.1:4181/]   (아무것도 안 걸리면 끝에 '깨끗함')"""
import sys, time, json
from playwright.sync_api import sync_playwright
WHAT = sys.argv[1] if len(sys.argv) > 1 else 'all'; URL = sys.argv[2] if len(sys.argv) > 2 else 'http://127.0.0.1:4181/'
FULL = """()=>{const g=window.__game,s=g.registry.get('save'),r=g.registry.get('raw'),U=r.units.units??r.units,ids=U.map(u=>u.id);s.tutorialDone=true;s.guideOff=true;s.openingSeen=true;s.unlockedAnimals=ids;
 const mix=[...r.recipes.map(x=>x.id)];for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const [a,b]=[ids[i],ids[j]].sort();mix.push('auto_'+a+'_'+b)}
 s.codex.units=ids;s.codex.failedPairs=ids.slice(1).map(x=>[ids[0],x].sort().join('+'));s.codex.recipes=mix;s.codex.spirits=ids;s.codex.enemies=(r.enemies.enemies??r.enemies).map(e=>e.id);for(const id of ids)s.speciesXp[id]=99999;for(const st of r.stages.stages??r.stages)s.stages[st.id]={cleared:true,stars:3};return ids}"""
GO = """([k,d])=>{const g=window.__game;g.scene.getScenes(true).forEach(x=>x.scene.key!=='HomeOverlay'&&g.scene.stop(x.scene.key));globalThis.__oldArt?.clear?.();g.scene.start(k,d)}"""
SEEN = "()=>{const a=[...(globalThis.__oldArt??[])];globalThis.__oldArt?.clear?.();return a}"
bad = {}
TABS = ('units', 'chimeras', 'spirits', 'enemies', 'flops', 'legends', 'traits', 'bonds', 'motion')
def note(where, L):
    if L: bad[where] = L
    print(('✗ ' if L else '· ') + where, ', '.join(L[:40]) + (f' … {len(L)}개' if len(L) > 40 else ''), flush=True)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl'])
    def page(full=True):
        pg = b.new_context(viewport={'width': 1280, 'height': 720}).new_page(); pg.on('pageerror', lambda e: print('  오류', str(e)[:200], flush=True))
        pg.goto(URL + '?half=1&seed=7&gl=1&k=1&light=0'); pg.wait_for_function("window.__game && window.__game.registry.get('save')", timeout=90000); time.sleep(2); ids = pg.evaluate(FULL) if full else None; return pg, ids
    def ready(pg, key, sec=40):
        try: pg.wait_for_function("(k)=>{const s=window.__game.scene.getScene(k);return s?.sys?.isActive()}", arg=key, timeout=sec * 1000)
        except Exception: print('  안 열림', key)
    if WHAT in ('scenes', 'all'):
        for full in (True, False):
            pg, ids = page(full); tag = '' if full else ' (새 저장)'
            L = [('Title', {}), ('StageSelect', {}), ('Deck', {'stageId': 'forest-1'}), ('Unlock', {}), ('Talent', {'back': 'Title'}), ('Achieve', {}), ('SoulStore', {}), ('Duel', {}), ('Ladder', {}), ('LiveDuel', {}), ('Garden', {})] + [('Codex', {'tab': t}) for t in TABS]
            if full: L += [('Story', {'stageId': s, 'parts': ['intro', 'outro'], 'replay': True, 'next': ['Title', {}]}) for s in ['forest-1', 'forest-2', 'forest-3'] + [f'stage-{i}' for i in range(4, 14)]]
            for k, d in L:
                if k == 'Garden' and full: pg.evaluate("(ids)=>{const s=window.__game.registry.get('save');s.garden={...(s.garden??{}),animals:[...ids.map((id,i)=>({key:'k'+i,kind:'base',id,stage:['young','teen','adult','spirit'][i%4],x:200+i*60,y:500})),...['cheese_thief','bullfrog','bear_tiger','auto_fox_wolf'].map((id,i)=>({key:'c'+i,kind:'chimera',id,stage:'adult',x:300+i*120,y:560}))]}}", ids)
                pg.evaluate(GO, [k, d]); ready(pg, k); time.sleep(3)
                if k == 'Story':
                    for _ in range(9): pg.mouse.click(640, 400); time.sleep(.5)
                if k == 'Codex' and d['tab'] in ('units', 'spirits', 'chimeras', 'enemies'):      # 큰 카드까지 하나씩
                    pg.evaluate("""async(t)=>{const s=window.__game.scene.getScene('Codex'),D=s.data2,wait=n=>new Promise(r=>setTimeout(r,n)),L={units:[D.units,'showDetail'],spirits:[D.units,'showMyth'],chimeras:[[...D.recipes,...D.crossRecipes],'showChimera'],enemies:[D.enemies,'showBoss']}[t];for(const x of L[0]){const before=new Set(s.children.list);try{s[L[1]](x)}catch(e){console.warn('큰 카드',x.id,e.message)}await wait(60);for(const o of [...s.children.list])if(!before.has(o))o.destroy()}}""", d['tab'])
                note(k + (':' + str(d.get('tab') or d.get('stageId') or '') if d else '') + tag, pg.evaluate(SEEN))
            pg.evaluate(GO, ['Opening', {'next': 'Title'}]); ready(pg, 'Opening'); time.sleep(3)
            for _ in range(18): pg.mouse.click(640, 400); time.sleep(.6)
            note('Opening' + tag, pg.evaluate(SEEN))
            pg.close()
    if WHAT in ('mixes', 'all'):
        pg, ids = page(); left = {tuple(sorted((x, y))) for i, x in enumerate(ids) for y in ids[i + 1:]}; n = 0
        while left:
            deck = []      # 아직 안 본 짝이 많은 여섯 마리
            while len(deck) < 6: deck.append(max((x for x in ids if x not in deck), key=lambda x: sum(tuple(sorted((x, y))) in left for y in deck) * 100 + sum(x in t for t in left)))
            n += 1; pg.evaluate("(d)=>{const s=window.__game.registry.get('save');s.deck=d;s.runSave=null}", deck); pg.evaluate(GO, ['Gauntlet', {'stageId': 'stage-5', 'hard': False}])
            pg.wait_for_function("()=>window.__game.scene.getScene('Gauntlet')?.state?.phase", timeout=120000); time.sleep(3); first = pg.evaluate(SEEN); deck = pg.evaluate("()=>window.__game.scene.getScene('Gauntlet').state.pool")      # 사연 손님이 덱 끝자리를 대신하므로 실제 출전 명단으로
            r = pg.evaluate("""async(deck)=>{const sc=window.__game.scene.getScene('Gauntlet'),R=await import('/src/scenes/rigs.js'),U=await import('/src/scenes/ui.js'),D=sc.D,h=sc.add.container(-900,-900);
              for(const id of deck)for(const stage of ['young','teen','adult','spirit']){R.unitRig(sc,{kind:'base',speciesId:id,stage,uid:1,stats:{}},h,.3);U.unitToken(sc,{kind:'base',speciesId:id,stage,stats:D.unitById[id]},D)}
              const mix=[...D.recipes,...D.crossRecipes].filter(r=>r.parts.every(p=>deck.includes(p)));for(const r of mix){const u={kind:'chimera',speciesId:r.id,stage:'adult',parts:r.parts,uid:2,stats:r};R.unitRig(sc,u,h,.3);U.unitToken(sc,u,D)}
              h.destroy();return mix.length}""", deck)
            note(f'덱 {n} {"·".join(deck)} (키메라 {r}종)', first + pg.evaluate(SEEN)); left -= {tuple(sorted((x, y))) for x in deck for y in deck if x < y}
        pg.close()
    if WHAT in ('foes', 'all'):
        pg, ids = page()
        for st in ['forest-1', 'forest-2', 'forest-3'] + [f'stage-{i}' for i in range(4, 14)]:
            for d in ({'hard': False}, {'hard': True}):
                pg.evaluate("()=>{window.__game.registry.get('save').runSave=null}"); pg.evaluate(GO, ['Gauntlet', {'stageId': st, **d}]); pg.wait_for_function("()=>window.__game.scene.getScene('Gauntlet')?.state?.phase", timeout=120000); time.sleep(3)
                foes = pg.evaluate("()=>{const s=window.__game.scene.getScene('Gauntlet').state;return [...new Set(s.plan.flatMap(q=>q.ids??[]))]}")
                # 교전마다 그 정비 화면에서 부르는 것과 똑같이 받은 뒤 그 교전의 적을 세워 봄(보스 그림은 가까워질 때만 올라옴)
                pg.evaluate("""async()=>{const sc=window.__game.scene.getScene('Gauntlet'),s=sc.state,wait=()=>new Promise(r=>{const f=()=>sc.load.isLoading()?setTimeout(f,80):r();setTimeout(f,120)}),R=await import('/src/scenes/rigs.js');
                  for(let i=0;i<s.plan.length;i++){s.enc=i;sc.dressBoss();await wait();const h=sc.add.container(-900,-900);for(const id of new Set(s.plan[i].ids??[])){const e=sc.D.enemyById[id];if(e)R.enemyRig(sc,{id,eid:1,boss:e.boss,speed:e.speed??1,skin:e.skin,lookTier:e.boss?(s.tier?2:s.hard?1:0):0},h,80,.3)}h.destroy()}}""")
                note(f'{st} {"하드" if d["hard"] else "노멀"} 적 {len(foes)}종', pg.evaluate(SEEN))
        pg.close()
    b.close()
print('깨끗함' if not bad else f'걸린 자리 {len(bad)}곳'); json.dump(bad, open('/tmp/old_art.json', 'w'), ensure_ascii=False, indent=1)
