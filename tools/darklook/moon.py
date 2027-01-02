import sys; sys.path.insert(0,'/home/claude/st/dark'); from ink import *
from PIL import Image
W,H=1920,1080; rng=np.random.default_rng(11); yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
MX,MY,MR=1230,400,262
def lerp(a,b,t): return a+(b-a)*t[...,None]
# 하늘
w1=fbm(H,W,420,6,1,2.2); w2=fbm(H,W,300,6,2,2.6); cl=map_coordinates(w1,[np.clip(yy+(w2-.5)*260,0,H-1),np.clip(xx+(w1-.5)*420,0,W-1)],order=1)
d=np.hypot(xx-MX,(yy-MY)*1.0); glow=np.exp(-np.clip(d-MR,0,None)/300.); cl=np.clip((cl-.34)*3.0,0,1)
sky=lerp(np.broadcast_to(hexa('#0a0a12'),(H,W,3)).astype(float),hexa('#8f1f16'),np.clip(glow*.95,0,1)); sky=lerp(sky,hexa('#1a0d14'),cl*.62*(1-glow*.35)); edge=np.clip(1-np.abs(cl-.45)*5,0,1); sky+=edge[...,None]*hexa('#d0482a')*(glow**1.3)[...,None]*.42
# 달
mm=np.clip((MR-d)/1.6,0,1); tex=fbm(H,W,150,6,7); cr=np.clip((tex-.47)*4,0,1); moon=lerp(np.broadcast_to(hexa('#e6583a'),(H,W,3)).astype(float),hexa('#8c1d17'),cr*.85); sh=np.clip((d/MR)**3,0,1); moon=moon*(1-.38*sh)[...,None]; moon+=np.clip(1-np.hypot(xx-MX+70,yy-MY+90)/260,0,1)[...,None]*hexa('#ffb070')*.35
base=sky*(1-mm[...,None])+moon*mm[...,None]
band=np.clip((fbm(H,W,160,5,21,5)-.5)*5,0,1)*np.exp(-((yy-MY-60)/120)**2); base=lerp(base,hexa('#2a0d12'),band*.82)
# 하늘을 붓질로 다시 그림
s=surf(W,H); c=s.getCanvas(); c.clear(col('#0a0a12'))
def pass_(img,n,l0,l1,w0,w1_,al,ymax=H,flow=None):
    for i in range(n):
        x,y=rng.uniform(-30,W+30),rng.uniform(-30,ymax); X_,Y_=int(np.clip(x,0,W-1)),int(np.clip(y,0,H-1)); C=img[Y_,X_]*(1+rng.normal()*.07)
        a=math.atan2(y-MY,x-MX)+math.pi/2+rng.normal()*.22 if d[Y_,X_]<620 else rng.normal()*.2; l=rng.uniform(l0,l1)
        c.drawPath(path(stroke_poly([(x-math.cos(a)*l/2,y-math.sin(a)*l/2),(x+rng.normal()*3,y+rng.normal()*3),(x+math.cos(a)*l/2,y+math.sin(a)*l/2)],rng.uniform(w0,w1_),n=6)),paint(np.clip(C,0,1),al))
