from dot2 import *
B=lambda x,y:(x/4+32.5,y/4+60); LG=lambda x,y:(x/4+60,y/4+290); FC=lambda x,y:(x/5+215,y/5+95)
gpx=lambda p:np.array([((x*K-x0)/st-.5,(y*K-y0)/st-.5) for x,y in p])   # 카드 자리 → 칸
YY,XX=np.mgrid[0:gh,0:gw].astype(float)
def near(line):
    """칸마다 선까지 거리·옆 치우침(+ = 진행 방향 왼쪽)·진행 비율"""
    best=np.full((gh,gw),1e9); side=np.zeros((gh,gw)); uu=np.zeros((gh,gw)); n=len(line)-1; nx=np.zeros((gh,gw)); ny=np.zeros((gh,gw))
    for i in range(n):
        a,b=line[i],line[i+1]; d=b-a; l2=(d@d)+1e-9; u=np.clip(((XX-a[0])*d[0]+(YY-a[1])*d[1])/l2,0,1); px,py=XX-a[0]-u*d[0],YY-a[1]-u*d[1]; q=np.hypot(px,py); m=q<best
        best[m]=q[m]; uu[m]=(i+u[m])/n; nx[m]=px[m]; ny[m]=py[m]
    return best,nx,ny,uu
body0=ins.copy(); own=np.zeros((gh,gw),int)      # own: 0 털, 1 덩굴, 2 얼굴 부품, 3 발굽
earN=Pg([(247.5,108),(262,120),(280,127),(294,137),(301,150),(291,166),(275,176),(262,173),(252,160),(246,140)]); earF=Pg([(406,120),(396,127),(384,132),(375,140),(371,152),(385,174),(395,170),(402,150)])
headm=Pg([(255,172),(300,150),(330,150),(352,172),(372,150),(392,172),(404,230),(400,300),(330,320),(262,280),(240,230)])
# ---- 갈기: 원화의 가시 같은 갈기 가닥을 더 크고 날카롭게
def lock(base,tip,w_,bend,hi=F4,mid=F2,free=True,rim=False):
    a,b=gpx([base])[0],gpx([tip])[0]; d=b-a; nrm=np.array([-d[1],d[0]]); m=(a+b)/2+nrm*bend; u=np.linspace(0,1,16)[:,None]; ln=(1-u)**2*a+2*u*(1-u)*m+u*u*b
    q,nx,ny,uu=near(ln); wd=w_*(1-uu)**.75*.5+.35; k=(q<=wd)&~earN&~earF&(uu>.02)
    if not free: k&=ins
    lit=(-nx*.45-ny*.9)/np.maximum(wd,.5); e=binary_dilation(k)&~k&ins&~earN&~earF&((ny>0)|(nx>0)); out[e]=DK
    out[k]=np.select([(lit>.38)&(uu>.55),(lit>.38)&(uu>.2),(lit>-.2)&(uu>.4),(lit>-.45)],[hi,mid,F2 if mid==F3 else F1,F1],O)[k]; ins[k]=True
