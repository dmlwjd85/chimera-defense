// 주문마다 다른 시전 박자. 피해 판정은 castG 한 곳에서만 처리한다.
import { vibe } from './feel.js';
import { sfx } from './sfx.js';
const spells={
  meteor:{contact:10,ms:1170,stop:.082,shake:.009,kick:33,zoom:.044},
  chain:{contact:4,ms:1000,stop:.043,shake:.004,kick:17,zoom:.018},
  wall:{contact:5,ms:1400,stop:.059,shake:.006,kick:22,zoom:.027},
};
const key=id=>'mana-'+id;
export function queueImpacts(sc,known) {
  for(const id of known)if(spells[id]&&!sc.textures.exists(key(id)))
    sc.load.spritesheet(key(id),'assets/fx/mana/'+id+'.webp',{frameWidth:320,frameHeight:256});
}
export function hasImpact(sc,id){
  return !!spells[id]&&sc.textures.exists(key(id));
}
export function paintImpact(sc,ev,views){
  const id=ev.id, cfg=spells[id], h=sc.state.hanta,enc=sc.state.enc;
  const active=()=>sc.state.hanta===h&&sc.state.enc===enc&&sc.state.phase==='fight'&&!sc.leaving;
  const group=[...new Set(views)].filter(v=>v.c?.visible).sort((a,b)=>id==='wall'?a.c.y-b.c.y:0);
  if(!group.length||sc.skfx?.motion===false)return;
  const heavy=ev.link||ev.awaken,budget=window.__light?2:3;
  const x=group.reduce((n,v)=>n+v.c.x,0)/group.length;
  const y=group.reduce((n,v)=>n+v.c.y,0)/group.length+32;
  if(id!=='wall'){
    sc.clar?.waitSpell(ev.seq);
    for(const v of group)sc.clar?.posOf('e'+v.eRef?.eid);
  }
  const tracks=[];
  function spawn(v,offset,scale,flip=false){
    const X=v?v.c.x:x,Y=v?v.c.y+32:y;
    const sprite=sc.add.image(X,Y,key(id),0).setOrigin(.5,185/256).setDepth(1598+tracks.length)
      .setScale(scale).setFlipX(flip).setVisible(false);
    tracks.push({sprite,offset,v,struck:false});
  }
  if(id==='meteor'){
    spawn(null,0,heavy?2:1.67);
    if(heavy&&group.length>1)spawn(group.at(-1),157,1.18,true);
  }else{
    group.slice(0,budget).forEach((v,i)=>{
      const scale=id==='wall'?(heavy?1.53:1.28)*(v.c.y<320?.82:1):(heavy?1.88:1.55)*(i===0?1:.74);
      spawn(v,i*(id==='chain'?128:84),scale,!!(i%2));
    });
  }
  const stop=()=>tracks.forEach(({sprite})=>sprite.destroy());
  function strike(track,i){
    if(id==='chain')sc.clar?.spellHit(ev.seq,i===tracks.length-1?null:new Set([track.v.eRef?.eid]));
    else if(id==='meteor')sc.clar?.spellHit(ev.seq);
    const main=i===0;
    const gain=heavy?1.1:1;
    if(main){
      sc.hitStop(cfg.stop*gain,true);
      sc.zoomPunch(cfg.zoom*gain);
      sc.skfx.shake(id==='meteor'?208:112,cfg.shake*gain);
      vibe(id==='meteor'?[24,28,40]:id==='chain'?[11,42,13]:27);
      sfx(id==='chain'?'shatter':'slam');
    }else if(id==='chain'){
      sc.skfx.shake(62,.0028);
      sfx('hit');
    }
    const contacts=id==='meteor'?(main?group:[]):i===tracks.length-1?group.slice(i):[track.v];
    for(const v of contacts)if(v.c?.scene&&!v.dying){
      v.kick={t:0,dur:id==='chain'?.21:.34,px:cfg.kick*gain};
    }
  }
  // 여러 대상을 한 타이머로 관리. 기기가 느려도 맞는 프레임을 건너뛰지 않는다.
  const end=cfg.ms+tracks.at(-1).offset;
  sc.tweens.addCounter({from:0,to:end,duration:end,onComplete:stop,onUpdate:tw=>{
    if(!active()){tw.stop();stop();return;}
    tracks.forEach((track,i)=>{
      const {sprite,offset,v}=track,t=tw.getValue()-offset;
      if(t<0)return;
      if(v?.c?.scene&&!track.struck)sprite.setPosition(v.c.x,v.c.y+32);
      let frame=Math.floor(t*30/cfg.ms);
      if(!track.struck&&frame>=cfg.contact){
        track.struck=true;frame=cfg.contact;strike(track,i);
      }
      sprite.setVisible(frame<30);
      if(frame<30)sprite.setFrame(frame);
    });
  }});
}
