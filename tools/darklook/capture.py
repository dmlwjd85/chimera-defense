import sys,io,json,time; sys.path.insert(0,'/tmp/rl')
st,outp,ids,ns_=sys.argv[1:5]
src=open('/tmp/rl/bt.py').read().split("for n in (20")[0].replace('benchA-stage-5',st)
sys.argv=['x','/tmp/x.jpg','tab','',ids]
code=src+'''
    import numpy as np
    def grab(): return Image.open(io.BytesIO(pg.screenshot(type='png'))).convert('RGB')
    for j,n in enumerate([int(x) for x in NS.split(',')]):
        pg.evaluate(f"window.__run({n},true)"); grab().save(f'{OUT}_{j}_full.png')
        pg.evaluate("""()=>{const g=window.__game; window.__sc=g.scene.getScene('Gauntlet'); window.__ho=g.scene.getScene('HomeOverlay'); window.__vis=new Map(window.__sc.children.list.map(c=>[c,c.visible])); window.__only=(f,col)=>{window.__ho.scene.setVisible(false); for(const [c,v] of window.__vis) c.visible=v&&f(c); window.__sc.cameras.main.setBackgroundColor(col); g.scene.render.call(g.scene,g.renderer); g.renderer.preRender(); g.scene.render(g.renderer); g.renderer.postRender();}; window.__back=()=>{window.__ho.scene.setVisible(true); for(const [c,v] of window.__vis) c.visible=v;};}""")
        for name,f in (('bg','c=>c.depth<-5'),('front','c=>c.depth===1165'),('unit','c=>c.type==="Container"&&c.depth>=400&&c.depth<1160'),('body','BODY'),('shadow','c=>c.type==="RenderTexture"&&c.depth<0||(c.type==="Container"&&c.depth<0)')):
            if f=='BODY':
                if j==0: print(pg.evaluate("()=>window.__sc.children.list.filter(c=>c.type==='Container'&&c.depth>=400&&c.depth<1160).slice(0,2).map(c=>c.list.filter(k=>k.visible).filter(k=>k.type==='Container').map(k=>k.list.map(z=>[z.type,(z.texture?.key||'').slice(0,20),z.visible,z.list?.length||'',(z.list||[]).map(y=>y.type+':'+(y.texture?.key||'').slice(0,16)).slice(0,4).join('+')].join('/'))))"))
                pg.evaluate("()=>{window.__kv=[]; for(const c of window.__vis.keys()) if(c.type==='Container'&&c.depth>=400) for(const k of c.list){window.__kv.push([k,k.visible]); if(k.type==='Container'&&k.list.some(z=>/^bossart/.test(z.texture?.key||''))) k.visible=false; if(k.type==='Container'&&k.list.length>1) k.list.forEach((z,zi)=>{window.__kv.push([z,z.visible]); const al=k.list.map(q=>/^alive/.test(q.texture?.key||'')), li=al.lastIndexOf(true); if(zi<li) z.visible=false;}); if(k.type!=='Container') k.visible=false; else if(k.list.length&&!k.list.some(z=>z.type!=='Image'&&z.type!=='Sprite'&&z.type!=='Graphics'&&z.type!=='Rectangle'&&z.type!=='Text'&&z.type!=='Container')&&0) k.visible=false;}}"); f='c=>c.type==="Container"&&c.depth>=400&&c.depth<1160'
            for col in (['#000000'] if name=='bg' else ['#000000','#ffffff']):
                pg.evaluate(f"window.__only({f},'{col}')"); grab().save(f'{OUT}_{j}_{name}{"" if name=="bg" else "_k" if col=="#000000" else "_w"}.png')
        pg.evaluate('()=>{for(const [k,v] of window.__kv) k.visible=v;}')
        print(j,pg.evaluate("""()=>window.__sc.children.list.filter(c=>c.type==='Container'&&c.depth>=400&&c.depth<1160).map(c=>[Math.round(c.x),Math.round(c.y),c.list?.length])"""))
        pg.evaluate("window.__back()")
    print(pg.errs[:4]); b.close()
'''
exec(compile(code,'c','exec'),{'NS':ns_,'OUT':outp,'__name__':'__main__'})
