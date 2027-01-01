import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { loadData } from './helpers.js';
import { storyPool } from '../src/logic/stageStory.js';
import { storyInvites, inviteNow, specialDraft, storyWaves, draftAdvice, autoReport } from '../src/logic/storyFights.js';
import { createGauntlet, startEncounter, rollRewards, takeReward, buyExtraReward, resumeFlag, enemyLayout, globeOdds, nextPreview, globeAdvice, recommendReward, scoutSeat, fieldMax } from '../src/logic/gauntlet.js';
import { prepareChoices, draftGoal, featured } from '../src/logic/deckChoices.js';
import { restoreRun, snapshotRun } from '../src/logic/runSave.js';
import { setFlag } from '../src/logic/climb.js';
import { coverFor } from '../src/scenes/arrival.js';

const D = loadData();
const run = (id, opts = {}) => createGauntlet(D, id, 171,
  { prelude: true, ...storyPool(D.config.roster.starter, D, id), ...opts });
function reward(s, enc) {
  Object.assign(s, { phase: 'regroup', enc, prelude: false });
  s.offer = rollRewards(s, D);
  prepareChoices(s, D, s.plan[enc-1]);
}

test('노멀 13개 전장의 사연 친구와 실제 성체 후보, 진형, 증원, 보스가 일치한다', () => {
  const names = new Set();
  for (const { id } of D.stages) {
    const s = run(id), hard = run(id, { hard: true });
    const invitations = storyInvites(id, s.storyAnimals);
    assert.deepEqual([...new Set(invitations.map(e=>e.id))].sort(), [...s.storyAnimals].sort());
    assert.equal(s.plan.filter((_, i) => specialDraft({...s, enc:i+1})).length,id==='forest-1'?2:3);
    assert.equal(s.plan.at(-1).ids[0], s.stage.boss);
    assert.equal(s.plan.at(-1).storyFight, undefined);
    assert.ok(!hard.plan.some(p => p.storyFight));
    for (const [i, spec] of s.plan.entries()) {
      if (!spec.storyFight) continue;
      assert.ok(!names.has(spec.storyFight.title));
      names.add(spec.storyFight.title);
      assert.ok(spec.ids.every(k => D.enemyById[k] && !D.enemyById[k].boss));
      if (!spec.storySeats) continue;
      assert.equal(new Set(spec.storySeats).size, spec.ids.length);
      assert.ok(spec.storySeats.every(n => n >= 0 && n < 9));
      const check = run(id);
      check.enc = i;
      assert.deepEqual(enemyLayout(check, D, spec).seats, spec.storySeats);
      assert.ok(nextPreview(check,D).cells);
      startEncounter(check,D);
      assert.equal(check.hanta.waves.length, Number(!!spec.storyFight.reserveAt));
      assert.deepEqual(check.enemies.concat(check.hanta.hold).map(x=>x.id).sort(), [...spec.ids].sort());
    }
    for (const {fight, id: who} of invitations) {
      const t = run(id);
      t.enc = fight-1;
      assert.equal(globeOdds(t,D).find(x=>x.id===who).pct,100);
      reward(t,fight);
      const copy = restoreRun(snapshotRun(t),D);
      assert.equal(inviteNow(copy,D).id,who);
      assert.equal(new Set(copy.offer.globe.map(o=>o.speciesId)).size,3);
      assert.equal(takeReward(copy,D,'globe',0).unit.stage,'adult');
      assert.equal(inviteNow(copy,D),null);
    }
  }
  assert.equal(names.size,27);
});

test('영물 예고는 먹이 비용을 숨기지 않으며 추가 구매에는 성체 특전이 없다',()=>{
  const s = run('forest-2');
  reward(s,2);
  const plan = draftGoal(s,D,'fox',D.config.gauntlet);
  assert.equal(plan.name,'구미호');
  assert.ok(plan.same && plan.cost>0);
  assert.ok(takeReward(s,D,'food',s.field[0].uid).ok);
  s.gold = 999;
  assert.ok(buyExtraReward(s,D).ok);
  assert.ok(!featured(s));
  assert.equal(takeReward(s,D,'globe',0).unit.stage,'young');
});

test('슬라임 기억과 사연 친구는 함께 등장하고, 같은 종도 중복되지 않는다',()=>{
  for(const who of ['fox','dog']){
    const s=run('forest-2');
    s.slimeMemory=who;
    reward(s,2);
    assert.equal(s.offer.globe.find(c=>c.memory).speciesId,who);
    assert.equal(inviteNow(s,D).id,'fox');
    assert.equal(new Set(s.offer.globe.map(c=>c.speciesId)).size,3);
  }
});

test('이미 저장된 판과 일일 도전은 예전 보상 주기와 원래 진형을 유지한다',()=>{
  const ordinary=run('forest-2',{story:[]});
  for (const s of [run('forest-2',{plan:ordinary.plan}),run('forest-2',{daily:{rule:'bare'}}),restoreRun(snapshotRun(ordinary),D)]){
    assert.ok(!s.plan.some(q=>q.storyFight));
    assert.deepEqual(s.plan.map((p,i)=>specialDraft({...s,enc:i+1})?i+1:0).filter(Boolean),[3,6,9]);
  }
  assert.deepEqual(storyWaves({},[{at:.5}]),[{at:.5}]);
});

