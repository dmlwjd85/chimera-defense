import sys; sys.path.insert(0,'/home/claude/st/dark'); from ink import *
import cv2
from PIL import Image
def L_(a): return a@np.array([.30,.59,.11])
def rd(p): return np.asarray(Image.open(p).convert('RGB')).astype(np.float32)/255
def lut(t,stops): # [(위치,색)...]
    xs=[s[0] for s in stops]; C=np.array([hexa(s[1]) for s in stops]); return np.stack([np.interp(t,xs,C[:,k]) for k in range(3)],-1)
def xdog(l,s=1.1,k=1.6,tau=.965,eps=.0,phi=40): d=gaussian_filter(l,s)-tau*gaussian_filter(l,s*k); return np.where(d>eps,1,1+np.tanh(phi*(d-eps)))
def hatch(l,lo,hi,per=7,ang=45,seed=0): # 중간 어둠을 빗금으로: 1=종이, 0=잉크
    H,W=l.shape; yy,xx=np.mgrid[0:H,0:W].astype(np.float32); a=math.radians(ang); w=(fbm(H,W,90,3,seed)-.5)*per*2.2+gaussian_filter(l,6)*per*2.5; ph=((xx*math.cos(a)+yy*math.sin(a))+w)/per; tri=np.abs(ph-np.floor(ph)-.5)*2; t=np.clip((l-lo)/(hi-lo),0,1); return np.clip((t-tri)*per*.55+.5,0,1)
def soft_post(l,n,sh=7): x=l*n; f=np.floor(x); r=x-f; return np.clip((f+np.clip((r-.5)*sh+.5,0,1))/n,0,1)
def rimlight(a,l,u,w): # u: 빛 쪽 방향(화면)
    H,W=a.shape; yy,xx=np.mgrid[0:H,0:W].astype(np.float32); sh=map_coordinates(gaussian_filter(a,w*.4),[np.clip(yy+u[1]*w,0,H-1),np.clip(xx+u[0]*w,0,W-1)],order=1); return np.clip((a-sh)*1.8,0,1)*a
def grow(a,r): return cv2.dilate(a.astype(np.float32),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1)))
def mix(a,b,t): t=np.asarray(t,np.float32); t=t[...,None] if t.ndim==2 else t; return a*(1-t)+b*t
def scr(a,b): return 1-(1-a)*(1-np.clip(b,0,1))
def sat(a,s): g=L_(a)[...,None]; return g+(a-g)*s
# ---- 캐릭터 톤 (im: 곱하지 않은 색, a: 알파, yb: 아래쪽 0~1 정도)
def unit(im,a,st,lightdir,scale=1.0,eye=None):
    l=L_(im); H,W=l.shape; hot=np.clip((im[...,0]-im[...,2]*1.6-.35)*3,0,1)*np.clip((im.max(-1)-.72)*5,0,1) # 불·눈처럼 뜨거운 색
    a0=a>.5; lo,hi=np.percentile(l[a0],3),np.percentile(l[a0],97); ln=np.clip((l-lo)/(hi-lo+1e-6),0,1)
    n_,lab,stt,_=cv2.connectedComponentsWithStats(a0.astype(np.uint8)) # 몸마다 밝기를 따로 맞춤
    for q in range(1,n_):
        if stt[q,4]<900*scale: continue
        m=lab==q; m=cv2.dilate(m.astype(np.uint8),np.ones((3,3)))>0; l0,h0=np.percentile(l[m],4),np.percentile(l[m],97); ln[m]=ln[m]*.35+.65*np.clip((l[m]-l0)/(h0-l0+1e-6),0,1)
    hm=gaussian_filter(a,14*scale); gy,gx=np.gradient(hm); g=np.hypot(gx,gy)+1e-5; side=-(gx*lightdir[0]+gy*lightdir[1])/g*np.clip(g*40*scale,0,1) # 빛 쪽 가장자리 +
    if st=='A':
        t=np.clip(ln*1.14-.11+side*.26,0,1); tp=soft_post(np.clip(t,0,1),4,6)
        col=lut(tp,[(0,'#060404'),(.25,'#2a130b'),(.5,'#77431f'),(.75,'#c98b48'),(1,'#f3dcaa')]); ch=sat(im,1.05)/(l[...,None]+.08)*(tp[...,None]*.85+.02); c=mix(col,np.clip(ch,0,1),.42)
        h=hatch(ln+side*.2,.10,.52,max(4,6*scale),52,3); c=c*(.38+.62*h[...,None]); e=xdog(l,1.0*scale,tau=.97,phi=26); c=c*np.clip(e*1.1,0,1)[...,None]
        r=rimlight(a,l,lightdir,4*scale); c=scr(c,r[...,None]*hexa('#ffb35a')*.85)
    elif st=='B':
        t=np.clip(ln*.95-.10+side*.20,0,1); col=lut(t,[(0,'#07060d'),(.35,'#1d1626'),(.62,'#54323f'),(.85,'#a8665a'),(1,'#edc0a0')]); ch=sat(im,.8)*(.30+.62*t[...,None]); c=mix(col,ch,.46)
        r=rimlight(a,l,lightdir,6*scale); r2=rimlight(a,l,lightdir,14*scale); c=scr(c,r[...,None]*hexa('#ff5a36')*1.0+r2[...,None]*hexa('#a01c1c')*.5)
        r3=rimlight(a,l,(-lightdir[0],.2),4*scale); c=scr(c,r3[...,None]*hexa('#3a4a86')*.55)
    else:
        sm=cv2.bilateralFilter(im.astype(np.float32),7,.12,5*scale); ls=L_(sm); lsn=gaussian_filter(ln,1.0); tp=soft_post(np.clip(lsn*1.1+side*.06,0,1),3,5)
        hsv=cv2.cvtColor(sm.astype(np.float32),cv2.COLOR_RGB2HSV); hue,sa=hsv[...,0],hsv[...,1]
        pig=np.broadcast_to(hexa('#cdb98d'),im.shape).copy() # 한지 바탕색
        def pg(m,c_): 
            nonlocal pig; pig=mix(pig,np.broadcast_to(hexa(c_),im.shape),np.clip(gaussian_filter(m.astype(np.float32),1.2*scale),0,1))
        pg((sa>.30)&((hue<24)|(hue>340)),'#a8402a'); pg((sa>.32)&(hue>=24)&(hue<62),'#c98a35'); pg((sa>.22)&(hue>=62)&(hue<200),'#4d7565'); pg((sa>.2)&(hue>=200)&(hue<=340),'#54506e')
        c=pig*(.20+.92*tp[...,None]); e=xdog(l,1.5*scale,tau=.985,phi=60); h=hatch(lsn,.05,.40,max(4,7*scale),60,5); c=mix(np.broadcast_to(hexa('#0c0908'),im.shape),c,np.clip(e*1.05,0,1)*(.35+.65*h))
    c=mix(c,scr(c,im*np.array([1,.8,.5])*.9),hot*(.9 if st!='C' else .5)); return np.clip(c,0,1)
