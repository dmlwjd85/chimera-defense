// 역할별 필살기(브루저=제어·딜러=화려한 딜·서포터=함정/장판/깃발)와 마법 개편 시험
import { beforeUlt, ultEffects, ultImpact } from '../src/logic/ultResult.js';
import { resultLabels } from '../src/scenes/ultReadout.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData, loadRaw } from './helpers.js';
import { buildData } from '../src/logic/data.js';
import { createGauntlet, tickGauntlet, clashUlt, castG, spellBlockG, startEncounter } from '../src/logic/gauntlet.js';
import { unitStats } from '../src/logic/stats.js';
import { isAway } from '../src/logic/ultimates.js';
import { spellWhy, spellCdLeft } from '../src/logic/magic.js';
import { spellCost, spellDef } from '../src/logic/spells.js';

const D = loadData();
const POOL = ['bear', 'tiger', 'rabbit', 'wolf', 'crow'];

/** 그 동물이 필살기를 쓰는 순간까지 돌려 사건을 모음 */
function fireUlt(id, { boss = false, data = D, enemies = null } = {}) {
  const st = createGauntlet(data, 'forest-3', 11, { pool: [id, ...POOL.filter((p) => p !== id)], startUnits: 6 });
  const u = st.field.find((x) => x.speciesId === id);
  u.stage = 'spirit'; u.stats = unitStats(u, data); u.maxHp = u.stats.hp; u.hp = u.maxHp;
  st.enc = 3;
  startEncounter(st, data);
  st.charging = false; st.encTime = 3;
  for (const x of st.field) { x.maxHp *= 3; x.hp = x.maxHp; }
  if (boss) st.enemies[0].boss = true;
  const evs = [];
  u.ultGauge = 200; u.gauge = 1; u.ultGo = true;
  for (let i = 0; i < 80 && !evs.some((e) => e.type === 'ultFx'); i++) { tickGauntlet(st, data, 0.05); evs.push(...st.events.map((e) => ({ ...e }))); st.events.length = 0; u.ultGauge = 200; u.ultGo = true; }   // 2026-12-06 필살기는 톡(ultGo)으로 바로
  st.ultMax = 0;   // 그 뒤로는 아무도 필살기를 또 쓰지 않음(사라지는지·돌아오는지만 봄 — 2026-12-06 까마귀가 빨라져 다른 동물 필살기가 다시 터지던 문제)
  return { st, u, evs, fx: evs.find((e) => e.type === 'ultFx') };
}
const run = (st, secs) => { for (let i = 0; i < secs * 10; i++) { tickGauntlet(st, D, 0.1); st.events.length = 0; } };

test('필살기 표: 모든 종이 units.json 에 있고 역할이 같음', () => {
  const C = D.ultimates, role = Object.fromEntries(D.units.map((x) => [x.id, x.role]));
  assert.ok(C.enabled);
  for (const [id, s] of Object.entries(C.species)) {
    assert.ok(role[id], `${id} 없는 동물`);
    if (s.role === 'bruiser') assert.equal(role[id], 'bruiser', id);
    if (s.role === 'dealer') assert.equal(role[id], 'dealer', id);
    if (s.role === 'support') assert.ok(['buffer', 'technician'].includes(role[id]), id);
    assert.ok(s.name && s.desc, `${id} 이름·설명`);
  }
});

test('브루저(들소): 앞줄 적을 3초 화면 밖으로 날려 보내고, 맞지 않다가 돌아옴', () => {
  const { st, evs } = fireUlt('bison');
  const away = st.enemies.filter(isAway);
  assert.ok(away.length >= 1 && away.length <= 3);
  assert.ok(st.enemies.some((e) => e.hp > 0 && !isAway(e)), '한 마리는 남음(keepOne)');
  assert.ok(evs.some((e) => e.type === 'ultAway'));
  const e = away[0], hp = e.hp;
  run(st, 1); assert.equal(e.hp, hp, '날아가 있는 동안 피해 없음');
  run(st, 3.2); assert.ok(!isAway(e), '3초쯤 뒤 돌아옴');
});

