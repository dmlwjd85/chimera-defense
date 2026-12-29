// 2026-11-28: 지휘(표적 찍기) · 지구본 확률·찜·고정 · 왜 졌나 · 무제한 도전 · 일일 도전
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData, loadLaneData, finish } from './helpers.js';
import * as G from '../src/logic/gauntlet.js';
import { settleRun, defaultSave } from '../src/logic/meta.js';

const D = loadData();
const tick = (st, sec) => { let t = 0; while (st.phase === 'fight' && t < sec) { G.tickGauntlet(st, D, 0.1); st.events.length = 0; t += 0.1; } };
const alive = (st) => st.enemies.filter((e) => e.hp > 0);

test('지휘: 적을 찍으면 그 적부터 치고 더 아프게, 교전마다 두 번·쉬는 시간 있음', () => {
  const D = loadLaneData();      // 표적 찍기는 예전 길 셋 전장의 지휘(한타 전장은 돌격)
  const C = G.gcfg(D).command;
  const st = G.createGauntlet(D, 'forest-3', 5, {});
  assert.equal(G.commandFocus(st, D, st.enemies[0].eid).reason, 'notFight', '달려 나가는 동안엔 못 찍음');
  tick(st, 2);
  for (const e of st.enemies) { e.hp = e.maxHp = 1e6; }
  const t = alive(st).at(-1);
  assert.equal(G.commandLeft(st, D), C.uses);
  const r = G.commandFocus(st, D, t.eid);
  assert.ok(r.ok); assert.equal(r.left, C.uses - 1);
  assert.equal(G.commandTarget(st)?.eid, t.eid);
  assert.equal(G.commandFocus(st, D, t.eid).reason, 'cd', '바로 또는 못 찍음');
  // 찍힌 동안 우리 동물의 공격이 그 적에게 몰림(힘싸움 중인 브루저는 빼고)
  const hp0 = Object.fromEntries(st.enemies.map((e) => [e.eid, e.hp]));
  tick(st, C.dur - 0.5);
  const lost = (e) => hp0[e.eid] - e.hp, others = st.enemies.filter((e) => e.eid !== t.eid);
  assert.ok(lost(t) > 0, '표적이 맞음');
  assert.ok(lost(t) >= Math.max(...others.map(lost)), `표적이 가장 많이 맞음 ${lost(t)} vs ${others.map(lost)}`);
  tick(st, 1.5);
  assert.equal(G.commandTarget(st), null, '시간이 지나면 풀림');
  assert.ok(G.commandFocus(st, D, t.eid).ok);
  tick(st, C.cd + 0.2);
  assert.equal(G.commandFocus(st, D, t.eid).reason, 'noUses', '교전마다 두 번');
  assert.equal(G.commandFocus(st, D, 9999).reason, 'noTarget');
});

test('지휘: 찍힌 적이 받는 피해 +bonus%', () => {
  const D = loadLaneData();      // 표적 찍기는 예전 길 셋 전장의 지휘(한타 전장은 돌격)
  const C = G.gcfg(D).command;
  const D0 = { ...D, config: { ...D.config, gauntlet: { ...D.config.gauntlet, command: { ...C, bonus: 0 } } } };
  const run = (data) => {
    const st = G.createGauntlet(data, 'forest-1', 11, {});
    tick(st, 2);
    for (const e of st.enemies) { e.hp = e.maxHp = 1e6; e.attack = 0; }
    const t = alive(st)[0];
    assert.ok(G.commandFocus(st, data, t.eid).ok);
    // 지형 피해(hazard · 도토리 낙하 같은 것)는 최대 체력에 비례해서, 체력을 100만으로 올려 둔 이 시험에서는 2만으로 부풀고 표적 덤도 안 붙음 → 빼고 견줌
    // (2026-12-18 난이도 올림으로 첫 스테이지 적 수치가 바뀌자 이 씨앗에서 도토리가 표적에 떨어져서 드러남)
    let x = 0, field = 0;
    while (st.phase === 'fight' && x < C.dur - 0.3) {
      G.tickGauntlet(st, data, 0.1);
      for (const ev of st.events) if (ev.type === 'hazard') for (const h of ev.hits ?? []) if (h.side === 'e' && h.id === t.eid) field += h.dmg ?? 0;
      st.events.length = 0; x += 0.1;
    }
    return 1e6 - t.hp - field;
  };
  const withBonus = run(D), plain = run(D0);
  assert.ok(plain > 0);
  assert.ok(Math.abs(withBonus / plain - (1 + C.bonus / 100)) < 0.02, `같은 흐름에서 피해만 ${C.bonus}% 더: ${plain} → ${withBonus}`);
  assert.ok(C.bonus > 0 && C.bonus <= 30, '덤은 작게');
});

