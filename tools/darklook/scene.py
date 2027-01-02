import sys; sys.path.insert(0,'/home/claude/st/dark'); from tone import *
D='/home/claude/st/dark/cap/f1_1_'; bg=rd(D+'bg.png'); H,W=bg.shape[:2]; yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
def layer(n): k,w=rd(D+n+'_k.png'),rd(D+n+'_w.png'); a=np.clip(1-(w-k).mean(-1),0,1); return np.clip(k/np.maximum(a,.02)[...,None],0,1),a
body,ba=layer('body'); fr,fa=layer('front'); sd,sa_=layer('shadow'); sa_=np.clip(gaussian_filter(sa_,2),0,1)*(L_(sd)<.3)
lb=L_(bg); HZ=345 # 땅이 시작하는 높이쯤
portal=np.clip((bg[...,2]-bg[...,1]*1.25-.10)*5,0,1)*(xx>1480)*(yy>220)*(yy<700); portal=gaussian_filter(portal,2)
SK=[(0,0),(0,95),(60,68),(110,66),(175,72),(182,100),(290,110),(360,122),(392,180),(440,195),(452,183),(500,140),(550,205),(588,225),(600,232),(612,198),(622,175),(630,195),(640,170),(655,196),(668,212),(690,224),(722,266),(760,278),(795,262),(815,232),(845,240),(882,213),(920,175),(962,78),(1000,68),(1012,18),(1036,88),(1080,135),(1112,152),(1160,133),(1190,145),(1205,128),(1215,155),(1280,160),(1330,136),(1352,148),(1362,166),(1420,168),(1460,210),(1500,242),(1530,200),(1620,178),(1640,140),(1700,130),(1695,80),(1790,66),(1800,24),(1860,8),(1895,20),(1919,45),(1919,0)]
sky=np.zeros((H,W),np.uint8); cv2.fillPoly(sky,[np.array(SK,np.int32)],1); sky=sky*(1-np.clip((bg[...,1]-bg[...,2]*.98)*12,0,1))*np.clip((lb-.17)*14,0,1); sky=cv2.medianBlur((sky*255).astype(np.uint8),3).astype(np.float32)/255
n1=fbm(H,W,380,6,4,2.4); n2=fbm(H,W,160,5,8,3)
def fog(A,y0,th,c,am,seed): f=np.clip((fbm(H,W,240,5,seed,3.6)-.34)*2.4,0,1)*np.exp(-((yy-y0)/th)**2); return mix(A,np.broadcast_to(hexa(c),A.shape),f*am)
def embers(A,n,c,g,seed,y0=150):
    r=np.random.default_rng(seed); s=surf(W,H); cv=s.getCanvas()
    for i in range(n): x,y=r.uniform(0,W),r.uniform(y0,H); q=r.uniform(.9,2.9); cv.drawOval(skia.Rect.MakeXYWH(x,y,q,q*r.uniform(1,2.4)),paint('#ffffff',r.uniform(.3,1)))
    e=arr(s)[...,3]; A=mix(A,np.broadcast_to(hexa(c),A.shape),e); return scr(A,np.clip(gaussian_filter(e,6)*2,0,1)[...,None]*hexa(g)*.7)
