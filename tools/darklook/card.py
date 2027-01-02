import sys; sys.path.insert(0,'/home/claude/st/dark'); from ui import *
def card(id,name,st,W=760,H=900):
    im=rd(R+id+'.webp'); o,a=key(im); k=(W-70)/im.shape[1]*1.0; w,h=int(im.shape[1]*k),int(im.shape[0]*k); o=cv2.resize(o,(w,h),interpolation=cv2.INTER_LANCZOS4); a=np.clip(cv2.resize(a.astype(np.float32),(w,h),interpolation=cv2.INTER_AREA),0,1)
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32); X0,Y0=(W-w)//2,H-150-h; rng=np.random.default_rng(4); T=ST[st]; n1=fbm(H,W,260,6,3); n2=fbm(H,W,70,4,5)
    d=np.hypot(xx-W*.55,yy-H*.36)
    if st=='A': b=lut(soft_post(np.clip(np.exp(-((xx-W*.7)/330)**2-((yy-H*.5)/330)**2)*1.1*(.55+.7*n1),0,1),6,3),[(0,'#060404'),(.35,'#2a120a'),(.7,'#7a3a18'),(1,'#d08a42')]); b=b*(.55+.45*hatch(L_(b)*1.6,.02,.5,8,50,2))[...,None]
    elif st=='B': m=np.clip((215-d)/1.6,0,1); b=lut(np.clip(np.exp(-np.clip(d-215,0,None)/170)+(n1-.5)*.6,0,1),[(0,'#090812'),(.4,'#34101c'),(.8,'#8a221e'),(1,'#b8382a')]); b=mix(b,mix(np.broadcast_to(hexa('#ee7048'),b.shape),np.broadcast_to(hexa('#9c2a1e'),b.shape),np.clip((n2-.45)*4,0,1)*.8),m)
    else: P=np.broadcast_to(hexa('#a8946c'),(H,W,3))*(.66+.5*n1[...,None]); b=mix(P,np.broadcast_to(hexa('#15100d'),P.shape),np.clip((n1-.44)*3.4+np.clip(.3-yy/H,0,1),0,.9)); b=mix(b,np.broadcast_to(hexa('#a3231a'),P.shape)*(.8+.3*n2[...,None]),np.clip((200-d-(n2-.5)*9)/2.5,0,1)*.93)
    if st!='A':
        r=np.random.default_rng(9); mk=np.zeros((H,W)); s=surf(W,H); c=s.getCanvas()
        if st=='B':
            for x in range(-20,W,62): tw=r.uniform(30,58); th=r.uniform(120,330)*(.55+.9*abs(x-W*.5)/W); y=H*.80-th; c.drawPath(path([(x,H),(x,y),(x-5,y),(x+tw/2,y-tw*r.uniform(1.4,2.6)),(x+tw+5,y),(x+tw,y),(x+tw,H)]),paint('#ffffff'))
            b=mix(b,np.broadcast_to(hexa('#1a0c16'),b.shape)+np.clip((yy/H-.45),0,1)[...,None]*hexa('#8a2a2a')*.6,arr(s)[...,3])
        else:
            for y0,al in((.66,.45),(.76,.75)): rr=fbm(4,W,190,5,int(y0*100))[0]; mk=np.clip(yy-(H*y0-(rr-.35)*420),0,1)*np.clip(1.2-(yy-H*y0+120)/330,.15,1)*al; b=mix(b,np.broadcast_to(hexa('#14100d'),b.shape),mk)
    f=np.clip((fbm(H,W,180,5,11,3)-.33)*2.4,0,1)*np.exp(-((yy-H*.80)/80)**2); b=mix(b,np.broadcast_to(hexa({'A':'#3a1a0c','B':'#6a2026','C':'#a08a64'}[st]),b.shape),f*.75)
    u=unit(o,a,st,{'A':(.85,.25),'B':(.35,-.93),'C':(.4,-.6)}[st],2.0); A_=np.zeros((H,W),np.float32); U=np.zeros((H,W,3),np.float32); y0=max(0,Y0); A_[y0:Y0+h,X0:X0+w]=a[y0-Y0:]; U[y0:Y0+h,X0:X0+w]=u[y0-Y0:]
    sh=np.exp(-(((xx-W/2)/(w*.48))**2+((yy-(Y0+h-20))/46)**2)*1.3); b=b*(1-.75*sh)[...,None]
    b=mix(b,np.broadcast_to(hexa(T['ink']),b.shape),gaussian_filter(grow(A_,{'A':7,'B':3,'C':5}[st]),.9)); b=mix(b,U,A_); f=np.clip((fbm(H,W,150,5,31,3)-.38)*2.6,0,1)*np.clip((yy-(Y0+h-70))/70,0,1); b=mix(b,np.broadcast_to(hexa({'A':'#170b06','B':'#2a1018','C':'#2a2016'}[st]),b.shape),f*.85)
    v=np.clip(1.2-(((xx-W/2)/(W*.66))**2+((yy-H*.45)/(H*.66))**2)*.7,0,1); b=b*v[...,None]*(1+(fbm(H,W,3,2,5)-.5)[...,None]*.1)
    for ex,ey,er in {'auto_bighorn_dog':((360,130,7),(414,126,6)),'auto_bear_dog':((386,91,5),(441,86,4))}[id]:
        g=np.hypot(xx-(X0+ex*w/500),yy-(Y0+ey*w/500)); er=er*w/500; b=mix(b,np.broadcast_to(hexa('#fff0a8'),b.shape),np.exp(-(g/(er*.62))**2)*.9); b=scr(b,np.exp(-(g/(er*2.0))**1.4)[...,None]*hexa({'A':'#ff9a2a','B':'#ff3a22','C':'#ff8a20'}[st])*.85)
    s=surf(W,H); c=s.getCanvas()
    def fr(x0,y0,x1,y1,w_,cc): 
        for p,q in(((x0,y0),(x1,y0)),((x1,y0),(x1,y1)),((x1,y1),(x0,y1)),((x0,y1),(x0,y0))): c.drawPath(path(stroke_poly([p,((p[0]+q[0])/2+rng.normal()*1.5,(p[1]+q[1])/2+rng.normal()*1.5),q],[w_,w_*1.15,w_],n=20,jit=w_*.05,rng=rng)),paint(cc))
    fr(11,11,W-11,H-11,26,T['ink']); fr(20,20,W-20,H-20,6,T['ln']); fr(32,32,W-32,H-32,2,T['ln'])
    for sx,sy in((1,1),(-1,1),(1,-1),(-1,-1)):
        cx,cy=(20 if sx>0 else W-20),(20 if sy>0 else H-20); c.drawPath(path([(cx-sx*8,cy-sy*8),(cx+sx*74,cy-sy*3),(cx+sx*40,cy+sy*14),(cx+sx*22,cy+sy*22),(cx+sx*14,cy+sy*40),(cx-sx*3,cy+sy*74)]),paint(T['ink'])); c.drawPath(path([(cx,cy),(cx+sx*58,cy+sy*3),(cx+sx*30,cy+sy*12),(cx+sx*18,cy+sy*18),(cx+sx*12,cy+sy*30),(cx+sx*3,cy+sy*58)]),paint(T['ln'])); c.drawCircle(cx+sx*13,cy+sy*13,7,paint(T['hp2'])); 
    N=np.array([(W*.22,H-116),(W*.5,H-122),(W*.78,H-116),(W*.83,H-84),(W*.78,H-50),(W*.5,H-44),(W*.22,H-50),(W*.17,H-84)]); m=N.mean(0); c.drawPath(path((N-m)*[1.03,1.18]+m),paint(T['ink'])); c.drawPath(path(N),paint(T['pl'])); 
    for i in range(8): p,q=N[i],N[(i+1)%8]; c.drawPath(path(stroke_poly([p,(p+q)/2,q],[4,5,4],n=5)),paint(T['ln']))
    f=font(46); tw=f.measureText(name); c.drawString(name,W/2-tw/2,H-67,f,paint(T['tx'])); u=arr(s); b=mix(np.clip(b,0,1),u[...,:3],u[...,3]); return b
if __name__=='__main__':
    ids=[('auto_bighorn_dog','해태'),('auto_bear_dog','곰댕이')]
    for id,n in ids:
        for st in 'ABC': save(card(id,n,st),f'card_{id}_{st}.jpg')
    from PIL import Image
    o=Image.new('RGB',(760*3,900*2))
    for j,(id,n) in enumerate(ids):
        for i,st in enumerate('ABC'): o.paste(Image.open(f'card_{id}_{st}.jpg'),(i*760,j*900))
    o.resize((1520,1200),Image.LANCZOS).save('z.jpg',quality=90)
