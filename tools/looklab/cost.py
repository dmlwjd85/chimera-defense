import sys; from base import *
with sync_playwright() as p:
    b=p.chromium.launch(args=ARGS)
    for look in sys.argv[2].split(','):
        pg=open_fight(b,sys.argv[1],(f'&look={look}' if look!='-' else ''),9)
        # 같은 자리에서 40장면을 돌려 가운데 값(시험 컴퓨터는 그래픽 칩이 없어 실제보다 훨씬 느림 → 비율만 봄)
        T=[]
        for _ in range(40):
            t=time.time(); pg.evaluate("window.__run(1,true)"); T.append((time.time()-t)*1000)
        T.sort(); print(look,'가운데 %.0fms'%T[20],'빠른쪽 %.0fms'%T[8],pg.errs[:1],flush=True); pg.close()
    b.close()