F=[((374,140),(366,101),5.5,-.10),((364,126),(352,82),6,-.12),((349,112),(331,64),7,-.13),((330,102),(305,49),7.5,-.13),((308,97),(275,44),8,-.14),((285,95),(245,49),8,-.14),((262,99),(219,63),7.5,-.14),((241,107),(196,82),7,-.13),((221,118),(177,101),6,-.12)]
for a in F: lock(*a,hi=F4,mid=F3)
for a in [((370,152),(358,116),4.5,-.1),((357,142),(341,98),5,-.12),((340,130),(318,84),5.5,-.13),((320,122),(292,74),6,-.13),((298,117),(262,74),6,-.13),((275,114),(236,80),6,-.13),((254,118),(214,97),5.5,-.12),((238,126),(200,112),5,-.12)]: lock(*a,hi=F4,mid=F3,free=False)
for a in [((364,162),(350,128),4,-.1),((350,154),(332,114),4.5,-.12),((333,143),(310,102),5,-.12),((314,137),(284,97),5,-.13),((292,133),(254,98),5,-.13)]: lock(*a,hi=F3,mid=F2,free=False)
for a in [((346,172),(335,138),4,-.08),((330,160),(312,124),4.5,-.1),((310,153),(289,120),4.5,-.12),((362,176),(355,144),3.6,-.05)]: lock(*a,hi=F3,mid=F2,free=False)
for a in [((338,140),(341,176),4.5,.10),((350,142),(356,181),4.5,-.05),((326,144),(323,170),4,.12),((362,148),(368,176),3.8,-.1)]: lock(*a,hi=F3,mid=F2,free=False)
# ---- 털결: 넓게 비어 보이는 다리·옆구리에 짧은 결을 흐름대로
def tick(x,y,dx,dy,n,dark,lite):
    p=gpx([(x,y)])[0]
    for i in range(n):
        a,b=int(round(p[1]+dy*i)),int(round(p[0]+dx*i))
        if 0<=a<gh and 0<=b<gw and ins[a,b] and out[a,b] in (F1,F2,F3): out[a,b]=max(out[a,b]-1,O) if dark else min(out[a,b]+1,F3)
rg=np.random.default_rng(11)
for (xa,xb,ya,yb,sx,sy,dx) in ((196,246,285,405,15,17,.35),(92,150,310,398,15,17,-.3),(346,398,330,402,15,18,.25),(160,190,300,340,14,15,-.3)):
    for j,y in enumerate(np.arange(ya,yb,sy)):
        for x in np.arange(xa+(j%2)*sx/2,xb,sx): x_=x+rg.uniform(-3,3); y_=y+rg.uniform(-4,4); tick(x_,y_,dx,1,rg.integers(3,6),True,F3); tick(x_+3.2,y_-2,dx,1,rg.integers(2,4),False,F3)
# ---- 망토
cape=Pg([(36,338),(36,308),(60,290),(80,278),(96,250),(120,215),(150,196),(190,186),(204,200),(184,232),(160,262),(148,290),(130,302),(112,314),(98,332),(82,364),(60,352)])&ins
tc=t.copy(); out=np.where(cape,np.select([tc<12,tc<18,tc<22.5,tc<43],[DK,O,F1,PD],F3),out); out=np.where(cape&(out==F4),F3,out)
def fold(pts,w0,w1,col,m=cape):
    q,nx,ny,uu=near(curve(gpx(pts),10)); k=(q<=(w0+(w1-w0)*uu)*.5)&m; out[k]=col; return k
# 망토 주름: 어깨에서 끝자락으로 흐르는 깊은 골과 옅은 등성이
for p in ([(188,212),(160,236),(130,262),(98,288),(62,312),(42,330)],[(196,216),(172,244),(146,272),(118,296),(92,318),(74,350)],[(150,212),(124,236),(100,262),(74,290)]): fold(p,2.6,1.2,O); fold([(x-2.5,y-3.2) for x,y in p],1.1,1,F3 if p[0][0]!=150 else PD)
fold([(176,238),(150,264),(128,284),(108,304),(84,330)],1.4,1,F1); fold([(140,232),(116,254),(92,276),(60,300)],1.4,1,F1); fold([(120,226),(104,246),(90,266)],1.3,1,DK)
# ---- 덩굴
def vine_(pts,w0,w1,lv=2,wob=True,ol=True):
    ln=curve(gpx(pts),8); q,nx,ny,uu=near(ln); wd=(w0+(w1-w0)*uu)*.5; k=q<=wd
    if ol: e=(q<=wd+1.05)&~k&ins; out[e&~(own==2)]=O
    lit=(-nx*.5-ny*.85)/np.maximum(wd,.6); knot=(np.sin(uu*len(pts)*5.1+len(pts))>.55)
    c_=np.select([(lit>.15)&(lv==2)&~knot,lit>-.45],[V3,V2],V1) if lv==2 else np.select([(lit>.1)&(lv==1)&~knot],[V2],V1); out[k]=c_[k]; ins[k]=True; own[k]=1
