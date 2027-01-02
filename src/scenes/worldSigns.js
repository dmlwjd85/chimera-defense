import { worldStatus } from '../logic/worldBattle.js';
import { titleStyle } from './ui.js';

// 바닥 표식은 전장에, 전황 문구는 이미 있는 전선 안내 자리 안에 둔다.
export class WorldSigns {
  constructor(sc){
    this.sc=sc;
    this.scenery=sc.add.graphics().setDepth(-4);
    this.g=sc.add.graphics().setDepth(43);
    this.mark=sc.add.graphics().setDepth(1490);
    this.status=sc.add.text(640,123,'',titleStyle(24,'#fff2be',{strokeThickness:5}))
      .setDepth(1804).setOrigin(.5).setVisible(false);
  }
  dress(w){
    if(w===this.w)return;
    this.w=w;
    const g=this.scenery.clear();
    if(!w||w==='normal')return;
    if(w==='hard'){
      g.fillStyle(0x9c2510,.18).fillRect(0,0,1280,303);
      for(const x of [140,198,1079,1137]){
        const y=x===140||x===1137?210:181;
        g.fillStyle(0x1c1020).fillRect(x-3,y,7,158);
        g.fillStyle(0xffd489).fillTriangle(x-7,y,x,y-19,x+7,y);
        g.fillStyle(0x7a182c).fillRect(x+3,y+3,41,65).fillTriangle(x+3,y+68,x+23,y+58,x+3,y+85)
          .fillTriangle(x+23,y+58,x+44,y+68,x+44,y+85);
        g.fillStyle(0xffc463).fillRect(x+3,y+7,41,3).fillTriangle(x+24,y+19,x+36,y+46,x+12,y+46);
      }
    }else if(w==='hardcore'){
      g.fillStyle(0x063957,.28).fillRect(0,0,1280,622);
      for(let i=0;i<64;i++){
        const x=(i*397)%1320-40,y=558+(i*109)%88;
        g.fillStyle(i%3?0x5edfff:0x2376a1,.46).fillRect(x,y,18+(i%5)*14,3);
      }
      for(const x of [150,1110])g.fillStyle(0x88f1ff,.12).fillCircle(x,249,59).fillStyle(0xdfffff,.56).fillCircle(x,249,10);
    }else{
      g.fillStyle(0x281b5e,.27).fillRect(0,0,1280,309);
      let prev;
      for(let i=0;i<13;i++){
        const x=48+i*98,y=216+Math.round(44*Math.cos(i*1.74));
        if(prev)g.lineStyle(2,0xffda95,.43).lineBetween(...prev,x,y);
        g.fillStyle(0xffbb54,.16).fillCircle(x,y,14).fillStyle(0xffeda6,.92).fillCircle(x,y,i%3?3:6);
        prev=[x,y];
      }
    }
  }
  update(s,t,visible){
    this.dress(s.world?.w);
    const {g,mark,status,sc}=this, f=s.worldFight, m=s.world;
    const show=visible&&!!m;
    if(!show){
      if(this.was){g.clear();mark.clear();status.setVisible(false);this.was=false;}
      return;
    }
    this.was=true;
    const step=Math.floor(t*15);
    if(this.step===step)return;
    this.step=step;g.clear();mark.clear();
    const info=worldStatus(s,sc.registry.get('T')??(k=>k));
    const boss=s.enemies.some(e=>e.boss&&e.hp>0);
    const label=(s.council?'6 대 3  ·  '+s.council.defeats+'/3  ':'')+info;
    status.setVisible(!!label&&boss&&!s.bossWarn&&!sc.hantaStage?.word?.alpha);
    if(status.text!==label)status.setText(label).setScale(Math.min(1,463/Math.max(1,status.width)));
    if(!f)return;
    if(f.herald!=null&&f.rally===null){
      const v=sc.eViews.get(f.herald);
      if(!v?.c.visible)return;
      const x=v.c.x+28,y=v.c.y-52;
      mark.fillStyle(0x24101b).fillRect(x-3,y-38,6,47)
        .fillStyle(0xffdf89).fillRect(x-1,y-36,2,44)
        .fillStyle(0xffd472).fillTriangle(x,y-38,x+41,y-26,x,y-7)
        .fillStyle(0xb41c32).fillTriangle(x+2,y-34,x+34,y-26,x+2,y-12);
      g.lineStyle(3,0xffb46d,.8).strokeEllipse(v.c.x,v.c.y+21,103,23);
    }
    if(f.tides){
      const time=s.encTime,tide=f.tides.find(([start,end])=>start-time<=5&&time<end);
      if(!tide)return;
      const [a,b,row]=tide,y=[354,453,541][row],filled=time>=a;
      g.fillStyle(filled?0x0878a5:0xd0bb77,filled?.47:.18).fillRoundedRect(243,y-13,792,48,23);
      for(let i=0;i<22;i++){
        const x=254+i*35+(filled?Math.floor(t*28)%28:0);
        g.fillStyle(filled?0x87f6ff:0xffd673,.77).fillRect(x,y+Math.round(4*Math.sin(t*4+i)),22,3);
      }
      g.fillStyle(filled?0xb4fbff:0xffd878,.7).fillRect(245,y+31,790*(filled?(b-time)/(b-a):1-(a-time)/5),3);
    }
    if(f.links){
      const ids=f.joined??f.links.filter(a=>a&&s.time-a.t<=5).map(a=>a.uid);
      const views=ids.map(uid=>sc.uViews.get(uid)?.c).filter(v=>v?.visible);
      const a=views[0],b=views[1];
      if(a&&b)g.lineStyle(3,0xffd981,.83).lineBetween(a.x,a.y+21,b.x,b.y+21);
      for(const v of views)g.lineStyle(3,0xffe69a,.89).strokeEllipse(v.x,v.y+22,88,24);
    }
  }
}
