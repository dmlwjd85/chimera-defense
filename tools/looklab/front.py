# 화면 바로 앞에 서는 풀·가지(배경과 같은 붓으로 그림) → /home/claude/chimera-defense/public/assets/temp/lab-front-<그림>.png
import sys; sys.path.insert(0,'/home/claude/chimera-defense/tools/scenery')
from epic import *
OUT='/tmp/look/front/'; import os; os.makedirs(OUT,exist_ok=True)
class Front:
    def __init__(s,sun,sunc,amb,tone,fab): s.c=np.zeros((H,W,3),np.float32); s.a=np.zeros((H,W),bool); s.sun,s.sunc,s.amb,s.tone,s.fab=sun,sunc,amb,tone,fab
    def put(s,o,x0,y0,k=.6,line=.25,dim=1.):
        a=o[...,3]; x=film(o[...,:3],*s.tone); x=kuwahara(np.where(a[...,None]>.3,x,cv2.blur(x,(3,3))),1); x=fable(crisp(x,a,k),**s.fab)*dim; m=a>.46
        x0,y0=int(x0),int(y0); h,w=a.shape; X0,Y0,X1,Y1=max(0,x0),max(0,y0),min(W,x0+w),min(H,y0+h)
        if X1<=X0 or Y1<=Y0: return
        q=m[Y0-y0:Y1-y0,X0-x0:X1-x0]; s.c[Y0:Y1,X0:X1][q]=x[Y0-y0:Y1-y0,X0-x0:X1-x0][q]; s.a[Y0:Y1,X0:X1]|=q
    def tree(s,x,y,S,Lf,pal,k,pad=(120,210),dim=1.,flip=False,**kw):
        w,h=int(pad[0]*2*k),int((pad[1]+14)*k); o=woods.paint(S,Lf,pal,s.sun,s.sunc,s.amb,w,h,w/2,h-12*k,k,**kw); s.put(o[:,::-1] if flip else o,x-w/2,y-h+12*k,dim=dim)
    def solid(s,x,y,P,M,w,h,base,pitch=.30,dim=1.,**kw): o,_=carve(P,M,w,h,w/2,h-base,s.sun,s.sunc,s.amb,pitch,**kw); s.put(o,x-w/2,y-h+base,dim=dim)
    def save(s,name,colors=40):
        d,_=dots(np.clip(s.c,0,1),colors,.3,0.,mask=s.a); im=np.dstack([d,(s.a*255).astype(np.uint8)]); Image.fromarray(im.astype(np.uint8),'RGBA').resize((W*2,H*2),0).save(OUT+name+'.png'); print(name,s.a.mean())
which=sys.argv[1:]
if 'forest-2' in which:
    f=Front((-.20,.86,-.55),(3.2,5.4,6.2),(.09,.20,.28),(.82,1.10,1.12),dict(cool=(.06,.16,.44),warm=(.86,1.,.92),a=.32,b=.10,sat=1.1))
    P=[(.004,.024,.030),(.010,.050,.046),(.040,.130,.090),(.020,.018,.024),(.070,.060,.060)]
    R=[(.008,.034,.034),(.020,.080,.062),(.080,.200,.140),(.07,.032,.018),(.24,.11,.055)]
    pass
    for i,(x,y,k) in enumerate(((-8,572,3.9),(36,578,3.2),(84,584,2.6),(132,584,2.0),(970,572,3.9),(922,578,3.2),(872,584,2.6),(824,584,2.0))): S,Lf=reed(70+i,34,(20,44),5,8.); f.tree(x,y,S,Lf,R,k,(36,54),dim=.72,dens=.3,bark=.3)
    f.save('forest-2')
if 'stage-7' in which:
    f=Front((.25,.55,-.80),(5.2,2.3,.95),(.10,.05,.06),(.66,1.10,1.12),dict(cool=(.34,.10,.40),warm=(1.,.80,.46),a=.30,b=.12,sat=1.15))
    RM=[mt(0,(.020,.016,.022),(.075,.052,.056))]; DP=[(.02,.015,.02)]*3+[(.018,.012,.018),(.080,.048,.046)]
    for sd,x,y,k,fl in ((31,-26,556,2.5,0),(36,990,560,2.6,1)):
        S,T=grow(sd,52,8.5,4,.70,.06,(.60,.82),(2,3),.24,.30,twist=.10); f.tree(x,y,S+roots(sd,8.5,6),np.zeros((0,10)),DP,k,(110,190),dim=.70,flip=fl)
    for i,(x,y,w,h) in enumerate(((10,566,210,92),(118,574,130,54),(200,574,80,30),(950,568,220,96),(842,574,130,54),(762,576,80,30))): f.solid(x,y,rock(80+i,w,h),RM,int(w*1.9)+8,int(h*2.3)+12,int(h*.62)+5,dim=.72)
    f.save('stage-7')
if 'forest-1' in which:
    f=Front((-.55,.80,-.25),(4.2,3.7,2.5),(.16,.24,.20),(.62,1.1,1.08),dict(cool=(.10,.24,.40),warm=(1.,.95,.7),a=.26,b=.10,sat=1.15))
    P=[(.010,.050,.014),(.030,.120,.026),(.140,.260,.050),(.050,.030,.020),(.16,.10,.06)]
    for sd,x,y,k,fl in ((3,-96,250,2.5,0),(8,1056,250,2.5,1)): S,Lf=oak(sd,64,9); f.tree(x,y,S,Lf,P,k,(130,200),dim=.52,flip=fl)
    for i,(x,y,k) in enumerate(((0,566,3.6),(92,574,2.6),(168,574,1.9),(960,566,3.6),(872,574,2.6),(796,574,1.9))): S,Lf=shrub(20+i); f.tree(x,y,S,Lf,P,k,(36,34),dim=.55,dens=.7)
    f.save('forest-1')
if 'stage-5' in which:
    f=Front((-.35,.85,-.35),(3.4,3.6,3.9),(.18,.28,.42),(.60,1.06,1.06),dict(cool=(.10,.24,.52),warm=(1.,1.,1.),a=.26,b=.08,sat=1.05))
    P=[(.010,.030,.045),(.030,.070,.080),(.10,.16,.17),(.035,.030,.040),(.10,.085,.09)]
    for sd,x,y,k in ((2,-22,566,2.5),(6,60,578,1.5),(9,984,566,2.6),(4,902,578,1.5)): S,Lf=fir(sd,120,4.2); f.tree(x,y,S,Lf,P,k,(60,150),dim=.62,snow=1)
    f.save('stage-5')
