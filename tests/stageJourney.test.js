import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import { defaultSave, parseSave, settleRun, unlockCandidates, rosterPool } from '../src/logic/meta.js';
import { challengeLine, journey, mapGuide, nextJourney, sealCount, sealWon } from '../src/logic/stageJourney.js';
import { createGauntlet } from '../src/logic/gauntlet.js';

const D = loadData();
const base = (speciesId,stage='adult') => ({kind:'base',speciesId,stage});
const mix = (...parts) => ({kind:'chimera',parts});
const run = (i, patch={}) => ({ mode:'gauntlet', stage:D.stages[i], field:[], result:'clear', ...patch });

test('13개 동행 배지는 서로 다른 목표이며 일반 승리, 도전 모드, 포기로는 자동 지급되지 않는다', () => {
  const cases = [
    {bossReview:{firstBreak:2}}, {field:[mix('fox','crow')]}, {field:[base('rabbit')]},
    {field:[mix('ant','frog')]}, {field:[{stats:{range:3}},{stats:{range:2}}]},
    {relayRun:{chains:1}}, {field:[{...mix('fox','dog'),practice:2}]}, {downs:5},
    {losses:0}, {bossReview:{firstBreak:12}}, {field:[base('tiger','spirit')]},
    {field:[base('eagle'),mix('fox','dog')]}, {field:[base('snake','spirit'),mix('bear','dog')]},
  ];
  const tasks = new Set();
  for (const [i, st] of D.stages.entries()) {
    const j = journey(D, defaultSave(), st.id);
    assert.ok(j.boss && j.title && j.tip && j.actors.every(a=>a.unit.stageNames.spirit && a.unit.spiritSkill.desc));
    tasks.add(j.task);
    assert.equal(sealWon(run(i)),false);
    const s = run(i,cases[i]);
    assert.equal(sealWon(Object.freeze(s)),true,st.id);
    for (const omit of [{result:'lose'},{special:'daily'},{endless:true},{duel:true},{lesson:'wall'},{quit:true},{mode:'battle'}]) {
      assert.equal(sealWon({...s,...omit}),false);
    }
  }
  assert.equal(tasks.size,13);
  const starters = run(1,{field:[base('fox','young'),base('crow','teen')]});
  assert.equal(sealWon(starters),false);
  assert.match(challengeLine(starters), /0\/2$/);
  starters.field[0].stage='adult';
  assert.match(challengeLine(starters), /1\/2$/);
  assert.equal(sealWon(run(9,{bossReview:{firstBreak:12.01}})),false);
  assert.equal(sealWon(run(1,{field:[base('fox'),{...base('crow'),resting:true}]})),false);
  assert.equal(sealWon(run(11,{field:[mix('eagle','dog')]})),false);
});
test('1편에서 2편으로, 손님과 영구 동물 구분, 마지막에는 다음 버튼 없음', () => {
  const save=defaultSave();
  assert.equal(nextJourney(D,save,'forest-1'),null);
  save.stages['forest-1']={cleared:true};
  const next=nextJourney(D,save,'forest-1');
  assert.equal(next.st.id,'forest-2');
  assert.deepEqual(next.actors.map(a=>a.unit.stageNames.spirit),['구미호','삼족오']);
  assert.deepEqual(next.spells,['응원의 북','덩굴 덫']);
  assert.ok(next.actors.every(a=>!a.guest));
  assert.ok(journey(D,save,'stage-11').actors.every(a=>a.guest));
  save.stages['stage-13']={cleared:true};
  assert.equal(nextJourney(D,save,'stage-13'),null);
  assert.equal(nextJourney(D,save,'missing'),null);
});
test('동행 배지는 저장되고 지도 동행은 덱·영구 영입·다음 해금 후보를 바꾸지 않는다', () => {
  const save=defaultSave(), id='stage-11';
  save.mapGuide='tiger';
  assert.equal(mapGuide(D,save),null);
  const s=createGauntlet(D,id,951,{prelude:true,pool:['dog','fox','crow','tiger','bear','rooster']});
  s.field[0].stage='spirit';
  s.field[0].speciesId='tiger';
  s.result='clear';
  settleRun(save,s,D);
  const pool=rosterPool(save,D), choices=unlockCandidates(save,D), deck=save.deck;
  const read=parseSave(JSON.stringify(save));
  assert.equal(sealCount(D,read),1);
  assert.equal(mapGuide(D,read),'tiger');
  read.mapGuide='bear';
  assert.equal(mapGuide(D,read),'bear');
  assert.deepEqual(rosterPool(read,D),pool);
  assert.deepEqual(unlockCandidates(read,D),choices);
  assert.deepEqual(read.deck,deck);
  read.mapGuide='snake';
  assert.equal(mapGuide(D,read),null);
});

test('선택 도전은 편성 상태를 반영하고 이미 획득한 배지와 일일 도전에서는 숨긴다', () => {
  const s=run(1, {result:null,field:[base('fox')]});
  const save=defaultSave();
  assert.match(challengeLine(s,save),/^선택 도전/);
  s.field.push(base('crow'));
  assert.match(challengeLine(s,save),/^현재 충족/);
  assert.equal(sealWon(s),false);
  assert.equal(challengeLine({...s,special:'daily'},save),null);
  save.stages[s.stage.id]={spiritSeal:true};
  assert.equal(challengeLine(s,save),null);
});
