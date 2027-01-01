# 시트 → 원화(art-src/card_art/chimera/<id>.webp, 카드용 큰 그림은 /tmp/fz/big) ; 왼쪽 보는 것은 뒤집어 저장
import sys,os,json; sys.path.insert(0,'/home/claude/chimera-defense/tools/carddot'); import numpy as np
sys.path.insert(0,'/home/claude/chimera-defense/tools/story_art'); from mark import clean
from PIL import Image
from scipy.ndimage import label,binary_dilation
R='/home/claude/chimera-defense'; ex={}; exec(open('/home/claude/st/fierce/orders.py').read().split("if __name__")[0],ex); G=dict(ex['G'])
G['g15']=('#FF00FF',[('auto_eagle_snake',''),('auto_grasshopper_snake',''),('auto_ant_snake',''),('auto_bison_dog','')])
FLIP={'auto_dog_tiger','auto_bear_monkey','auto_bison_monkey','auto_rabbit_rooster'}; SKIP={('g2','auto_bison_dog'),('g6','jackalope'),('g4','auto_eagle_rabbit'),('g6','auto_bighorn_monkey'),('g4','auto_eagle_monkey')}      # 더 세게 다시 받은 것
G['g16']=('#00FF00',[('jackalope',''),('auto_eagle_rabbit',''),('auto_bighorn_monkey',''),('auto_eagle_monkey','')])
def wash(im):
    """반짝이 표식 지우기. 1024칸으로 받은 것은 표식도 반 크기(오른쪽·아래에서 145칸)"""
    if im.width>=2048: return clean(im)
    import mark; m=np.asarray(Image.fromarray((mark.M*255).astype(np.uint8)).resize((50,50),Image.BOX)).astype(float)/255; a=np.asarray(im.convert('RGB')).astype(float); y=x=im.width-145; r=a[y:y+50,x:x+50]; al=np.where(m>.012,m*.65,0)[...,None]; a[y:y+50,x:x+50]=np.clip((r-255*al)/(1-al),0,255); return Image.fromarray(a.round().astype(np.uint8))
os.makedirs('/tmp/fz/big',exist_ok=True)
for g in sys.argv[1:]:
    bgc,L=G[g]; key='green' if bgc=='#00FF00' else 'magenta'; im=wash(Image.open(f'/tmp/fz/{g}.webp'))
    if im.width<2048: im=im.resize((2048,2048),Image.LANCZOS)
    a=np.asarray(im).astype(int); r,gg,b=a[...,0],a[...,1],a[...,2]
    fg=(gg-np.maximum(r,b) if key=='green' else np.minimum(r,b)-gg)<60
    lb,n=label(fg,np.ones((3,3))); H,W=fg.shape; c=np.bincount(lb.ravel()); c[0]=0; bg=np.array([0,255,0] if key=='green' else [255,0,255]); used=set()
    for i in np.argsort(-c):
        if c[i]<.004*H*W: break
        ys,xs=np.nonzero(lb==i); q=(ys.mean()>H/2)*2+(xs.mean()>W/2)
        if q in used: continue
        used.add(q); id_=L[q][0]
        if (g,id_) in SKIP: continue
        y0,y1,x0,x1=max(0,ys.min()-24),min(H,ys.max()+25),max(0,xs.min()-24),min(W,xs.max()+25)
        m=binary_dilation(lb==i,iterations=8)[y0:y1,x0:x1]; p=np.where(m[...,None],a[y0:y1,x0:x1],bg).astype(np.uint8)
        # 워터마크 별(오른쪽 아래): 몸에서 떨어진 것은 이미 버려짐
        if id_ in FLIP: p=p[:,::-1]
        P=Image.fromarray(p); P.save(f'/tmp/fz/big/{id_}.png')
        k=860/max(P.size); k=min(k,1); q0=P.resize((round(P.width*k),round(P.height*k)),Image.LANCZOS); z=np.asarray(q0).copy(); z[:4]=bg; z[-4:]=bg; z[:,:4]=bg; z[:,-4:]=bg
        Image.fromarray(z).save(f'{R}/art-src/card_art/chimera/{id_}.webp',quality=94,method=6)
        print(g,id_,P.size,'잘림' if ys.min()<3 or xs.min()<3 or ys.max()>H-4 or xs.max()>W-4 else '')