pass_(base,5200,90,210,16,42,.85); pass_(base,15000,36,100,6,16,.8); pass_(base,14000,14,46,2.5,7,.75)
A=arr(s)[...,:3]; A=A*(1-mm[...,None]*.55)+base*mm[...,None]*.55
def over(A,mask,C): return A*(1-mask[...,None])+C*mask[...,None]
# 멀리 첨탑 여러 겹
def castle(seed,base_y,hmin,hmax,wmin,wmax,x0,x1,gap):
    r=np.random.default_rng(seed); s=surf(W,H); c=s.getCanvas(); p=paint('#ffffff'); wins=[]; x=x0
    while x<x1:
        w=r.uniform(wmin,wmax); h=r.uniform(hmin,hmax)*(1.25 if r.random()<.22 else 1); y=base_y-h; c.drawPath(path([(x,H),(x+w*.04,y),(x+w*.96,y),(x+w,H)]),p); k=r.random()
        if k<.62: # 뾰족지붕
            rh=w*r.uniform(1.5,3.2); tip=(x+w*.5+r.normal()*w*.06,y-rh); c.drawPath(path([(x-w*.14,y+w*.06),(x+w*.16,y-rh*.36),tip,(x+w*.84,y-rh*.36),(x+w*1.14,y+w*.06)]),p); c.drawPath(path(stroke_poly([tip,(tip[0],tip[1]-w*.55)],[max(1.5,w*.05),1],smooth=False)),p); c.drawPath(path(stroke_poly([(tip[0]-w*.12,tip[1]-w*.34),(tip[0]+w*.12,tip[1]-w*.34)],max(1.5,w*.05),smooth=False)),p)
            for q in(-.14,1.14): c.drawPath(path([(x+w*q-w*.06,y+w*.1),(x+w*q,y-w*.5),(x+w*q+w*.06,y+w*.1)]),p)
        elif k<.85:
            n=4
            for q in range(n): c.drawRect(skia.Rect.MakeXYWH(x-w*.06+q*w*1.12/n,y-w*.16,w*.15,w*.2),p)
        else: c.drawPath(path([(x,y+2),(x+w*.2,y-w*.3),(x+w*.42,y-w*.05),(x+w*.6,y-w*.55),(x+w*.8,y-w*.12),(x+w,y+2)]),p)
        for q in range(int(h/ (w*.9))):
            if r.random()<.4: wins.append((x+w*r.uniform(.3,.7),y+w*(.5+q*.9),max(1.5,w*.07)))
        if r.random()<.5: # 이음 다리
            c.drawPath(path([(x+w*.9,y+h*.35),(x+w+gap*1.4,y+h*.5),(x+w+gap*1.4,y+h*.62),(x+w*.9,y+h*.55)]),p)
        x+=w+r.uniform(.1,1)*gap
    return arr(s)[...,3],wins
def fog(A,y0,thick,C,seed,am): 
    f=np.clip((fbm(H,W,150,5,seed,3.4)-.36)*2.4,0,1)*np.exp(-np.clip((yy-y0)/thick,-9,9)**2); return lerp(A,hexa(C),f*am)
for seed,by,h0,h1,w0,w1_,x0,x1,gap,C,win in((31,760,90,240,26,46,-20,W,34,'#431316',.35),(32,800,120,330,40,72,-40,820,44,'#22101a',.8),(35,800,120,300,40,72,1480,W+60,44,'#22101a',.8)):
    m,ws=castle(seed,by,h0,h1,w0,w1_,x0,x1,gap); tone=lerp(np.broadcast_to(hexa(C),(H,W,3)).astype(float),hexa('#6a1f1a'),np.clip((yy-by+160)/260,0,1)*.55); A=over(A,m,tone*(1+(fbm(H,W,26,3,seed)-.5)[...,None]*.35))
    s=surf(W,H); c=s.getCanvas()
    for x,y,r_ in ws: c.drawPath(path([(x-r_,y+r_*2.4),(x-r_,y),(x,y-r_*1.3),(x+r_,y),(x+r_,y+r_*2.4)]),paint('#ffb75a',win))
    e=arr(s)[...,3]; A=over(A,e,hexa('#ffb75a')); g=gaussian_filter(e,7); A=1-(1-A)*(1-np.clip(g*1.4,0,1)[...,None]*hexa('#ff7a24')); A=fog(A,by-20,90,'#742419',seed+50,.55)