test('지구본 확률: 합은 300%, 데리고 있는 종은 낮고 찜한 종은 높음, 찜은 하나만', () => {
  const st = G.createGauntlet(D, 'forest-3', 21, {});
  st.phase = 'regroup'; st.offer = G.rollRewards(st, D);
  const odds = G.globeOdds(st, D);
  assert.equal(odds.length, st.pool.length);
  const sum = odds.reduce((a, o) => a + o.pct, 0);
  assert.ok(Math.abs(sum - 300) <= odds.length, `셋을 뽑으니 합은 300 안팎: ${sum}`);
  const have = odds.find((o) => o.have > 0), none = odds.find((o) => o.have === 0);
  assert.ok(have && none && have.pct < none.pct, '이미 있는 종은 덜 나옴');
  const id = none.id, before = none.pct;
  assert.ok(G.setWish(st, D, id).ok);
  const after = G.globeOdds(st, D).find((o) => o.id === id);
  assert.ok(after.wish && after.pct > before + 10, `찜하면 확 오름 ${before} → ${after.pct}`);
  const other = odds.find((o) => o.id !== id).id;
  G.setWish(st, D, other);
  assert.equal(st.wish, other, '찜은 하나만');
  G.setWish(st, D, other);
  assert.equal(st.wish, null, '다시 누르면 풂');
  assert.equal(G.setWish(st, D, 'nope').ok, false);
});

test('지구본 확률: 정든 동물은 조금 더', () => {
  const a = G.createGauntlet(D, 'forest-3', 21, {}), b = G.createGauntlet(D, 'forest-3', 21, { favor: { [a.pool[4]]: 5 } });
  const pa = G.globeOdds(a, D).find((o) => o.id === a.pool[4]).pct, pb = G.globeOdds(b, D).find((o) => o.id === a.pool[4]).pct;
  assert.ok(pb > pa && pb - pa <= 12, `조금만 오름 ${pa} → ${pb}`);
});

test('지구본 다시 돌리기: 고정한 후보는 그대로, 나머지 둘만 바뀜', () => {
  const st = G.createGauntlet(D, 'forest-3', 21, {});
  st.phase = 'regroup'; st.offer = G.rollRewards(st, D); st.offer.dropped = null; st.gold = 100;
  const before = st.offer.globe.map((c) => c.speciesId);
  const r = G.rerollGlobe(st, D, 1);
  assert.ok(r.ok);
  const now = st.offer.globe.map((c) => c.speciesId);
  assert.equal(now.length, 3);
  assert.equal(now[1], before[1], '고정한 자리');
  assert.equal(new Set(now).size, 3, '겹치지 않음');
  if (st.pool.length >= 6) { assert.ok(!before.includes(now[0]) || now[0] === before[1]); assert.notDeepEqual([now[0], now[2]], [before[0], before[2]]); }
});

test('왜 졌나: 그 교전에서 일어난 일에 맞는 까닭과 바꿔 볼 것', () => {
  const st = G.createGauntlet(D, 'forest-2', 3, {});
  tick(st, 2);
  const base = () => { st.noWall = false; st.timeUp = false; st.form = { u: null, e: null, adv: 0 }; st.routed = { u: false, e: false }; st.isolated = { u: false, e: false }; st.collapse = { u: false, e: false }; };
  base(); st.noWall = true; assert.equal(G.lossWhy(st, D).key, 'noWall');
  base(); st.timeUp = true; assert.equal(G.lossWhy(st, D).key, 'time');
  base(); st.form = { u: 'hak', e: 'bang', adv: -1 };   // 2026-12-04 칸 모양 진형: 방진을 이기는 건 어린진
  { const w = G.lossWhy(st, D); assert.equal(w.key, 'form'); assert.match(w.tip, /어린진/, '방진을 이기는 건 어린진'); assert.match(w.tip, /1열 가운데/); }
  base(); st.routed.u = true; assert.equal(G.lossWhy(st, D).key, 'rout');
  base(); st.collapse.u = true; assert.ok(['wall', 'few'].includes(G.lossWhy(st, D).key));
  base(); { const w = G.lossWhy(st, D); assert.ok(w.why && w.tip); }
  // 실제로 지면 사건과 상태에 실림
  finish(st, false);
  G.tickGauntlet(st, D, 0.1);
  const ev = st.events.find((e) => e.type === 'encLose');
  assert.ok(ev?.why?.tip && st.why === ev.why);
});

