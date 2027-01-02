import sys; sys.path.insert(0,'/home/claude/st/dark'); from tone import *
R='/home/claude/chimera-defense/art-src/card_art/chimera/'
HEAD={'auto_dog_rabbit':(282,118,190),'auto_bighorn_dog':(285,58,160),'auto_bear_dog':(300,22,170),'auto_eagle_monkey':(222,42,130),'auto_fox_snake':(352,82,145),'auto_monkey_rabbit':(212,72,130)}
def key(im): 
    g=im[...,1]-np.maximum(im[...,0],im[...,2]); m=np.minimum(im[...,0],im[...,2])-im[...,1]; a=1-np.clip(np.maximum(g,m)*3.2,0,1); a[a<.3]=0; mx=np.maximum(im[...,0],im[...,2]); o=im.copy(); o[...,1]=np.minimum(o[...,1],mx+.02); 
    if m[:20,:20].mean()>.5: lim=im[...,1]*1.25+.06; o[...,0]=np.where(a<.98,np.minimum(o[...,0],lim),o[...,0]); o[...,2]=np.where(a<.98,np.minimum(o[...,2],lim),o[...,2])
    return o,a
def portrait(id,st,S=128):
    im=rd(R+id+'.webp'); o,a=key(im); k=im.shape[1]/500; x,y,s=[int(v*k) for v in HEAD[id]]; o,a=o[y:y+s,x:x+s],a[y:y+s,x:x+s]; o=cv2.resize(o,(S*2,S*2),interpolation=cv2.INTER_AREA); a=cv2.resize(a.astype(np.float32),(S*2,S*2),interpolation=cv2.INTER_AREA)
    c=unit(o,a,st,{'A':(.7,.3),'B':(.4,-.9),'C':(.4,-.6)}[st],1.0); yy,xx=np.mgrid[0:S*2,0:S*2]/(S*2); b=lut(np.clip(1-np.hypot(xx-.6,yy-.45)*1.3,0,1),{'A':[(0,'#080504'),(1,'#5a2c12')],'B':[(0,'#08070e'),(1,'#5c1c22')],'C':[(0,'#2a2117'),(1,'#9a8459')]}[st]); c=mix(b,c,a); return cv2.resize(c.astype(np.float32),(S,S),interpolation=cv2.INTER_AREA)
ST={'A':dict(ink='#070504',pl='#120c09',ln='#8a6a42',tx='#ead2a0',hp='#8f1d14',hp2='#c23a22',en='#6a5a3c',btn='#2a150c',hot='#8f2413',ac='#e39a3c'),
    'B':dict(ink='#06050b',pl='#12101c',ln='#6f5a72',tx='#ead6d2',hp='#a01f2c',hp2='#e04a3c',en='#57406e',btn='#1d1830',hot='#8a1a26',ac='#ff6a48'),
    'C':dict(ink='#0d0a08',pl='#1a140f',ln='#b39a6a',tx='#efe0b8',hp='#9a2a1a',hp2='#c8482a',en='#3f6a5a',btn='#2a2018',hot='#9a2418',ac='#d9a24a')}
