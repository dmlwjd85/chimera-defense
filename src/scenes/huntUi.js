import { operation } from '../logic/stageTactics.js';
import { orderFor, campaignStage } from '../logic/enemyOrders.js';
import { huntRoster, requiredPrey } from '../logic/predators.js';
import { huntMatch } from '../logic/matchup.js';
import { button, panel, speciesImage, style, titleStyle } from './ui.js';
import { fitLine, openReader } from './readingUi.js';
import { TXT } from './tokens.js';

// Show only targets already revealed by the encounter preview. The map
// opens the same page for its public boss, without a fictitious lineup.
export function showPredators(sc, targets, state = null, loan = null) {
  if (!targets.length) return;
  const d = sc.D;
  const stage=state?.stage ?? d.stages.find(st=>st.boss===targets[0]?.id);
  const plan=(!state || campaignStage(state)) && orderFor(stage?.id);
  const boss=state ? requiredPrey(state) : stage?.boss;
  const title=boss ? '보스전 필수 · 천적 1마리' : '다음 전투의 천적';
  openReader(sc, title + (plan?'   /   '+plan.title:''), (overlay,add) => {
    const pages = targets.map(({id,lanes}) => {
      const foe = d.enemyById[id], list = [];
      const put = (obj,z=104) => {
        add(obj.setDepth(z));
        list.push(obj);
      };
      const txt = (x,y,msg,size,color,width,head=false) => {
        const font = head ? titleStyle : style;
        put(fitLine(overlay.add.text(x,y,msg,font(size,color)).setOrigin(.5),width));
      };
      const rows = huntRoster(state,d,id);
      const place = lanes?.map(i=>['위','가운데','아래'][i]).join(' · ');
      put(panel(overlay,119,170,344,296,{depth:102,tone:'dark',plain:true}),102);
      txt(291,205,foe.name,32,TXT.gold,310,true);
      const key='enemy-'+id;
      if (overlay.textures.exists(key)) {
        const im=overlay.add.image(291,318,key);
        put(im.setScale(164/Math.max(im.width,im.height)));
      } else txt(291,310,foe.flying?'비행 적':foe.boss?'보스':'지상 적',30,TXT.danger,290);
      txt(291,430,place ? place+' 길' : '보스 공략',27,TXT.info,304);
      rows.forEach(({id:species,unit,status,active},i)=>{
        const y=216+i*102;
        const sp=d.unitById[species];
        const who = unit ?? {kind:'base',speciesId:species,stage:'adult'};
        const bonus=huntMatch(who,id,d).hunt;
        put(panel(overlay,482,y-46,670,92,{depth:102,plain:true,tone:'dark',...(active?{stroke:0x72efba}:{})}),102);
        const img=speciesImage(overlay,species,'adult',540,y,76);
        if (img) put(img);
        const name=unit?.kind==='chimera' || unit?.stage==='spirit' ? sp.name+' · '+unit.stats.name : sp.name;
        txt(716,y,name,32,TXT.main,256,true);
        txt(916,y,status || '직접 공격',25,active?TXT.success:TXT.muted,148);
        txt(1070,y,'+'+bonus+'%',34,TXT.jade,136,true);
      });
      const op=!state && operation(stage?.id);
      const tip=op?'노멀 · '+op.name+'   '+op.paths.join(' 또는 '):plan?.detail || '영물·키메라도 천적을 이어받아요. 사냥 효과와 겹치면 큰 값만 적용돼요.';
      txt(640,509,loan ? (loan.swap ? loan.swap.stats.name+' 대신 이번 보스전에만 지원해요.' : '이번 보스전만 빈자리에 합류해요.')+' 내 천적을 쓰려면 닫고 배치해요.' : tip,27,TXT.main,1030);
      if (loan) {
        const label='어린 '+d.unitById[loan.species].name+' 무료 지원으로 출전';
        const call=add(button(overlay,640,601,622,82,label,null,{depth:105,variant:'jade',size:32}));
        let pressed;
        call.zone.on('pointerdown',p=>{pressed=p;});
        call.zone.on('pointerout',()=>{pressed=null;});
        call.zone.on('pointerup',(p,x,y,event)=>{
          if (pressed!==p) return;
          event.stopPropagation();
          overlay.guide?.close();
          sc.time.delayedCall(40,()=>sc.goNext(true,loan.species));
        });
      } else if (targets.length===1) {
        txt(640,595,boss ? '영물·키메라도 천적을 이어받아요. 천적이 선제타를 날려야 승리해요.' :
          '영물·키메라도 천적을 이어받아요. 사냥 효과와 겹치면 큰 값만 적용돼요.',28,TXT.gold,1020);
      }
      return list;
    });
    return { count:pages.length, draw:index=>pages.forEach((page,i)=>page.forEach(o=>o.setVisible(i===index))) };
  });
}