def leaf(c_,l,ang,lv=2):
    """끝이 뾰족한 잎: 잎맥 하나, 위쪽 밝고 아래쪽 어둡게"""
    a=np.radians(ang); d=np.array([np.cos(a),np.sin(a)]); n=np.array([-d[1],d[0]]); c_=gpx([c_])[0]; u=((XX-c_[0])*d[0]+(YY-c_[1])*d[1])/l+.5; v_=((XX-c_[0])*n[0]+(YY-c_[1])*n[1])/l
    w_=np.interp(u,[0,.12,.38,.62,.82,1.02],[.04,.24,.33,.24,.12,0]); k=(u>-.02)&(u<1.02)&(np.abs(v_)<=w_+.03); e=binary_dilation(k)&~k&ins; out[e]=O; hi=v_*n[1]<0; out[k]=np.where((np.abs(v_)<.075)&(u<.8),V1,np.where(hi,V3 if lv==2 else V2,V2 if lv==2 else V1))[k]; ins[k]=True; own[k]=1
D1=[[LG(780,0),LG(880,60),LG(900,130),LG(980,190),LG(1030,255),LG(1035,320),LG(1030,372)],[LG(1040,255),LG(1095,205),LG(1110,150),LG(1185,140),LG(1175,85)],[LG(900,160),LG(890,250),LG(902,345)],[LG(980,195),LG(1005,280),LG(962,325),LG(968,385)],[LG(1260,60),LG(1240,120),LG(1190,170),LG(1165,240)],[LG(1335,40),LG(1385,130),LG(1395,190),LG(1355,225),LG(1362,270)]]
for p in D1[1:]: vine_(p,2.1,1.2,1)
vine_(D1[0],2.6,1.4,1)
for p in ([B(840,300),B(800,320),B(760,330),B(720,350),B(700,400)],[B(850,420),B(810,440),B(770,430),B(740,470),B(745,520),B(720,540)],[B(700,330),B(690,360),B(720,400),B(700,440)],[B(600,330),B(620,300),B(660,290),B(700,270)],[B(520,470),B(560,500),B(600,480),B(640,470)],[B(880,440),B(850,470),B(845,505)],[B(780,460),B(760,500),B(770,545)],[B(400,540),B(440,560),B(500,540)],[B(640,570),B(632,610),B(640,640),B(625,662)]): vine_(p,2.6,1.6,1)
vine_([B(440,470),B(470,455),B(440,430),B(412,408),B(430,378),B(480,376),B(525,382),B(565,365)],2.0,2.2)
vine_([B(735,214),B(692,204),B(668,178),B(697,150),B(670,134),B(636,130),B(622,86)],2.6,1.1)
vine_([B(720,226),B(660,244),B(600,222)],2,1.2)
vine_([B(640,350),B(575,352),B(520,350),B(508,316),B(536,282),B(566,300)],2.4,1.4)
vine_([B(270,612),B(310,580),B(370,570),B(420,588),B(480,582),B(530,552)],1.4,2.4)
vine_([B(660,398),B(590,410),B(555,440),B(530,480),B(490,522),B(440,520),B(390,495),B(368,452),B(310,485),B(280,425),B(212,432)],3.6,1.3)
vine_([B(850,240),B(790,282),B(740,272),B(700,312),B(660,350),B(615,366),B(596,400)],3.2,1.6)
vine_([B(650,745),B(560,792),B(490,840),B(480,890),B(490,950),B(445,990),B(450,1052)],2.4,1.2)
vine_([B(705,612),B(690,655),B(660,700),B(655,745),B(600,770),B(550,802),B(540,862),B(538,935)],3.0,1.2)
vine_([B(755,615),B(765,690),B(780,750),B(820,790),B(850,840),B(895,862)],2.8,2.0)
vine_([B(690,520),B(640,503),B(590,520),B(560,552),B(520,582),B(488,632),B(445,660),B(400,692),B(352,730),B(330,780)],3.8,1.2)
vine_([B(500,612),B(486,650),B(490,688)],1.6,1.0)
vine_([B(930,905),B(990,930),B(1030,982),B(1000,1040),B(990,1090),B(1010,1150)],2.8,1.2)
vine_([B(790,605),B(800,680),B(830,742),B(870,792),B(900,842),B(925,892),B(900,930),B(862,950),B(850,985),B(862,1022)],3.8,1.8)
vine_([B(820,348),B(780,370),B(730,385),B(680,420),B(655,452),B(660,492),B(690,532),B(710,580),B(750,604),B(790,590),B(820,550),B(820,500),B(795,450),B(800,402),B(838,384)],3.2,3.2)
vine_([B(652,838),B(664,862),B(676,880)],1.2,1.2); leaf(B(690,905),10,66); leaf(B(575,214),9,205); leaf(B(336,765),6.5,112); leaf(B(806,938),6.5,72,1)
# 떠 있는 잎은 몸과 떨어지므로 빼기
lb,n_=label(ins,np.ones((3,3))); ins&=lb==1+np.argmax(np.bincount(lb.ravel())[1:]); out[~ins]=-1
# ---- 다리 털 끝(발목 술)과 발굽
def hoof(x0_,x1_,yt,yb,cl,far=0):
    c1,c2,c3=((F2,F1,O) if far else (F4,F3,F2)); w=x1_-x0_
    L_=[(x0_+w*.03,yt),(cl-1,yt+1),(cl-w*.03,yt+(yb-yt)*.45),(cl-w*.09,yb-1),(cl-w*.14,yb),(x0_-w*.03,yb),(x0_-w*.09,yb-3)]; R_=[(cl+1,yt+1),(x1_-w*.02,yt),(x1_+w*.13,yb-4),(x1_+w*.1,yb),(cl+w*.09,yb),(cl+w*.04,yt+(yb-yt)*.5)]
    a=Pg([(x0_-w*.02,yt-2),(x1_+w*.02,yt-2),(x1_+w*.13,yb-4),(x1_+w*.1,yb),(x0_-w*.03,yb),(x0_-w*.09,yb-3)]); out[a]=DK; ins[a]=True; own[a]=3
    for T,(xa,xb) in ((L_,(x0_-w*.06,cl-w*.1)),(R_,(cl+w*.05,x1_+w*.1))):
        k=Pg(T); u=(GX-xa)/(xb-xa); vv=(GY-yt)/(yb-yt); out[k]=np.select([(u<.42)&(vv<.72)&(u>.02),(u<.72)&(vv<.86)],[c1,c2],c3)[k]; b_=k&~np.roll(k,1,0); out[b_]=O
