# 마무리(외곽선·외딴 점)와 난이도별 색: 그림은 하나, 팔레트만 바꿈. boar_t0(노멀) · t1(하드) · t2(하드코어·신계)
from grid import *
V={'t1':{'#3b2832':'#46211f','#533c47':'#662f2b','#735660':'#8c463a','#a07d74':'#b96f52','#4e2f63':'#5a1f2c','#a56cf5':'#ff8a3c','#383a1d':'#33291c','#626535':'#5e4a2c','#9a9c4e':'#947844','#f0242f':'#ff5a1e','#160d14':'#170a0c'},
   't2':{'#3b2832':'#2a2230','#533c47':'#3d3346','#735660':'#584c66','#a07d74':'#857a98','#4e2f63':'#6a1420','#a56cf5':'#ff4a3a','#383a1d':'#6e1518','#626535':'#c8301c','#9a9c4e':'#ff8a2e','#c0a074':'#d08a2a','#f4e6be':'#ffe27a','#f0242f':'#ff3b1f','#160d14':'#0e0911','#a9666b':'#7d4a5c'}}
if __name__ == "__main__":
  k=load('boar_t0.png'); s=k>=0; p=np.pad(s,1); k[s&~(p[:-2,1:-1]&p[2:,1:-1]&p[1:-1,:-2]&p[1:-1,2:])]=0; save(k,'boar_t0.png')
  for t,m in V.items():
      im=np.zeros((*k.shape,4),np.uint8); R=np.array([[int(m.get(q,q)[i:i+2],16) for i in (1,3,5)] for q in PAL]); im[s,:3]=R[k[s]]; im[s,3]=255; Image.fromarray(im).save(f'boar_{t}.png')
