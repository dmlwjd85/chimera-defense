import cv2, numpy as np
im=cv2.imread('/tmp/card.png'); H,W=im.shape[:2]
# 확실한 안쪽(대강), 있을 수 있는 바깥 테두리
outer=np.array([(58,200),(66,196),(92,212),(92,256),(98,215),(80,168),(100,162),(130,170),(128,155),(165,130),(170,112),(180,80),(195,75),(212,100),(230,98),(212,95),(230,80),(262,72),(290,68),(300,62),(318,70),(340,85),(352,108),(368,120),(376,132),(408,118),(406,150),(394,172),(400,195),(404,222),(418,214),(436,238),(434,262),(415,275),(412,300),(415,320),(412,360),(402,362),(395,330),(392,345),(396,375),(408,420),(330,425),(100,425),(84,428),(82,402),(78,395),(96,345),(78,360),(70,340),(60,345),(38,335),(38,310),(80,270),(66,256),(50,236)],np.int32)
inner=np.array([(110,250),(150,185),(200,150),(240,110),(300,85),(335,105),(365,140),(380,180),(395,225),(395,290),(385,320),(340,345),(300,335),(260,340),(250,400),(195,400),(180,345),(150,360),(125,395),(95,395),(110,345),(105,310)],np.int32)
m=np.full((H,W),cv2.GC_BGD,np.uint8); cv2.fillPoly(m,[cv2.convexHull(outer)],cv2.GC_BGD); 
o=np.zeros((H,W),np.uint8); cv2.fillPoly(o,[outer],1); o=cv2.dilate(o,np.ones((9,9)))
m[o>0]=cv2.GC_PR_BGD
i=np.zeros((H,W),np.uint8); cv2.fillPoly(i,[inner],1); m[i>0]=cv2.GC_PR_FGD; m[cv2.erode(i,np.ones((15,15)))>0]=cv2.GC_FGD
hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV); b,g,r=[im[...,k].astype(int) for k in range(3)]
bright=(b-r>35)&(b>75); m[bright]=cv2.GC_BGD
m[(b-r>14)&(b>45)&(i==0)]=cv2.GC_BGD
m[405:]=cv2.GC_BGD
bg=np.zeros((1,65));fg=np.zeros((1,65)); cv2.grabCut(im,m,None,bg,fg,8,cv2.GC_INIT_WITH_MASK)
k=((m==1)|(m==3)).astype(np.uint8); cv2.imwrite('mask0.png',k*255)
v=im.copy(); v[k==0]=(90,150,90); cv2.imwrite('seg0.png',cv2.resize(v[50:440,30:450],None,fx=3,fy=3,interpolation=cv2.INTER_CUBIC))