test('보스는 날려 보내지 않고 짧게 비틀거리기만', () => {
  const { st, evs } = fireUlt('bison', { boss: true });
  const b = st.enemies[0];
  assert.ok(!isAway(b));
  assert.ok((b.stunLeft ?? 0) <= 0.55, `보스 기절 ${b.stunLeft}`);
  assert.ok(evs.some((e) => e.type === 'ultResist' && e.eid === b.eid));
});

test('브루저(큰뿔양): 모든 아군에게 방패 벽', () => {
  const { st } = fireUlt('bighorn');
  assert.ok(st.field.filter((x) => !x.down).every((x) => x.wallT > st.time - 0.001 || x.shieldT > st.time - 0.001));
});

test('서포터(토끼): 달 구멍 함정 — 앞줄이 허우적(기절 뒤 느려짐)', () => {
  const { st } = fireUlt('rabbit');
  const hit = st.enemies.filter((e) => (e.pitLeft ?? 0) > 0 || (e.stunLeft ?? 0) > 0);
  assert.ok(hit.length >= 1);
  run(st, 6); assert.ok(st.enemies.every((e) => !(e.pitLeft > 0)));
});

test('서포터(원숭이·수탉·메뚜기): 끈끈이·치유 장판·깃발이 장판 목록에 생기고 시간이 지나면 사라짐', () => {
  for (const [id, kind] of [['monkey', 'sticky'], ['rooster', 'healField'], ['grasshopper', 'flag']]) {
    const { st } = fireUlt(id);
    assert.ok(st.ultZones.some((z) => z.kind === kind), `${id} → ${kind}`);
    run(st, 8); assert.ok(!st.ultZones.some((z) => z.kind === kind), `${id} 사라짐`);
  }
});

test('딜러(늑대·독수리·삼족오·여우): 필살기 한 방 위에 화려한 추가 타격이 얹힘', () => {
  for (const id of ['wolf', 'eagle', 'crow', 'fox']) {
    const { evs } = fireUlt(id);
    const act = evs.find((e) => e.type === 'act' && e.move === 'ult');
    assert.ok(act && act.hits.length >= 1, id);
    assert.ok(evs.find((e) => e.type === 'ultFx').fx.kind, id);
  }
});

test('ultimates.json 이 꺼지면(enabled:false) 예전 필살기 규칙으로 돌아감', () => {
  const raw = loadRaw(); raw.ultimates = { ...raw.ultimates, enabled: false };
  const { st } = fireUlt('bison', { data: buildData(raw) });
  assert.ok(!st.enemies.some(isAway));
});

// ---------- 마법 개편 ----------
const SPELLS = () => D.config.spells.list;

test('마법 8개: 마력·재사용 대기·역할·언제 쓰는지가 JSON 에 다 있음', () => {
  assert.equal(SPELLS().length, 8);
  for (const s of SPELLS()) {
    assert.ok(s.cost >= 20 && s.cost <= D.config.spells.max, `${s.id} 마력`);
    assert.ok(s.cd >= 5, `${s.id} 대기`);
    assert.ok(s.role && s.when && s.desc, `${s.id} 설명`);
  }
  assert.equal(new Set(SPELLS().map((s) => s.role)).size, 8, '역할이 서로 다름');
});

function fight(spells = SPELLS().map((s) => s.id)) {
  const st = createGauntlet(D, 'forest-3', 5, { spells, pool: POOL, startUnits: 5 });
  st.enc = 4; startEncounter(st, D); st.charging = false; st.mana = 100;
  return st;
}

test('마법마다 재사용 대기가 따로 돌고, 마력이 모자라면 못 씀', () => {
  const st = fight();
  assert.ok(castG(st, D, 'meteor').ok);
  assert.equal(st.mana, 100 - spellCost(st, D, spellDef(D, 'meteor')));
  st.spellCd = 0;
  assert.equal(spellBlockG(st, D, 'meteor'), 'cooldown');
  assert.ok(spellCdLeft(st, 'meteor') > 10);
  assert.equal(spellBlockG(st, D, 'chain'), null, '다른 마법은 바로 가능');
  st.mana = 5; assert.equal(spellBlockG(st, D, 'guard'), 'mana');
  st.time += 20; assert.equal(spellCdLeft(st, 'meteor'), 0);
});

