// 상세보기 · 마력 표시 · 정비 돈 오류 · 6마리 목록 · 추천 배치 (2026-11-29)
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import { createGauntlet, tickGauntlet, takeReward, buyExtraReward, extraCost } from '../src/logic/gauntlet.js';
import { spendMsg } from '../src/logic/spendMsg.js';

const D = loadData();
const fightOut = (st) => { let n = 0; while (st.phase === 'fight' && n++ < 2000) { tickGauntlet(st, D, 0.1); st.events.length = 0; } };

function regroupWithReward(seed = 21) {
  const st = createGauntlet(D, 'forest-3', seed, {});
  st.charging = false; tickGauntlet(st, D, 0.5);
  fightOut(st);
  assert.equal(st.phase, 'regroup');
  assert.ok(st.offer, '보상이 열림');
  return st;
}

test('돈 오류 재현: 하나 더를 다 쓴 뒤엔 금화가 충분해도 "더 못 고름"이지 "금화 부족"이 아님', () => {
  const st = regroupWithReward();
  st.gold = 9999;
  const kind = ['food', 'globe', 'relic'].find((k) => st.offer[k] && st.offer.dropped !== k);
  const arg = kind === 'food' ? st.field[0].uid : kind === 'globe' ? 0 : st.offer.relic[0].id;
  assert.ok(takeReward(st, D, kind, arg).ok);
  const max = D.config.gauntlet.extraMax ?? 2;
  for (let i = 0; i < max; i++) {
    const r = buyExtraReward(st, D);
    assert.ok(r.ok, `${i + 1}번째 하나 더`);
    st.offer.taken = 'food';   // 다시 하나를 고른 것으로 침(여기서 보려는 건 '하나 더' 상한)
  }
  assert.ok(st.gold >= extraCost(st, D), '금화는 충분한데');
  const r = buyExtraReward(st, D);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'max');
  const msg = spendMsg('extra', r.reason);
  assert.ok(!/모자|부족/.test(msg), `"${msg}"가 금화 부족처럼 보이면 안 됨`);
});

test('돈 오류: 진짜 금화가 모자랄 때만 "금화가 모자람"', () => {
  const st = regroupWithReward(22);
  st.gold = 0;
  const kind = ['food', 'globe', 'relic'].find((k) => st.offer[k] && st.offer.dropped !== k);
  assert.ok(takeReward(st, D, kind, kind === 'food' ? st.field[0].uid : kind === 'globe' ? 0 : st.offer.relic[0].id).ok);
  const r = buyExtraReward(st, D);
  assert.equal(r.reason, 'gold');
  assert.match(spendMsg('extra', r.reason), /모자/);
});

test('돈 오류: 떠돌이 상점 새로 진열 값은 한 곳(REROLL_COST)에서 — 글자와 실제 값이 같음', async () => {
  const M = await import('../src/logic/meta.js');
  assert.equal(typeof M.SHOP_REROLL_COST, 'number');
  const save = M.defaultSave(D); save.deck = ['bear', 'tiger', 'eagle'];
  save.pouch = M.SHOP_REROLL_COST - 1;
  assert.equal(M.rerollShop(save, D).ok, false);
  save.pouch = M.SHOP_REROLL_COST;
  assert.ok(M.rerollShop(save, D).ok);
  assert.equal(save.pouch, 0);
});

test('돈 오류: 알 수 없는 사유는 "금화 부족"이라고 하지 않음', () => {
  for (const kind of ['extra', 'train', 'heal', 'healAll', 'treat', 'reroll', 'shop', 'shopReroll']) {
    for (const reason of ['max', 'noOffer', 'notTaken', 'notFound', 'full', 'notRegroup', 'taken', 'dropped', 'whatever']) {
      assert.ok(!/모자|부족/.test(spendMsg(kind, reason)), `${kind}/${reason}`);
    }
    assert.match(spendMsg(kind, 'gold'), /모자|부족/, `${kind}/gold`);
  }
});

test('마법: 모든 마법에 마력 소모량이 숫자로 있고, 화면 글자도 그 값(특성으로 줄면 줄어든 값)', async () => {
  const { spellCost } = await import('../src/logic/spells.js');
  const list = D.config.spells.list;
  assert.ok(list.length >= 3);
  const st = createGauntlet(D, 'forest-1', 5, {});
  for (const def of list) {
    assert.ok(Number.isFinite(def.cost) && def.cost > 0, `${def.id} 마력`);
    assert.equal(spellCost(st, D, def), def.cost, '특성이 없으면 기본값');
  }
  const src = (await import('node:fs')).readFileSync(new URL('../src/scenes/GauntletScene.js', import.meta.url), 'utf8');
  assert.match(src, /마력 \$\{mp\}/, '전투 마법 단추에 마력 숫자');
});

