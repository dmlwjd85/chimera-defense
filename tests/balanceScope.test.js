import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import { previewStats, createGauntlet, castG, colOf, baseStyle } from '../src/logic/gauntlet.js';
import { roleFromStyle } from '../src/logic/formation.js';
import { effDamage } from '../src/logic/mods.js';

const D = loadData();
test('성체의 기본 한 방은 딜러 > 탱커 > 서포터, 최상위 영물까지 성장한다', () => {
  const damage = {dealer: [], bruiser: [], support: []};
  for (const sp of D.units) {
    const role = roleFromStyle(baseStyle({kind:'base', speciesId:sp.id, stats:sp}));
    const hit = previewStats(D, sp.id, 'adult').atk;
    damage[role].push(hit);
    const growth = ['young','teen','adult'].map(stage => previewStats(D,sp.id,stage).atk);
    for (let g=1;g<=5;g++) growth.push(previewStats(D,sp.id,'spirit',null,g).atk);
    assert.ok(growth.every((v,i) => i===0 || v > growth[i-1]), sp.id + ' ' + growth);
    assert.ok(growth.at(-1) <= 250);
  }
  assert.ok(Math.min(...damage.dealer) > Math.max(...damage.bruiser));
  assert.ok(Math.min(...damage.bruiser) > Math.max(...damage.support));
  assert.ok(Math.max(...damage.dealer) <= 145);
  assert.ok(previewStats(D,'bear','adult','deal').atk > previewStats(D,'tiger','adult','tank').atk);
});

test('키메라의 등급별 공격력은 오르고 최고 등급 기본 공격력은 280 이하', () => {
  for (const r of [...D.recipes,...D.crossRecipes]) {
    const a = previewStats(D,r.id,'chimera',null,1).atk;
    const b = previewStats(D,r.id,'chimera',null,5).atk;
    assert.ok(b > a && b <= 280, r.id);
  }
});

test('공격 보정은 40%를 넘는 부분만 절반으로 적용', () => {
  const u = {stats:{damage:100}, bonusKnee:40, mods:{dmg:80}};
  assert.equal(effDamage(u),160);
  u.mods.dmg = -10;
  assert.equal(effDamage(u),90);
});

test('별똥별 범위는 앞열과 가운데열을 따로 전달하고 대상이 없는 열을 칠하지 않는다', () => {
  const s = createGauntlet(D,'forest-1',17,{spells:['meteor']});
  s.mana = 100;
  s.enemies.forEach((e,i) => { e.seat = i*3; });
  assert.ok(castG(s,D,'meteor').ok);
  const ev = s.events.find(e => e.type === 'spell');
  assert.deepEqual(ev.areas.flatMap(a => a.ids),ev.hits.map(h => h.eid));
  for (const a of ev.areas) {
    assert.equal(a.shape,'column');
    assert.equal(new Set(a.ids.map(id => colOf(s.enemies.find(e => e.eid === id).seat))).size,1);
  }
});