def build(st):
    if st=='A':
        t=np.clip((lb-.06)/.62,0,1); torch=np.exp(-(((xx-820)/620)**2+((yy-640)/300)**2)); gate=np.exp(-(((xx-215)/190)**2+((yy-500)/230)**2)); far=np.clip((HZ+60-yy)/260,0,1)
        lt=.20+.95*torch+.55*gate; lt=lt*(1-far*.35)+far*.20; v=np.clip(t*lt*1.25,0,1); h=hatch(v,.03,.34,7,38,2); vp=soft_post(v,5,4); c=lut(vp,[(0,'#050303'),(.2,'#1b0d08'),(.45,'#4d2812'),(.7,'#96602c'),(1,'#e6bd7a')]); cf=lut(soft_post(np.clip(t*.78*(1-.3*n1),0,1),5,4),[(0,'#050304'),(.3,'#15120f'),(.6,'#352c25'),(1,'#7a6650')]); c=mix(c,cf,np.clip(far*1.3,0,1)); c=c*(.25+.75*h[...,None]); c=c*np.clip(xdog(lb,1.3,tau=.975,phi=24)*1.05,0,1)[...,None]
        c=mix(c,lut(np.clip(lb*1.5,0,1),[(0,'#0a0304'),(.5,'#7c1a12'),(1,'#f07a3a')]),portal*.95); u=(.62,.5); amb='#050303'
    elif st=='B':
        b2=cv2.edgePreservingFilter((bg*255).astype(np.uint8),flags=1,sigma_s=26,sigma_r=.34).astype(np.float32)/255; l=L_(b2); t=np.clip((l-.05)/.65,0,1)
        c=lut(t*(.55+.25*np.clip((yy-HZ)/500,0,1)),[(0,'#06060c'),(.3,'#151425'),(.6,'#3c2b40'),(1,'#9a6a68')]); MX,MY,MR=700,150,132; d=np.hypot(xx-MX,yy-MY); skyc=lut(np.clip(np.exp(-np.clip(d-MR,0,None)/300)*1.0+(n1-.5)*.5,0,1),[(0,'#090812'),(.35,'#2c0f1b'),(.7,'#7c1d1c'),(1,'#c8402a')]); m=np.clip((MR-d)/1.5,0,1); tx=np.clip((fbm(H,W,90,5,3)-.45)*4,0,1); mo=mix(np.broadcast_to(hexa('#f0744a'),c.shape),np.broadcast_to(hexa('#a02a1e'),c.shape),tx*.8); skyc=mix(skyc,mo,m); skyc=mix(skyc,np.broadcast_to(hexa('#1a0c16'),c.shape),np.clip((n2-.5)*5,0,1)*.7*np.clip((d-60)/200,0,1))
        c=mix(c,skyc,np.clip(gaussian_filter(sky,1.5)*1.25,0,1)); mt=(yy<HZ+10)*(1-sky); c=scr(c,(mt*np.clip(t-.45,0,1)*1.1)[...,None]*hexa('#a83a2a')*.6)
        gl=np.exp(-(((xx-MX)/520)**2+((yy-460)/170)**2)); c=scr(c,(gl*np.clip(t,0,1)*.8)[...,None]*hexa('#b8402c')*.8); g2=np.exp(-(((xx-820)/600)**2+((yy-650)/210)**2)); c=scr(c,(g2*(.25+np.clip(t,0,1))*.75)[...,None]*hexa('#8a4a52')*.85); c=fog(c,350,70,'#7a2a2a',.65,5); c=mix(c,lut(np.clip(lb*1.5,0,1),[(0,'#0a0410'),(.5,'#7a1230'),(1,'#ff6a5a')]),portal*.95); u=(.30,-.92); amb='#06050b'
    else:
        t=np.clip((lb-.04)/.66,0,1); fib=fbm(H,W,5,2,5,3); P=np.broadcast_to(hexa('#9a8762'),c0.shape)*(.74+.42*n1[...,None])*(.95+.1*fib[...,None]); ink=np.clip(1-t*1.25,0,1); lines=xdog(lb,1.9,tau=.985,phi=50); h=hatch(t,.06,.46,9,62,2); wash=soft_post(np.clip(ink+(n2-.5)*.25,0,1),4,2.2)
        c=mix(P,np.broadcast_to(hexa('#14100d'),P.shape),wash*.86); c=mix(c,np.broadcast_to(hexa('#0e0b09'),P.shape),(1-np.clip(lines,0,1))*.9); grn=np.clip((bg[...,1]-np.maximum(bg[...,0],bg[...,2])-.03)*7,0,1); c=mix(c,c*hexa('#9c8f6c')*1.45,grn*.55); c=c*(1-.34*np.clip((yy-430)/420,0,1))[...,None]; c=mix(c,np.broadcast_to(hexa('#14100d'),P.shape),np.clip((fbm(H,W,420,5,19,2)-.45)*3,0,1)*np.clip((yy-380)/200,0,1)*.55)
        d=np.hypot(xx-700,yy-150)+(n2-.5)*7; m=np.clip((126-d)/2,0,1)*np.clip(sky*1.3,0,1); skyP=mix(P*.50,np.broadcast_to(hexa('#120e0c'),P.shape),np.clip((n1-.36)*3.2+(.35-yy/700),0,.93)); skyP=mix(skyP,np.broadcast_to(hexa('#6a1a12'),P.shape),np.exp(-np.clip(d-126,0,None)/90)*.55); c=mix(c,skyP,np.clip(gaussian_filter(sky,1.5)*1.2,0,1)); c=mix(c,np.broadcast_to(hexa('#a3231a'),P.shape)*(.8+.3*n2[...,None]),m*.95); c=fog(c,345,55,'#b09c74',.75,6)
        c=mix(c,lut(np.clip(lb*1.5,0,1),[(0,'#120706'),(.5,'#8a1f16'),(1,'#d9a056')]),portal*.9); u=(.5,-.6); amb='#0c0908'
        ed=np.minimum.reduce([xx,yy,W-xx,H-yy]); c=mix(c,np.broadcast_to(hexa('#120a07'),P.shape),np.clip(1-(ed+(n1-.5)*260)/170,0,1)*.92)
    c=c*(1-.72*np.clip(sa_*1.6,0,1))[...,None]
    un=unit(body,ba,st,u); o={'A':4,'B':2,'C':3}[st]; oa=grow(ba,o); oa=gaussian_filter(oa,.7)
    if st=='A': c=scr(c,np.clip(gaussian_filter(ba,30)-ba,0,1)[...,None]*hexa('#a85a20')*.25)
    c=mix(c,np.broadcast_to(hexa(amb),c.shape),oa); c=mix(c,un,ba)
    f=np.broadcast_to(hexa(amb),c.shape)+L_(fr)[...,None]*hexa({'A':'#3a2010','B':'#20182c','C':'#2a2016'}[st])*.8; c=mix(c,f,fa)
    if st=='A': c=embers(c,150,'#ffb55a','#ff6a1a',3); vg=(.90,.84,.80)
    elif st=='B': c=fog(c,930,90,'#4a1c26',.6,15); c=embers(c,170,'#ff8a5a','#e02a1a',4); vg=(.9,.84,.7)
    else: vg=(1.0,.95,.45); s=surf(W,H); cv=s.getCanvas(); r=np.random.default_rng(5); [cv.drawOval(skia.Rect.MakeXYWH(r.uniform(0,W),r.uniform(0,H),z:=r.exponential(1.9)+.5,z*r.uniform(.7,1.3)),paint('#0c0908',r.uniform(.3,.9))) for _ in range(260)]; e=arr(s); c=mix(c,np.broadcast_to(hexa('#0c0908'),c.shape),e[...,3])
    v=np.clip(1.18-(((xx-W/2)/(W*vg[0]*.72))**2+((yy-H*.52)/(H*vg[1]*.78))**2)*vg[2],0,1); c=c*v[...,None]; c=c*(1+(fbm(H,W,3,2,5)-.5)[...,None]*.10); return np.clip(c,0,1)
c0=bg
if __name__=='__main__':
    for st in sys.argv[1]: A=build(st); np.save(f'/home/claude/st/dark/sc_{st}.npy',A.astype(np.float32)); save(A,f'/home/claude/st/dark/sc_{st}.jpg')