def cuff(x0_,x1_,y,n,h,tone=(F2,F3,F1)):
    """발목 털: 크기가 들쭉날쭉한 가닥이 발굽 위로 늘어짐(다리와 같은 색, 띠가 생기지 않게)"""
    w=(x1_-x0_)/n; hs=[1.1,.55,.95,.5,1.2,.65,.9,.6,1.05]
    for i in range(n):
        xa=x0_+i*w; hh_=h*hs[i%9]; p=[(xa-w*.15,y-5),(xa+w*1.05,y-5),(xa+w*.86,y+hh_*.3),(xa+w*(.62 if i<n/2 else .8),y+hh_)]; k=Pg(p,.45); e=binary_dilation(k)&~k&ins&(GY>y+1); out[e]=DK; kk=k&(GY>y-1); lt=(i%3==0)&(.2*w>0); out[kk]=tone[0] if i%2 else tone[2]; ins[k]=True
        if i%2==0: hi=Pg([(xa+w*.1,y-6),(xa+w*.5,y-6),(xa+w*.55,y+hh_*.5)],.5); out[hi]=tone[1] if i in(2,4) else tone[0]
hoof(247,284,408,427,268,1); cuff(245,286,406,5,6,(F1,F1,O))
hoof(343,410,410,433,384); cuff(340,414,408,7,9,(F1,F2,O))
hoof(81,129,408,431,109); cuff(77,133,406,6,9,(F1,F2,O))
hoof(194,254,418,443,230); cuff(189,258,415,7,10,(F2,F3,F1))
# ---- 얼굴 부품
def stamp(m,col,lo=.5,line=True):
    k=cov(m)>=lo; 
    if line: e=binary_dilation(k)&~k; out[e]=DK; ins[e]=True
    out[k]=col[k] if isinstance(col,np.ndarray) else col; ins[k]=True; own[k]=2; return k
