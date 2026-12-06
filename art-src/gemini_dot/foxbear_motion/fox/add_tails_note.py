import numpy as np
from PIL import Image
from scipy import ndimage
O=(0x29,0x1a,0x1f); Y=(0xfa,0xc3,0x6c); L=(0xf8,0xd3,0x97); M=(0xeb,0x96,0x53); D=(0xd9,0x7a,0x49)
N4=np.array([[0,1,0],[1,1,1],[0,1,0]],bool)
def tip(spans):
    m=np.zeros((160,160),bool)
    for y,x0,x1 in spans: m[y,x0:x1+1]=True
    return m
def add_tails(a):
    a=a.copy(); empty=a[...,3]==0
    A=[(58,67,68),(59,66,69),(60,65,69),(61,64,70),(62,64,70)]+[(y,63,70) for y in range(63,80)]
    B=[(78,25,26),(79,24,28),(80,24,30),(81,24,32),(82,25,34),(83,25,35),(84,26,36)]+[(y,27,38) for y in range(85,94)]
    for spans in (A,B):
        m=tip(spans)&empty
        ys,xs=np.where(m); top=ys.min()
        for y,x in zip(ys,xs):
            r=y-top; row=xs[ys==y]
            c = L if (r<3 and x==row.max()-1) else Y
            if x==row.min()+1 or r>=8: c=M
            if r>=10 and x<=row.min()+2: c=D
            a[y,x]=(*c,255)
        al=a[...,3]>0
        edge=m & ~ndimage.binary_erosion(al,N4,border_value=0)
        a[edge]=(*O,255)
    return a
if __name__=='__main__':
    a=np.asarray(Image.open('/workspace/cd-dot/wt-foxbear/art-src/gemini_dot/spirit-fox.png').convert('RGBA')).copy()
    Image.fromarray(add_tails(a)).save('fox_base9.png')
