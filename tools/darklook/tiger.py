import sys; sys.path.insert(0,'/home/claude/st/dark'); from ink import *
W,H=1500,1900; CX,CY=735,790; rng=np.random.default_rng(3)
yy,xx=np.mgrid[0:H,0:W].astype(np.float32); X=xx-CX; Y=yy-CY
def ell(cx,cy,rx,ry,h,b=0,rot=0):
    x,y=X-cx,Y-cy
    if rot: c,s=math.cos(rot),math.sin(rot); x,y=x*c+y*s,-x*s+y*c
    r=1-(x/rx)**2-(y/ry)**2; return b+h*np.sqrt(np.clip(r,0,None))-np.clip(-r,0,4)*260
parts=[ell(0,-80,425,385,300),ell(0,60,112,320,400),ell(0,-225,230,190,350),ell(0,560,188,128,250,20)]
for s in(-1,1): parts+=[ell(s*280,120,235,265,230),ell(s*100,262,146,104,330,120,s*.12),ell(s*165,-195,150,66,330,20,s*.28),ell(s*322,-392,118,128,120)]

S=np.stack(parts); k=26.; Z=k*np.log(np.exp((S-S.max(0))/k).sum(0))+S.max(0)
for s in(-1,1): # 눈구멍
    Z-=95*np.exp(-(((X-s*170)/88)**2+((Y+88)/50)**2)**1.3)
Z=gaussian_filter(Z,5); gy,gx=np.gradient(Z); N=np.stack([-gx,-gy,np.ones_like(Z)*1.0],-1); N/=np.linalg.norm(N,axis=-1,keepdims=True)
face=(Z>-40).astype(np.float32)
# --- 무늬(알베도): 0 주황 1 흰 2 검정
sw=surf(W,H); cw=sw.getCanvas(); cw.translate(CX,CY)
def M(c,P,closed=True,sp=True,blur=0):
    for s in(-1,1):
        Q=np.array(P,float); Q=Q+rng.normal(size=Q.shape)*3; Q[:,0]*=s; c.drawPath(path(spline(Q,16,closed) if sp else Q),paint('#ffffff',1,None,blur))
M(cw,[(40,205),(120,190),(235,235),(330,250),(430,160),(520,250),(470,420),(330,520),(150,540),(0,520),(0,300)],blur=14)
M(cw,[(85,-160),(150,-205),(250,-190),(255,-145),(170,-150),(100,-120)],blur=8)
M(cw,[(215,-60),(300,-30),(330,60),(250,90),(160,20),(150,-20)],blur=14)
M(cw,[(0,560),(170,540),(190,640),(90,720),(0,730)],blur=16)
white=arr(sw)[...,3]
sb=surf(W,H); cb=sb.getCanvas(); cb.translate(CX,CY)
def stripe(P,w,mir=True):
    for s in((-1,1) if mir else (1,)):
        Q=np.array(P,float)+rng.normal(size=(len(P),2))*5; Q[:,0]*=s; cb.drawPath(path(stroke_poly(Q,w,jit=2.5,rng=rng)),paint('#ffffff'))