test('못 쓰는 마법(마력 부족·재사용 대기·전투 아님)을 눌러도 마력·대기·적 체력이 그대로', () => {
  const snap = (st) => JSON.stringify({ mana: st.mana, cd: st.spellCd, cds: st.spellCds ?? null, hp: st.enemies.map((e) => e.hp) });
  let st = fight(); st.mana = 5;
  let before = snap(st);
  for (const id of SPELLS().map((s) => s.id)) { const r = castG(st, D, id); assert.equal(r.ok, false); assert.equal(r.reason, 'mana'); }
  assert.equal(snap(st), before, '마력 부족: 아무것도 안 변함');
  st = fight(); assert.ok(castG(st, D, 'meteor').ok);
  const manaAfter = st.mana; before = snap(st);
  assert.equal(castG(st, D, 'meteor').ok, false);
  assert.equal(st.mana, manaAfter, '재사용 대기: 마력 안 깎임');
  assert.equal(snap(st), before);
  st = fight(); st.phase = 'regroup'; before = snap(st);
  assert.equal(castG(st, D, 'guard').ok, false);
  assert.equal(snap(st), before, '전투 아님: 안 변함');
});

test('마법 효과: 별똥별=앞줄 피해, 사슬=뒷줄 먼저+기절, 덤불=앞줄 묶기, 모래시계=느림, 되돌이 바람=게이지 0', () => {
  let st = fight(); st.spellCd = 0;
  const hp0 = st.enemies.map((e) => e.hp); castG(st, D, 'meteor');
  assert.ok(st.enemies.some((e, i) => e.hp < hp0[i]));
  st = fight(); castG(st, D, 'chain');
  const ev = st.events.find((e) => e.type === 'spell'); assert.ok(ev.hits.length >= 1 && ev.hits.length <= 4);
  st = fight(); castG(st, D, 'wall');
  assert.ok(st.enemies.some((e) => (e.stunLeft ?? 0) >= 2.9), '앞줄 3초 묶임');
  st = fight(); for (const e of st.enemies) e.gauge = 0.6; castG(st, D, 'hourglass');
  assert.ok(st.enemies.every((e) => e.slowPct >= 55 && e.gauge <= 0.46));
  st = fight(); for (const e of st.enemies) e.gauge = 0.9; castG(st, D, 'gust');
  assert.ok(st.enemies.every((e) => e.gauge === 0));
});

test('쓸 만한 순간 안내(spellWhy): 몰려오면 별똥별, 쓰러진 친구가 있으면 수호의 빛, 평소엔 없음', () => {
  const st = fight();
  for (const e of st.enemies) { e.gauge = 0; e.diveMark = null; }
  assert.equal(spellWhy(st, D, 'guard'), null);
  const u = st.field[0]; u.down = true; assert.ok(spellWhy(st, D, 'guard'));
  u.down = false;
  st.charging = true; assert.equal(spellWhy(st, D, 'meteor'), null, '준비 중엔 안내 없음');
  st.charging = false;
  const e0 = st.enemies[0];
  while (st.enemies.filter((e) => e.hp > 0).length < 4) st.enemies.push({ ...e0, eid: 900 + st.enemies.length, seat: st.enemies.length % 6 });
  assert.ok(spellWhy(st, D, 'meteor'));
});

test('되돌이 바람은 보스가 시전 막대를 채우는 중이면 끊기 점수를 줌', () => {
  const st = fight(); const e = st.enemies[0]; e.boss = true;
  e.raid = { cast: { pid: 'x', end: st.time + 5, len: 5, need: 3, pts: 0, p: { id: 'x' } }, pats: {}, phase: 0 };
  assert.ok(spellWhy(st, D, 'gust'));
  castG(st, D, 'gust');
  assert.ok(e.raid.cast === null || e.raid.cast.pts >= 2, '끊기 +2');
});

