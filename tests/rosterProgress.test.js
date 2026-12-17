import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import { createGauntlet } from '../src/logic/gauntlet.js';
import { defaultSave, rosterPool, unlockGauge, pickUnlock, unlockCandidates, settleRun } from '../src/logic/meta.js';
import { guideStatus } from '../src/logic/systemGuide.js';

const data=loadData();
function clear(save, index, opts={}) {
  const s=createGauntlet(data,data.stages[index].id,19,opts);
  s.result='clear';
  s.enc=s.plan.length-1;
  s.time=120;
  return settleRun(save,s,data).gauge;
}
function claim(save) {
  while (unlockGauge(save,data).pending) {
    const [id]=unlockCandidates(save,data);
    assert.ok(pickUnlock(save,data,id).ok);
  }
  return rosterPool(save,data).length;
}

test('normal repeats bank choices, only distinct hard and hardcore clears release them', () => {
  const save=defaultSave();
  for (let i=0;i<30;i++) clear(save,i%data.stages.length);
  assert.equal(claim(save),8);
  assert.deepEqual(unlockCandidates(save,data),[]);
  assert.equal(pickUnlock(save,data,'wolf').reason,'difficulty');
  assert.equal(unlockGauge(save,data).held,8);
  assert.equal(save.unlockGauge.pts,0);
  assert.equal(clear(save,0,{hard:true}).pending,1);
  assert.equal(claim(save),9);
  assert.equal(clear(save,0,{hard:true}).pending,0);
  for (let i=1;i<data.stages.length;i++) clear(save,i,{hard:true});
  assert.equal(claim(save),12);
  for (let i=0;i<7;i++) {
    clear(save,i,{tier:'hardcore'});
    assert.equal(claim(save),13+Math.floor(i/2));
  }
  assert.equal(unlockGauge(save,data).held,0);
  assert.equal(clear(save,7,{tier:'hardcore'}).gain,0);
  assert.equal(rosterPool(save,data).length,16);
});

test('existing friends stay, including legacy star saves, and help never writes a migration', () => {
  const save=defaultSave();
  for (const st of data.stages) save.stages[st.id]={cleared:true,stars:3};
  const before=JSON.stringify(save);
  assert.match(guideStatus('unlock',{save,data}),/16/);
  assert.equal(JSON.stringify(save),before);
  assert.equal(rosterPool(save,data).length,16);
  save.unlockedAnimals=save.unlockedAnimals.slice(0,6);
  save.unlockGauge={pending:1,level:7,pts:15};
  save.stages.other={hard:true,hardcore:true};
  assert.equal(claim(save),12);
  assert.equal(unlockGauge(save,data).progress.hard,0);
  assert.equal(unlockGauge(save,data).held,1);
  assert.match(guideStatus('unlock',{save,data}),/하드코어/);
});

test('a loss, daily and endless runs do not unlock campaign slots', () => {
  const save=defaultSave();
  const s=createGauntlet(data,'forest-1',42,{tier:'hardcore'});
  s.result='lose';
  settleRun(save,s,data);
  clear(save,0,{endless:true,hard:true});
  clear(save,1,{daily:{rule:'fog',day:'day1'},hard:true});
  assert.equal(unlockGauge(save,data).progress.limit,2);
});
