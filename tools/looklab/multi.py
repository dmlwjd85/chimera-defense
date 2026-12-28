# multi.py <stage> <look> <앞이름> <초,초,…>
import sys; from base import *
st,look,pre,secs=sys.argv[1],sys.argv[2],sys.argv[3],[float(x) for x in sys.argv[4].split(',')]
with sync_playwright() as p:
    b=p.chromium.launch(args=ARGS); pg=open_fight(b,st,(f'&look={look}' if look!='-' else ''),secs[0]); prev=secs[0]
    for s in secs:
        n=int(round((s-prev)*60)); prev=s
        while n>0: k=min(60,n); pg.evaluate(f"window.__run({k},false)"); n-=k
        pg.evaluate("window.__run(1,true)"); pg.screenshot(path=f'/tmp/look/{pre}_{s:g}.png')
    print(st,pg.errs[:3]); b.close()
