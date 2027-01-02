// 지도와 정비 화면이 같은 주문책을 쓴다. 전투 중에는 갈래를 바꿀 수 없다.
import { ARTS, NAMES, HUES, TREE, EFFECT, RUNES, LINKS, chapter, runeStage, spellBook, grade,
  selectPath, place, prizeFor, sealPreview, sealed, sealSteps, linkRequired, sealTip, magicWard, pairReady } from '../logic/spellTree.js';
import { spellDef, spellsUnlocked } from '../logic/spells.js';
import { writeSave } from '../logic/meta.js';
import { button, titleStyle } from './ui.js';
import { openReader, fitLine } from './readingUi.js';

const gold='#ffe39d', sky='#92e9ff', white='#f2f5ff', quiet='#bccde6';
const hex=c=>'#'+c.toString(16).padStart(6,'0');
export function grimoire(sc,prize) {
  const S=sc.registry.get('save'),D=sc.D, st=sc.state;
  const known=spellsUnlocked(S,D);
  let id=prize?.id??'meteor';
  let page=prize?.link==null?-1:Math.floor(prize.link/7);
  const goal=st?.spellBook ? chapter(st.world?.w??'normal',st.stage.id):null;
  const seal=st?.spellBook?sealPreview({...st,enc:st.plan.length-1}):null;
  openReader(sc,'마력의 서',(o,add)=>{
    const elements=[];
    function clear(){for(const obj of elements.splice(0))obj.destroy();}
    add({destroy:clear});
    const put=obj=>{elements.push(obj);return obj;};
    const text=(x,y,value,size,width,color=white,center=false)=>{
      const t=put(o.add.text(x,y,value,titleStyle(size,color,{strokeThickness:0})).setOrigin(center?.5:0,.5).setDepth(106));
      return fitLine(t,width);
    };
    const btn=(x,y,w,h,label,cb,v='secondary',size=25)=>put(button(o,x,y,w,h,label,cb,{depth:104,variant:v,size}));
    let failed=false;
    function draw(){
      clear();
      const book=spellBook(S);
      const next=goal??Array.from({length:52},(_,i)=>i+1).find(n=>!book.earned.includes(n));
      const reward=next&&prizeFor(next,D);
      btn(528,103,202,70,'주문 성장',()=>{page=-1;draw();},page<0?'primary':'tab');
      btn(787,103,278,70,'연계기  '+book.earned.filter(x=>x>=39).length+' / 14',()=>{page=0;draw();},page>=0?'primary':'tab');
      if(page>=0){
        text(112,181,'같은 교전에서 14초 안에 순서대로 써요. 첫 연계 한 번만 추가 효과가 나요.',26,1052,sky);
        for(let i=0;i<7;i++){
          const k=page*7+i,[a,b,name,fx]=LINKS[k],y=238+i*50,ready=book.earned.includes(39+k);
          const c=ready?gold:quiet;
          text(110,y,ready?'✦ 사용 가능':place(39+k),23,150,ready?sky:quiet);
          text(272,y,name,26,214,c);
          text(501,y,NAMES[a]+' → '+NAMES[b],24,226,c);
          text(738,y,EFFECT[fx],24,427,ready?white:quiet);
        }
        btn(488,619,270,65,'연계 1 – 7',()=>{page=0;draw();},page===0?'primary':'secondary');
        btn(790,619,270,65,'연계 8 – 14',()=>{page=1;draw();},page===1?'primary':'secondary');
        return;
      }
      const g=put(o.add.graphics().setDepth(102));
      const tint=HUES[ARTS.indexOf(id)];
      g.fillStyle(0x071127,.65).fillRoundedRect(98,159,329,419,18);
      const def=spellDef(D,id),owned=known.includes(id);
      ARTS.forEach((k,i)=>{
        const x=185+i%2*154,y=218+Math.floor(i/2)*97;
        const active=known.includes(k), unlocked=spellDef(D,k).stage;
        const sub=active?'등급 '+grade(book,k):place(chapter('normal',unlocked));
        btn(x,y,141,85,NAMES[k]+'\n'+sub,()=>{id=k;draw();},id===k?'primary':active?'secondary':'ghost',25);
        g.fillStyle(HUES[i],1).fillRoundedRect(x-40,y+41,80,4,2);
      });
      text(455,182,def.icon+' '+def.name+'  ·  '+(owned?'등급 '+grade(book,id):place(chapter('normal',def.stage))+' 완주 시 해금'),32,694,hex(tint));
      text(455,226,def.role+'  ·  '+def.when,25,700);
      g.lineStyle(3,tint,.5).lineBetween(461,283,461,532);
      const set=(k,b)=>{
        const old=S.spellPaths;
        S.spellPaths={...old};
        if(!selectPath(S,id,k,b))return;
        failed=!writeSave(sc.registry.get('storage'),S);
        if(failed)S.spellPaths=old;
        else if(st?.spellBook&&st.phase==='regroup')st.spellBook.choices={...S.spellPaths};
        draw();
      };
      for(const [k,node] of TREE[id].entries()){
        const n=runeStage(id,k),can=book.earned.includes(n)&&owned, y=285+82*k;
        const right=!!((book.choices[id]??0)&(1<<k));
        g.fillStyle(can?tint:0x637794).fillCircle(461,y,8);
        text(484,y-11,RUNES[k],24,103,can?hex(tint):quiet);
        text(484,y+16,can?(k===3?'첫 시전':'한쪽 선택'):place(n),20,129,can?gold:quiet);
        for(let b=0;b<node.length/2;b++){
          const single=k===3, x=single?890:747+b*287, w=single?553:270;
          const picked=can&&(single||right===!!b);
          const action=btn(x,y,w,72,(picked?'✓ ':'')+node[2*b]+'\n'+EFFECT[node[2*b+1]],()=>set(k,b),picked?'jade':'secondary',24);
          if(!can)action.setEnabled(false);
          if(single)action.zone.disableInteractive();
        }
      }
      const line=failed?'저장 공간을 확인해 주세요. 이전 선택을 유지했어요.':
        seal?'보스 봉인  ·  '+seal.need+'등급 이상  ·  '+sealTip(seal):
        reward?place(next)+' 보상  ·  '+reward.name+'   '+reward.desc:'모든 장을 정복했어요. 갈래를 바꿔 새로운 조합을 시험해 보세요.';
      text(640,607,line,26,1068,failed?'#ffb6ad':gold,true);
      text(640,646,linkRequired(seal)?'배운 연계기라면 무엇이든 좋아요. 14초 안에 잇고, 마지막은 다른 주문으로 깨요.':
        st?.tier==='hardcore'?'3등급 이상 주문을 쓰면 7초간 적의 피해 감소 효과가 사라져요.':'각 줄에서 하나씩 골라요. 금화 없이 바꿀 수 있고, 열린 첫 갈래는 바로 적용돼요.',23,1056,quiet,true);
    }
    draw();
    return {count:1,draw};
  });
}