mL=lambda m:(cells(np.where(m,L,0)).sum(-1))/np.maximum(cells(m.astype(np.float32)).sum(-1),1e-3)
stamp(lip,np.where(mL(lip)>38,F4,F3)); k=stamp(mouth,DK,line=False); low=k&(GY>283); out[low]=RD
for i in (3,2,4,5,6): k=cov(teeth[i])>=.3; out[k]=I1
for i in (0,1): k=cov(teeth[i])>=.42; out[k]=np.where(mL(teeth[i])>118,I2,I1)[k]
sL=mL(snout); k=stamp(snout,SN); up=k&~np.roll(k,1,0); out[k&(sL>98)]=I1; out[up]=F4; lo=k&~np.roll(k,-1,0); out[lo]=F3
for m in (nosL,nosR): out[cov(m)>.4]=DK
iv=lambda m:np.select([mL(m)<58,mL(m)<128],[F4,I1],I2)
for m in (tuskD,tuskC,tuskA,tuskB): stamp(m,iv(m))
# ---- 눈: 붉은 빛
for g_,e_,h_,s_ in ((glowN,eyeN,hotN,1),(glowF,eyeF,hotF,-1)):
    k=(cov(g_)>.5)&ins&(own!=2); out[k]=np.where(np.isin(out[k],(DK,O)),DK,RD)
    k=cov(e_)>.38; e=binary_dilation(k)&~k&np.roll(k,-1,0); out[e]=DK; out[k]=RE; own[k]=2
    cy,cx=[int(round(v)) for v in gpx([((319.5,204),(376.5,208))[s_<0]])[0][::-1]]; out[cy-1:cy+1,cx-(s_>0):cx+1]=I2; out[cy,cx+1 if s_>0 else cx-1]=SN
# ---- 바깥 외곽선
ext=binary_dilation((ins&~body0)&((own==1)|(GY<150)))&~ins; out[ext]=O; ins|=ext
pad=np.pad(ins,1); edge=ins&~(pad[:-2,1:-1]&pad[2:,1:-1]&pad[1:-1,:-2]&pad[1:-1,2:]); inn=ins&~edge; own[ext]=9
# 뒤에서 비치는 보랏빛(원화의 보라 불꽃): 등·망토·꼬리·갈기 바깥 가장자리 안쪽 한 칸
nyy,nxx=np.gradient(gf(ins.astype(float),1.6)); up_=(nyy>.05)|(nxx>.10); e2=inn&(np.roll(edge,1,0)|np.roll(edge,1,1))&up_&(own==0)&(GX<378)&(GY<335)&((GX>100)|(GY>268)|(GY<215))&~headm; lit=np.isin(out,(F2,F3,F4,PD)); out[e2&lit]=PL
out[edge]=O
if __name__=='__main__':
    np.save('out3.npy',np.where(ins,out,-1)); np.save('ins3.npy',ins)
    im=np.zeros((gh,gw,3),np.uint8); im[:]=(92,140,88); k=ins; im[k]=RGB[out[k]]; Image.fromarray(im).resize((gw*7,gh*7),0).save('d3.png')
