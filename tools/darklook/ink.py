# 직접 그리는 붓 도구 (skia)
import numpy as np, skia, math
from scipy.ndimage import gaussian_filter, map_coordinates, zoom
def spline(P,n=24,closed=False):
    P=np.asarray(P,float); 
    if closed: P=np.vstack([P[-1],P,P[0],P[1]])
    else: P=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]])
    out=[]; t=np.linspace(0,1,n,endpoint=False)[:,None]
    for i in range(1,len(P)-2):
        a,b,c,d=P[i-1],P[i],P[i+1],P[i+2]
        out.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t**2+(-a+3*b-3*c+d)*t**3))
    o=np.vstack(out); return o if closed else np.vstack([o,P[-2]])
def path(Q,closed=True):
    p=skia.Path(); p.addPoly([skia.Point(float(x),float(y)) for x,y in Q],closed); return p
def col(c,a=1.0):
    if isinstance(c,str): c=c.lstrip('#'); c=[int(c[i:i+2],16)/255 for i in (0,2,4)]
    return skia.Color4f(float(c[0]),float(c[1]),float(c[2]),float(a))
def paint(c,a=1.0,blend=None,blur=0):
    p=skia.Paint(AntiAlias=True,Color4f=col(c,a))
    if blend: p.setBlendMode(blend)
    if blur: p.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle,blur))
    return p
def stroke_poly(P,w,taper=(1,1),jit=0,rng=None,n=24,smooth=True):
    """굵기가 변하는 붓질. w: 숫자나 점마다 굵기"""
    Q=spline(P,n) if smooth and len(P)>2 else np.asarray(P,float)
    m=len(Q); u=np.linspace(0,1,m)
    W=np.interp(u,np.linspace(0,1,len(w)),w) if np.ndim(w) else w*np.minimum(1,np.minimum(u/.25+ (1-taper[0]),(1-u)/.35+(1-taper[1])))
    d=np.gradient(Q,axis=0); L=np.hypot(*d.T)+1e-6; nrm=np.c_[-d[:,1]/L,d[:,0]/L]
    if jit and rng is not None:
        j=gaussian_filter(rng.normal(size=m),3)*jit; k=gaussian_filter(rng.normal(size=m),3)*jit
    else: j=k=0
    return np.vstack([Q+nrm*(W/2+j)[:,None] if np.ndim(W) else Q,(Q-nrm*(W/2+k)[:,None])[::-1]])
def surf(W,H): return skia.Surface(int(W),int(H))
def arr(s): return s.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType).astype(np.float32)/255
def fbm(H,W,scale=200,oct=5,seed=0,ax=1.0):
    r=np.random.default_rng(seed); o=np.zeros((H,W)); a=1; tot=0
    for k in range(oct):
        gh=max(2,int(H/scale*2**k)+2); gw=max(2,int(W/scale/ax*2**k)+2)
        g=r.random((gh,gw)); yy=np.linspace(0,gh-1.001,H); xx=np.linspace(0,gw-1.001,W)
        o+=a*map_coordinates(g,np.meshgrid(yy,xx,indexing='ij'),order=3 if k<3 else 1,mode='nearest'); tot+=a; a*=.5
    return o/tot
def hexa(h): h=h.lstrip('#'); return np.array([int(h[i:i+2],16)/255 for i in (0,2,4)])
def save(a,p,q=92):
    from PIL import Image
    Image.fromarray((np.clip(a[...,:3],0,1)*255).astype(np.uint8)).save(p,quality=q)
