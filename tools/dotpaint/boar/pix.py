import cv2, numpy as np, sys
from PIL import Image
from scipy.ndimage import gaussian_filter, label, binary_dilation, binary_erosion
PAL=['#291a1f','#3d2a34','#553f49','#74585f','#9a7a78','#3f2a5c','#9b5cf0','#343a17','#5f672a','#98a044','#c2a274','#f3e3b8','#a9666b','#6e1626','#ea2230','#ffb48c']
O,F1,F2,F3,F4,PD,PL,V1,V2,V3,I1,I2,SN,RD,RE,HOT=range(16)
RGB=np.array([[int(c[i:i+2],16) for i in (1,3,5)] for c in PAL],np.uint8)
K=4; SC=float(sys.argv[1]) if len(sys.argv)>1 else .34
A=np.asarray(Image.open('full.png')).astype(np.float32); C,al=A[...,:3],A[...,3]>127
H,W=al.shape; ys,xs=np.nonzero(al); 
# 도트 한 칸 = 4배 원화의 st칸
st=K/SC; ss=6
x0=xs.min()-st*3; y1=ys.max()+st*1; gw=int((xs.max()-x0)/st)+4; gh=int((y1-ys.min())/st)+13; y0=y1-gh*st
gx=x0+(np.arange(gw*ss)+.5)*st/ss; gy=y0+(np.arange(gh*ss)+.5)*st/ss
MX,MY=np.meshgrid(gx.astype(np.float32),gy.astype(np.float32))
samp=lambda a,i=cv2.INTER_LINEAR:cv2.remap(a.astype(np.float32),MX,MY,i,borderValue=0)
r,g,b=C[...,0],C[...,1],C[...,2]
L=.35*r+.45*g+.2*b
# ---- 부위 나누기(4배 원화 칸)
hsv=cv2.cvtColor(C.astype(np.uint8),cv2.COLOR_RGB2HSV); hh=hsv[...,0].astype(int)*2; s=hsv[...,1]/255.; v=hsv[...,2]
X,Y=np.meshgrid(np.arange(W)/K,np.arange(H)/K)
def P(pts): q=np.zeros((H,W),np.uint8); cv2.fillPoly(q,[np.array([(x*K,y*K) for x,y in pts],np.int32)],1); return q>0
def E(cx,cy,a,b_,t=0): q=np.zeros((H,W),np.uint8); cv2.ellipse(q,(int(cx*K),int(cy*K)),(int(a*K),int(b_*K)),t,0,360,1,-1); return q>0
vine=al&(hh>=38)&(hh<=100)&(s>.28)&(v>34)&(X<412)&~P([(285,195),(440,195),(440,300),(300,300)])
vine=cv2.morphologyEx(vine.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((7,7)))>0; lb,n=label(vine); c=np.bincount(lb.ravel()); vine&=c[lb]>260
np.save('vine.npy',vine)
if __name__=='__main__':
    print(gw,gh,ys.min()/K,ys.max()/K)
    o=C.astype(np.uint8).copy(); o[~al]=(90,150,90); o[vine]=(255,255,0); Image.fromarray(o).crop((100,240,1800,1800)).resize((850,780)).save('v.png')
    # 히스토그램
    fur=al&~vine; print(np.percentile(L[fur],[5,20,40,60,80,90,95,99]))
