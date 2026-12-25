import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import { advanceLine, battleShare, lineX, followBreakthrough, careRoute, besidePatient, facing, toward, wallSites, rampart } from '../src/scenes/battleLine.js';
import { pursuit, followDash } from '../src/scenes/frontline.js';
import { dashPlan } from '../src/logic/dashMotion.js';

const unit=hp=>({hp,maxHp:100});
const fight=(u,e,push=0)=>({phase:'fight',field:[unit(u),{...unit(1),resting:true}],enemies:[unit(e)],clashes:[{push}]});

test('전황 게이지의 우세 방향을 따라 두 대열 모두 이동하고, 반전 시 서서히 돌아온다',()=>{
  const a=fight(90,30,.3),b=fight(30,90,-.3);
  assert.equal(battleShare(a),.75);
  for(const fps of [30,60,120]){
    let shift=0;
    for(let i=0;i<fps*3;i++){
      const x=advanceLine(shift,a,1/fps);
      assert.ok(x>=shift && x-shift<=128/fps+1e-6);
      shift=x;
    }
    assert.ok(shift>165);
    for(const x of [320,455,598,682,825,960]){
      assert.ok(lineX(x,shift)>x);
      assert.ok(lineX(x,-shift)<x);
    }
    assert.equal(advanceLine(shift,b,0),shift);
    for(let i=0;i<fps*5;i++)shift=advanceLine(shift,b,1/fps);
    assert.ok(shift< -165);
    assert.equal(advanceLine(shift,{...a,phase:'regroup'},.05),0);
    assert.equal(advanceLine(shift,{...a,charging:true},.05),0);
  }
});
test('힘싸움은 전열에 반영하되 양측 전열의 간격과 서열은 보존한다',()=>{
  assert.ok(advanceLine(0,fight(100,100,.56),.1)>0);
  assert.ok(advanceLine(0,fight(100,100,-.56),.1)<0);
  for(let shift=-204;shift<=204;shift+=4){
    const xs=[260,394,598,682,886,1020].map(x=>lineX(x,shift));
    assert.equal(xs[3]-xs[2],84);
    assert.ok(xs.every((x,i)=>x>120&&x<1160&&(!i||x>xs[i-1])));
  }
});
test('전진 중인 양 진영의 후열은 선봉을 따르되 혼자 침투한 동물은 추격하지 않는다',()=>{
  for(const side of ['u','e']){
    const dir=side==='u'?1:-1;
    const front={side,x:640+dir*150,y:400,leading:true,special:true};
    const rear={side,x:640-dir*250,y:400};
    const raider={side,x:640+dir*340,y:400,special:true};
    followBreakthrough([rear,raider],side);
    assert.equal(rear.x,640-dir*250);
    followBreakthrough([front,rear,raider],side);
    assert.equal(dir*(front.x-rear.x),190);
    assert.equal(raider.x,640+dir*340);
  }
});
test('힘겨루기 중에도 전열과 원딜·치유사가 함께 밀고 들어가고 제일 가까운 줄을 따른다',()=>{
  for(const side of ['u','e'])for(const ahead of [-200,0,200]){
    const dir=side==='u'?1:-1, shift=ahead*dir;
    const row=(dist,y)=>({side,x:lineX(640-dir*dist,shift),y});
    const a={...row(35,296),clash:true,special:true};
    const b={...row(85,500),clash:true,special:true};
    const fox=row(160,296),medic=row(240,296),other=row(240,500);
    const previous=medic.x;
    followBreakthrough([a,b,fox,medic,other],side,shift);
    assert.equal((medic.x-previous)*dir,25);
    assert.equal((medic.x-other.x)*dir,50);
    assert.ok((a.x-fox.x)*dir>0 && (fox.x-medic.x)*dir>0);
    assert.ok(Math.abs(a.x-medic.x)<190);
  }
});
test('치료 거리는 발로 잰다. 가까우면 옆으로 접근하고 위급하면 더 먼 곳까지 뛰며 돌진은 따라가지 않는다',()=>{
  const a={bx:410,by:410,c:{x:90,y:80}},b={bx:574,by:420,c:{x:1000,y:120}};
  const route=careRoute(a,b,false);
  assert.ok(route.dx<0&&route.dy>=44);
  assert.equal(besidePatient(a,b),false);
  assert.ok(besidePatient({...a,bx:b.bx+route.dx,by:b.by+route.dy},b));
  const ally={bx:b.bx+route.dx,by:b.by+route.dy,c:{visible:true}};
  assert.equal(careRoute(a,b,true,[ally]).dy,-route.dy);
  assert.equal(careRoute({...a,bx:350},b,false),null);
  assert.ok(careRoute({...a,bx:350},b,true));
  assert.equal(careRoute({...a,bx:200},b,true),null);
  assert.equal(careRoute(a,{...b,dive:{}},true),null);
  assert.equal(careRoute({...a,uRef:{stunLeft:1}},b,true),null);
});
test('양쪽에서 오는 적을 엄호할 때 아군과 공격자 사이에 서고 방패 방향은 현재 얼굴을 따른다',()=>{
  const ally={bx:500,by:435,c:{x:500,y:435,scene:{},visible:true}};
  for(const sign of [-1,1]){
    const tank={uid:1,bx:590,by:425,c:{x:590,y:425},facing:sign,face:-sign};
    const side=toward(ally.c.x,500+sign*120);
    const d=pursuit(dashPlan(0,0),ally,tank,true,side);
    for(let i=0;i<50;i++)followDash(tank,d,1/60);
    assert.ok(Math.abs(tank.bx+d.dx-(500+sign*52))<.01);
    assert.equal(facing(tank),sign);
    assert.equal(d.coverSide,sign);
  }
});
const view=(x,y)=>({bx:x,by:y,c:{visible:true,x:x+21,y:y-42}});
test('13개 전장에서 황금 벽은 교전 상대 발 사이에 서고, 기둥은 모두 지면에 닿는다',()=>{
  const {battlefield:BF,stages}=loadData();
  assert.equal(stages.length,13);
  for(const stage of stages){
    const art=stage.art??stage.id;
    const a=view(803,340),b=view(897,340),uViews=new Map([[1,a]]),eViews=new Map([[3,b]]);
    const sc={BF,art,uViews,eViews,state:{clashes:[{uid:1,eid:3}]}};
    for(const y of [340,452,536]){
      a.by=b.by=y;
      const [site]=wallSites(sc);
      assert.equal(site.x,850);
      for(const p of rampart(site)){
        assert.ok(p.y>=BF.ground[art]&&p.y<=BF.feetBottom);
        assert.ok(p.h<80);
      }
    }
    a.bx=360;b.bx=440;
    assert.equal(wallSites(sc)[0].x,400);
  }
});
test('힘싸움이 풀려도 돌진 딜러나 후열을 따라가지 않고 선봉을 보호한다',()=>{
  const tank={...view(737,450),uid:1,role:'bruiser'};
  const sc={state:{field:[1,2,3].map(uid=>({uid,hp:12})),enemies:[{eid:1,hp:15}]},
    uViews:new Map([[1,tank],[2,view(498,440)],[3,{...view(880,445),dash:{}}]]),
    eViews:new Map([[1,view(823,442)]])};
  assert.equal(wallSites(sc)[0].x,780);
});
