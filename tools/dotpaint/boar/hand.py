# 도트 한 칸씩 손본 자리(눈·엄니·이빨·잎·꼬리술). '_' = 그대로
from grid import *
k=load('en_boss_boar_new.png'); H,W=k.shape
def put(x,y,rows):
    for j,r in enumerate(rows):
        for i,ch in enumerate(r):
            if ch=='_': continue
            k[y+j,x+i]=-1 if ch=='.' else CH.index(ch)
put(92,54,['RjjRR','RjjRRR'])                                   # 가까운 눈
put(110,54,['12#dRRRo','1#dRjRRdo','##RRjRRd','##RRRRdd','2#dddd11'])   # 먼 눈
put(88,67,['##jj#','#ijji','##jji','##jii','i#ji4','i#ii4','4#ii4','4#i4#','#4i4#','###4#'])  # 볼 엄니와 작은 엄니 사이
put(85,75,['444']); put(85,76,['###'])
put(100,84,['dddidddidddddj'.ljust(14,'_')]); put(100,85,['ddijidijidiidjji'[:16]]); put(100,86,['ddiiidiiidiidjii']); put(100,87,['ddddddddddddddii'])
# 어깨 잎: 원화의 갈라진 담쟁이 잎
rg=np.random.default_rng(5)
for y in range(79,92):
    for x in range(50,70):
        if 61<=x<=62 or k[y,x]<0: continue
        if CH[k[y,x]] in 'abco' and not (x>=66 and y<86) and not (x>=68): k[y,x]=CH.index('223212'[rg.integers(6)] if x<61 else '12o1'[rg.integers(4)])
put(50,78,['__c_______','__oc______','__oc_ooo__','_oocoobbo_','ocboccbbo_','occbacbcco','_obcabccbo','_occbacbo_','__obcabco_','___obcabo_','____obcao_','_____obo__','______o___'])
# 꼬리 술
put(3,57,['...oo........','...oPo.......','...oP3o..oo..','..oo24oooPo..','..o2132o23o..','.oo12321322o.','.o1212211231o','.o11211#1221o','.oo1121#112oo','..o11#11#1o..','..oo1#111oo..','...oo11#1o...'])
# 등 위 잎
put(39,21,['____o____oo_','__oocoo_ccco','_oaccbcbccao','_oobcaabbbo_','__oobbaabo__','___obbbaoo__','____obboo___'])
# 망토 등성이는 옅은 갈색 대신 어두운 자주
for y in range(55,92):
    for x in range(0,52):
        if k[y,x]==4 and x+ (y-55)*.9 < 62 and not (x<16 and y<72): k[y,x]=3
save(k,'boar_t0.png'); a=Image.open('boar_t0.png'); b=Image.new('RGBA',a.size,(92,140,88,255)); b.paste(a,(0,0),a); b.resize((W*8,H*8),0).save('t0.png')
