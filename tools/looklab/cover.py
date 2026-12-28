import sys,io; from base import *; from PIL import Image
import numpy as np
snap=lambda pg: np.asarray(Image.open(io.BytesIO(pg.screenshot())).convert('RGB')).astype(int)
RD="""()=>{const g=window.__game,r=g.renderer; r.preRender(); g.scene.render(r); r.postRender();}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=ARGS)
    for st in sys.argv[1].split(','):
        for look in ('-','slhcdu'):
            pg=open_fight(b,st,(f'&look={look}' if look!='-' else ''),12.5); pg.evaluate("window.__run(1,true)"); A=snap(pg)
            pg.evaluate("()=>{const c=window.__gauntlet.scene; window.__hid=[]; const G=window.__game.scene.getScenes(true); for(const sc of G)for(const o of sc.children.list){ if(sc!==c||(o.depth>=1392&&!(o.depth>=1450&&o.depth<=1780)&&o.type!=='Zone')){ if(o.setAlpha&&o.alpha){window.__hid.push([o,o.alpha]);o.setAlpha(0);} } }}"); pg.evaluate(RD); B=snap(pg); hud=(np.abs(A-B).max(-1)>26).mean()
            pg.evaluate("()=>{const c=window.__gauntlet.scene; for(const v of c.uViews.values()){v.__s=v.rig.view.sprite.alpha; v.rig.view.sprite.setVisible(false);} }"); pg.evaluate(RD); C=snap(pg); al=(np.abs(B-C).max(-1)>20).mean()
            t0=time.time(); [pg.evaluate("window.__run(1,true)") for _ in range(12)]; print(st,look,'판·단추 %.1f%%'%(hud*100),'우리 동물 %.2f%%'%(al*100),'한 장면 %.0fms'%((time.time()-t0)/12*1000),pg.errs[:2]); pg.close()
    b.close()
