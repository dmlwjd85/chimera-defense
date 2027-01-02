import { prizeStatus, HANTA_FEET } from '../logic/hanta.js';
import { readDetails } from './readingUi.js';
import { lookOf } from './hantaLook.js';
import { titleStyle } from './ui.js';

// 마당의 중심점은 그대로 두고, 앞줄 동물이 가리지 않도록 유물과 모든 빛을 그 뒤편에 그린다.
export const PRIZE_Y=HANTA_FEET.prize-81;
const DARK=0x120f21, GOLD=0xffda7d;
const ink={u:[0x60ffdb,0x075851,'#acffea'],e:[0xff90b7,0x711e55,'#ffc3e3'],n:[GOLD,0x734720,'#ffe4ac']};

// 유물 아래 고리와 화면 위 표시는 같은 점령 수치를 쓴다. 지면 그림은 동물보다 뒤에 둔다.
export class PrizeMark {
  constructor(sc) {
    this.base=sc.add.graphics().setDepth(65+PRIZE_Y);
    this.flag=sc.add.graphics().setDepth(67+PRIZE_Y);
    this.plate=sc.add.graphics().setDepth(1805);
    this.label=sc.add.text(816,25,'',titleStyle(22,'#fff',{stroke:'#100b21',strokeThickness:3}))
      .setOrigin(.5).setDepth(1806).setVisible(false);
    this.tip=sc.add.zone(816,26,220,50).setDepth(1807).setInteractive({useHandCursor:true}).setVisible(false);
    this.tip.on('pointerdown',(_,x,y,ev)=>{
      ev.stopPropagation();
      const s=sc.state,h=s.hanta;
      if(!h || s.phase!=='fight' || sc.tut?.waiting)return;
      const P=h.H.prize;
      readDetails(sc,lookOf(s.stage.id).name+' · 중앙 유물',[
        '가운데에서 적을 밀어내세요. 돌격 신호가 여럿 켜졌을 때 돌격하면 점령이 더 빨라져요.',
        '초록 고리가 다 차면 우리 차지! 적이 잠시 멈추고 '+P.dur+'초 동안 '+P.slow+'% 느려져요.',
        ...(s.campaignOrders?[h.firstPrize?'이번 교전의 첫 점령 보상은 이미 받았어요.':'이번 교전에서 처음 차지하면 마력이 최대 15 올라요.']:[]),
        ...(h.volley?['포격을 막는 방어막을 이미 썼다면 다시 충전해요.']:[]),
        '분홍 고리가 다 차면 우리 쪽이 느려져요.',
      ]);
    });
  }
  capture(sc,ev) {
    if(!ev.mana || !sc.manaText || !sc.spellBtns?.length)return;
    const x0=640, y0=PRIZE_Y-40, left=sc.manaLeft+(sc.phone?114:148);
    const end=left+(1258-left)*Math.min(1,sc.state.mana/(sc.D.config.spells?.max??100)), y1=sc.manaText.y;
    const fx=sc.add.graphics().setDepth(1808), light=globalThis.__light;
    // 마력은 점령 순간 이미 들어온다. 빛의 궤적만 짧게 뒤따른다.
    sc.tweens.addCounter({from:0,to:1.24,duration:light?280:570,ease:'Linear',
      onUpdate:tween=>{
        const t=tween.getValue();
        fx.clear();
        if(!light)for(let i=0;i<5;i++){
          const u=t-i*.033;
          if(u<0||u>1)continue;
          const x=x0+(end-x0)*u+128*u*(1-u),y=y0+(y1-y0)*u*u;
          fx.fillStyle(i?0x82efff:0xffecae,1-.16*i).fillCircle(x,y,6-i);
        }
        const a=light?t/1.24:(t-1)/.24;
        if(a>=0)fx.fillStyle(0xffeb97,.72*(1-a)).fillRoundedRect(left,y1-6,Math.max(4,end-left),12,5);
      },onComplete:()=>fx.destroy()});
  }
  update(s,t,visible) {
    this.tip.setVisible(!!(visible && s.hanta));
    const {base,flag,plate,label}=this;
    if (!visible || !s.hanta) {
      if(label.visible){base.clear();flag.clear();plate.clear();label.setVisible(false);this.step=null;}
      return;
    }
    const status=prizeStatus(s), h=s.hanta, g=h.grab||0;
    const side=status?.side??(g>.02?'u':g<-.02?'e':'n');
    const ours=side==='u', [light,deep,text]=ink[side], pct=status?1:Math.min(1,Math.abs(g));
    const count=Math.floor(pct*100), seconds=status?.seconds??0;
    const bonus=s.campaignOrders&&!h.firstPrize;
    const caption=status ? (ours?'우리 점령':'적 점령')+(seconds?' · '+(ours?'적':'아군')+' 감속 '+seconds+'초':'') :
      count>2 ? (ours?'우리':'적')+' '+count+'%'+(!ours?' · 감속 주의':bonus?' · 마력 +15':' · 점령 중') : bonus?'유물  ·  마력 +15':'유물  ·  적 감속';
    if (label.text!==caption||this.side!==side)label.setText(caption).setScale(Math.min(1,204/label.width)).setColor(text);
    this.side=side;label.setVisible(true);
    const weight=status?status.remaining:pct;
    const step=Math.floor(t*12);
    if(this.step===step&&this.last===caption)return;
    this.step=step;this.last=caption;
    const w=110,x=label.x-w;
    plate.clear().fillStyle(DARK,.84).fillRoundedRect(x,5,w*2,39,10);
    plate.fillStyle(0x555362,1).fillRect(x+8,40,w*2-16,4);
    if(weight)plate.fillStyle(light,1).fillRect(x+8,40,(w*2-16)*weight,4);
    const cx=640,y=PRIZE_Y,pulse=.5+.5*Math.sin(t*3);
    base.clear().fillStyle(0x0d1021,.40).fillEllipse(cx,y+5,165,39)
      .fillStyle(deep,.47).fillEllipse(cx,y,148,36)
      .lineStyle(2,GOLD,.59).strokeEllipse(cx,y,150,38)
      .lineStyle(2,light,.38+.2*pulse).strokeEllipse(cx,y,176,50);
    for(let i=0;i<24;i++){
      const rad=(i+.5)*Math.PI/12*(ours?1:-1),on=i<pct*24;
      base.fillStyle(on?light:GOLD,on?.98:.28).fillRect(Math.round(cx-81*Math.cos(rad))-3,Math.round(y+22*Math.sin(rad))-2,6,4);
    }
    flag.clear();
    if(globalThis.__light)return;
    for(let i=0;i<(status?8:4);i++){
      const a=(t*.47+i*.377)%1;
      const px=cx+Math.cos(i*2.39+t*.8)*(62-a*19),py=y-6-a*66;
      flag.fillStyle(i%2?light:GOLD,.9*Math.sin(a*Math.PI)).fillRect(px,py,3,4);
    }
  }
}
