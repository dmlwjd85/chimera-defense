# 지금/제안 나란히 한 장. 줄마다 (이름, 지금 그림, 제안 그림, 지금 설명, 제안 설명)
import sys,json
from PIL import Image,ImageDraw,ImageFont
T=lambda n: ImageFont.truetype('/tmp/look/CDTitle-Regular.ttf',n)
B=lambda n: ImageFont.truetype('/tmp/look/CDBody-ExtraBold.ttf',n)
INK=(24,16,38); GOLD=(255,206,92); WHITE=(255,255,255); SOFT=(203,192,224); BG=(27,20,42)
W=2400; G=24; CW=(W-G*3)//2; CH=CW*9//16
def pill(d,x,y,t,on):
    f=T(40); w=d.textlength(t,font=f); d.rounded_rectangle((x,y,x+w+44,y+62),12,fill=(GOLD if on else (92,80,116))); d.text((x+22,y+31),t,font=f,fill=(INK if on else WHITE),anchor='lm'); return x+w+44
def sheet(out,title,rows,close=None):
    rh=78+CH+62; H=112+len(rows)*(rh+10)+(0 if not close else 78+close[0][1].height+66)+16
    S=Image.new('RGB',(W,H),BG); d=ImageDraw.Draw(S); d.text((G,56),title[0],font=T(60),fill=GOLD,anchor='lm'); d.text((G+d.textlength(title[0],font=T(60))+28,60),title[1],font=B(38),fill=SOFT,anchor='lm'); y=112
    for name,a,b,ta,tb in rows:
        for i,(im,t,lab) in enumerate(((a,ta,'지금'),(b,tb,'제안'))):
            x=G+i*(CW+G); e=pill(d,x,y+6,lab,i); d.text((e+20,y+37),name,font=B(36),fill=WHITE,anchor='lm')
            S.paste(Image.open(im).convert('RGB').resize((CW,CH),Image.LANCZOS),(x,y+78)); d.rectangle((x,y+78,x+CW-1,y+78+CH-1),outline=(GOLD if i else (92,80,116)),width=3)
            d.text((x,y+78+CH+32),t,font=B(32),fill=(WHITE if i else SOFT),anchor='lm')
        y+=rh+10
    if close:
        for i,(t,im) in enumerate(close):
            x=G+i*(CW+G); e=pill(d,x,y+6,'지금' if i==0 else '제안',i); d.text((e+20,y+37),'가까이서 (같은 배율)',font=B(36),fill=WHITE,anchor='lm')
            S.paste(im,(x,y+78)); d.rectangle((x,y+78,x+im.width-1,y+78+im.height-1),outline=(GOLD if i else (92,80,116)),width=3); d.text((x,y+78+im.height+32),t,font=B(32),fill=(WHITE if i else SOFT),anchor='lm')
    S.save(out,quality=91,subsampling=0); print(out,S.size)