test('무제한 도전: 보스를 이겨도 끝나지 않고 다음 스테이지로 이어짐, 적은 스테이지마다 세짐', () => {
  const E = G.gcfg(D).endless;
  const st = G.createGauntlet(D, 'forest-1', 7, { endless: true });
  assert.equal(st.special, 'endless');
  assert.equal(st.plan.length, E.first.length);
  assert.ok(st.plan.at(-1).boss && st.plan.every((p) => p.stageId === 'forest-1' && p.seg === 0));
  // 첫 구간을 모두 이긴 것으로 넘김
  const winNow = () => { tick(st, 1.5); finish(st); G.tickGauntlet(st, D, 0.1); st.events.length = 0; };
  for (let i = 0; i < E.first.length; i++) {
    assert.equal(st.phase, 'fight');
    winNow();
    assert.equal(st.phase, 'regroup', `${i + 1}층을 이기면 정비(보스여도 끝나지 않음)`);
    if (st.offer && !st.offer.taken) G.botPick(st, D);
    if (i < E.first.length - 1) G.nextEncounter(st, D);
  }
  assert.equal(st.wins, E.first.length);
  assert.equal(st.plan.length, E.first.length + E.pick.length, '다음 스테이지 구간이 이어 붙음');
  assert.equal(st.plan[st.enc].stageId, 'forest-2');
  assert.equal(G.nextPreview(st, D) != null, true);
  G.nextEncounter(st, D);
  assert.equal(st.stage.id, 'forest-2', '스테이지가 바뀜');
  assert.ok(st.plan[st.enc].seg === 1 && st.plan[st.enc].gi === E.pick[0]);
  // 같은 스테이지·같은 교전의 적보다 무제한 2구간의 적이 더 셈
  const ref = G.createGauntlet(D, 'forest-2', 7, {});
  const id = st.enemies[0].id;
  ref.enc = E.pick[0]; ref.enemies = []; ref.eSeats = Array(G.SEATS).fill(null);
  G.startEncounter(ref, D);
  const mine = st.enemies.filter((e) => e.id === id && !e.rank && !e.elite)[0], theirs = ref.enemies.filter((e) => e.id === id && !e.rank && !e.elite)[0];
  if (mine && theirs) assert.ok(mine.maxHp > theirs.maxHp, `구간 배율 ${mine.maxHp} > ${theirs.maxHp}`);
  // 한 바퀴 뒤 구간은 마릿수도 늘어남
  const stages = G.endlessStages(D).length, seg = G.endlessSegment(st, D, stages);
  assert.equal(seg[0].loop, 1); assert.equal(seg[0].stageId, 'forest-1');
  assert.ok(seg.at(-1).boss && seg.at(-1).ids.length > G.squadSizes(D, 'normal').boss, '둘째 바퀴 보스전은 하드 마릿수');
});