# 이마
stripe([(0,-150),(4,-250),(0,-420)],[8,34,10],False); stripe([(0,-245),(60,-275),(130,-262),(185,-300)],[8,38,34,4]); stripe([(0,-325),(70,-350),(150,-338),(215,-385)],[6,40,38,4]); stripe([(8,-405),(80,-425),(165,-420),(225,-470)],[4,36,34,4])
stripe([(40,-165),(66,-215),(58,-240)],[3,20,4])
# 눈가
stripe([(262,-120),(330,-160),(372,-235),(368,-310)],[10,30,30,4]); stripe([(285,-75),(372,-95),(430,-165),(440,-240)],[6,34,30,4]); stripe([(100,-65),(70,-30),(62,40),(70,110)],[10,18,12,3])
# 볼
stripe([(345,-20),(420,-10),(478,-60),(505,-130)],[5,44,42,8]); stripe([(300,70),(390,110),(470,85),(530,20)],[4,44,48,10]); stripe([(290,165),(375,215),(470,205),(545,150)],[4,46,50,12]); stripe([(275,260),(345,330),(440,345),(530,300)],[4,40,50,12]); stripe([(240,350),(300,430),(380,470),(460,460)],[3,26,32,5])
black=arr(sb)[...,3]
# 귀 바깥 검정, 안쪽
ear=np.zeros((H,W))
for s in(-1,1): ear=np.maximum(ear,np.clip(1.6-(((X-s*326)/98)**2+((Y+392)/98)**2)*1.6,0,1))
# --- 빛: 오른쪽 아래 횃불 + 왼쪽 뒤 차가운 달빛
L=np.array([.74,.02,.50]); L/=np.linalg.norm(L); R=np.array([-.93,-.30,.02]); R/=np.linalg.norm(R)
lit=np.clip((N@L),0,1); ao=np.clip(1-(gaussian_filter(Z,38)-Z)/90,.15,1.1); lit=np.clip(lit*ao*1.05-.09+.16*np.exp(-((X-60)/170)**2-((Y+290)/150)**2),0,1); lit=np.where(lit>.6,.6+(lit-.6)*.55,lit)
rim=np.clip(N@R,0,1)**1.6*np.clip(1.35-N[...,2]*1.5,0,1)
save(np.dstack([lit,white,black]),'t_dbg.jpg')
def at(A,x,y): return A[np.clip(y.astype(int),0,H-1),np.clip(x.astype(int),0,W-1)]
PALO=[hexa(c) for c in('#070504','#2a0f07','#6e2a0c','#b24e17','#dd8430','#f0b76e')]; PALW=[hexa(c) for c in('#070504','#241712','#5e4636','#a68a6a','#dcc59c','#fff0cc')]; PALB=[hexa(c) for c in('#040303','#060404','#0c0706','#160d0a','#241510','#38221a')]
COLD=np.stack([hexa(c) for c in('#0a1116','#1b2f38','#4f7782')])
def ramp(P,t): 
    P=np.stack(P); t=np.clip(t,0,.999)*(len(P)-1); i=t.astype(int); f=t-i; f=np.clip((f-.5)*2.6+.5,0,1)[:,None]; return P[i]*(1-f)+P[np.minimum(i+1,len(P)-1)]*f
s=surf(W,H); c=s.getCanvas(); c.clear(col('#070504'))
# 배경: 어두운 돌벽 붓질
bgN=fbm(H,W,420,6,5); glow=np.exp(-(((xx-1500)/720)**2+((yy-1120)/760)**2))
for i in range(5200):
    x,y=rng.uniform(-60,W+60),rng.uniform(-60,H+60); g=float(at(glow,np.array([x]),np.array([y]))[0])*(.35+.9*float(at(bgN,np.array([x]),np.array([y]))[0])); a=math.pi/2+rng.normal()*.5; l=rng.uniform(60,190)
    C=ramp([hexa(h) for h in('#060404','#140a07','#3a1809','#7a3310','#b85a1c')],np.array([g*1.0+rng.normal()*.03]))[0]
    c.drawPath(path(stroke_poly([(x,y),(x+math.cos(a)*l*.5+rng.normal()*8,y+math.sin(a)*l*.5),(x+math.cos(a)*l,y+math.sin(a)*l)],rng.uniform(10,38),n=6)),paint(C,.55))
c.translate(0,0)
# 몸(목과 어깨): 어둠 속 긴 털
def fur(n,inside,lenf,wid,jitc=.05,alpha=.95,order=True,lift=0,clipz=True):
    x=rng.uniform(0,W,n*4); y=rng.uniform(0,H,n*4); p=at(inside,x,y); keep=rng.random(n*4)<p; x,y=x[keep][:n],y[keep][:n]
    dx,dy=x-CX,y-CY; vx=dx*1.0; vy=dy-215.
    side=np.clip((np.abs(dx)-170)/200,0,1)*np.clip((dy+120)/200,0,1); vy=vy+side*260
    ang=np.arctan2(vy,vx)+rng.normal(size=len(x))*.16
    d=np.hypot(dx,(dy-180)*.95); ln=lenf(d)*rng.uniform(.65,1.25,len(x))
    b=at(black,x,y)>.5; e=at(ear,x,y)>.35; w=at(white,x,y)>rng.uniform(.25,.75,len(x)); li=at(lit,x,y)*1.12+rng.normal(size=len(x))*jitc+lift; rm=at(rim,x,y)
    C=ramp(PALO,li); C=np.where(w[:,None],ramp(PALW,li),C); C=np.where((b|e)[:,None],ramp(PALB,li),C)
    cold=ramp(list(COLD),rm*1.25+rng.normal(size=len(x))*.06); use=(rm>.16)&(li<.2); C=np.where(use[:,None],cold*np.where(b|e,.45,1)[:,None],C)
    o=np.argsort(-d+rng.normal(size=len(x))*18) if order else np.arange(len(x))
    for i in o:
        a=ang[i]; l=ln[i]; bend=rng.normal()*.18; ca,sa=math.cos(a),math.sin(a); cb_,sb_=math.cos(a+bend),math.sin(a+bend); ww=wid*(.5+l/60)
        P=[(x[i],y[i]),(x[i]+ca*l*.5,y[i]+sa*l*.5),(x[i]+ca*l*.5+cb_*l*.5,y[i]+sa*l*.5+sb_*l*.5+l*.06)]
        c.drawPath(path(stroke_poly(P,ww,(1,1),n=5)),paint(C[i],alpha))