def font(sz,f='Noto Serif CJK KR'): ft=skia.Font(skia.Typeface(f,skia.FontStyle(900,5,skia.FontStyle.kUpright_Slant)),sz); ft.setEdging(skia.Font.Edging.kAntiAlias); return ft
def ui(st,W=1920,H=1080):
    T=ST[st]; rng=np.random.default_rng(7); s=surf(W,H); c=s.getCanvas()
    def box(x,y,w,h,fill,ln=T['ln'],lw=3,j=2.2,a=1,cut=8):
        P=[(x+cut,y),(x+w*.5,y),(x+w-cut,y),(x+w,y+cut),(x+w,y+h*.5),(x+w,y+h-cut),(x+w-cut,y+h),(x+w*.5,y+h),(x+cut,y+h),(x,y+h-cut),(x,y+h*.5),(x,y+cut)]; P=np.array(P)+rng.normal(size=(12,2))*j*.5
        o=np.array(P); m=np.array([x+w/2,y+h/2]); big=(o-m)*np.array([(w+10)/w,(h+10)/h])+m; c.drawPath(path(big),paint(T['ink'],.95*a)); c.drawPath(path(P),paint(fill,a))
        if ln: 
            for i in range(12): p,q=P[i],P[(i+1)%12]; c.drawPath(path(stroke_poly([p,(p+q)/2+rng.normal(size=2)*.6,q],[lw*.7,lw*1.25,lw*.6],n=5)),paint(ln,a))
    def text(t,x,y,sz,cc=T['tx'],al='l',ol=5):
        f=font(sz); w=f.measureText(t); x=x-(w/2 if al=='c' else w if al=='r' else 0); p=paint(T['ink']); p.setStyle(skia.Paint.kStroke_Style); p.setStrokeWidth(ol); p.setStrokeJoin(skia.Paint.kRound_Join); c.drawString(t,x,y,f,p); c.drawString(t,x,y,f,paint(cc)); return w
    def bar(x,y,w,h,v,c1,c2,seg=0):
        c.drawPath(path(np.array([(x-4,y-4),(x+w+4,y-3),(x+w+4,y+h+4),(x-3,y+h+4)])+rng.normal(size=(4,2))),paint(T['ink'])); c.drawRect(skia.Rect.MakeXYWH(x,y,w,h),paint('#1c0d0a' if st!='B' else '#150c18'))
        e=x+w*v; c.drawPath(path([(x,y),(e-2,y),(e+2,y+h*.4),(e-3,y+h),(x,y+h)]),paint(c1)); c.drawRect(skia.Rect.MakeXYWH(x,y+1,max(0,w*v-3),h*.34),paint(c2))
        for k in range(int(w*v/7)): xx_=x+rng.uniform(0,w*v-4); c.drawPath(path(stroke_poly([(xx_,y+h*.45),(xx_+rng.normal()*3,y+h*.95)],[2.2,.5],smooth=False)),paint(T['ink'],.35))
        for q in range(1,seg): c.drawRect(skia.Rect.MakeXYWH(x+w*q/seg-1,y,2.4,h),paint(T['ink']))
    def img(a,x,y): c.drawImage(skia.Image.fromarray((np.dstack([a,np.ones(a.shape[:2])])*255).astype(np.uint8).copy(),colorType=skia.kRGBA_8888_ColorType),x,y)
    ids=[('auto_dog_rabbit',369,1),('auto_bighorn_dog',362,.87),('auto_bear_dog',496,1),('auto_eagle_monkey',266,1),('auto_fox_snake',121,.74),('auto_monkey_rabbit',170,1)]
    for i,(id,hp,v) in enumerate(ids):
        x,y=18+(i%2)*238,104+(i//2)*92; box(x,y,226,80,T['pl'],a=.94); S=68; img(portrait(id,st,S),x+6,y+6); c.drawRect(skia.Rect.MakeXYWH(x+75,y+5,2.5,70),paint(T['ln'],.8)); bar(x+88,y+42,126,17,v,T['hp'],T['hp2']); text(str(hp),x+214,y+33,25,al='r')
    for i in range(3): box(18+i*74,16,62,58,T['btn'])
    c.drawPath(path([(33,46),(49,31),(65,46),(61,46),(61,61),(37,61),(37,46)]),paint(T['tx'])); [c.drawRect(skia.Rect.MakeXYWH(112+q*14,33,8,25),paint(T['tx'])) for q in(0,1)]
    for (px,py,dx,dy) in((183,34,1,1),(211,34,-1,1),(183,58,1,-1),(211,58,-1,-1)): c.drawPath(path(stroke_poly([(px+dx*9,py),(px,py),(px,py+dy*9)],[4,4,4],smooth=False)),paint(T['tx']))
    text('보스 교전 8 / 8',254,56,30)
    # 보스 막대
    bx,bw=610,720; text('우람멧돼지',bx+bw/2,54,40,al='c',ol=7); bar(bx,72,bw,22,.92,T['hp'],T['hp2'],10)
    for sd,x in((-1,bx-6),(1,bx+bw+6)):
        for q in(-1,0,1): c.drawPath(path(stroke_poly([(x,83+q*5),(x+sd*26,83+q*11),(x+sd*(52-abs(q)*14),83+q*22)],[10,7,1],n=8)),paint(T['ink'])); c.drawPath(path(stroke_poly([(x,83+q*5),(x+sd*26,83+q*11),(x+sd*(46-abs(q)*14),83+q*20)],[5,3.5,.5],n=8)),paint(T['ln']))
    text('1:29',1560,56,34,al='c'); 
    for q in range(2): x=1800+q*46; H_=[(x,62),(x-17,44),(x-14,30),(x-5,29),(x,37),(x+5,29),(x+14,30),(x+17,44)]; c.drawPath(path(spline(H_,8,True)),paint(T['ink'])); m=np.mean(H_,0); c.drawPath(path((spline(H_,8,True)-m)*.78+m),paint(T['hp2']))
    # 적
    for i,(x,y,w,v) in enumerate(((1660,104,242,.92),(1660,152,116,1),(1786,152,116,1))): box(x,y,w,38,T['pl'],a=.92,cut=6); bar(x+10,y+12,w-20,14,v,T['en'],T['ln'])
    # 문
    text('성벽',22,700,27,T['ac']); box(18,712,290,36,T['pl'],cut=6); bar(28,723,270,15,1,'#8a6a2c','#c9a04e',3); text('차원문',1902,742,27,T['ac'],'r'); box(1612,754,290,36,T['pl'],cut=6); bar(1622,765,270,15,1,T['en'],T['ln'],3)
    # 아래 단추
    def btn(x,y,w,h,t,sz,hot=False):
        box(x,y,w,h,T['hot'] if hot else T['btn'],lw=4.5,j=3.5,cut=14); 
        for k in range(26): a=x+rng.uniform(8,w-20); b=y+rng.uniform(8,h-8); c.drawPath(path(stroke_poly([(a,b),(a+rng.uniform(14,60),b+rng.normal()*2)],[2.2,.4],smooth=False)),paint(T['ink'],.5))
        for (cx,cy) in((x+15,y+15),(x+w-15,y+15),(x+15,y+h-15),(x+w-15,y+h-15)): c.drawCircle(cx,cy,5,paint(T['ink'])); c.drawCircle(cx-.8,cy-.8,3,paint(T['ln']))
        text(t,x+w/2,y+h/2+sz*.36,sz,al='c',ol=7)
    c.drawCircle(678,972,56,paint(T['ink'])); p=paint(T['ac']); p.setStyle(skia.Paint.kStroke_Style); p.setStrokeWidth(11); c.drawArc(skia.Rect.MakeXYWH(632,926,92,92),-90,205,False,p); p=paint(T['ln'],.35); p.setStyle(skia.Paint.kStroke_Style); p.setStrokeWidth(4); c.drawCircle(678,972,46,p)
    for q in range(3): a=-math.pi/2+q*2.094; p=paint(T['tx']); p.setStyle(skia.Paint.kStroke_Style); p.setStrokeWidth(5); c.drawCircle(678+math.cos(a)*15,973+math.sin(a)*15,11,p)
    text('이어치기',678,1052,24,T['ac'],'c'); btn(770,942,96,62,'x1',30); btn(884,938,176,92,'빈집털이',36); btn(1078,930,262,106,'돌격!',60,True); btn(1680,938,104,92,'40',30); btn(24,962,84,76,'기록',27)
    im=s.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType,alphaType=skia.kUnpremul_AlphaType) if False else arr(s); return im
if __name__=='__main__':
    for st in sys.argv[1]:
        A=np.load(f'sc_{st}.npy'); u=ui(st); a=u[...,3]; col=u[...,:3]; A=mix(A,col,a); save(A,f'ui_{st}.jpg'); np.save(f'ui_{st}.npy',A.astype(np.float32))