test('무제한 도전: 생명이 다하면 끝, 기록은 이긴 층 수 — 스테이지 기록은 안 건드림', () => {
  const save = defaultSave();
  const st = G.createGauntlet(D, 'forest-1', 7, { endless: true });
  for (let k = 0; k < 3; k++) { tick(st, 1.5); finish(st); G.tickGauntlet(st, D, 0.1); if (st.offer && !st.offer.taken) G.botPick(st, D); G.nextEncounter(st, D); }
  let guard = 0;
  while (st.phase !== 'ended' && guard++ < 20) { tick(st, 1.5); for (const u of st.field) u.resting = false; finish(st, false); G.tickGauntlet(st, D, 0.1); if (st.phase === 'regroup') { if (st.offer && !st.offer.taken) G.botPick(st, D); for (const u of st.field) { u.resting = false; u.down = false; u.hp = 1; } G.nextEncounter(st, D); } }
  assert.equal(st.result, 'lose'); assert.equal(st.wins, 3);
  const before = JSON.stringify(save.stages);
  const r = settleRun(save, st, D);
  assert.equal(JSON.stringify(save.stages), before, '스테이지 기록 그대로');
  assert.deepEqual({ floor: r.endless.floor, best: r.endless.best, isNew: r.endless.isNew }, { floor: 3, best: 3, isNew: true });
  assert.equal(save.endless.best, 3);
  assert.equal(r.shards, Math.floor(3 / (D.talents.shards.endless.per)), '조각은 이긴 층으로만(유물은 안 셈)');
  // 더 낮은 기록은 최고를 안 바꿈
  const st2 = G.createGauntlet(D, 'forest-1', 8, { endless: true });
  st2.phase = 'ended'; st2.result = 'lose'; st2.wins = 1; st2.wavesCleared = 1;
  const r2 = settleRun(save, st2, D);
  assert.equal(save.endless.best, 3); assert.equal(r2.endless.isNew, false); assert.equal(save.endless.runs, 2);
});

test('일일 도전: 날마다 미션·스테이지·시드가 정해짐(같은 날은 같음), 깬 데까지만 나옴', () => {
  const t0 = Date.UTC(2026, 10, 28, 3, 0, 0);
  const a = G.dailyOf(t0, D, 12), b = G.dailyOf(t0 + 3600000, D, 12), c = G.dailyOf(t0 + 86400000, D, 12);
  assert.deepEqual(a, b, '같은 날은 같음');
  assert.notEqual(a.day, c.day); assert.notEqual(a.rule, c.rule, '다음 날은 다른 미션');
  assert.ok(G.DAILY_RULES[a.rule] && D.stageById[a.stageId]);
  // 한국 시간 자정에 바뀜
  const kMid = Date.UTC(2026, 10, 28, 15, 0, 0);
  assert.equal(G.dayKey(kMid - 1000) + 1, G.dayKey(kMid + 1000));
  const seen = new Set(), rules = new Set();
  for (let d = 0; d < 60; d++) { const x = G.dailyOf(t0 + d * 86400000, D, 3); seen.add(x.stageId); rules.add(x.rule); }
  assert.ok([...seen].every((id) => ['forest-1', 'forest-2', 'forest-3'].includes(id)), '세 스테이지만 깼으면 그 안에서');
  assert.equal(rules.size, Object.keys(G.DAILY_RULES).length, '미션이 고루 돎');
});

test('일일 도전: 미션대로 보상이 막히고(삼총사·맨몸·흉년), 번개 작전은 시간 절반, 한 번 지면 끝', () => {
  const mk = (rule, opts = {}) => G.createGauntlet(D, 'forest-2', 9, { hard: true, daily: { rule, day: 1 }, ...opts });
  for (const [rule, kind] of [['trio', 'globe'], ['bare', 'relic'], ['famine', 'food']]) {
    const st = mk(rule);
    assert.equal(st.special, 'daily'); assert.equal(st.godRule, rule); assert.equal(st.life, 1);
    for (let k = 0; k < 4; k++) { st.phase = 'regroup'; const o = G.rollRewards(st, D); assert.equal(o.dropped, kind, `${rule}: ${kind} 막힘`); }
    st.offer = G.rollRewards(st, D);
    assert.equal(G.takeReward(st, D, kind, kind === 'globe' ? 0 : kind === 'relic' ? st.offer.relic?.[0] : st.field[0].uid).ok, false);
  }
  const relic = Object.keys(D.relicById)[0];
  assert.equal(mk('bare', { prep: { relics: [relic] } }).relics.length, 0, '맨몸은 들고 온 유물도 두고 감');
  assert.equal(mk('rush', { prep: { relics: [relic] } }).relics.length, 1);
  // 번개 작전: 제한 시간 절반에 판정
  const st = mk('rush'), lim = G.gcfg(D).hanta.siege.limit, tough = (s) => { for (const g of Object.values(s.hanta.gate)) g.hp = g.max = 1e9; };
  for (const e of st.enemies) { e.hp = e.maxHp = 1e7; e.attack = 0; }
  for (const u of st.field) { u.hp = u.maxHp = 1e7; } tough(st);
  tick(st, lim * 0.5 + 1);
  assert.notEqual(st.phase, 'fight', '절반에서 끝남');
  const ref = G.createGauntlet(D, 'forest-2', 9, { hard: true });
  for (const e of ref.enemies) { e.hp = e.maxHp = 1e7; e.attack = 0; }
  for (const u of ref.field) { u.hp = u.maxHp = 1e7; } tough(ref);
  tick(ref, lim * 0.5 + 1);
  assert.equal(ref.phase, 'fight', '보통은 아직 싸움');
});