body=np.clip(gaussian_filter(((np.abs(X)<620-np.clip(-(Y-330),0,999)*.55)&(Y>120)).astype(float),40),0,1)
# 몸통 명암은 따로
Zb=300*np.sqrt(np.clip(1-(X/700)**2,0,1)); 
lit0,white0,black0,rim0,ear0=lit,white,black,rim,ear
bl=np.clip((X/640)*.75+.05,0,1)*np.clip(1.15-(Y-250)/1100,0.1,1)*.72; lit=np.where(face>.5,lit0,bl); rim=np.where(face>.5,rim0,np.clip(-X/640-.55,0,1)*1.2)
sb2=surf(W,H); c2=sb2.getCanvas(); c2.translate(CX,CY)
for sd in(-1,1):
    for k in range(7): 
        y0=430+k*105; c2.drawPath(path(stroke_poly([(sd*(640+rng.normal()*20),y0-60),(sd*(430),y0+10),(sd*(190+rng.normal()*30),y0+90)],[46,40,5],jit=3,rng=rng)),paint('#fff'if 0 else '#ffffff'))
black=np.where(face>.5,black0,arr(sb2)[...,3]); white=np.where(face>.5,white0,np.clip(1.3-np.abs(X)/260,0,1)*(Y>300)); ear=np.where(face>.5,ear0,0)
fur(9000,body,lambda d:60+d*.10,5.2,.06)
lit,white,black,rim,ear=lit0,white0,black0,rim0,ear0
fm=gaussian_filter(face,2)
fur(16000,fm,lambda d:np.interp(d,[0,150,330,480,620],[11,20,46,92,120]),4.2,.05)
fur(26000,fm,lambda d:np.interp(d,[0,150,330,480,620],[8,14,30,58,70]),2.5,.08,lift=.03)
np.save('t_lit.npy',lit.astype(np.float32))
c.translate(CX,CY)
# --- 눈
for sd in(-1,1):
    lt=1 if sd>0 else .0
    E=[(sd*88,-50),(sd*122,-78),(sd*178,-106),(sd*236,-122),(sd*266,-116),(sd*236,-74),(sd*172,-44),(sd*116,-36)]
    c.drawPath(path(spline([(sd*60,-22),(sd*92,-92),(sd*176,-132),(sd*262,-152),(sd*310,-128),(sd*246,-54),(sd*166,-18),(sd*100,-14)],16,True)),paint('#050303',1,None,1.2))
    c.save(); c.clipPath(path(spline(E,16,True)),True)
    c.drawPaint(paint('#2a1405'))
    cx,cy=sd*172,-84; g=skia.GradientShader.MakeRadial((cx+12,cy+12),62,[skia.Color(255,244,170),skia.Color(255,186,48),skia.Color(190,84,12),skia.Color(50,16,4)],[0,.38,.78,1]) if sd>0 else skia.GradientShader.MakeRadial((cx,cy),62,[skia.Color(255,240,150),skia.Color(255,170,40),skia.Color(190,70,10),skia.Color(40,10,3)],[0,.3,.72,1])
    c.drawCircle(cx,cy,58,skia.Paint(AntiAlias=True,Shader=g))
    for k in range(46):
        a=k/46*6.283+rng.normal()*.05; c.drawPath(path(stroke_poly([(cx+math.cos(a)*18,cy+math.sin(a)*18),(cx+math.cos(a)*36,cy+math.sin(a)*36),(cx+math.cos(a)*54,cy+math.sin(a)*54)],2.4,n=4)),paint('#5a2206',.55))
    c.drawCircle(cx,cy,15,paint('#040202')); c.drawCircle(cx+(15 if sd>0 else 12),cy-17,8.5 if sd>0 else 5,paint('#fffbe6'))
    c.drawPath(path(spline([(sd*70,-120),(sd*180,-150),(sd*290,-160),(sd*280,-112),(sd*180,-90),(sd*92,-52)],10,True)),paint('#050303',.72,None,6))
    c.restore()
    c.drawPath(path(stroke_poly([(sd*52,-16),(sd*96,-72),(sd*172,-112),(sd*250,-134),(sd*318,-150)],[10,22,27,20,3],jit=1,rng=rng)),paint('#040202'))
    c.drawPath(path(stroke_poly([(sd*66,-20),(sd*118,-32),(sd*172,-38),(sd*238,-68),(sd*280,-112)],[14,9,8,8,3],jit=.6,rng=rng)),paint('#040202'))
    c.drawPath(path(stroke_poly([(sd*76,-38),(sd*62,10),(sd*72,70)],[14,12,2],jit=1,rng=rng)),paint('#040202'))