# 게임 그림에서 윤곽과 낮은 명암을 가져와 달빛을 등지게 다시 칠함
def figure(p,key,h,x,foot,flip=False,amb='#0b0709',rimc='#ff7a44',haze=0,hz='#7c241c',det=.5,rimw=5,fade=-1):
    global A
    im=np.asarray(Image.open(p).convert('RGB')).astype(np.float32)/255; k=np.array(key)/255.; 
    if key[1]>200 and key[0]<50: a=np.clip((im[...,1]-np.maximum(im[...,0],im[...,2]))*3.2,0,1)
    else: a=np.clip((np.minimum(im[...,0],im[...,2])-im[...,1])*3.2,0,1)
    a=1-a; a[a<.3]=0
    import cv2; n,lab,st,_=cv2.connectedComponentsWithStats((a>.5).astype(np.uint8)); big=1+np.argmax(st[1:,4]); a=a*(cv2.dilate((lab==big).astype(np.uint8),np.ones((5,5)))>0)
    ys,xs=np.where(a>.5); im=im[ys.min():ys.max()+1,xs.min():xs.max()+1]; a=a[ys.min():ys.max()+1,xs.min():xs.max()+1]; lum=im@np.array([.3,.55,.15])
    sc=h/a.shape[0]; w=int(a.shape[1]*sc); a=cv2.resize(a,(w,int(h)),interpolation=cv2.INTER_AREA); lum=cv2.resize(lum,(w,int(h)),interpolation=cv2.INTER_AREA)
    if flip: a=a[:,::-1]; lum=lum[:,::-1]
    X0,Y0=int(x-w/2),int(foot-h); M=np.zeros((H,W)); Lm=np.zeros((H,W)); y0,y1=max(0,Y0),min(H,Y0+int(h)); x0,x1=max(0,X0),min(W,X0+w); M[y0:y1,x0:x1]=a[y0-Y0:y1-Y0,x0-X0:x1-X0]; Lm[y0:y1,x0:x1]=lum[y0-Y0:y1-Y0,x0-X0:x1-X0]
    dx,dy=MX-x,MY-(foot-h*.55); dd=math.hypot(dx,dy)+1; ux,uy=dx/dd,dy/dd
    sh=map_coordinates(gaussian_filter(M,rimw*.45),[np.clip(yy+uy*rimw,0,H-1),np.clip(xx+ux*rimw,0,W-1)],order=1); rim=np.clip((M-sh)*2.0,0,1)*(.45+.9*Lm); rim=np.clip(rim*1.25,0,1)*np.clip((foot-h*fade-yy)/70,0,1)
    C=hexa(amb)+np.clip(Lm-.25,0,1)[...,None]*hexa('#6a2a26')*det; C=lerp(C,hexa(hz),np.full((H,W),haze)+np.clip((yy-foot+h*.35)/(h*.35),0,1)*haze*.8)
    A=over(A,M,C); A=A+(rim*M)[...,None]*hexa(rimc)*(.95-haze*.4); return M
R='/home/claude/chimera-defense/art-src/card_art/'
GK=(0,255,0)
figure(R+'boss/destroyer.webp',GK,640,1235,905,amb='#12060a',haze=.2,hz='#5a1817',det=.5,rimw=5,fade=.36); king=A.copy()
# 왕의 눈과 심장 불빛은 나중에
A=fog(A,800,120,'#8c2d20',71,.8)
# 죽은 나무
def tree(x,y,h,seed,lean=0):
    r=np.random.default_rng(seed); out=[]
    def br(x,y,a,l,w,dp):
        if dp==0 or l<9: return
        P=[(x,y)]; aa=a
        for k in range(4): aa+=r.normal()*.24; P.append((P[-1][0]+math.cos(aa)*l/4,P[-1][1]+math.sin(aa)*l/4))
        out.append((P,w)); 
        for k in range(r.integers(2,4)): q=r.integers(2,5); br(*P[q],aa+r.choice([-1,1])*r.uniform(.35,.95),l*r.uniform(.5,.75),w*.58,dp-1)
    br(x,y,-math.pi/2+lean,h*.45,h*.065,6); return out