// ---- 자동 추천 배치: 역할 자리를 꼭 지킴 ----
test('추천 배치: 앞줄은 브루저만, 딜러·서포터는 뒷줄(1열에 서지 않음) — 무작위 덱 600개', async () => {
  const { recommendSeats, baseStyle, colOf } = await import('../src/logic/gauntlet.js');
  const ids = D.units.map((u) => u.id);
  let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let t = 0; t < 600; t++) {
    const n = 2 + Math.floor(rnd() * 5), pick = [];
    while (pick.length < n) pick.push(ids[Math.floor(rnd() * ids.length)]);
    const st = createGauntlet(D, 'forest-1', t, { pool: pick, startUnits: 6 });
    st.phase = 'regroup';
    assert.ok(recommendSeats(st, D).ok);
    const label = st.field.map((u) => `${baseStyle(u)}@${colOf(st.seats.indexOf(u.uid))}`).join(' ');
    const seated = st.seats.filter((x) => x != null);
    assert.equal(seated.length, st.field.length, `모두 앉음: ${label}`);
    assert.equal(new Set(seated).size, seated.length, '한 칸에 한 마리');
    const bru = st.field.filter((u) => baseStyle(u) === 'bruiser');
    for (const u of st.field) {
      const col = colOf(st.seats.indexOf(u.uid)), sty = baseStyle(u);
      if (sty !== 'bruiser') assert.notEqual(col, 0, `딜러·서포터가 앞줄에 섬: ${label}`);
      if (sty === 'support') assert.ok(col >= 1, label);
    }
    // 브루저는 앞줄 3칸이 찰 때까지 앞줄에
    const inFront = bru.filter((u) => colOf(st.seats.indexOf(u.uid)) === 0).length;
    assert.equal(inFront, Math.min(3, bru.length), `브루저 앞줄: ${label}`);
  }
});

test('추천 배치: 딜러 넷이어도 앞줄로 밀려 나가지 않고 2·3열을 씀', async () => {
  const { recommendSeats, colOf, baseStyle } = await import('../src/logic/gauntlet.js');
  const dealers = D.units.filter((u) => ['skirm', 'ranged'].includes(baseStyle({ kind: 'base', speciesId: u.id, stats: { role: u.role, range: u.range ?? 1 } }))).map((u) => u.id);
  const st = createGauntlet(D, 'forest-1', 3, { pool: [dealers[0], dealers[0], dealers[0], dealers[0], dealers[1] ?? dealers[0]], startUnits: 6 });
  st.phase = 'regroup'; recommendSeats(st, D);
  for (const u of st.field) assert.ok(colOf(st.seats.indexOf(u.uid)) >= 1, '딜러는 뒷줄');
});

test('추천 배치: 다시 눌러도 같은 자리(흔들리지 않음)', async () => {
  const { recommendSeats } = await import('../src/logic/gauntlet.js');
  const st = createGauntlet(D, 'forest-1', 4, { startUnits: 6 });
  st.phase = 'regroup'; recommendSeats(st, D);
  const a = [...st.seats]; recommendSeats(st, D);
  assert.deepEqual(st.seats, a);
});

test('데려가기 목록: 6마리까지 보이고(예전엔 3마리), 6마리가 넘으면 앞 6마리', async () => {
  const M = await import('../src/logic/meta.js');
  assert.equal(M.LEGEND_SHOW_MAX, 6);
  const mk = (n) => Array.from({ length: n }, (_, i) => ({ name: `동물${i}` }));
  assert.equal(M.legendShown(mk(4)).length, 4);
  assert.equal(M.legendShown(mk(6)).length, 6);
  assert.equal(M.legendShown(mk(9)).length, 6);
  assert.deepEqual(M.legendShown(null), []);
  // 한 판에서 신화급·키메라 후보가 6마리까지 모두 후보로 올라옴
  const st = createGauntlet(D, 'forest-1', 2, { startUnits: 6 });
  st.field.forEach((u) => { u.kind = 'chimera'; u.parts = ['bear', 'tiger']; });
  assert.equal(M.legendCandidates(st).length, st.field.length);
});