# --- 입 속
U=[(0,318),(54,344),(140,356),(196,356),(226,392)]; D=[(222,450),(196,520),(144,570),(70,590),(0,592)]
half=U+D; MP=[(x,y) for x,y in half]+[(-x,y) for x,y in half[::-1][1:-1]]
mp=path(spline(MP,10,True)); c.drawPath(mp,paint('#070203')); c.save(); c.clipPath(mp,True)
c.drawPath(path(spline([(-120,600),(-92,520),(-40,488),(0,500),(40,486),(96,516),(126,600)],12,True)),paint('#3a0f10')); c.drawPath(path(spline([(8,596),(14,512),(44,494),(92,522),(118,596)],12,True)),paint('#8e3527')); c.drawPath(path(spline([(58,580),(66,520),(88,530),(108,586)],10,True)),paint('#cf6a48',.8)); c.drawPath(path(stroke_poly([(0,500),(5,545),(0,600)],[2,8,3],rng=rng,jit=1)),paint('#120405'))
for sd in(-1,1):
    c.drawPath(path(spline([(0,312),(sd*60,340),(sd*150,352),(sd*214,366),(sd*196,382),(sd*146,384),(sd*60,374),(0,352)],10,True)),paint('#6e2a22' if sd>0 else '#1d0d10'))
    for q in range(3): # 앞니
        x0=sd*(9+q*17); c.drawPath(path(spline([(x0-8,340+q*4),(x0+8,340+q*4),(x0+6,362+q*5),(x0,369+q*5),(x0-6,362+q*5)],6,True)),paint('#e9d3a2' if sd>0 else '#565a56')); 
    for q in range(3): # 아래 앞니
        x0=sd*(9+q*15); c.drawPath(path(spline([(x0-7,584-q*3),(x0+7,584-q*3),(x0+5,562-q*4),(x0,556-q*4),(x0-5,562-q*4)],6,True)),paint('#d9bd88' if sd>0 else '#474b49'))
    def fang(P,hi,lo,w=7):
        Q=spline(P,10,True); c.drawPath(path(Q),paint('#050202')); c.save(); c.clipPath(path(Q),True); m=np.array(P); mx=m[:,0].mean(); c.drawPath(path((Q-m.mean(0))*[.80,.93]+m.mean(0)),paint(hi)); c.drawPath(path(stroke_poly([(mx-14,m[:,1].min()),(mx-9,m[:,1].mean()),(mx-2,m[:,1].max())],[16,11,2])),paint(lo,.9)); c.restore()
    fang([(sd*72,346),(sd*98,356),(sd*132,350),(sd*128,410),(sd*108,490),(sd*86,414)],'#f7e6ba' if sd>0 else '#6d736e','#a37b45' if sd>0 else '#23282a')
    fang([(sd*62,588),(sd*88,594),(sd*116,578),(sd*112,530),(sd*104,478),(sd*78,534)],'#e6cd98' if sd>0 else '#575c59','#8a6437' if sd>0 else '#1c2022')
    for q in range(3): x0=sd*(150+q*20); c.drawPath(path([(x0-9,358+q*5),(x0+9,360+q*5),(x0+sd*1,396+q*3)]),paint('#d2b47c' if sd>0 else '#3e4341'))
c.restore()
for sd in(-1,1):
    c.drawPath(path(stroke_poly([(0,262),(sd*3,308),(sd*54,340),(sd*140,352),(sd*198,354),(sd*230,394),(sd*224,452),(sd*197,522),(sd*144,573),(sd*70,594),(0,597)],[10,11,15,17,18,20,15,11,10,11,9],jit=1.4,rng=rng)),paint('#040202'))
    c.drawPath(path(stroke_poly([(sd*232,388),(sd*262,410),(sd*270,452)],[14,10,1],jit=1,rng=rng)),paint('#040202'))