# 가까운 언덕과 무너진 성문
def ridge(seed,y0,amp,sl): 
    r=fbm(4,W,150,6,seed)[0]; return y0+(r-.5)*amp+sl*np.arange(W)/W
def groundmask(rd): return np.clip(yy-rd[None,:],0,1)
g1=ridge(5,880,90,-30); A=over(A,groundmask(g1),lerp(np.broadcast_to(hexa('#2a0e13'),(H,W,3)).astype(float),hexa('#0c0609'),np.clip((yy-880)/130,0,1))); 
# 적 무리(창과 뿔)
s=surf(W,H); c=s.getCanvas()
for i in range(230):
    x=rng.uniform(900,W+10); y=g1[int(np.clip(x,0,W-1))]+rng.uniform(2,26); h=rng.uniform(22,44); c.drawPath(path(spline([(x-h*.22,y),(x-h*.24,y-h*.5),(x-h*.1,y-h*.72),(x,y-h*.95),(x+h*.1,y-h*.72),(x+h*.24,y-h*.5),(x+h*.22,y)],5,True)),paint('#ffffff'))
    for q in(-1,1): c.drawPath(path(stroke_poly([(x+q*h*.07,y-h*.85),(x+q*h*.2,y-h*1.05),(x+q*h*.14,y-h*1.25)],[h*.09,h*.06,.6],n=5)),paint('#ffffff'))
    if rng.random()<.55: a=rng.normal()*.13; c.drawPath(path(stroke_poly([(x+h*.28,y),(x+h*.28+math.sin(a)*h*2.1,y-h*2.1)],[2,1.6],smooth=False)),paint('#ffffff')); tx,ty=x+h*.28+math.sin(a)*h*2.1,y-h*2.1; c.drawPath(path([(tx-3,ty+3),(tx,ty-13),(tx+3,ty+3)]),paint('#ffffff'))
    if rng.random()<.05: c.drawPath(path([(x,y-h*2.6),(x+h*.9,y-h*2.45+rng.normal()*3),(x+h*.6,y-h*2.1),(x+h*.95,y-h*1.7),(x,y-h*1.75)]),paint('#ffffff')); c.drawPath(path(stroke_poly([(x,y),(x,y-h*2.7)],[2.4,2],smooth=False)),paint('#ffffff'))
m=arr(s)[...,3]; A=over(A,m,lerp(np.broadcast_to(hexa('#1a080d'),(H,W,3)).astype(float),hexa('#4a1516'),np.clip((880-yy)/70,0,1)))
s=surf(W,H); c=s.getCanvas()
for i in range(150):
    x=rng.uniform(910,W); y=g1[int(np.clip(x,0,W-1))]-rng.uniform(2,22); [c.drawCircle(x+q*2.6,y,1.25,paint('#ffffff',rng.uniform(.5,1))) for q in(-1,1)]
e=arr(s)[...,3]; A=over(A,e,hexa('#ffcf6a')); A=1-(1-A)*(1-np.clip(gaussian_filter(e,4)*2.2,0,1)[...,None]*hexa('#ff6a20'))
A=fog(A,905,55,'#7a2a22',81,.75)
g2=ridge(9,965,70,70); g2=g2-np.exp(-((np.arange(W)-330)/330)**2)*70
s=surf(W,H); c=s.getCanvas()
for (x,y,h,sd,ln) in((70,1000,760,4,.10),(1840,1030,640,8,-.16)):
    for P,w in tree(x,y,h,sd,ln): c.drawPath(path(stroke_poly(P,[w,w*.8,w*.45],jit=w*.05,rng=rng,n=8)),paint('#ffffff'))
