import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import { prepAnimal } from '../src/logic/prepAnimal.js';
import { previewAnimal, statLine, startStance, styleOf } from '../src/logic/gauntlet.js';
import { a2Of } from '../src/logic/moves.js';
import { ultInfo } from '../src/logic/ultimates.js';
import { actionFx, growFx } from '../src/logic/blowTiers.js';
import { jobOfStyle, dutyOf } from '../src/logic/hybrid.js';
const D=loadData();

test('16종 네 단계에서 다음 출전 수치, 기술 해금과 필살기를 표시한다',()=>{
  for (const id of Object.keys(D.unitById)) for (const stage of ['young','teen','adult','spirit']) {
    const u=previewAnimal(D,id,stage), before=structuredClone(u);
    const d=prepAnimal(u,D), stats=statLine({...u,stance:startStance(u)},D);
    assert.equal(d.stats.atk,stats.atk);
    assert.equal(d.stats.maxHp,stats.hp);
    assert.equal(d.rows[0][2]==='성장기 해금',stage==='young');
    assert.equal(d.rows.at(-1)[1],ultInfo(D,id).name);
    assert.doesNotMatch(JSON.stringify(d.rows),/undefined|null|NaN/);
    assert.deepEqual(u,before);
  }
});

test('모든 키메라의 부모, 주·보조 역할, 강타, 필살기는 태세에 맞고 차례를 소비하지 않는다',()=>{
  for (const id of Object.keys(D.recipeById)) {
    const u=previewAnimal(D,id,'chimera');
    for (const pref of [null,...u.stats.jobs]) {
      u.prefStance=pref;
      const before=structuredClone(u);
      const d=prepAnimal(u,D), job=jobOfStyle(styleOf(d.u)), duty=dutyOf(u,job);
      assert.equal(d.parents.length,2);
      assert.ok(d.tip);
      assert.equal(d.role.includes('특화'),!duty.side);
      assert.deepEqual(d.parents.map(x=>x.id),[duty.mainPart,duty.sidePart]);
      for (const parent of d.parents) {
        assert.equal(parent.strong,a2Of(u,D.config,parent.id).name);
        assert.equal(parent.ult,ultInfo(D,parent.id).name);
        assert.ok(parent.effect && parent.name && parent.job);
      }
      assert.deepEqual(u,before);
    }
  }
});

test('어린·성장기·성체 필살기만 기존 그림의 절반이다',()=>{
  for (const u of ['young','teen','adult','spirit'].map(stage=>({kind:'base',stage})).concat([
    {kind:'chimera',stage:'adult'},{kind:'weak'},{boss:true},{animal:'fox',animalStage:'young'},
  ])) {
    const table=D.config.gauntlet.fxGrow, old=growFx(u,table);
    const small=u.kind==='base' && u.stage!=='spirit' || u.animal==='fox';
    assert.equal(actionFx(u,table,'ult'),old*(small?.5:1));
    for(const move of ['a1','a2','el','skill']) assert.equal(actionFx(u,table,move),old);
  }
});
