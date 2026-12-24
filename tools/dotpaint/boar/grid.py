import sys, numpy as np
from PIL import Image
PAL=['#291a1f','#160d14','#3b2832','#533c47','#735660','#a07d74','#4e2f63','#a56cf5','#383a1d','#626535','#9a9c4e','#c0a074','#f4e6be','#a9666b','#6b1424','#f0242f']
CH='o#1234pPabcijsdR'   # 외곽 검정 털1-4 보라p/P 덩굴abc 상아ij 코s 짙은빨강d 빨강R
C=np.array([[int(c[i:i+2],16) for i in (1,3,5)] for c in PAL])
def load(f):
    a=np.asarray(Image.open(f).convert('RGBA')).astype(int); k=np.abs(a[:,:,None,:3]-C).sum(-1).argmin(-1); k[a[...,3]<128]=-1; return k
def dump(k,x0,x1,y0,y1):
    print('     '+''.join(str(x//10%10) for x in range(x0,x1))); print('     '+''.join(str(x%10) for x in range(x0,x1)))
    for y in range(y0,y1): print(f'{y:4d} '+''.join('.' if v<0 else CH[v] for v in k[y,x0:x1]))
def save(k,f):
    im=np.zeros((*k.shape,4),np.uint8); m=k>=0; im[m,:3]=C[k[m]]; im[m,3]=255; Image.fromarray(im).save(f)
if __name__=='__main__': dump(load(sys.argv[1]),*map(int,sys.argv[2:]))