# --- 코
NO=[(0,262),(-40,240),(-82,206),(-78,182),(-40,172),(0,176),(40,172),(78,182),(82,206),(40,240)]
c.drawPath(path(spline(NO,14,True)),paint('#1a0806')); c.save(); c.clipPath(path(spline(NO,14,True)),True)
g=skia.GradientShader.MakeLinear([(-70,170),(90,230)],[skia.Color(18,6,6),skia.Color(96,34,24),skia.Color(226,120,80)],[0,.55,1]); c.drawPaint(skia.Paint(Shader=g))
for k in range(260): c.drawCircle(rng.uniform(-80,84),rng.uniform(172,258),rng.uniform(1,2.6),paint('#2a0c08',.5))
c.restore()
for sd in(-1,1):
    c.drawPath(path(spline([(sd*18,236),(sd*34,212),(sd*64,202),(sd*78,210),(sd*52,222),(sd*36,240)],10,True)),paint('#030202'))
    c.drawPath(path(stroke_poly([(sd*84,196),(sd*96,214),(sd*88,240)],[2,7,2])),paint('#040202'))
    for q,(w0,y0) in enumerate([(13,20),(12,62),(10,104),(8,142)]): c.drawPath(path(stroke_poly([(sd*(40+q*6),y0+10),(sd*(78+q*12),y0-8),(sd*(118+q*18),y0+12),(sd*(150+q*20),y0+48)],[2,w0,w0*.7,1],jit=1.2,rng=rng)),paint('#050302',.92))
    for r in range(4):
        for q in range(5-(r>2)): c.drawCircle(sd*(78+q*29+r*3)+rng.normal()*2,240+r*22+abs(q-2)*3+rng.normal()*2,4.4,paint('#0a0504',.9))
    for q in range(13):
        y0=240+(q%4)*22; x0=sd*(95+(q*37)%110); l=rng.uniform(330,520); a=rng.uniform(-.25,.42)
        c.drawPath(path(stroke_poly([(x0,y0),(x0+sd*l*.45,y0+math.sin(a)*l*.3-14),(x0+sd*l,y0+math.sin(a)*l+30*abs(a)*3)],[3.6,2.4,.5],n=14)),paint('#ffe9bf' if sd>0 else '#55737c',.82))
# 발톱 흉터
for q,(x0,w0) in enumerate([(150,9),(196,13),(240,8)]):
    for (ya,yb) in ((-330+q*14,-150-q*12),(-26-q*14,120+q*22)):
        sl=lambda y:x0+(y+330)*.16; P=[(sl(ya),ya),(sl((ya+yb)/2)+rng.normal()*3,(ya+yb)/2),(sl(yb),yb)]
        c.drawPath(path(stroke_poly(P,[2,w0+7,2],jit=2,rng=rng)),paint('#120403')); c.drawPath(path(stroke_poly([(x+2,y) for x,y in P],[.5,w0*.55,.5],jit=1,rng=rng)),paint('#b98a6a'))
A=arr(s)[...,:3]
# 눈빛 번짐, 불티
B=np.zeros_like(A); 
for sd,g in((-1,1.0),(1,.7)): B+=np.exp(-(((X-sd*172)/95)**2+((Y+80)/52)**2))[...,None]*hexa('#ff9a2a')*g*.42
A=1-(1-A)*(1-B*.8)
se=surf(W,H); ce=se.getCanvas()
for i in range(150):
    x=W-abs(rng.normal())*560; y=rng.uniform(150,H); r=rng.uniform(1.2,5.5)*(1 if rng.random()<.9 else 2); ce.drawOval(skia.Rect.MakeXYWH(x,y,r*.9,r*rng.uniform(.9,2.2)),paint('#ffb04a',rng.uniform(.35,1)))
e=arr(se); ea=e[...,3:]; A=A*(1-ea)+e[...,:3]*hexa('#ffb04a')*0+ea*hexa('#ffb55a'); g=gaussian_filter(ea[...,0],9)[...,None]; A=1-(1-A)*(1-np.clip(g*2.2,0,1)*hexa('#ff7a1a')*.7)
vig=np.clip(1.18-(((xx-W*.56)/(W*.78))**2+((yy-H*.47)/(H*.72))**2)*.85,0,1)[...,None]; A=A*vig
gr=fbm(H,W,3.2,2,9)-.5; A=np.clip(A*(1+gr[...,None]*.16),0,1)
np.save('tiger.npy',A.astype(np.float32)); save(A,'tiger.jpg')
