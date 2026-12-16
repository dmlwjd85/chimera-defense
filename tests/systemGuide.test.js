import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import { createGauntlet, gcfg, rollRewards } from '../src/logic/gauntlet.js';
import { currentTopic, guideStatus, sections, topics } from '../src/logic/systemGuide.js';

const data = loadData();
const config = gcfg(data);
function setup() {
  const s = createGauntlet(data,'forest-1',17);
  s.phase = 'regroup';
  s.prelude = false;
  s.enc = 2;
  s.offer = rollRewards(s,data);
  return s;
}

test('every topic has a unique tab, three steps and a valid related page', () => {
  const ids = sections.flatMap(([,list]) => list);
  assert.deepEqual([...ids].sort(),Object.keys(topics).sort());
  const s = setup();
  const before = JSON.stringify(s);
  for (const [id,[title,heading,steps,tip,next]] of Object.entries(topics)) {
    assert.equal(steps.length,3);
    assert.ok(title && heading && tip && steps.every(Boolean));
    assert.ok(topics[next] && next !== id);
    for (const ctx of [{},{data},{s,data,config,save:{}}]) {
      const status = guideStatus(id,ctx);
      if (status !== undefined) assert.doesNotMatch(status,/undefined|NaN|null/);
    }
  }
  assert.equal(JSON.stringify(s),before);
});

test('the default page follows preparation, chosen reward, gate and warning', () => {
  const s = setup();
  assert.equal(currentTopic(), 'start');
  assert.equal(currentTopic({...s,prelude:true}),'formation');
  assert.equal(currentTopic(s),'reward');
  assert.equal(currentTopic(s,'food'),'food');
  assert.equal(currentTopic(s,'globe'),'draft');
  assert.equal(currentTopic(s,'relic'),'relic');
  s.enc = s.plan.length-1;
  assert.equal(currentTopic(s),'forge');
  assert.match(guideStatus('forge',{s,data}),/아직/);
  assert.match(guideStatus('forge',{s,data,tutorial:{regroups:4}}),/다섯/);
  s.phase = 'fight';
  s.ward = {left:2};
  assert.equal(currentTopic(s),'ward');
  assert.match(guideStatus('ward',{s,data}),/2겹/);
  s.bossWarn = {name:'강타',uids:[s.field[0].uid]};
  assert.equal(currentTopic(s),'boss');
});

test('boss help uses current marks, excludes shields and shows actual charges', () => {
  const s = setup();
  s.phase = 'fight';
  s.raidBoss = 'boss';
  s.taps = 1;
  s.time = 2;
  const [a,b] = s.field;
  a.nick = '첫 표적';
  b.nick = '보호중';
  b.shieldT = 4;
  s.bossWarn = {name:'강타',uids:[a.uid,b.uid]};
  const status = () => guideStatus('boss',{s,data});
  assert.match(status(),/첫 표적/);
  assert.doesNotMatch(status(),/보호중/);
  assert.ok(status().includes((data.raid.common.tapShieldBoss-1)+'회'));
  a.shieldT = 4;
  assert.match(status(),/모두 보호/);
});

test('slime guide follows the selected unit and the actual memory restrictions', () => {
  const s = setup();
  const unit = {kind:'weak',nick:'선택',hp:30,slimeGrow:1,slimeRole:'guard'};
  s.bench = [{...unit,nick:'다른 친구'},unit];
  const text = () => guideStatus('memory',{s,data,unit});
  assert.match(text(),/선택.*1 \/ 2승/);
  assert.match(guideStatus('slime',{s,data,unit}),/수호형.*30%.*20%.*12%/);
  unit.slimeGrow = 2;
  assert.match(text(),/사용 가능/);
  s.slimeMemory = 'dog';
  assert.ok(text().includes(data.unitById.dog.name));
  delete s.slimeMemory;
  s.field = [unit]; s.bench = [];
  assert.match(text(),/다른 동물/);
  s.duel = {};
  assert.match(text(),/대결/);
});