test('종별 필살기 결과는 시전 중 실제 체력 장부와 같고 연타도 한 마리당 한 번만 표시한다',()=>{
  for(const id of Object.keys(D.ultimates.species)){
    const {st,evs}=fireUlt(id);
    const act=evs.find(e=>e.type==='act' && e.move==='ult');
    assert.ok(act,id);
    const rows=st.hpLog.filter(r=>r.seq===act.seq);
    const direct=rows.filter(r=>r.side==='e' && r.by?.id===act.uid && r.kind==='hit' && r.d<0);
    const result=ultImpact(rows,act);
    assert.equal(result.damage,Math.round(direct.reduce((n,r)=>n-r.d,0)),id);
    assert.equal(result.hits.length,new Set(direct.map(r=>r.id)).size,id);
    assert.ok(resultLabels(result).length,id);
    if(id==='bighorn')assert.ok(result.effects.some(e=>e.kind==='shield'&&e.n>0));
    if(id==='bison')assert.equal(result.effects.find(e=>e.kind==='launch').n,evs.filter(e=>e.type==='ultAway').length);
  }
});

test('필살기 합계는 막힌 피해·도트·슬라임 복제를 제외하고 실제 잃은 HP만 합쳐 반올림한다',()=>{
  const act={uid:9,name:'베기'};
  const hit={side:'e',id:7,kind:'hit',by:{side:'u',id:9},cause:'베기',d:-10.4,blocked:3};
  const others=[{...hit,kind:'dot'},{...hit,by:{side:'u',id:3}},{...hit,cause:'추가 공격'}];
  const rows=[hit,{...hit,kill:true},...others];
  const report=ultImpact(rows,act);
  assert.equal(report.damage,21);
  assert.equal(report.strikes,2);
  assert.equal(report.kills,1);
  assert.equal(report.hits.length,1);
  assert.equal(report.hits[0].blocked,6);
  assert.equal(report.hits[0].kill,true);
  assert.deepEqual(report.rest,others);
  assert.equal(hit.d,-10.4);
  assert.deepEqual(resultLabels(report).map(([t])=>t),['총 피해 21','2연타','1명 처치']);
});

test('회복 상한·기절 면역·마력 상한을 반영하고 이미 걸린 기절은 중복 집계하지 않는다',()=>{
  const s={field:[{hp:98},{hp:0,down:true}],enemies:[{hp:50,boss:true},{hp:50,stunLeft:2},{hp:7}],allyBuffs:[],events:[],mana:99};
  const before=beforeUlt(s);
  s.field[0].hp=100;
  Object.assign(s.field[1],{hp:40,down:false});
  s.enemies[2].stunLeft=1;
  s.mana=100;
  const result=Object.fromEntries(ultEffects(s,before,null).map(e=>[e.kind,e.n]));
  assert.deepEqual(result,{heal:2,revive:1,mana:1,stunLeft:1});
});

test('힘싸움 합동기와 보스 차단은 한 시전으로 표시하고 앞선 피해를 더하지 않는다',()=>{
  const s=createGauntlet(D,'forest-1',1,{});
  s.charging=false;
  const u=s.field[0],e=s.enemies[0];
  s.clashes=[{uid:u.uid,eid:e.eid,ult:1,push:0}];
  e.hp=e.maxHp=5000;
  u.hp=u.maxHp*.65;
  s.bossWarn={eid:e.eid};
  const hp=e.hp;
  assert.ok(clashUlt(s,u.uid,D).ok);
  const act=s.events.find(e=>e.type==='clashUlt');
  assert.ok(act.seq>0&&act.join.some(j=>j.kind==='chase'));
  const report=ultImpact(s.hpLog.filter(r=>r.seq===act.seq),act);
  assert.equal(report.damage,Math.round(hp-e.hp));
  assert.equal(report.strikes,2);
  assert.equal(report.hits.length,1);
  assert.ok(resultLabels(report).some(([txt])=>txt==='보스 기술 차단'));
  assert.ok(report.effects.some(e=>e.kind==='heal'&&e.n>0));
  assert.ok(report.effects.some(e=>e.kind==='bite'));
});
