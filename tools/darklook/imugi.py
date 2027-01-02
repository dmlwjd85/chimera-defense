import sys; sys.path.insert(0,'/home/claude/st/dark'); from ink import *
W,H=1500,1900; rng=np.random.default_rng(21); yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
def lerp(a,b,t): return a+(b-a)*t[...,None]
# --- 어두운 한지
fib=surf(W,H); c=fib.getCanvas()
for i in range(5200):
    x,y,a,l=rng.uniform(0,W),rng.uniform(0,H),rng.uniform(0,6.28),rng.uniform(20,110); c.drawPath(path(stroke_poly([(x,y),(x+math.cos(a)*l*.5+rng.normal()*9,y+math.sin(a)*l*.5+rng.normal()*9),(x+math.cos(a)*l,y+math.sin(a)*l)],rng.uniform(.6,1.9),n=6)),paint('#ffffff',rng.uniform(.1,.6)))
F=arr(fib)[...,3]; n1=fbm(H,W,500,6,3); n2=fbm(H,W,60,4,4)
P=np.broadcast_to(hexa('#b9a27a'),(H,W,3))*(.72+.5*n1[...,None])*(.92+.16*n2[...,None])+F[...,None]*.07
edge=np.minimum.reduce([xx,yy,W-xx,H-yy]); burn=np.clip(1-(edge+ (n1-.5)*420)/330,0,1); P=lerp(P,hexa('#1b0f0a'),burn**1.1*.95)
# 먹 번짐 구름
ink=np.clip((fbm(H,W,520,6,8,1.3)-.42)*3.4,0,1); top=np.clip((900-yy)/900,0,1); P=lerp(P,hexa('#17130f'),np.clip(ink*.72+top*.35,0,.92))
# 붉은 달
mx,my,mr=720,455,318; dd=np.hypot(xx-mx,yy-my)+ (n2-.5)*9; m=np.clip((mr-dd)/3,0,1); P=lerp(P,hexa('#a3231a'),m*(.80+.28*(n1-.3))); P=lerp(P,hexa('#5a0f0d'),m*np.clip((fbm(H,W,120,5,12)-.48)*3,0,1)*.65); hal=np.exp(-np.clip(dd-mr,0,None)/120)*(1-m); P=lerp(P,hexa('#7a1c14'),hal*.45)
s=surf(W,H); c=s.getCanvas(); c.drawImage(skia.Image.fromarray(np.dstack([np.clip(P,0,1)*255,np.full((H,W),255.)]).astype(np.uint8).copy(),colorType=skia.kRGBA_8888_ColorType),0,0)
INK='#0d0a09'
def dry(P,w,a=1,cc=INK,n=24,br=9): # 갈필: 여러 가닥
    Q=spline(P,n); m=len(Q); d=np.gradient(Q,axis=0); L=np.hypot(*d.T)+1e-6; nr=np.c_[-d[:,1]/L,d[:,0]/L]; WW=np.interp(np.linspace(0,1,m),np.linspace(0,1,len(w)),w)
    for k in range(br):
        o=(k/(br-1)-.5); dr=gaussian_filter(rng.normal(size=m),5)*1.2; i0=int(m*max(0,rng.normal()*.03)); i1=int(m*(1-abs(rng.normal())*.10)) if abs(o)>.25 else m
        R=Q+nr*(WW*(o+dr*.06))[:,None]; 
        if i1-i0>4: c.drawPath(path(stroke_poly(R[i0:i1],WW[i0:i1]/br*1.7,smooth=False,jit=.5,rng=rng)),paint(cc,a*rng.uniform(.75,1)))
# 먼 산 (먹 산수)
for y0,amp,al,sd in((1120,330,.30,31),(1260,300,.5,32),(1430,260,.72,33)):
    r1=fbm(4,W,330,5,sd)[0]; prof=y0+60-np.maximum((r1-.36)*amp*3.9,(r1-.36)*amp*.8)
    Q=np.c_[np.arange(0,W,6),prof[::6]]; Q=np.vstack([[-20,prof[0]],Q,[W+20,prof[-1]]]); c.drawPath(path(np.vstack([Q,[W+20,H],[-20,H]])),skia.Paint(AntiAlias=True,Shader=skia.GradientShader.MakeLinear([(0,float(prof.min())),(0,y0+150.)],[skia.Color(20,15,13,int(255*al)),skia.Color(20,15,13,int(40*al))])))
    for i in range(0,len(Q)-8,2):
        if rng.random()<.8: x,y=Q[i]; y+=3; l=rng.uniform(30,150)*al; sl=np.clip((Q[min(i+4,len(Q)-1)][1]-Q[max(i-4,0)][1])/48,-1.6,1.6); g_=np.sign(sl)*min(1,abs(sl))*.5; c.drawPath(path(stroke_poly([(x,y),(x+l*g_*.5,y+l*.5),(x+l*g_+rng.normal()*5,y+l)],[1,6,.6],n=6,jit=.8,rng=rng)),paint(INK,.36*al+.06))