// ---- 동물 상세보기 ----
test('상세보기: 모든 동물·단계·키메라에 능력치와 기술 설명이 있고, 안 열린 건 잠금으로 표시', async () => {
  const { animalDetail } = await import('../src/logic/detail.js');
  const st = createGauntlet(D, 'forest-1', 9, { startUnits: 6 });
  for (const sp of D.units) {
    for (const stage of ['young', 'teen', 'adult', 'spirit']) {
      const { makeUnit } = await import('../src/logic/battle.js');
      const u = makeUnit(st, D, { kind: 'base', speciesId: sp.id, stage, parts: null, traits: [] });
      u.hp = u.maxHp ?? u.stats.hp;
      const d = animalDetail(u, D);
      assert.equal(d.name, sp.stageNames[stage]);
      assert.ok(d.stats.maxHp > 0 && d.stats.atk > 0 && d.stats.spd > 0, `${sp.id}/${stage} 능력치`);
      const rows = d.tabs.flatMap((t) => t.sections.flatMap((s) => s.rows));
      assert.ok(rows.every((r) => r.name && r.desc), `${sp.id}/${stage} 빈 설명 없음`);
      const ult = d.tabs.find((t) => t.key === 'moves').sections.find((s) => s.title === '필살기').rows[0];
      assert.equal(!!ult.locked, false, `${sp.id}/${stage} 필살기 열림(2026-12-06 모든 동물 필살기)`);
      const born = d.tabs.find((t) => t.key === 'born').sections[0].rows;
      if (stage === 'spirit') {      // 시간 기술(어흥·하울링…)은 스킬셋 칸으로 들어감: 두 곳을 합치면 빠진 것이 없음
        const kit = d.tabs.find((t) => t.key === 'kit').sections[0].rows; assert.equal(kit.length, 5);
        for (const s of [sp.adultSkill, sp.spiritSkill]) assert.ok(born.some((r) => r.name === s.name) || kit.some((r) => r.name.includes(s.name)), `${sp.id} ${s.name}`);
        assert.ok(born.every((r) => !r.locked));
      } else { assert.equal(born.length, 3); assert.equal(!!born[1].locked, stage !== 'adult'); assert.equal(!!born[2].locked, true); }
      assert.match(born[0].desc, /./);
      if (stage === 'spirit') assert.ok(ult.desc.length > 4 && !ult.locked);
    }
  }
});

test('상세보기: 키메라는 부위 동물 필살기를 모두 보여 줌, 특성·패시브·종 특색도 나옴', async () => {
  const { animalDetail } = await import('../src/logic/detail.js');
  const { makeUnit } = await import('../src/logic/battle.js');
  const { rollTraits } = await import('../src/logic/traits.js');
  const st = createGauntlet(D, 'forest-1', 9, { startUnits: 6 });
  const r = D.recipes.find((x) => !x.auto) ?? D.recipes[0];
  const c = makeUnit(st, D, { kind: 'chimera', speciesId: r.id, stage: 'adult', parts: [...r.parts], traits: [] });
  const dc = animalDetail(c, D);
  const rows = dc.tabs.find((t) => t.key === 'moves').sections.find((s) => s.title === '필살기').rows;
  assert.ok(rows.length >= 2, '필살기 줄(번갈아 쓴다는 설명 + 부위별)');
  assert.ok(rows.slice(1).some((x) => x.name.includes(D.unitById[r.parts[0]].name)));
  const b = makeUnit(st, D, { kind: 'base', speciesId: 'bear', stage: 'adult', parts: null, traits: rollTraits('bear', D, () => 0.1) });
  const db = animalDetail(b, D);
  const titles = db.tabs.find((t) => t.key === 'born').sections.map((s) => s.title);
  assert.ok(titles.includes('이야기 패시브') && titles.includes('개체 특성(강점·약점)'));
  assert.equal(db.tabs.find((t) => t.key === 'born').sections.find((s) => s.title === '개체 특성(강점·약점)').rows.length, b.traits.length);
});

test('지구본 연출: 같은 보상 화면에서는 한 번만, 다시 돌리기로 새 후보가 나오면 다시', async () => {
  const { globeNeedsSpin, markGlobeSpun } = await import('../src/logic/globeSpin.js');
  const st = regroupWithReward(23);
  const o = st.offer;
  assert.ok(o.globe, '지구본 후보');
  assert.equal(globeNeedsSpin(o), true, '처음엔 연출');
  markGlobeSpun(o);
  // 먹이 카드로 갔다가 동물 카드로 돌아옴 → 연출 없이 바로 고르기
  assert.equal(globeNeedsSpin(o), false);
  assert.equal(globeNeedsSpin(o), false);
  // 다시 돌리기로 새 후보
  st.gold = 999;
  const { rerollGlobe } = await import('../src/logic/gauntlet.js');
  if (rerollGlobe(st, D).ok) assert.equal(globeNeedsSpin(o), true, '새 후보는 연출');
  assert.equal(globeNeedsSpin(null), false);
  assert.equal(globeNeedsSpin({}), false);
});