test('일일 도전 정산: 그날 처음 깨면 조각 덤 한 번, 스테이지 왕관은 안 줌, 이어서 깨면 연속 기록', () => {
  const save = defaultSave(), bonus = D.config.gauntlet.daily.shards;
  const done = (day, clear) => { const st = G.createGauntlet(D, 'forest-1', 3, { hard: true, daily: { rule: 'glass', day } }); st.phase = 'ended'; st.result = clear ? 'clear' : 'lose'; st.wins = clear ? 12 : 2; st.wavesCleared = clear ? 15 : 2; return settleRun(save, st, D); };
  const a = done(100, false);
  assert.equal(a.daily.clear, false); assert.equal(a.daily.bonus, 0); assert.equal(save.daily.tries, 1);
  const b = done(100, true);
  assert.equal(b.daily.first, true); assert.equal(b.daily.bonus, bonus); assert.ok(b.shards >= bonus);
  assert.ok(b.shardLines.some((l) => l[0] === '일일 도전' && l[1] === bonus));
  assert.equal(save.stages['forest-1']?.hard ?? false, false, '하드 왕관은 일일 도전으로 안 생김');
  assert.equal(save.stages['forest-1']?.cleared ?? false, false);
  const c = done(100, true);
  assert.equal(c.daily.first, false); assert.equal(c.daily.bonus, 0, '덤은 하루 한 번');
  assert.equal(save.daily.tries, 3);
  const d = done(101, true);
  assert.equal(d.daily.streak, 2, '이틀 연속');
  const e = done(105, true);
  assert.equal(e.daily.streak, 1, '하루 거르면 다시 1');
});

test('역전 찬스를 안 쓴 채 교전이 끝나면 기회도 사라지고 rallyGone이 나감(무제한 도전 포함)', () => {
  for (const opts of [{}, { endless: true }]) {
    const st = G.createGauntlet(D, 'forest-1', 7, opts);
    tick(st, 2);
    st.rally = { until: st.time + 99 }; st.events.length = 0;
    finish(st);
    G.tickGauntlet(st, D, 0.1);
    assert.equal(st.rally, null);
    assert.ok(st.events.some((e) => e.type === 'rallyGone'));
    assert.notEqual(st.phase, 'fight');
  }
});

test('유물은 15개까지: 가득이면 하나를 내려놓아야 받고, 무제한 도전은 스테이지를 넘어도 유물이 이어짐', () => {
  const st = G.createGauntlet(D, 'forest-1', 7, { endless: true });
  const all = Object.keys(D.relicById);
  st.relics = all.slice(0, 15);
  st.phase = 'regroup'; st.offer = G.rollRewards(st, D); st.offer.dropped = null;
  const want = st.offer.relic?.find((id) => !st.relics.includes(id)) ?? null;
  if (want) {
    assert.equal(G.relicsFull(st, D), true);
    assert.equal(G.takeReward(st, D, 'relic', want).reason, 'relicFull');
    const r = G.takeReward(st, D, 'relic', want, st.relics[0]);
    assert.ok(r.ok); assert.equal(st.relics.length, 15); assert.ok(st.relics.includes(want)); assert.ok(!st.relics.includes(all[0]));
  }
  // 스테이지를 넘어도 유물 그대로
  const st2 = G.createGauntlet(D, 'forest-1', 7, { endless: true });
  st2.relics = all.slice(0, 5);
  const E = G.gcfg(D).endless;
  for (let i = 0; i < E.first.length; i++) { tick(st2, 1.5); finish(st2); G.tickGauntlet(st2, D, 0.1); st2.events.length = 0; if (st2.offer) st2.offer.taken = 'food'; if (i < E.first.length - 1) G.nextEncounter(st2, D); }
  G.nextEncounter(st2, D);
  assert.equal(st2.stage.id, 'forest-2');
  assert.deepEqual(st2.relics, all.slice(0, 5));
});

