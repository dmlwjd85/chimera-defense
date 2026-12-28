# 공통: 스테이지 전투를 띄워 1/60초씩 돌릴 준비까지
import time,json
from playwright.sync_api import sync_playwright
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def open_fight(b,st,q='',sec=9,dpr=1.5):
    cx=b.new_context(viewport={'width':1280,'height':720},device_scale_factor=dpr); pg=cx.new_page(); pg.errs=[]; pg.on('pageerror',lambda e:pg.errs.append(str(e)[:260])); pg.on('console',lambda m:(pg.errs.append(m.text[:260]) if m.type=='error' else None))
    R=json.load(open(f'/tmp/pt/all/{st}.json'))
    pg.goto(f'http://127.0.0.1:5321/?k={dpr}&gl=1&seed=7&load=0{q}',wait_until='commit'); pg.wait_for_function("window.__game?.scene?.isActive('Title')",timeout=100000)
    pg.evaluate("""([run,sid])=>{ let r=1; Math.random=()=>(r=(r*16807)%2147483647)/2147483647; const G=window.__game, s=G.registry.get('save'); s.tutorialDone=true; s.hints=new Proxy({},{get:()=>true}); s.runSave=run; s.owned=G.registry.get('raw').units.map(u=>u.id); s.unlockedAnimals=s.owned; G.scene.stop('Title'); G.scene.start('Gauntlet',{stageId:sid}); }""",[R,R['stageId']])
    pg.wait_for_function("window.__game.scene.getScene('Gauntlet')?.D && window.__game.scene.isActive('Gauntlet')",timeout=100000); time.sleep(2)
    pg.evaluate("(()=>{const s=window.__game.scene.getScene('Gauntlet'); s.children.list.filter(o=>o.depth>=3000).forEach(o=>o.destroy()); s.resumeSaved();})()"); time.sleep(6)
    pg.evaluate("(()=>{const s=window.__game.scene.getScene('Gauntlet'); s.growthShow?.(); s.growthCard?.(); s.meterCard?.(); s.growthCard?.();})()"); time.sleep(.5)
    pg.evaluate("""()=>{const g=window.__game,G=window.__gauntlet,c=G.scene; g.loop.sleep(); let t=g.loop.time, vt=Date.now(); Date.now=()=>vt; const R=g.scene.render; if(c.guideFight)c.guideFight=()=>{}; if(G.state.phase!=='fight')c.goNext(); window.__run=(n,draw)=>{ for(let i=0;i<n;i++){t+=16.667; vt+=16.667; g.scene.render=draw&&i===n-1?R:()=>{}; g.step(t,16.667);} return G.state.phase+' '+G.state.encTime?.toFixed(1); }; }""")
    time.sleep(3)
    n=int(sec*60)
    while n>0: k=min(60,n); pg.evaluate(f"window.__run({k},{'true' if n<=60 else 'false'})"); n-=k
    return pg
