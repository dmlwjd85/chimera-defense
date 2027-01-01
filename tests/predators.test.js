import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import { huntMode, huntRoster, predatorIds, predatorOf, visibleFoes } from '../src/logic/predators.js';
import { huntMatch, foodChain } from '../src/logic/matchup.js';
import { createGauntlet, tickGauntlet, nextPreview, reachesAir } from '../src/logic/gauntlet.js';

const D = loadData();
const base = (speciesId,stage='adult')=>({kind:'base',speciesId,stage,hp:1,stats:D.unitById[speciesId]});
const mix = (...parts)=>({kind:'chimera',parts,hp:1,stats:{range:1}});
const plan = ids=>[{ids}];

test('모든 적에게 서로 다른 천적 셋, 기본 동물 하나 이상, 비행 적은 대공 가능한 천적만',()=>{
  const named = new Set();
  for (const {id,flying,boss} of Object.values(D.enemyById)) {
    const ids=predatorIds(id);
    assert.equal(new Set(ids).size,3,id);
    assert.ok(ids.some(k=>D.config.roster.starter.includes(k)),id);
    for (const k of ids) {
      const u=base(k);
      assert.ok(u.stats,k);
      named.add(k);
      if (flying) assert.ok(reachesAir(u),k+' / '+id);
      const h=huntMatch(u,id,D);
      assert.equal(h.mult,Math.max(foodChain(u,id,D).mult,boss?1.12:1.2));
      assert.equal(h.hunt,Math.round((h.mult-1)*100));
      assert.equal(huntMatch(base(k,'spirit'),id,D).hunt,h.hunt);
    }
  }
  assert.deepEqual([...named].sort(),D.units.map(u=>u.id).sort());
});

test('도깨비와 방패병은 움직임이 같아도 천적이 다르고 보스는 별도 배수를 쓴다',()=>{
  const u=base('dog');
  assert.equal(huntMatch(u,'normal',D).mult,1.2);
  assert.equal(huntMatch(u,'burr',D).mult,1);
  assert.equal(huntMatch(base('bighorn'),'burr',D).mult,1.2);
  assert.equal(huntMatch(base('crow'),'boss_bat',D).mult,1.12);
  assert.equal(huntMatch(base('snake'),'destroyer',D).hunt,12);
  assert.equal(huntMatch(base('rabbit','young'),'fast',D).tag,'fear');
});

test('두 재료의 천적과 기존 사냥은 겹쳐도 최대 한 번, 슬라임과 동행은 새 보너스 제외',()=>{
  const u=mix('dog','eagle');
  assert.equal(huntMatch(u,'fast',D).mult,1.35);
  assert.equal(huntMatch(u,'boss_boar',D).hunt,12);
  assert.equal(huntMatch(u,'normal',D).hunt,20);
  assert.equal(huntMatch(mix('crow','fox'),'boss_bat',D).mult,1.12);
  assert.equal(predatorOf({...u,kind:'weak'},'normal'),null);
  assert.equal(predatorOf({...base('dog'),companion:true},'normal'),null);
  assert.deepEqual(huntMatch(base('dog'),'normal',D,false),foodChain(base('dog'),'normal',D));
  assert.ok(!huntMode({mode:'gauntlet',duel:true}));
  assert.ok(!huntMode({mode:'gauntlet',lesson:true}));
});

test('적 안내는 실제 정찰 정보만 사용하고 안개·하드 후열과 완전히 숨긴 적을 누설하지 않는다',()=>{
  for (const [id,opts] of [['stage-8',{}],['stage-4',{hard:true}],['stage-7',{tier:'hardcore'}]]) {
    const s=createGauntlet(D,id,9,{prelude:true,plan:plan(['normal','tough','ghost','healer','bat','zombie']),...opts});
    const p=nextPreview(s,D);
    const seen=visibleFoes(p,D);
    assert.ok(seen.length<6);
    if (opts.tier) assert.deepEqual(seen,[]);
    else {
      assert.ok(seen.length>0);
      assert.deepEqual(seen.map(x=>x.id).sort(),p.cells.flatMap(c=>c?.id?[c.id]:[]).sort());
    }
  }
  const cells=[{id:'normal'},null,{id:'normal'},{id:'boss_boar'}];
  assert.deepEqual(visibleFoes({cells},D),[{id:'boss_boar',lanes:[0]},{id:'normal',lanes:[0,2]}]);
});

test('천적 안내에서 현재 출전, 대기, 부상과 대공 불가를 구별한다',()=>{
  const s={field:[mix('fox','dog'),{...base('eagle'),resting:true}],bench:[base('crow'),null]};
  const rows=huntRoster(s,D,'boss_bat');
  const status=id=>rows.find(r=>r.id===id).status;
  assert.equal(status('fox'),'공중 공격 불가');
  assert.equal(status('crow'),'대기석');
  assert.equal(status('eagle'),'치료 필요');
  s.field[0].stats.range=3;
  assert.equal(huntRoster(s,D,'boss_bat')[0].status,'출전 중');
});

test('실제로 명중한 공격의 대상, 출처와 천적 배율이 체력 기록에 남는다',()=>{
  const s=createGauntlet(D,'forest-1',111,{plan:plan(['normal','normal'])});
  const dog=s.field.find(u=>u.speciesId==='dog');
  for(let i=0; i<300 && s.phase==='fight' && !s.hpLog?.some(r=>r.hunt); i++) tickGauntlet(s,D,.1);
  const row=s.hpLog.find(r=>r.hunt);
  assert.ok(row && row.d<0);
  assert.equal(row.hunt,20);
  assert.equal(row.eff,'prey');
  assert.equal(row.by.id,dog.uid);
  assert.equal(s.enemies.find(e=>e.eid===row.id).id,'normal');
});
