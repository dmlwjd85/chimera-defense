import { nearSpeaker, layoutShout, scheduleCall, layoutCaptions } from './battleMessages.js';
import { careRoute, besidePatient } from './battleLine.js';
import { guardChange } from './animalMotion.js';
import { style } from './ui.js';

const BADGE_MS=1000;      // 노리는 상대 표시를 띄워 두는 시간
const gold=0xffd669, blue=0x7deaff, green=0x76ffc1, red=0xff7381;
const alive=v=>v?.c?.scene && v.c.visible && !v.dying && !v.onBench && v.c.alpha>.3;
const bound=(x,l,h)=>Math.max(l,Math.min(h,x));

// Use the combat clock so that pauses, cut-ins and speed changes keep calls,
// target changes and the response in the same order. No combat RNG here.
export class TeamPlay {
  constructor(scene) {
    this.sc=scene;
    this.flat=scene.add.graphics().setDepth(1459);      // 발밑 고리와 바닥에 긋는 줄(5스테이지에서는 도트 층이 대신 그림)
    this.ink=scene.add.graphics().setDepth(1460);      // 말풍선
    this.badges=new Map();
    this.calls=[];
    this.reset();
  }
  get now(){return this.sc.state.time;}
  reset(){
    this.ink.clear();this.flat.clear();
    for(const o of this.badges.values())o.destroy();
    this.badges.clear();
    for(const c of this.calls)c.label.destroy();
    this.calls=[];
    this.rescue=this.care=this.song=this.visit=null;
    this.targets=new Map();
    this.aims=new Map();
  }
  mark(a,b,color=red,seconds=2.6){
    if(!a||!b)return;
    this.targets.set(a,{b,color,until:this.now+seconds});
    // 머리 위 표시는 노리는 상대가 바뀌는 순간에만 띄우고 1초 뒤 거둠(2026-12-26)
    const t=this.sc.time.now;
    if(this.aims.get(a)?.b!==b)this.aims.set(a,{b,color,until:t+BADGE_MS});
  }
  speak(v,line,color,delay=0,duration=.67,role=false){
    if(!role&&this.sc.state?.rb?.cast)return;   // 큰 예고가 떠 있는 동안에는 잡담을 쉼(한 번에 하나만 보이게)
    if(!v||this.sc.stageFx?.busy)return;   // 필살기 무대가 벌어지는 동안은 말풍선을 쉼
    const label=this.sc.add.text(0,0,line,style(21,'#0c1d36',{fontStyle:'bold'}))
      .setOrigin(.5).setDepth(1462).setVisible(false);
    scheduleCall(this.calls,{v,label,color,start:this.now+delay,end:this.now+delay+duration});
  }
  event(ev){
    const sc=this.sc, u=id=>sc.uViews.get(id), a=u(ev.uid), b=sc.eViews.get(ev.eid);
    switch(ev.type){
      case 'act':
        if(ev.side==='u')this.mark(a,b);
        else this.mark(b,a,ev.pulled?gold:red);
        break;
      case 'diveMark':
        if(ev.side==='e')this.mark(sc.eViews.get(ev.from),u(ev.to));
        else this.mark(u(ev.from),sc.eViews.get(ev.to));
        break;
      case 'helpCall': {
        const victim=u(ev.for);
        if(!a||!b||!victim)break;
        this.rescue={tank:a,enemy:b,victim,at:this.now,until:this.now+2.45};
        this.mark(b,victim);
        this.speak(victim,'도와줘!',green,.15,.64);
        this.speak(a,'지켜줄게!',blue,.34,.5);
        break;
      }
      case 'tauntRoll': {
        const ok=ev.result==='success';
        if(b && this.rescue?.enemy===b) {
          const r=this.rescue;
          Object.assign(r,{roll:this.now,ok});
          // Snapshot both paths at the redirect. Never change the seat map.
          if (ok && alive(r.tank) && alive(r.victim) && !sc.state.clashes?.some(c=>c.uid===r.tank.uid || c.uid===r.victim.uid)) {
            const feet=v=>({x:v.bx??v.c.x,y:v.by??v.c.y});
            r.pair=[feet(r.tank),feet(r.victim)];
          }
        }
        this.speak(a,'나를 봐!',gold,0,.74);
        this.speak(b,ok?'도발 성공':ev.result==='immune'?'도발 면역':'도발 실패',ok?gold:red,.09,.63);
        this.mark(b,ok?a:u(ev.for),ok?gold:red);
        if(a){
          sc.fx.ring(a.c.x,a.c.y+25,gold,1.65,520);
          if(ok&&b)sc.motionFX.protect(b,a,u(ev.for));
        }
        break;
      }
      case 'guard': case 'peel':
        this.mark(b,a,ev.taunt?gold:blue);
        this.speak(a,ev.taunt?'나를 봐!':'내 뒤로!',ev.taunt?gold:blue,0,.4);
        break;
      case 'medicCall': {
        const medic=u(ev.medic);
        if(!medic||!a)break;
        const route=careRoute(medic,a,true,sc.uViews.values());
        this.care={medic,tank:a,dealer:u(ev.dealer),route,at:this.now,until:this.now+1.57};
        this.speak(a,'치료 부탁해!',blue);
        this.speak(medic,route?'지금 갈게!':'치유를 보낼게!',green,.38,.66);
        this.speak(u(ev.dealer),'내가 맡을게!',gold,.84,.6);
        this.mark(medic,a,green,1.59);
        break;
      }
      case 'firstAid': {
        const tank=u(ev.to);
        this.speak(a,'응급처치!',green,0,.5);
        this.speak(tank,'고마워!',blue,.48,.54);
        if(a)sc.aidCast(a,green);
        if(tank&&ev.amt>0)this.deliver(a,tank,()=>sc.healFx(tank,ev.amt));
        break;
      }
      case 'aid':
        if(ev.song||ev.kind==='buff'||ev.kind==='haste')this.music(u(ev.from),ev.to.map(u).filter(Boolean));
        break;
      case 'sig':
        if(ev.kind==='buff')this.music(a,[]);
        break;
    }
  }
  // A patient may move or the medic may be interrupted on the way.
  // Resolve the visual once, at contact or by sending a homing orb.
  deliver(medic,tank,land){
    if(!alive(tank))return;
    if(!alive(medic))return land();
    if(!besidePatient(medic,tank))return this.sc.aidLink(medic,tank,green,land,true);
    const a=medic.c,b=tank.c;
    const pulse=this.sc.add.graphics().setDepth(1598).setPosition((a.x+b.x)/2,(a.y+b.y)/2-34);
    pulse.fillStyle(0x125341,1).fillRect(-7,-19,14,38).fillRect(-19,-7,38,14);
    pulse.fillStyle(0xcaffde,1).fillRect(-4,-16,8,32).fillRect(-16,-4,32,8);
    this.sc.tweens.add({targets:pulse,y:'-=29',alpha:0,duration:520,onComplete:()=>pulse.destroy()});
    this.sc.fx.ring(b.x,b.y+24,green,1.25,340);
    land();
  }
  visitAlly(medic,tank,land){
    if(!alive(medic)||!alive(tank)||medic===tank||this.care||this.visit||this.rescue?.victim===medic)return false;
    if(this.sc.state.clashes?.some(c=>c.uid===medic.uid))return false;
    const route=careRoute(medic,tank,false,this.sc.uViews.values());
    if(!route)return false;
    this.visit={medic,tank,route,at:this.now,land,until:this.now+.92};
    this.mark(medic,tank,green,.92);
    return true;
  }
  music(v,allies){
    if(!v||this.song?.until>this.now)return;
    this.song={v,allies,at:this.now,until:this.now+1.08};
    this.speak(v,'다 같이 힘내!',gold,.21,.78);
    this.sc.fx.burst('note',v.c.x,v.c.y-65,5,gold);
  }
  // Adjust destinations rather than seats, so the normal acceleration,
  // contact reactions, hit areas and camera all follow the same feet.
  home(v,p,enemy,locked,bounds,role,stun) {
    const s=this.sc.state,t=this.now,r=this.rescue,h=this.care??this.visit;
    v.teamFace=0;v.teamRun=false;
    if(s.charging||v.sortie||v.dive||v.dragging||v.dying)return p;
    let {x,y}=p;
    if(stun>0)return p;
    // Keep the take-off point stable for the whole run, including impact.
    if(v.dash && !v.dashBack)return {...p,x:v.bx??x,y:v.by??y};
    const dir=enemy?-1:1;
    const k=t*1.72+(v.uid??v.eRef?.eid??1)*2.41;
    const target=this.targets.get(v)?.b;
    const lane=alive(target)&&!s.hanta?bound(target.c.y-y,-68,68):0, sway=s.hanta?.4:1;      // 한타 전장: 같은 상대 쪽으로 쏠려 겹치지 않게 제자리를 지킴
    if(locked){
      x+=dir*6*Math.sin(k);
      y+=5*Math.sin(k*.7);
    }else if(role==='bruiser'){
      x+=dir*(12+Math.sin(k)*16);
      y+=lane*.23;
    }else if(role==='support'){
      x+=dir*(4+Math.sin(k)*12);
      y+=Math.sin(k*.72)*14*sway;
    }else{
      // Flank the current target. Ranged units keep more room to shoot.
      const advance=role==='skirm'?16:4;
      x+=dir*(advance+Math.sin(k)*18);
      y+=lane*.31+Math.sin(k*.75)*14*sway;
    }
    if(r&&t<r.until&&alive(r.tank)&&alive(r.victim)&&alive(r.enemy)){
      const fleeing=r.roll==null||!r.ok;
      if(v===r.victim&&fleeing){
        x-=86;y+=y>415?-26:26;v.teamFace=t-r.at<.72?-1:1;v.teamRun=true;
      }
      if(v===r.enemy&&!v.dash){
        const dst=fleeing?r.victim:r.tank;
        x=dst.c.x+(fleeing?80:-82);y=dst.c.y+4;
        v.teamFace=dst.c.x < v.c.x ? -1 : 1;v.teamRun=true;
      }
      if(r.pair && !locked && (v===r.tank || v===r.victim)) {
        const tank=v===r.tank;
        const pass=guardChange(r.pair,tank,t-r.roll);
        if(pass) {
          x=pass.x; y=pass.y;
          v.teamFace=tank && r.enemy.c.x>=v.c.x?1:-1;
          v.teamRun=true;
        }
      } else if(v===r.tank&&t-r.at>.4&&(!r.roll||t-r.roll<.74)){
        v.teamFace=r.enemy.c.x < v.c.x ? -1 : 1;
        if(!locked)x=Math.max(x-62,r.victim.c.x+188);
        else y+=bound(r.victim.c.y-y,-19,19);
      }
    }
    if(this.care?.route && v===this.care.dealer && !locked && !v.dash){
      y-=this.care.route.dy*.8;
      x+=12;
    }
    if(h?.route&&v===h.medic&&!locked&&t>h.at+.08&&t<h.until&&alive(h.tank)&&
        !h.tank.dive&&!h.tank.dash&&this.rescue?.victim!==v){
      x=(h.tank.bx??h.tank.c.x)+h.route.dx;
      y=(h.tank.by??h.tank.c.y)+h.route.dy;
      v.teamFace=h.tank.c.x>=v.c.x?1:-1;v.teamRun=true;
    }
    if(this.song?.v===v&&t<this.song.until&&!v.rig?.inst?.set?.cheer){
      const a=(t-this.song.at)*Math.PI*5;
      x+=Math.sin(a)*26;y-=Math.abs(Math.sin(a))*19;
    }
    return {...p,x:bound(x,80,1200),y:bound(y,bounds.min-9,bounds.max)};
  }
  dance(v,body){
    if(this.song?.v!==v||this.now>=this.song.until||v.rig?.inst?.set?.cheer)return;      // 응원 동작 그림이 있으면 그걸로
    const a=(this.now-this.song.at)*Math.PI*5;
    body.angle+=Math.sin(a)*15;body.y-=Math.abs(Math.sin(a))*10;
  }
  update(){
    const sc=this.sc,t=this.now,g=this.flat.clear();this.ink.clear();
    if(sc.state.phase!=='fight'){if(this.calls.length||this.targets.size||this.song||this.visit||this.care||this.rescue)this.reset();return;}
    const r=this.rescue;
    if(r && (t>=r.until||!alive(r.enemy)||!alive(r.victim)||!alive(r.tank)))this.rescue=null;
    if(this.rescue){
      const a=r.enemy.c,b=(r.ok?r.tank:r.victim).c,color=r.ok?gold:red;
      const d=Math.hypot(b.x-a.x,b.y-a.y);
      g.lineStyle(3,color,.92).strokeEllipse(b.x,b.y+32,104,26);
      for(let f=(t*110)%22+20;f<d-36;f+=22){
        const x=a.x+(b.x-a.x)*f/d,y=a.y+32+(b.y-a.y)*f/d;
        g.lineBetween(x,y,x+9*(b.x-a.x)/d,y+9*(b.y-a.y)/d);
      }
    }
    const visit=this.visit;
    if(visit){
      if(visit.land && (t>=visit.at+.67 || (t>=visit.at+.18 && besidePatient(visit.medic,visit.tank)))){
        this.deliver(visit.medic,visit.tank,visit.land);
        visit.land=null;
        visit.until=t+.26;
      }
      if(t>=visit.until)this.visit=null;
    }
    const h=this.care;
    if(h&&t>=h.until)this.care=null;
    if(this.care&&t-h.at>1.05&&alive(h.tank)&&alive(h.medic)&&sc.state.teamwork?.song){
      const {x,y}=h.tank.c;
      g.lineStyle(3,green,.9).strokeEllipse(x,y+32,109,28);
      for(let i=0;i<5;i++){
        const X=x-44+i*22,Y=y+14-((t*138+23*i)%102);
        g.lineBetween(X-5,Y,X+5,Y).lineBetween(X,Y-5,X,Y+5);
      }
    }
    const song=this.song;
    if(song&&t>=song.until)this.song=null;
    if(this.song&&alive(song.v)){
      const {x,y}=song.v.c;
      for(let i=0;i<4;i++){
        const k=((t-song.at)*1.8+i*.25)%1,X=x+(i%2?-1:1)*(40+45*k),Y=y-24-k*80;
        g.fillStyle(gold,1-k*.65).fillEllipse(X,Y,13,9);
        g.lineStyle(3,gold,1-k*.65).lineBetween(X+5,Y,X+5,Y-17).lineBetween(X+5,Y-17,X+14,Y-12);
      }
      for(const q of song.allies)if(alive(q))g.lineStyle(2,gold,.8).strokeEllipse(q.c.x,q.c.y+32,94,23);
    }
    this.labels();
  }
  /** 말풍선을 띄울 머리 높이: 크게 보이는 전투에서는 실제 키만큼 */
  tall(v){return this.sc.big>1&&v.tok?Math.max(86,-(this.sc.headY(v))):86;}
  labels(){
    const t=this.now, ink=this.ink, occupied=this.sc.mid?.busy()??[];
    this.calls=this.calls.filter(c=>{
      if(c.end>t&&alive(c.v))return true;
      c.label.destroy();return false;
    });

    // 기술 이름과 동물 대사도 HUD 및 같은 프레임의 다른 말풍선을 피한다.
    for(const slot of this.sc.shoutSlots??[])layoutShout(slot,occupied);
    for(const c of this.calls){
      c.label.setVisible(false);
      if(t<c.start)continue;
      const v=c.v,w=c.label.width+26;
      const r=nearSpeaker(v.c.x,Math.max(140,v.c.y-this.tall(v)*v.c.scaleY-52),w+6,occupied);
      if(!r)continue;
      occupied.push(r);
      const {x,y}=r;
      ink.fillStyle(0x0a1428,.97).fillRoundedRect(x-w/2-3,y-23,w+6,46,13);
      ink.fillStyle(c.color).fillRoundedRect(x-w/2,y-20,w,40,10).fillTriangle(x-9,y+17,x+9,y+17,bound(v.c.x,x-17,x+17),y+30);
      c.label.setPosition(x,y).setVisible(true);
    }
    layoutCaptions(this.sc,occupied);
    for(const [v,mark] of this.targets){
      const q=mark.b,sprite=q.rig?.view?.sprite;
      let icon=this.badges.get(v);
      if(mark.until<t||!alive(v)||!alive(q)){
        icon?.destroy();this.badges.delete(v);this.targets.delete(v);continue;
      }
      const left=(this.aims.get(v)?.until??0)-this.sc.time.now;
      if(left<=0){if(icon){icon.destroy();this.badges.delete(v);}continue;}
      if(this.sc.state.hanta){icon?.setVisible(false);continue;}      // 한타 전장: 누가 누구를 노리는지 표시는 띄우지 않음(모두 한꺼번에 뒤엉켜 화면이 어지러움)
      const color=mark.color;
      const head=v.c.y-this.tall(v)*v.c.scaleY;
      const r=nearSpeaker(v.c.x,Math.max(128,head),58,occupied,true);
      if(!r){icon?.setVisible(false);continue;}
      occupied.push(r);
      const {x,y}=r;
      if(Math.abs(x-v.c.x)>8 || Math.abs(y-head)>8)ink.lineStyle(2,color,.7).lineBetween(x,y+12,v.c.x,head+24);
      ink.fillStyle(0x091427,.96).fillRoundedRect(x-27,y-15,54,30,14);
      ink.lineStyle(2,color).strokeRoundedRect(x-27,y-15,54,30,14);
      if(color===red||color===gold)ink.strokeCircle(x-14,y,5);
      ink.lineBetween(x-21,y,x-7,y).lineBetween(x-14,y-7,x-14,y+7);
      if(sprite?.texture){
        if(!icon){icon=this.sc.add.image(0,0,sprite.texture.key).setDepth(1461);this.badges.set(v,icon);}
        icon.setTexture(sprite.texture.key,sprite.frame.name).setPosition(x+9,y).setVisible(true);
        icon.setScale(26/Math.max(1,icon.width,icon.height));
      }else{
        icon?.setVisible(false);
        ink.fillStyle(color).fillCircle(x+10,y,6);
      }
    }
  }
}
