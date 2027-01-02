import { prepAnimal } from '../logic/prepAnimal.js';
import { isTrue } from '../logic/chimeraGrade.js';
import { showAnimalDetail } from './animalDetail.js';
import { button, panel, style, titleStyle, unitToken, speciesImage, hideTip } from './ui.js';
import { fitLine, readDetails } from './readingUi.js';
import { PAL, TXT, RADIUS } from './tokens.js';
import { drawChips } from './kitUi.js';

const Z = 2850;
// 왼쪽 진형을 가리지 않고 오른쪽 작업대만 교체한다. 원래 단추에 터치가 새지 않게 한다.
export function showPrepAnimal(sc, unit, { actions = [], care, swaps, preview = false, manage = false } = {}) {
  sc.prepInspector?.close();
  hideTip(sc);
  const d = prepAnimal(unit, sc.D, sc.state), stats = d.stats;
  const objects = [], add = o => { objects.push(o); return o; };
  const close = () => {
    sc.events.off('shutdown', close);
    sc.input.keyboard?.off('keydown-ESC', close);
    objects.splice(0).forEach(o => o.destroy());
    if (sc.prepInspector?.close === close) sc.prepInspector = null;
  };
  sc.prepInspector = { unit, close };
  sc.events.once('shutdown', close);
  sc.input.keyboard?.on('keydown-ESC', close);
  const text = (x, y, label, size, color, width, align = 0, bold = false) =>
    fitLine(add(sc.add.text(x, y, label, (bold ? titleStyle : style)(size, color)).setOrigin(align, .5).setDepth(Z + 3)), width);
  const btn = (x,y,w,h,label,fn,variant = 'secondary') =>
    add(button(sc,x,y,w,h,label,fn,{ depth:Z+4, variant, size:27 }));
  const more = () => showAnimalDetail(sc, d.u, sc.D, { onSwap: () => { unit.mix = d.u.mix; unit.kitCache = null; }, onClose: () => { if (d.u.mix && sc.prepInspector?.unit === unit && !manage && !swaps && sc.state?.phase === 'regroup') sc.unitMenu(unit); } });
  add(sc.add.rectangle(960,388,640,656,PAL.s0).setInteractive().setDepth(Z));
  add(panel(sc,648,64,624,648,{depth:Z+1,tone:'dark',alpha:1}));
  const g = add(sc.add.graphics().setDepth(Z + 2));
  const box = (x,y,w,h,fill = PAL.s1) => g.fillStyle(fill).fillRoundedRect(x,y,w,h,RADIUS.md);
  const selected = !preview && sc.uViews.get(unit.uid)?.c;
  if (selected) g.lineStyle(4,PAL.gold).strokeEllipse(selected.x,selected.y,104,34);
  box(682,93,88,85,PAL.s2);
  add(unitToken(sc,unit,sc.D).setPosition(726,139).setScale(1.12).setDepth(Z+3));
  text(784,117,(sc.state.star === unit.uid && !preview ? '★ ' : '') + d.name,39,TXT.gold,308,0,true);
  const state = preview ? '예상' : unit.resting || unit.down ? '부상' : d.grade?.name;
  text(784,158,[d.stageLabel,state,d.elem].filter(Boolean).join(' · '),24,TXT.sub,312);
  btn(1180,133,134,68,'닫기 ×',close);
  box(680,191,560,78,PAL.s0);
  const cells = [['체력',stats.hp + '/' + stats.maxHp,TXT.jade],['공격력',stats.atk,TXT.warning],
    ['초당 공격',stats.spd + '회',TXT.main],['사거리',stats.reach + '칸',TXT.info]];
  cells.forEach(([label,value,color],i)=>{
    const x = 765 + i * 133;
    text(x,210,label,21,TXT.sub,120,.5);
    text(x,245,String(value),31,color,i ? 122 : 160,.5,true);
  });
  if (manage) {
    text(690,308,'동물 관리',30,TXT.gold,300,0,true);
    text(1232,308,'보유 금화 ' + sc.state.gold,24,TXT.sub,210,1);
    const step = Math.min(78,280/Math.ceil(actions.length/2));
    actions.forEach(([label,fn,action],i)=>btn(820+i%2*282,335+step*(Math.floor(i/2)+.5),272,step-7,label,()=>{
      close(); fn();
      sc.goldText?.setText('💰 ' + sc.state.gold);
      if (!action && sc.state.phase==='regroup' && !sc.modalOpen && !sc.forgeOpen) sc.unitMenu(unit, true);
    },action==='release'?'danger':'secondary'));
    btn(960,652,550,66,'기술과 역할 보기',()=>sc.unitMenu(unit),'jade');
    return;
  }
  if (d.spec) {
    const label = d.parents.length && d.role.includes('+') ? d.role : d.spec.tag;
    text(688,299,label+' · '+d.spec.title+'  ›',31,TXT.jade,353,0,true);
    add(sc.add.zone(962,318,578,82).setDepth(Z+4).setInteractive({useHandCursor:true}))
      .on('pointerdown',(_p,_x,_y,e)=>{e?.stopPropagation();readDetails(sc,d.name+' · 직업',d.spec.lines);});
  } else text(688,299,d.role,34,TXT.jade,350,0,true);
  text(1231,299,'추천 ' + d.col,26,TXT.gold,190,1,true);
  text(688,338,d.spec?.tip ?? d.tip,25,TXT.main,545);
  if (d.kit) drawChips(sc, sc.D, d.kit, { x:680, y:361, w:566, h:60, depth:Z+2, add });      // 영물·키메라: 스킬셋 여섯 칸
  else d.parents.forEach((a,i)=>{
    const y = 363+i*95;
    box(680,y,560,88);
    const im = speciesImage(sc,a.id,'adult',721,y+41,67);
    if (im) add(im.setDepth(Z+3));
    text(764,y+24,a.name + ' · ' + a.job,27,i?TXT.magic:TXT.info,209,0,true);
    text(1230,y+24,'강타  ' + a.strong,24,TXT.sub,245,1);
    text(764,y+62,a.ult + '  ·  ' + a.effect,25,TXT.main,465);
  });
  if (!d.kit) d.rows.forEach(([label,name,note],i)=>{
    const y = 363+i*63;
    box(680,y,560,57);
    text(695,y+29,label,25,label==='필살기'?TXT.gold:TXT.info,84,0,true);
    text(785,y+29,name,26,TXT.main,note ? 202 : 438,0,true);
    if (note) text(1226,y+29,note,22,TXT.sub,230,1);
  });
  if (swaps) {
    text(687,581,preview ? '누구 대신 출전할까요?' : '교체할 덱 동물 선택',23,TXT.gold,290);
    btn(1143,583,192,52,'자세히',more);
    const w = 560/swaps.length;
    swaps.forEach(({name,choose},i)=>btn(680+w*(i+.5),650,w-5,66,name,()=>{close();choose();},'jade'));
    return;
  }
  const summary = d.parents.length ? (isTrue(d.u) ? '두 부모의 스킬을 모두 쓰는 진키메라예요.' : '자세히에서 칸마다 어느 부모의 스킬을 쓸지 골라요.') :
    '방어 ' + stats.def + '%   ·   회피 ' + stats.dodge + '%';
  text(960,568,summary,24,TXT.title,548,.5);
  if (d.note) text(960,598,d.note,21,TXT.info,550,.5);
  btn(care?749:819,656,care?142:266,66,'자세히',more);
  if (care) btn(947,656,232,66,care[0].split(' (')[0],()=>{
    close(); care[1](); sc.goldText?.setText('💰 '+sc.state.gold);
    if (sc.state.phase==='regroup' && !sc.modalOpen) sc.unitMenu(unit);
  },'jade');
  btn(care?1160:1102,656,care?168:266,66,'동물 관리',()=>sc.unitMenu(unit,true),care?'secondary':'jade');
}
