import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadData } from './helpers.js';
import { makeUnit } from '../src/logic/battle.js';
import { defaultSave, settleRun, battleOptions } from '../src/logic/meta.js';
import { activeBonds, tileDistance } from '../src/logic/mods.js';
import { achValue } from '../src/logic/achievements.js';
import { createGauntlet, refreshMods, startEncounter, tickGauntlet, statLine } from '../src/logic/gauntlet.js';
import { snapshotRun, restoreRun } from '../src/logic/runSave.js';
import { guideStatus } from '../src/logic/systemGuide.js';

const data = loadData();
data.achievements=JSON.parse(readFileSync(new URL('../public/data/achievements.json',import.meta.url)));
const award = data.achievements.list.find(a=>a.id==='bonds_3');

function grid(...pairs) {
  const s=createGauntlet(data,'forest-1',25,{prelude:true});
  s.seats.fill(null);
  s.field=pairs.map(([speciesId,seat,stage='adult'])=>{
    const u=makeUnit(s,data,{kind:'base',speciesId,stage,seat});
    s.seats[seat]=u.uid;
    return u;
  });
  return s;
}

test('every codex pair activates in a fight, records once and respects tiles and eligibility',()=>{
  assert.equal(tileDistance(2,3),3);
  assert.equal(tileDistance(0,4),2);
  for (const b of data.lore.bonds) {
    const [a,c]=b.pair;
    const s=grid([a,0],[c,8]);
    const on=()=>activeBonds(s,data).some(row=>row.bond.id===b.id);
    assert.equal(on(),!!b.sameTeam,b.id);
    const other=s.field[1];
    s.seats[8]=null;
    s.seats[other.seat=4]=other.uid;
    assert.ok(on(),b.id);
    other.resting=true;
    assert.ok(!on());
    other.resting=false;
    other.down=true;
    assert.ok(!on());
    other.down=false;
    refreshMods(s,data);
    assert.deepEqual(s.finds.bonds,[],'preview cannot unlock');
    s.prelude=false;
    startEncounter(s,data);
    assert.ok(s.finds.bonds.includes(b.id),b.id);
    startEncounter(s,data);
    assert.equal(s.events.filter(e=>e.type==='bondNew' && e.id===b.id).length,1);
    assert.ok(s.seenBonds.has(b.id));
  }
});

test('an eligible spirit flips the clash even with an ordinary copy in front',()=>{
  const s=grid(['rabbit',0],['tiger',1],['rabbit',2,'spirit']);
  const b=activeBonds(s,data).find(row=>row.bond.id==='scared_rabbit');
  assert.equal(b.bond.kind,'flip');
  assert.equal(b.units.rabbit,s.field[2]);
});

test('a real stat changes when the pair separates and a resting ally gives no bonus',()=>{
  const s=grid(['rabbit',0,'young'],['fox',1]);
  const [rabbit,fox]=s.field;
  refreshMods(s,data);
  const withFox=statLine(rabbit,data).dodge;
  const attack=fox.mods.dmg;
  refreshMods(s,{...data,lore:{...data.lore,bonds:[]}});
  assert.equal(fox.mods.dmg-attack,10);
  s.seats[1]=null;
  s.seats[fox.seat=8]=fox.uid;
  refreshMods(s,data);
  assert.equal(withFox-statLine(rabbit,data).dodge,20);
  fox.resting=true;
  s.seats[8]=null;
  s.seats[fox.seat=1]=fox.uid;
  refreshMods(s,data);
  assert.equal(activeBonds(s,data).length,0);
});

test('progress survives a snapshot, loss, settlement, and replay without awarding twice',()=>{
  const save=defaultSave();
  const s=grid(['dog',0],['bighorn',1],['crow',3],['fox',4],['rabbit',5]);
  s.prelude=false;
  startEncounter(s,data);
  tickGauntlet(s,data,2);
  assert.equal(s.finds.bonds.length,3);
  assert.match(guideStatus('bonds',{s,save,data}),/3\/3/);
  assert.equal(achValue(save,data,award),0);
  const copy=restoreRun(snapshotRun(s),data);
  copy.result='lose';
  const rep=settleRun(save,copy,data);
  assert.equal(achValue(save,data,award),3);
  assert.ok(rep.achievements.includes('bonds_3'));
  assert.deepEqual(save.codex.bonds,rep.newBonds);
  const again=grid(['dog',0],['bighorn',1],['crow',3],['fox',4],['rabbit',5]);
  again.seenBonds=new Set(battleOptions(save,data).seenBonds);
  again.prelude=false;
  startEncounter(again,data);
  assert.equal(again.finds.bonds.length,0);
  again.result='clear';
  const report=settleRun(save,again,data);
  assert.deepEqual(report.newBonds,[]);
  assert.ok(!report.achievements.includes('bonds_3'));
  assert.equal(save.achievements.filter(x=>x==='bonds_3').length,1);
});