m=np.maximum(groundmask(g2),arr(s)[...,3]); sh=map_coordinates(gaussian_filter(m,1.2),[np.clip(yy-3,0,H-1),np.clip(xx+3*np.sign(MX-xx),0,W-1)],order=1); A=over(A,m,np.broadcast_to(hexa('#070406'),(H,W,3))+((fbm(H,W,18,4,3)-.5)[...,None]*hexa('#3a1714')*.8)); A+=(np.clip(m-sh,0,1)*.8)[...,None]*hexa('#a83a24')*(np.clip(1.2-np.abs(xx-MX)/1500,0,1))[...,None]
gy=lambda x:g2[int(x)]
figure(R+'chimera/auto_bighorn_dog.webp',GK,215,705,gy(705)+20,amb='#0a0507',det=.55); figure(R+'bear_spirit.webp',GK,205,128+20,gy(150)+26,amb='#0a0507',det=.45); figure(R+'tiger_roar.webp',GK,262,430,gy(430)+24,amb='#0a0507',det=.7)
# 까마귀
s=surf(W,H); c=s.getCanvas()
for i in range(26):
    x,y=rng.normal(1010,330),rng.normal(200,100); z=rng.uniform(6,19); f=rng.uniform(-.5,.9); c.save(); c.rotate(float(rng.normal()*24),x,y)
    for q in(-1,1): c.drawPath(path(stroke_poly([(x,y),(x+q*z*.9,y-z*(.45+f*.5)),(x+q*z*2,y-z*f*.4)],[z*.32,z*.3,.5],n=7)),paint('#ffffff'))
    c.drawOval(skia.Rect.MakeXYWH(x-z*.5,y-z*.16,z*1.25,z*.34),paint('#ffffff')); c.restore()
A=over(A,arr(s)[...,3],hexa('#12060a'))
# 왕의 눈
def spark(x,y,r,C1,C2,g): 
    global A; dd=np.hypot(xx-x,(yy-y)*1.0); A=1-(1-A)*(1-(np.exp(-(dd/r)**2)[...,None]*hexa(C1)*.95))*(1-(np.exp(-(dd/(r*g)))[...,None]*hexa(C2)*.5))
for ex,ey,rr in((1262,439,5.5),(1317,441,4.5)): spark(ex,ey,rr,'#ffd27a','#ff4a16',3.0)
spark(1262,607,15,'#ff9a3a','#e0401a',2.2); spark(1286,497,10,'#c0401a','#a02a12',2)
np.save('moon_pre.npy',A.astype(np.float32)); save(A,'moon_pre.jpg')
# 불티와 안개, 앞풀
A=fog(A,1010,60,'#3a1517',91,.55)
s=surf(W,H); c=s.getCanvas()
for i in range(520):
    x=rng.uniform(-10,W+10); y=H+6; h=rng.uniform(20,86)*(1.3 if x<250 or x>1650 else .8); l=rng.normal()*18; c.drawPath(path(stroke_poly([(x,y),(x+l*.3,y-h*.6),(x+l,y-h)],[4.6,3,.5],n=6)),paint('#ffffff'))
A=over(A,arr(s)[...,3],hexa('#040203'))
s=surf(W,H); c=s.getCanvas()
for i in range(330): x,y=rng.uniform(0,W),rng.uniform(220,H); r_=rng.uniform(.8,2.8); c.drawOval(skia.Rect.MakeXYWH(x,y,r_,r_*rng.uniform(1,2.2)),paint('#ffffff',rng.uniform(.3,1)))
e=arr(s)[...,3]; A=over(A,e,hexa('#ffae5a')); A=1-(1-A)*(1-np.clip(gaussian_filter(e,6)*2,0,1)[...,None]*hexa('#ff5a1a')*.7)
v=np.clip(1.16-(((xx-W*.58)/(W*.74))**2+((yy-H*.45)/(H*.86))**2)*.62,0,1); A*=v[...,None]; A*=1+(fbm(H,W,3,2,5)-.5)[...,None]*.13; A=np.clip(A,0,1)
np.save('moon.npy',A.astype(np.float32)); save(A,'moon.jpg')