export function magicButton(sc,x,y,w,opts={}){
  return button(sc,x,y,w,opts.h??60,opts.label??'마법 트리',()=>grimoire(sc,opts.reward),
    {depth:opts.depth??50,size:opts.size??26,variant:'jade'});
}
export function magicSetup(sc){
  const s=sc.state;
  if(!s.spellBook)return;
  const ward=sealPreview({...s,enc:s.plan.length-1});
  const n=chapter(s.world?.w??'normal',s.stage.id), gift=prizeFor(n,sc.D);
  const boss=s.plan[s.enc].boss;
  const label=boss&&ward?(linkRequired(ward)?'연계 봉인':'봉인 '+ward.count+'겹'):'마법 트리';
  const reward=boss?{id:ward?.choices[0]}:gift;
  sc.slots.push(s.prelude?
    magicButton(sc,307,87,298,{label,depth:65,size:25,h:46,reward}):
    magicButton(sc,564,138,146,{label,depth:65,size:23,h:46,reward}));
}
export function magicHint(sc,s,fight){
  const t=sc.magicLine;
  if(!t)return;
  let label='',color=gold;
  if(fight&&sealed(s)){
    const q=s.spellSeal;
    const steps=sealSteps(s);
    if(linkRequired(q)){
      const next=steps.find(k=>pairReady(s,k));
      label=next?'연계 → '+NAMES[next]+'  '+Math.ceil(14-(s.time-s.arc.at))+'초':
        '연계 '+q.pairs[0].slice(0,2).map(k=>NAMES[k]).join(' → ')+' + 1';
    }else label='봉인 '+q.left+' · '+steps.map(k=>NAMES[k]).join('/');
  } else if(fight&&s.arc?.last&&!s.arc.link){
    const next=s.spells.find(k=>pairReady(s,k));
    if(next){label='연계 → '+NAMES[next]+' '+Math.ceil(14-(s.time-s.arc.at))+'초';color=sky;}
  }
  if(fight&&!label&&magicWard(s))label='적 피해 감소 35% · '+s.arc.ward+'등급으로 해제';
  t.setVisible(!!label);
  if(label&&t.text!==label)fitLine(t.setText(label).setColor(color),t.limit);
}
export function magicLine(sc){
  const w=1258-sc.manaLeft-(sc.phone?114:148);
  const t=sc.add.text(1258-w*.5,sc.manaText.y-2,'',titleStyle(24,gold,{stroke:'#101324',strokeThickness:5})).setDepth(1803).setOrigin(.5).setVisible(false);
  t.limit=w;return t;
}