test('지구본 추천: 비었거나 약한 열을 채우는 후보를 고름', async () => {
  const { globeAdvice, homeCol, COL_NAMES } = await import('../src/logic/gauntlet.js');
  const D = (await import('../tools/sim.mjs')).loadData();
  const mk = (id) => ({ kind: 'base', speciesId: id, stage: 'adult', stats: D.unitById[id] });
  const ids = D.units.map((u) => u.id), byCol = (c) => ids.filter((id) => homeCol(mk(id)) === c);
  assert.ok(byCol(0).length && byCol(1).length && byCol(2).length);
  // 1열(막기)이 하나도 없는 팀 → 막는 후보를 추천
  const st = { field: [mk(byCol(1)[0]), mk(byCol(2)[0])], bench: [null], offer: { globe: [{ speciesId: byCol(1)[1] }, { speciesId: byCol(0)[0] }, { speciesId: byCol(2)[1] }] } };
  const a = globeAdvice(st, D);
  assert.equal(a.index, 1); assert.equal(a.col, 0); assert.ok(a.why.includes(COL_NAMES[0]) && a.why.includes('비었'));
  // 세 열이 다 있으면 마릿수가 적은 열
  const st2 = { field: [mk(byCol(0)[0]), mk(byCol(0)[1] ?? byCol(0)[0]), mk(byCol(1)[0]), mk(byCol(1)[1]), mk(byCol(2)[0])], bench: [], offer: { globe: [{ speciesId: byCol(0)[0] }, { speciesId: byCol(2)[1] }] } };
  assert.equal(globeAdvice(st2, D).col, 2);
  assert.equal(globeAdvice({ field: [], bench: [], offer: { globe: [] } }, D), null);
});

test('결정타: 막대가 80% 이상일 때 톡 하면 바로 이기고, 뒤에 선 적이 잠깐 비틀', () => {
  const D = loadData();
  const st = G.createGauntlet(D, 'forest-2', 77, { pool: ['dog', 'bighorn', 'fox', 'rabbit', 'crow', 'rooster'], levels: Object.fromEntries(D.units.map((u) => [u.id, 6])) });
  G.nextEncounter?.(st, D);
  let c = null, guard = 0;
  while (st.phase === 'fight' && (!c || st.charging) && guard++ < 4000) { G.tickGauntlet(st, D, 0.05); st.events.length = 0; c = (st.clashes ?? [])[0] ?? null; }
  assert.ok(c, '힘싸움이 붙음');
  const e = st.enemies.find((x) => x.eid === c.eid);
  e.hp = e.maxHp = 99999;
  c.push = 0.5; st.cheerAt = -9;
  assert.equal(G.cheerClash(st, c.uid, D, 'perfect').ok, true);
  assert.ok(c.push <= 0.95 && !c.finisher, '80% 아래에서는 보통 응원');
  c.push = 0.85; st.cheerAt = -9;
  G.cheerClash(st, c.uid, D, 'miss'); assert.ok(!c.finisher, '빗나가면 결정타 아님');
  c.push = 0.85; st.cheerAt = -9;
  G.cheerClash(st, c.uid, D, 'good'); assert.equal(c.finisher, true);
  st.events.length = 0; G.tickGauntlet(st, D, 0.05);
  const win = st.events.find((x) => x.type === 'clashWin');
  assert.ok(win?.finisher, '결정타 표시가 붙은 승리');
});

test('사연 동물: 그 판의 주인공 종은 체력·피해 +10%', () => {
  const D = loadData();
  const mk = (story) => G.createGauntlet(D, 'forest-1', 5, { pool: ['rooster', 'dog', 'fox'], story, levels: {} });
  const a = mk([]), b = mk(['rooster']);
  G.refreshMods(a, D); G.refreshMods(b, D);
  const ua = a.field.find((u) => u.speciesId === 'rooster'), ub = b.field.find((u) => u.speciesId === 'rooster');
  assert.ok(ub.maxHp > ua.maxHp * 1.05, `체력 ${ua.maxHp} → ${ub.maxHp}`);
  assert.equal((ub.mods?.dmg ?? 0) - (ua.mods?.dmg ?? 0), 10);
  const da = a.field.find((u) => u.speciesId === 'dog'), db = b.field.find((u) => u.speciesId === 'dog');
  assert.equal(da.maxHp, db.maxHp);
});
