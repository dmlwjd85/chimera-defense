import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import { allRecipes } from '../src/logic/chimeraGrade.js';
import { activeBonds } from '../src/logic/mods.js';
import { CombatClarity } from '../src/scenes/clarity.js';
import { backdrop, climates, motifs, huntingMove, partners, signature, travel } from '../src/scenes/combatStyle.js';
import { dashPlan, dashOffset } from '../src/logic/dashMotion.js';
const D = loadData();

test('each stage has a distinct combat climate and every lineage has an effect', () => {
  const themes = D.stages.map(s => climates[s.art ?? s.id][0]);
  assert.equal(new Set(themes).size, 13);
  const sc = { art: 'forest-2', textures: { exists: () => false } };
  assert.equal(backdrop(sc), 'bg-forest-2');
  sc.textures.exists = () => true;
  assert.equal(backdrop(sc), 'bg-forest-2');
  assert.deepEqual(Object.keys(motifs).sort(), D.units.map(u => u.id).sort());
  assert.equal(new Set(Object.values(motifs).map(([m]) => m)).size, 16);
});

test('every chimera follows its actual casting part, with the other as accent', () => {
  const recipes = allRecipes(D);
  assert.equal(recipes.length, 120);
  for (const { id, parts } of recipes) {
    const unit = { kind: 'chimera', speciesId: id, parts };
    const a = signature(unit, parts[0]), b = signature(unit, parts[1]);
    assert.ok(a.echo && b.echo, id);
    assert.equal(a.echo, b.motion);
    assert.equal(b.echo, a.motion);
    assert.equal(a.accent, b.ink);
    assert.notEqual(a.motion, b.motion);
  }
});

test('개인 필살기는 혼자, 합동 필살기는 실제 추격·합창 참가자만 표시', () => {
  const [hero, fox, fusion] = ['tiger','fox','bear_tiger'].map((speciesId,uid) =>
    ({ uid, speciesId, kind:'base', pos:0, stage:'spirit', hp:10 }));
  Object.assign(fusion, {kind:'chimera', parts:['bear','tiger'], stage:'adult'});
  const state = { field:[hero, fox, fusion] };
  assert.ok(activeBonds(state, D).some(({bond})=>bond.name==='호가호위'));
  const cast = (ev = {type:'act',move:'ult'}) => partners(state, hero, ev);
  assert.deepEqual(cast(), []);
  assert.deepEqual(partners(state,fusion,{type:'act',move:'ult'}), []);
  const clash = {type:'clashUlt', join:[{uid:2,kind:'chase'},{uid:1,kind:'chorus'}]};
  assert.deepEqual(cast(clash).map(p => p.kind), ['chase','chorus']);
  fox.resting = true;
  assert.deepEqual(cast(clash).map(p => p.kind), ['chase']);
  assert.deepEqual(cast(), []);
  assert.equal(cast({...clash,join:[...clash.join,...clash.join,{uid:0,kind:'chase'}]}).length,1);
  fusion.down = true;
  assert.deepEqual(cast(), []);
  assert.deepEqual(cast(clash), []);
});

test('a leap lands at the indicated target and returns to its lane in either direction', () => {
  for (const dx of [-241,241]) {
    const dash = dashPlan(dx, 35, travel({ parts:['eagle','bear'] }, 'fly', dx));
    assert.ok(dashOffset(dash, dash.arrive / 2).oy < 0);
    assert.ok(Math.abs(dashOffset(dash, dash.arrive).oy - 35) < 1e-6);
    assert.equal(dashOffset(dash, dash.arrive).ox, dx);
    assert.ok(Math.abs(dashOffset(dash, 1).ox) < 1e-6);
  }
});

test('cut-in duration preserves pending damage until the attack lands', () => {
  const sc = { time: { now: 100 }, add: { graphics: () => ({ setDepth() {} }) } };
  const hud = new CombatClarity(sc, { hold: { act: 1200 } });
  hud.onEvent({ type: 'act', seq: 12 });
  hud.holds.get(12).rows.push({ side: 'e', id: 1, d: -40 });
  const boss = { hp: 60, maxHp: 100 };
  hud.deferHits(2140);
  assert.equal(hud.holds.get(12).until, 3440);
  assert.equal(hud.frac('e1', boss), 1);
  let shown = 0;
  hud.show = () => shown++;
  hud.release(12);
  hud.release(12);
  assert.equal(shown, 1);
  assert.equal(hud.frac('e1', boss), .6);
});

test('여우·늑대는 첫 공격부터 근접과 발사를 섞고 복귀 중에는 재돌진하지 않는다',()=>{
  for (const [speciesId,style,move] of [['fox','ranged','claw'],['wolf','skirm','bite'],['tiger','skirm','claw']]) {
    const unit={speciesId}, ev={style,move:'a1'};
    assert.deepEqual([0,1,2].map(i=>huntingMove(unit,ev,i,false)),[move,'shot',move]);
    assert.equal(huntingMove({parts:[speciesId,'bear']},{style,move:'a2'},0,false),move);
    assert.equal(huntingMove(unit,ev,2,true),'shot');
    assert.equal(huntingMove(unit,{style,move:'ult'},0,false),null);
    for(const role of ['support','bruiser']) assert.equal(huntingMove(unit,{style:role,move:'a1'},0,false),null);
  }
});
