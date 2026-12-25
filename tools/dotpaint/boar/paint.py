# 원화(도감 카드)에서 멧돼지만 떼어 내고, 이름판·구름에 가려진 발굽과 먼 뒷다리를 이어 그림 → full.png(4배 RGBA)
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFilter
K=4; rng=np.random.default_rng(3)
im=cv2.cvtColor(cv2.imread('/tmp/card.png'),cv2.COLOR_BGR2RGB); m0=cv2.imread('mask0.png',0)
m=m0.copy()
p=np.array([(240,358),(272,358),(268,374),(276,388),(283,405),(240,405)],np.int32); q=np.zeros_like(m); cv2.fillPoly(q,[p],255); m=np.maximum(m,q)
# 망토 아래 틀(금테·구름) 섞인 자리 다듬기
r,g,b=[im[...,i].astype(int) for i in range(3)]
bad=((r+g+b)>330)&(np.arange(512)[:,None]>300)&(np.arange(512)[None]<110); m[bad]=0
m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((2,2)))
n,lab,st,_=cv2.connectedComponentsWithStats((m>0).astype(np.uint8)); m[lab!=1+np.argmax(st[1:,4])]=0
big=cv2.resize(im,None,fx=K,fy=K,interpolation=cv2.INTER_LANCZOS4); M=cv2.GaussianBlur(cv2.resize(m,None,fx=K,fy=K,interpolation=cv2.INTER_CUBIC),(0,0),2.2)>127
can=Image.fromarray(big).convert('RGB'); ma=Image.fromarray((M*255).astype(np.uint8)); d=ImageDraw.Draw(can); dm=ImageDraw.Draw(ma)
S=lambda pts:[(x*K,y*K) for x,y in pts]
def leg(pts,base,lite,hx,far=0):
    """다리 아래쪽: 윤곽 pts(카드 자리), 바탕색 base, 가운데 밝은 색 lite"""
    lay=Image.new('RGB',can.size,base); ld=ImageDraw.Draw(lay); x0=min(p[0] for p in pts); x1=max(p[0] for p in pts); y0=min(p[1] for p in pts); y1=max(p[1] for p in pts)
    c=hx; w=(x1-x0)*.24
    ld.polygon(S([(c-w,y0-4),(c+w,y0-4),(c+w*.8,y1),(c-w*.7,y1)]),fill=lite); lay=lay.filter(ImageFilter.GaussianBlur(K*4)); ld=ImageDraw.Draw(lay)
    for _ in range(int((x1-x0)*(y1-y0)/14)):
        x=rng.uniform(x0,x1); y=rng.uniform(y0,y1-3); h=rng.uniform(4,8); px=lay.getpixel((min(can.width-1,int(x*K)),int(y*K))); f=rng.choice([.72,1.25]); ld.line(S([(x,y),(x+rng.uniform(-1,1),y+h)]),fill=tuple(int(min(255,v*f)) for v in px),width=3)
    pm=Image.new('L',can.size,0); ImageDraw.Draw(pm).polygon(S(pts),fill=255); return lay,pm
def hoof(pts,cleft,base,lite,edge):
    lay=Image.new('RGB',can.size,base); ld=ImageDraw.Draw(lay); xs=[p[0] for p in pts]; ys=[p[1] for p in pts]; x0,x1,y0,y1=min(xs),max(xs),min(ys),max(ys)
    for (a,b_) in ((x0+(cleft-x0)*.18,x0+(cleft-x0)*.72),(cleft+(x1-cleft)*.16,cleft+(x1-cleft)*.7)): ld.polygon(S([(a,y0+4),(b_,y0+3),(b_,y0+(y1-y0)*.55),(a,y0+(y1-y0)*.62)]),fill=lite)
    lay=lay.filter(ImageFilter.GaussianBlur(K*1.1)); ld=ImageDraw.Draw(lay); ld.line(S([(cleft-1.5,y0+2),(cleft,y1-(y1-y0)*.45),(cleft+1.2,y1+2)]),fill=edge,width=int(3.4*K)); ld.line(S([(x0-2,y0+1),(cleft,y0+3.4),(x1+2,y0+1)]),fill=edge,width=int(2.2*K))
    pm=Image.new('L',can.size,0); ImageDraw.Draw(pm).polygon(S(pts),fill=255); return lay,pm.filter(ImageFilter.GaussianBlur(3)).point(lambda v:255*(v>127))
def put(l):
    lay,pm=l; can.paste(lay,(0,0),pm); ma.paste(255,(0,0),pm)
E=(16,10,14)
# 먼 다리부터(발굽은 도트 단계에서 그림)
put(leg([(246,390),(278,390),(284,400),(287,426),(243,426)],(30,23,32),(42,32,44),264))
put(leg([(343,400),(405,398),(414,414),(416,432),(339,432),(341,412)],(30,22,27),(42,31,37),372))
put(leg([(81,400),(129,400),(132,412),(134,429),(77,429),(78,410)],(32,23,29),(46,34,40),102))
put(leg([(195,402),(249,402),(255,420),(259,441),(189,441),(192,419)],(38,28,34),(56,42,47),218))
out=np.dstack([np.asarray(can),np.asarray(ma)]); Image.fromarray(out).save('full.png')
bg=Image.new('RGB',can.size,(90,150,90)); bg.paste(can,(0,0),ma); bg.crop((100,240,1800,1800)).resize((1133,1040),Image.LANCZOS).save('full_view.png')