test('미터 이름: 번호만 달라도, 맵 키가 문자여도, 자라서 번호가 바뀌어도 ?가 아님', async () => {
  const { meterNameOf, meterLink, meterRows, newMeter, meterAddRow } = await import('../src/logic/meter.js');
  const { makeUnit } = await import('../src/logic/battle.js');
  const { takeReward } = await import('../src/logic/gauntlet.js');
  const names = new Map([[1, '강아지']]);
  assert.equal(meterNameOf(1, { names }), '강아지');
  assert.equal(meterNameOf('1', { names }), '강아지');
  const objNames = { 1: '강아지' };
  assert.equal(meterNameOf(1, { names: objNames }), '강아지');
  // 자라서 1 → 7, 이번 교전 줄은 옛 번호 1
  const st = createGauntlet(D, 'forest-1', 9, { startUnits: 3 });
  const dog = st.field.find((u) => u.speciesId === 'dog') ?? st.field[0];
  const prev = st.field.map((u) => ({ uid: u.uid, speciesId: u.speciesId }));
  const oldId = dog.uid, oldName = dog.stats.name;
  st.phase = 'regroup';
  st.offer = { food: true, taken: null };
  assert.ok(takeReward(st, D, 'food', oldId).ok);
  const grown = [...st.field, ...st.bench].find((u) => u && u.speciesId === dog.speciesId);
  assert.ok(grown, '자란 동물이 있음');
  assert.notEqual(grown.uid, oldId);
  const alias = new Map();
  const root = meterLink(alias, prev, st.field.filter(Boolean).map((u) => ({ uid: u.uid, speciesId: u.speciesId })));
  const name = meterNameOf(oldId, { names: new Map(), root, units: [...st.field, ...st.bench], data: D });
  assert.notEqual(name, '?');
  assert.notEqual(name, '이름 없음');
  assert.ok(name.includes(grown.stats.name) || name === oldName || name === D.unitById[dog.speciesId].name, name);
  // 신화급·키메라 이름
  const spirit = makeUnit(st, D, { kind: 'base', speciesId: 'dog', stage: 'spirit', parts: null, traits: [] });
  assert.equal(meterNameOf(spirit.uid, { units: [spirit], data: D }), spirit.stats.name);
  assert.ok(spirit.stats.name.length > 1 && spirit.stats.name !== '?');
  const rec = D.recipes.find((r) => !r.auto) ?? D.recipes[0];
  const chim = makeUnit(st, D, { kind: 'chimera', speciesId: rec.id, stage: 'adult', parts: [...rec.parts], traits: [] });
  assert.equal(meterNameOf(chim.uid, { units: [chim], data: D }), chim.stats.name);
  assert.ok(chim.stats.name.length > 1 && chim.stats.name !== '?');
});

test('미터 이름: 한 교전을 치른 뒤 모든 줄에 실제 이름이 있음(? 없음)', async () => {
  const { newMeter, meterPull, meterRows, meterNameOf, meterLeaders } = await import('../src/logic/meter.js');
  const st = createGauntlet(D, 'forest-1', 11, { startUnits: 3 });
  st.charging = false;
  const seen = new Map();
  let n = 0;
  while (st.phase === 'fight' && n++ < 3000) {
    for (const u of [...st.field, ...st.bench].filter(Boolean)) if (u.stats?.name) seen.set(+u.uid, u.stats.name);
    tickGauntlet(st, D, 0.1); st.events.length = 0;
  }
  const m = newMeter(); meterPull(m, st.hpLog);
  const nameOf = (uid) => meterNameOf(uid, { names: seen, units: [...st.field, ...st.bench], data: D });
  const rows = meterRows(m, nameOf);
  assert.ok(rows.length >= 1, '기록이 있음');
  for (const r of rows) {
    assert.notEqual(r.name, '?', `${r.uid} 이름이 ?`);
    assert.notEqual(r.name, '이름 없음', `${r.uid} 이름 없음`);
    assert.ok(r.name && r.name.length > 1, `${r.uid} 빈 이름`);
  }
  const lead = meterLeaders(m);
  if (lead.dmg != null) {
    const top = nameOf(lead.dmg);
    assert.notEqual(top, '?');
    assert.notEqual(top, '이름 없음');
  }
});

test('상세보기: 기술 탭 단추와 본문 제목이 겹치지 않음', async () => {
  const { PY, TAB_Y, TAB_H, CY, tabBottom } = await import('../src/logic/detailLayout.js');
  assert.ok(CY - tabBottom() >= 24, `본문이 탭 아래 ${CY - tabBottom()}px뿐`);
  assert.ok(TAB_Y - PY >= 40, '탭이 창 제목 아래');
});