test('같은 보스 깃발에서 두 번째 재도전에는 영입 기회 한 번만 바뀐다',()=>{
  const s=run('stage-11'), save={};
  reward(s,11);
  setFlag(save,s);
  const first=resumeFlag(save,D),second=resumeFlag(save,D);
  assert.equal(inviteNow(first,D),null);
  assert.ok(inviteNow(second,D));
  assert.deepEqual(first.plan,second.plan);
  assert.ok(takeReward(second,D,'globe',0).ok);
  assert.ok(buyExtraReward(second,D).ok);
  assert.ok(!featured(second));
});

test('첫 로딩은 진행 중인 땅을 우선하고, 업데이트는 용의 원화를 사용한다',()=>{
  const save={stages:{}};
  for (const stage of D.stages) {
    const key=coverFor(save,false);
    assert.equal(key,stage.id+'-intro-3');
    assert.ok(existsSync(new URL('../public/assets/story/'+key+'.webp',import.meta.url)));
    save.stages[stage.id]={cleared:true};
  }
  assert.equal(coverFor({...save,runSave:{stageId:'forest-2'}},false),'forest-2-intro-3');
  assert.equal(coverFor({runSave:{stageId:'../../a'}},false),'forest-1-intro-3');
  assert.equal(coverFor(null,true),'stage-13-outro-1');
});

test('땅속 길에는 덱에 없어도 기존 까마귀가 한 번 돌아오고 찜과 해금 목록은 변하지 않는다',()=>{
  const s=run('stage-11',{pool:['bear','tiger','dog','frog','rabbit','bighorn']});
  const pool=s.pool.slice();
  s.enc=8;
  assert.equal(globeOdds(s,D).find(x=>x.id==='crow').pct,100);
  reward(s,9);
  assert.equal(inviteNow(s,D).id,'crow');
  assert.match(draftAdvice(s,{}),/10%/);
  assert.equal(takeReward(s,D,'globe',0).unit.stats.flyer,true);
  reward(s,10);
  assert.ok(!s.offer.globe.some(c=>c.speciesId==='crow'));
  assert.deepEqual(s.pool,pool);
});

test('성장 기록은 보고 싶을 때 열고 이미 고른 설정은 양쪽 모두 유지한다',()=>{
  const s=run('stage-4');
  assert.equal(autoReport(s,{}),false);
  assert.equal(autoReport(s,{meterAuto:true}),true);
  assert.equal(autoReport(s,{meterAuto:false}),false);
  assert.equal(autoReport(run('stage-4',{hard:true}),{}),true);
  reward(s,3);
  assert.match(draftAdvice(s,{}),/키메라/);
  assert.equal(draftAdvice(s,{stages:{'stage-4':{spiritSeal:true}}}),null);
});

test('성체 영입 추천이 두 화면에서 같고 두더지용 까마귀는 위 샛굴 빈칸으로 바로 출전한다',()=>{
  for (const [id, enc, animal] of [['forest-2',2,'fox'],['stage-11',9,'crow']]) {
    const s=run(id);
    reward(s,enc);
    const i=s.offer.globe.findIndex(c=>c.speciesId===animal);
    assert.ok(i>=0);
    assert.equal(recommendReward(s,D).kind,'globe');
    assert.equal(recommendReward(s,D).index,i);
    assert.equal(globeAdvice(s,D).index,i);
    const seat=scoutSeat(s,D);
    const before=s.seats.slice();
    const {unit}=takeReward(s,D,'globe',i);
    if (animal==='crow') {
      assert.equal(seat,3);
      assert.equal(unit.seat,seat);
      assert.equal(s.seats[seat],unit.uid);
      assert.ok(s.field.includes(unit) && !s.bench.includes(unit));
      before[seat]=unit.uid;
    } else {
      assert.equal(seat,-1);
      assert.ok(s.bench.includes(unit));
    }
    assert.deepEqual(s.seats,before);
    assert.equal(scoutSeat(s,D),-1);
  }
});

test('출전 정원이 차면 까마귀가 대기하고 다른 보상을 고르면 출전 동물이 바뀌지 않는다',()=>{
  const s=run('stage-11');
  reward(s,9);
  const full={...D,config:{...D.config,maxDeployed:s.field.length}};
  assert.equal(fieldMax(s,full),s.field.length);
  assert.equal(scoutSeat(s,full),-1);
  const before=s.seats.slice();
  const {unit}=takeReward(s,full,'globe',0);
  assert.equal(unit.speciesId,'crow');
  assert.ok(s.bench.includes(unit));
  assert.deepEqual(s.seats,before);
  const t=run('stage-11');
  reward(t,9);
  assert.ok(takeReward(t,D,'food',t.field[0].uid).ok);
  assert.equal(scoutSeat(t,D),-1);
  assert.ok(!t.field.some(u=>u.speciesId==='crow'));
});
