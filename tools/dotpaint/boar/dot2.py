from pix2 import *
from scipy.ndimage import gaussian_filter as gf
PAL[:]=['#291a1f','#160d14','#3b2832','#533c47','#735660','#a07d74','#4e2f63','#a56cf5','#383a1d','#626535','#9a9c4e','#c0a074','#f4e6be','#a9666b','#6b1424','#f0242f']
O,DK,F1,F2,F3,F4,PD,PL,V1,V2,V3,I1,I2,SN,RD,RE=range(16)
RGB[:]=[[int(c[i:i+2],16) for i in (1,3,5)] for c in PAL]
def cells(a): return samp(a).reshape(gh,ss,gw,ss).transpose(0,2,1,3).reshape(gh,gw,ss*ss)
def cov(m): return cells(m.astype(np.float32)).mean(-1)
gyc,gxc=np.meshgrid(y0+(np.arange(gh)+.5)*st,x0+(np.arange(gw)+.5)*st,indexing='ij'); GX,GY=gxc/K,gyc/K
S8=8
def cvg(pts):
    im=np.zeros((gh*S8,gw*S8),np.uint8); cv2.fillPoly(im,[np.array([((x*K-x0)/st*S8,(y*K-y0)/st*S8) for x,y in pts],np.int32)],1); return im.reshape(gh,S8,gw,S8).mean((1,3))
Pg=lambda pts,t=.5:cvg(pts)>t
def curve(pts,n=14):
    """점들을 지나는 매끈한 선"""
    p=np.array(pts,float); q=np.vstack([2*p[0]-p[1],p,2*p[-1]-p[-2]]); o=[]
    for i in range(1,len(q)-2):
        for u in np.linspace(0,1,n,endpoint=False): a,b,c,d=q[i-1:i+3]; o.append(.5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u**3))
    o.append(p[-1]); return np.array(o)
far_=(X>262)&(X<292)&(Y>355)&(Y<405)&(C.max(-1)>62); L[far_]=24; edge_=al&~binary_erosion(al,iterations=9)&(Y>190)&((X<330)|(Y>300)); L[edge_&(L>30)]=30      # 뒤 배경빛이 번진 가장자리
ins=cov(al)>=.5
from scipy.ndimage import binary_fill_holes
f_=binary_fill_holes(ins)&~ins; lb_,n_=label(f_); c_=np.bincount(lb_.ravel()); ins|=f_&(c_[lb_]<5)
# ---- 털: 원화 명암 + 가닥이 또렷하게(높은 결 강조)
Ls=cv2.bilateralFilter(L.astype(np.float32),7,12,4); w=cells(al.astype(np.float32)); c=cells(np.where(al,Ls,0)); mean=(c*w).sum(-1)/np.maximum(w.sum(-1),1e-3)
wt=gf(ins.astype(float),2.2); lowp=gf(np.where(ins,mean,0),2.2)/np.maximum(wt,1e-3); wt1=gf(ins.astype(float),7); lowb=gf(np.where(ins,mean,0),7)/np.maximum(wt1,1e-3)
t=mean+1.15*(mean-lowp)+.25*(mean-lowb); hd=gf(cvg([(258,175),(300,140),(330,150),(352,160),(372,150),(392,160),(410,230),(402,300),(330,325),(262,285),(240,230)]),3); t=t*(.84+.2*hd)
th=(11.5,20.5,32,46,63); out=np.where(ins,np.select([t<x for x in th],[DK,O,F1,F2,F3],F4),-1)
def tidy(o,keep,n=2):
    for _ in range(n):
        nb=np.stack([np.roll(o,d,(0,1)) for d in ((0,1),(0,-1),(1,0),(-1,0),(1,1),(1,-1),(-1,1),(-1,-1))]); lone=(o>=0)&~keep&~(nb[:4]==o).any(0)&((nb==o).sum(0)<2)
        for a,b in zip(*np.nonzero(lone)):
            z=nb[:,a,b]; z=z[z>=0]
            if len(z): o[a,b]=np.bincount(z).argmax()
    return o
no=np.zeros_like(ins); out=tidy(out,no)
def small(o,lv,n):
    """작은 얼룩(n칸 미만)은 한 단계 어두운 색으로"""
    for a in lv:
        lb,k=label(o==a,np.ones((3,3))); c=np.bincount(lb.ravel()); m=(o==a)&(c[lb]<n); o[m]=a-1
    return o
out=small(out,(F4,F3),4)
if __name__=='__main__':
    im=np.zeros((gh,gw,3),np.uint8); im[:]=(92,140,88); k=out>=0; im[k]=RGB[out[k]]; Image.fromarray(im).resize((gw*7,gh*7),0).save('fur.png')