# --- 이무기 몸: 중심선
C=np.array([(300,1950),(470,1800),(900,1740),(1230,1610),(1240,1390),(960,1290),(560,1310),(270,1190),(240,930),(440,800),(720,815),(960,905),(1180,850),(1275,660),(1190,480),(1010,425),(900,432)],float)
Q=spline(C,70); ds=np.r_[0,np.cumsum(np.hypot(*np.diff(Q,axis=0).T))]; N=int(ds[-1]/2); u=np.linspace(0,ds[-1],N); Q=np.c_[np.interp(u,ds,Q[:,0]),np.interp(u,ds,Q[:,1])]; t=u/u[-1]
Rr=np.interp(t,[0,.25,.55,.8,.93,1],[128,132,118,92,74,70]); d=np.gradient(Q,axis=0); d/=np.hypot(*d.T)[:,None]; nr=np.c_[-d[:,1],d[:,0]]
Lt=np.array([.45,-.72,.55]); Lt/=np.linalg.norm(Lt); cp=lambda P,tt: np.array([np.interp(tt,np.linspace(0,1,len(P)),np.array([hexa(x) for x in P])[:,k]) for k in range(3)])
GR=['#070707','#0d1311','#1c2a26','#3d5148','#7f8c74','#c9bd92']; BL=['#0b0706','#2a1510','#5d3320','#a3743f','#d9b77a','#f0dcae']
# 등과 배: 몸 너비 v -1(등)~1(배). 배는 안쪽
def seg(i0,i1):
    L=Q[i0:i1]; r=Rr[i0:i1]; n=nr[i0:i1]
    J=18 if i0>0 else 0; L,r,n=L[J:],r[J:],n[J:]
    c.drawPath(path(np.vstack([L+n*(r+34)[:,None],(L-n*(r+34)[:,None])[::-1]])),paint(INK,.55,None,16)); c.drawPath(path(np.vstack([L+n*(r+7)[:,None],(L-n*(r+7)[:,None])[::-1]])),paint('#060505'))
    step=int(13); rows=12
    for j,i in enumerate(range(i0,i1,step)):
        for k in range(rows+1):
            kk=k if (k%2==0) else rows-k
        order=sorted(range(rows+1),key=lambda k:-abs(k/rows*2-1))
        for k in order:
            v=(k+(.5 if j%2 else 0))/rows*2-1
            if v>.995 or v<-.995: continue
            th=v*1.45; off=math.sin(th)/math.sin(1.45); z=math.cos(th); p=Q[i]+nr[i]*off*Rr[i]; nx=nr[i]*math.sin(th); nn=np.array([nx[0],nx[1],z]); lt=max(0,float(nn@Lt)); belly=(v>.34)
            tone=np.clip(lt*.95-.06+rng.normal()*.05,0,1); w=Rr[i]*.235*max(.28,z); l=step*2*1.75
            if belly: continue
            col_=cp(GR,tone); q0=-d[i]; q1=nr[i]
            S=np.array([p-q0*l*.40-q1*w*.5,p-q0*l*.46,p-q0*l*.40+q1*w*.5,p-q0*l*.02+q1*w*.84,p+q0*l*.34+q1*w*.50,p+q0*l*.62,p+q0*l*.34-q1*w*.50,p-q0*l*.02-q1*w*.84]); S=spline(S,4,True)
            c.drawPath(path(S),paint('#050505')); m_=S.mean(0); c.drawPath(path((S-m_)*.84+m_-q0*1.5),paint(col_))
            if tone>.5: c.drawPath(path(stroke_poly([p-q0*l*.2-q1*w*.35,p+q0*l*.12-q1*w*.42,p+q0*l*.40-q1*w*.1],[1,3.2*z,.5],n=4)),paint('#efe2b4',.55))
    for i in range((i0+25)//26*26,i1,26): # 배 비늘판
        a=[];b=[]
        for v in np.linspace(.34,1,7): th=v*1.45; off=math.sin(th)/math.sin(1.45); a.append(Q[i]+nr[i]*off*Rr[i]+d[i]*10*math.sin((v-.34)*4.7)); b.append(Q[min(i+26,N-1)]+nr[min(i+26,N-1)]*off*Rr[min(i+26,N-1)]+d[min(i+26,N-1)]*10*math.sin((v-.34)*4.7))
        for q in range(6):
            v=.34+.66*(q+.5)/6; th=v*1.45; nx=nr[i]*math.sin(th); lt=max(0,float(np.array([nx[0],nx[1],math.cos(th)])@Lt)); c.drawPath(path([a[q],a[q+1],b[q+1],b[q]]),paint(cp(BL,np.clip(lt*.62+.20+rng.normal()*.03,0,1))))
        c.drawPath(path(stroke_poly(np.array(b),[2,5,5,2],n=4)),paint('#0a0605'))
    # 등지느러미 붓질
    for i in range(i0,i1,11):
        b=Q[i]-nr[i]*Rr[i]*.96; l=rng.uniform(34,74)*Rr[i]/110; tip=b-nr[i]*l-d[i]*l*.9; c.drawPath(path(stroke_poly([b+nr[i]*6,(b+tip)/2-nr[i]*l*.16,tip],[15*Rr[i]/110,9,.6],n=6,jit=.5,rng=rng)),paint('#7a1a12' if rng.random()<.42 else INK))
    for sg in(-1,1):
        E=L+n*(sg*(r+2))[:,None]; c.drawPath(path(stroke_poly(E[::14],np.abs(gaussian_filter(rng.normal(size=len(E[::14])),2))*16+5,n=5,jit=.6,rng=rng)),paint('#060505'))
# 겹치는 순서대로: 꼬리쪽부터, 교차 지점은 위로
def idx(tt): return int(np.clip(tt,0,1)*(N-1))
cuts=np.linspace(0,1,2); 
for a,b in zip(cuts[:-1],cuts[1:]): seg(max(0,idx(a)-8),idx(b))

# --- 머리 (왼쪽을 봄). 그림 좌표: x 앞쪽, y 아래쪽
HX,HY=Q[-1]; c.save(); c.translate(float(HX)+40,float(HY)+4); c.rotate(5); c.scale(-1.16,1.16)
B=lambda P,w,cc=INK,a=1,j=.8,n=12: c.drawPath(path(stroke_poly(P,w,n=n,jit=j,rng=rng)),paint(cc,a))
# 뒤 갈기
for k in range(120):
    y0=rng.uniform(-112,120); x0=rng.uniform(10,95); l=rng.uniform(150,330)*(1.1-abs(y0)/330); dy=(y0*.55)+rng.normal()*26-20; B([(x0,y0),(x0-l*.45,y0+dy*.4-12),(x0-l*.8,y0+dy*.9),(x0-l,y0+dy+rng.normal()*26)],[2,15,8,.5],'#7a1a12' if rng.random()<.30 else '#8f8a78' if rng.random()<.16 else INK)
def horn(P,w):
    B(P,[x+9 for x in w],'#050404'); B(P,w,'#3a2a1c'); Qh=spline(P,12); m=len(Qh); dh=np.gradient(Qh,axis=0); dh/=np.hypot(*dh.T)[:,None]; nh=np.c_[-dh[:,1],dh[:,0]]; wh=np.interp(np.linspace(0,1,m),np.linspace(0,1,len(w)),w)
    B((Qh+nh*(wh*.24)[:,None])[::4],[x*.34 for x in w],'#c9a66a',n=4); B((Qh+nh*(wh*.33)[:,None])[::4],[x*.10 for x in w],'#f1dba4',n=4)
    for i in range(3,m-4,3): c.drawPath(path(stroke_poly([Qh[i]+nh[i]*wh[i]*.5,Qh[i]+dh[i]*wh[i]*.16,Qh[i]-nh[i]*wh[i]*.5],[3.4,2.6,3.4],n=4)),paint('#120b07',.9))
horn([(128,-112),(70,-188),(-30,-238),(-150,-232),(-236,-176)],[40,34,26,16,2])
UP=[(-46,-80),(40,-116),(118,-142),(178,-142),(226,-112),(292,-98),(352,-112),(404,-112),(440,-84),(452,-44),(436,-20),(392,-14),(330,-20),(256,-6),(180,22),(104,52),(30,86),(-46,80)]
LO=[(64,40),(150,66),(226,104),(300,140),(356,150),(398,138),(418,160),(404,196),(344,222),(252,206),(150,164),(50,118),(-40,86),(-40,0)]
MO=[(96,30),(190,8),(300,-20),(396,-22),(356,16),(322,66),(330,118),(384,152),(330,160),(210,110),(100,64)]
c.drawPath(path(spline(MO,10,True)),paint('#1c0505'))
c.drawPath(path(spline([(110,46),(200,22),(300,0),(410,-8),(330,26),(220,62)],10,True)),paint('#6d1a14')); 
for i in range(9): x=150+i*28; B([(x,18-i*5),(x+8,34-i*5),(x+4,50-i*6)],[1,4,1],'#2c0808')
# 혀
T=[(150,86),(230,92),(310,66),(380,70),(452,44),(520,58)]; B(T,[30,26,18,13,9,5],'#050202'); B(T,[22,19,12,8,5,3],'#a92a1c'); 
for e_ in((590,26),(586,92)): B([(508,55),(552,56),e_],[6,5,.6],'#a92a1c')
def tooth(x,y,l,w,dr,lean):
    S=[(x-w,y),(x+w,y),(x+w*.5+lean*.45,y+dr*l*.55),(x+lean,y+dr*l),(x-w*.7+lean*.4,y+dr*l*.5)]; c.drawPath(path(spline(S,7,True)),paint('#080404')); m_=np.mean(S,0); c.drawPath(path((spline(S,7,True)-m_)*.76+m_),paint('#e6d2a0')); B([(x-w*.4,y+dr*l*.1),(x-w*.3+lean*.5,y+dr*l*.5),(x+lean,y+dr*l*.9)],[w*.5,w*.35,.5],'#9a7745',n=6)
for x,l,w in((120,20,7),(150,28,8),(182,34,9),(216,40,10),(252,46,10),(290,40,10)): tooth(x,24-(x-120)*.2,l,w,1,-9)
for x,l,w in((160,22,7),(194,30,8),(230,34,9),(268,34,9)): tooth(x,80+(x-160)*.50,l,w,-1,-8)
c.drawPath(path(spline(LO,10,True)),paint('#070606')); c.drawPath(path(spline(UP,10,True)),paint('#070606'))
# 머리 면: 빛 받는 윗면부터
c.save(); c.clipPath(path(spline(UP,10,True)),True)
def face(P,cc,a=1,b=0): c.drawPath(path(spline(P,10,True)),paint(cc,a,None,b))
face([(-60,-90),(60,-120),(160,-134),(232,-104),(310,-92),(420,-102),(446,-60),(430,-30),(300,-34),(160,0),(60,60),(-60,70)],'#1f2f2a'); face([(230,-100),(300,-90),(356,-104),(404,-104),(432,-82),(390,-66),(300,-62),(236,-70)],'#56695a',1,3); face([(0,-96),(100,-126),(170,-132),(200,-118),(120,-104),(30,-80)],'#6f7f68',1,3)
face([(300,-58),(420,-62),(440,-38),(330,-30),(240,-12),(170,10),(210,-30)],'#2f443b',1,3)
# 머리 비늘
for i in range(330):
    x,y=rng.uniform(-50,300),rng.uniform(-128,80); 
    if 130<x<250 and -124<y<-40: continue
    w=rng.uniform(8,13)*(1.15-x/700); lt=np.clip(.62-(y+120)/230+rng.normal()*.08,0,1); S=spline([(x+w,y-w*.5),(x+w,y+w*.5),(x-w*.2,y+w*.62),(x-w*1.2,y),(x-w*.2,y-w*.62)],4,True); c.drawPath(path(S),paint('#060606')); m_=S.mean(0); c.drawPath(path((S-m_)*.78+m_),paint(cp(GR,lt)))
for q in range(8): x=262+q*20; B([(x,-102+abs(q-3)*2),(x+6,-80),(x-4,-52)],[2,5,1],'#0a0c0b',.85,n=8)
c.restore()
c.save(); c.clipPath(path(spline(LO,10,True)),True); face([(60,80),(180,112),(300,160),(390,166),(400,186),(330,206),(220,186),(90,128),(-20,90)],'#5d3320'); face([(100,118),(220,166),(340,190),(390,186),(340,212),(220,198),(100,142)],'#b98a52',1,3)
for q in range(11): x=20+q*36; y=100+q*9.5; B([(x+10,y-34),(x-2,y),(x-14,y+46)],[2,6,2],'#120806',n=8)
c.restore()
# 눈
c.drawPath(path(spline([(138,-62),(176,-100),(226,-96),(256,-74),(212,-56),(168,-50)],10,True)),paint('#040303')); c.drawPath(path(spline([(160,-66),(184,-86),(222,-84),(240,-74),(206,-62),(176,-58)],10,True)),paint('#f2a51e')); c.drawPath(path(spline([(176,-68),(192,-80),(214,-79),(222,-73),(202,-66)],8,True)),paint('#ffe98a')); c.drawPath(path(stroke_poly([(203,-92),(201,-74),(198,-56)],[1,9,1],n=6)),paint('#050202'))
B([(104,-88),(150,-116),(206,-118),(262,-90),(292,-72)],[8,24,26,15,2],'#060505'); B([(120,-102),(160,-124),(208,-126),(250,-106)],[2,8,8,1],'#8f9a78')
# 콧구멍, 윤곽, 입술
c.drawPath(path(spline([(396,-88),(418,-90),(428,-74),(408,-70)],8,True)),paint('#030202')); B([(376,-100),(400,-110),(432,-96)],[2,7,2],'#93a083')
Uo=spline(UP[:-1],10); B(Uo[:150:6],[10,14,11,9,13,9,11,14,9],n=4); B([(452,-44),(436,-20),(392,-14),(330,-20),(256,-6),(180,22),(104,52)],[8,12,10,9,11,13,18],n=8); B([(398,138),(418,160),(404,196),(344,222),(252,206),(150,164),(50,118)],[6,10,14,15,13,12,8],n=8); B([(104,50),(160,66),(226,104),(300,140),(356,150),(398,138)],[16,10,8,8,8,6],n=8)
for x,l,w in((398,92,13),(352,44,10)): tooth(x,-16,l,w,1,-20)
for x,l,w in((388,74,11),(344,36,9)): tooth(x,150,l,w,-1,-14)
# 수염
for P,w in(([(424,-60),(486,-136),(566,-160),(640,-112),(704,-74),(776,-116)],[11,9,7,5,3,.6]),([(410,-58),(508,-16),(572,96),(548,220),(590,330),(690,362)],[11,9,7,5,3,.6])): B(P,[x+5 for x in w],INK); B(P,[x*.5 for x in w],'#b8a77c')
for k in range(46): x0=rng.uniform(150,400); y0=170+(x0-150)*.16+rng.normal()*6; l=rng.uniform(40,120); B([(x0,y0),(x0-l*.2,y0+l*.6),(x0-l*.7,y0+l)],[1.5,8,.5],'#7a1a12' if rng.random()<.3 else INK,n=6)
horn([(160,-122),(122,-214),(36,-292),(-88,-318),(-196,-280)],[46,40,30,18,2])
for k in range(150): u_=(k/150)**.8; x0=-66+u_*178+rng.normal()*9; y0=rng.uniform(-98+u_*10,104-u_*44); l=rng.uniform(80,180); B([(x0,y0),(x0-l*.5,y0+y0*.12-6),(x0-l,y0+y0*.40+rng.normal()*14)],[1.5,12,.5],INK if rng.random()<.7 else '#7a1a12',n=6)
c.restore()
# --- 앞쪽 기와 대문
GX,GY=1010,1652
def roof(cx,cy,w,h,lf):
    L_=[(cx-w,cy+h-lf),(cx-w*.82,cy+h*.86),(cx-w*.62,cy+h*.50),(cx-w*.50,cy)]; R_=[(2*cx-x,y) for x,y in L_[::-1]]; c.drawPath(path(np.vstack([spline(L_,14),spline(R_,14),spline([(cx+w,cy+h-lf),(cx+w*.5,cy+h+10),(cx,cy+h+18),(cx-w*.5,cy+h+10),(cx-w,cy+h-lf)],14)])),paint('#070605'))
    for k in range(-15,16):
        u_=k/15; x1=cx+u_*w*.49; x2=cx+u_*w*.93; y2=cy+h+14-lf*abs(u_)**3; c.drawPath(path(stroke_poly([(x1,cy+4),((x1+x2)/2-u_*w*.06,cy+h*.52),(x2,y2)],[4,5,7],n=8,jit=.5,rng=rng)),paint('#6f5f49',.75)); c.drawOval(skia.Rect.MakeXYWH(x2-8,y2-6,16,15),paint('#8d7a5b',.9)); c.drawOval(skia.Rect.MakeXYWH(x2-4.5,y2-2.5,9,8),paint('#070605'))
    c.drawPath(path(stroke_poly([(cx-w*.56,cy-18),(cx-w*.3,cy+2),(cx,cy+6),(cx+w*.3,cy+2),(cx+w*.56,cy-18)],[26,20,18,20,26],n=14,jit=1,rng=rng)),paint('#070605')); c.drawPath(path(stroke_poly([(cx-w*.54,cy-26),(cx-w*.3,cy-7),(cx,cy-3),(cx+w*.3,cy-7),(cx+w*.54,cy-26)],[4,3,3,3,4],n=14)),paint('#9d8761',.9))
roof(GX,GY,520,135,46)
c.drawRect(skia.Rect.MakeLTRB(GX-360,GY+140,GX+360,H),paint('#090706'))
for k in range(15): x=GX-350+k*50; c.drawPath(path([(x-15,GY+146),(x+15,GY+146),(x+9,GY+168),(x-9,GY+168)]),paint('#5f1a14')); c.drawCircle(x,GY+157,4,paint('#3f5d4f'))
for sd in(-1,1):
    lx,ly=GX+sd*432,GY+176; c.drawPath(path(stroke_poly([(lx,ly-66),(lx,ly-22)],[3,3],smooth=False)),paint('#0a0705')); c.drawOval(skia.Rect.MakeXYWH(lx-27,ly-24,54,62),skia.Paint(AntiAlias=True,Shader=skia.GradientShader.MakeRadial((lx,ly+8),40,[skia.Color(255,214,130),skia.Color(232,96,34),skia.Color(120,22,14)],[0,.45,1])))
    for q in(-16,-5,5,16): c.drawPath(path(stroke_poly([(lx+q*.5,ly-24),(lx+q*1.2,ly+7),(lx+q*.5,ly+38)],[1.4,1.8,1.4],n=6)),paint('#4a0f0a',.8))
    c.drawRect(skia.Rect.MakeXYWH(lx-12,ly-30,24,8),paint('#0a0705')); c.drawRect(skia.Rect.MakeXYWH(lx-12,ly+36,24,7),paint('#0a0705'))
# 먹 튐
for i in range(420):
    a=rng.uniform(0,6.28); rr=abs(rng.normal())*420+260; x,y=HX-200+math.cos(a)*rr,HY+40+math.sin(a)*rr*.9; z=rng.exponential(2.4)+.6; c.drawOval(skia.Rect.MakeXYWH(x,y,z*rng.uniform(.7,1.6),z),paint(INK if rng.random()<.8 else '#7a1a12',rng.uniform(.4,.95)))
# 낙관
c.save(); c.translate(1352,120); c.rotate(-2); c.drawRRect(skia.RRect.MakeRectXY(skia.Rect.MakeWH(84,214),8,8),paint('#a3231a',.95)); tf=skia.Typeface('Noto Serif CJK KR',skia.FontStyle.Bold()); f_=skia.Font(tf,58)
for k,ch in enumerate('이무기'): c.drawString(ch,13,62+k*64,f_,paint('#e9d7ac'))
c.restore()
A=arr(s)[...,:3]
# 등불 번짐, 눈빛
def glow(x,y,r,C,g): 
    global A; A=1-(1-A)*(1-np.exp(-(np.hypot(xx-x,yy-y)/r)**1.3)[...,None]*hexa(C)*g)
for sd in(-1,1): glow(GX+sd*432,GY+184,70,'#ff6a20',.75)
th_=math.radians(5); ex,ey=-1.16*200,1.16*-74; glow(HX+40+ex*math.cos(th_)-ey*math.sin(th_),HY+4+ex*math.sin(th_)+ey*math.cos(th_),34,'#ff9a20',.7)
# 아래 안개와 한지 결
f=np.clip((fbm(H,W,260,5,77,2.5)-.38)*2.4,0,1)*np.exp(-((yy-1560)/190)**2); A=lerp(A,hexa('#8a7654'),f*.5)
A=A*(1+F[...,None]*.05)*(.90+.2*n2[...,None]); wash=np.clip((fbm(H,W,90,5,61)-.56)*5,0,1); A=A*(1-.10*wash[...,None]); v=np.clip(1.22-(((xx-W*.5)/(W*.72))**2+((yy-H*.45)/(H*.74))**2)*.55,0,1); A=np.clip(A*v[...,None],0,1)
np.save('imugi.npy',A.astype(np.float32)); save(A,'imugi.jpg')
