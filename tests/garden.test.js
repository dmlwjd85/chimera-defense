import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import { defaultSave } from '../src/logic/meta.js';
import * as G from '../src/logic/garden.js';

const D = loadData();
const withStars = (n) => { const s = defaultSave(); s.stages = {}; for (let i = 0; i < 12; i++) s.stages['s' + i] = { cleared: true, stars: Math.max(0, Math.min(3, n - i * 3)) }; return s; };

test('무릉도원 칸: 처음 1마리, 별 3개마다 +1, 최대 10', () => {
  assert.equal(G.gardenSlots(withStars(0), D), 1);
  assert.equal(G.gardenSlots(withStars(3), D), 2);
  assert.equal(G.gardenSlots(withStars(8), D), 3);
  assert.equal(G.gardenSlots(withStars(36), D), 10);
  assert.equal(G.starsToNextSlot(withStars(8), D), 1);
  assert.equal(G.starsToNextSlot(withStars(36), D), 0);
});

test('무릉도원: 도감에서 만난 동물만 고름, 칸이 차면 못 데려옴, 돌려보내기', () => {
  const s = withStars(3); s.codex.units = ['dog', 'fox']; s.codex.spirits = ['fox'];
  const list = G.gardenChoices(s, D);
  assert.ok(list.some((c) => c.id === 'dog' && c.stage === 'adult'));
  assert.ok(list.some((c) => c.id === 'fox' && c.stage === 'spirit'));
  assert.ok(!list.some((c) => c.id === 'tiger'));
  assert.ok(G.addGardenAnimal(s, D, list[0]).ok);
  assert.ok(G.addGardenAnimal(s, D, list[1]).ok);
  assert.equal(G.addGardenAnimal(s, D, list[2]).reason, 'full');
  assert.ok(G.removeGardenAnimal(s, s.garden.animals[0].key).ok);
  assert.equal(s.garden.animals.length, 1);
});

test('무릉도원: 쓰다듬기는 그 종 경험 +1, 하루 10번까지', () => {
  const s = withStars(0); s.speciesXp = {};
  for (let i = 0; i < 12; i++) G.petAnimal(s, D, { id: 'dog', kind: 'base' }, '2026-11-27');
  assert.equal(s.speciesXp.dog, 10);
  G.petAnimal(s, D, { id: 'dog', kind: 'base' }, '2026-11-28');
  assert.equal(s.speciesXp.dog, 11);
});

test('무릉도원: 소품 놓기·옮기기·치우기, 정해진 수까지', () => {
  const s = withStars(0);
  const MAX = G.gcfgGarden(D).maxProps;
  for (let i = 0; i < MAX; i++) assert.ok(G.addProp(s, D, 'peach', 100 + i, 500).ok);
  assert.equal(G.addProp(s, D, 'pond', 1, 1).reason, 'full');
  assert.ok(G.moveProp(s, 0, 300, 520)); assert.equal(s.garden.props[0].x, 300);
  assert.ok(G.removeProp(s, 0)); assert.equal(s.garden.props.length, MAX - 1);
  assert.equal(G.meetKind({ id: 'wolf' }, { id: 'rabbit' }, D), 'chase');
  assert.equal(G.meetKind({ id: 'rabbit' }, { id: 'wolf' }, D), 'flee');
  assert.equal(G.meetKind({ id: 'dog' }, { id: 'dog' }, D), 'same');
});

test('전설 조각: 한 판에 전설 짝 두 종 성체가 함께 있으면 조각 하나(판마다 한 번), 6개면 레시피 공개', async () => {
  const { createGauntlet, legendCheck } = await import('../src/logic/gauntlet.js');
  const { settleRun } = await import('../src/logic/meta.js');
  const st = createGauntlet(D, 'forest-1', 3, {});
  const mk = (id) => ({ ...st.field[0], uid: 900 + id.length, kind: 'base', speciesId: id, stage: 'adult' });
  st.bench[0] = mk('bison'); st.bench[1] = mk('eagle');
  legendCheck(st, D); legendCheck(st, D);
  assert.deepEqual(st.finds.legendShards, ['bison+eagle']);
  assert.equal(st.events.filter((e) => e.type === 'legendShard').length, 1);
  const s = withStars(0);
  for (let i = 0; i < 6; i++) { const r = settleRun(s, st, D); if (i < 5) assert.equal(r.legendShards[0].done, false); else assert.equal(r.legendShards[0].done, true); }
  assert.equal(s.legendShards['bison+eagle'], 6);
  assert.ok(s.codex.legends.includes('bison+eagle'));
});

test('무릉도원 소품과 어울리기: 새·원숭이는 나무에 앉고, 물 좋아하는 동물은 연못에 들어가고, 소품마다 누구나 할 일이 있음', () => {
  const acts = (id, prop, kind = 'base', parts = null) => G.propActsFor({ id, kind, parts }, prop).map((a) => a.act);
  assert.ok(acts('crow', 'peach').includes('perch'));
  assert.ok(acts('eagle', 'peach').includes('perch'));
  assert.ok(acts('monkey', 'peach').includes('perch'));
  assert.ok(!acts('bear', 'peach').includes('perch'));
  assert.ok(acts('bear', 'peach').includes('shake'));
  assert.ok(acts('frog', 'pond').includes('swim'));
  assert.ok(!acts('crow', 'pond').includes('swim'));
  assert.ok(acts('crow', 'pond').includes('drink'));
  assert.ok(acts('rabbit', 'flowers').includes('graze'));
  assert.ok(acts('rooster', 'nest').includes('brood'));
  // 키메라는 첫 부위 종을 따름
  assert.ok(acts('x', 'pond', 'chimera', ['frog', 'bear']).includes('swim'));
  // 모든 소품: 그림 열쇠·이름이 있고, 어떤 동물이든 할 일이 하나는 있음
  for (const prop of G.GARDEN_PROPS) {
    assert.ok(G.PROP_ART[prop] && G.PROP_NAME[prop], prop);
    for (const u of D.units) assert.ok(G.propActsFor({ id: u.id, kind: 'base' }, prop).length >= 1, `${prop} ${u.id}`);
  }
  // 고르기: 무게대로, 자리가 없으면 다른 행동, 다 없으면 null
  assert.equal(G.pickPropAct({ id: 'crow' }, 'peach', () => 0).act, 'perch');
  assert.equal(G.pickPropAct({ id: 'crow' }, 'peach', () => 0, (a) => a.act !== 'perch').act, 'nap');
  assert.equal(G.pickPropAct({ id: 'crow' }, 'peach', () => 0.5, () => false), null);
  assert.equal(G.pickPropAct({ id: 'crow' }, 'nope'), null);
  // 새 소품도 놓을 수 있음
  const s = withStars(0);
  for (const id of ['drum', 'bell', 'fountain', 'nest', 'feed']) assert.ok(G.addProp(s, D, id, 400, 500).ok, id);
});

test('종 모이기 자리: 마릿수만큼, 풀밭 안, 종을 가리지 않고, 서로 겹치지 않음', async () => {
  const { gatherSlots } = await import('../src/logic/garden.js');
  const ground = { x0: 80, x1: 1200, y0: 450, y1: 650 };
  for (const [bx, by] of [[640, 560], [100, 455], [1190, 645], [640, 450], [300, 650]]) {
    for (const n of [1, 4, 10]) {
      const s = gatherSlots(n, bx, by, ground);
      assert.equal(s.length, n);
      for (const [x, y] of s) {
        assert.ok(x >= ground.x0 && x <= ground.x1 && y >= ground.y0 && y <= ground.y1, `풀밭 밖 ${x},${y}`);
        assert.ok(Math.hypot(x - bx, y - by) > 40, `종 위에 섬 ${x},${y}`);
      }
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) assert.ok(Math.hypot(s[i][0] - s[j][0], s[i][1] - s[j][1]) > 24, `겹침 ${s[i]} ${s[j]} (종 ${bx},${by}, ${n}마리)`);
    }
  }
});

test('무릉도원 상점(2026-12-06): 땅 3칸 더 · 계절 · 테마를 에센스로 사고, 테마 소품은 테마를 사야 놓음', () => {
  const s = withStars(0); s.essence = 1000;
  const g = G.gardenOf(s), c = G.gcfgGarden(D);
  assert.equal(g.pages, 1); assert.equal(g.theme, 'garden'); assert.equal(g.season, 'spring');
  for (let i = 0; i < 3; i++) assert.ok(G.buyPage(s, D).ok);
  assert.equal(g.pages, 4); assert.equal(G.buyPage(s, D).reason, 'max');
  assert.equal(s.essence, 1000 - c.pageCosts.reduce((a, b) => a + b, 0));
  assert.equal(G.addProp(s, D, 'palm', 300, 500).reason, 'locked');
  const e0 = s.essence;
  assert.ok(G.useTheme(s, D, 'beach').bought); assert.equal(s.essence, e0 - c.themeCost); assert.equal(g.theme, 'beach');
  assert.ok(G.addProp(s, D, 'palm', 300, 500).ok);
  assert.ok(!G.useTheme(s, D, 'garden').bought); assert.equal(g.theme, 'garden');
  assert.ok(G.useSeason(s, D, 'winter').bought); assert.equal(g.season, 'winter');
  s.essence = 0;
  assert.equal(G.useSeason(s, D, 'autumn').reason, 'essence'); assert.equal(g.season, 'winter');
  // 하늘에 띄운 소품(나무 위 둥지)에서는 날아오르는 행동만
  assert.equal(G.pickPropAct({ id: 'dog' }, 'nest', () => 0, () => true, true), null);
  assert.equal(G.pickPropAct({ id: 'crow' }, 'nest', () => 0, () => true, true).act, 'brood');
});

test('무릉도원 테마마다 소품 배치가 따로(바꾸면 그 테마 배치로, 돌아오면 원래대로)', () => {
  const s = withStars(0); s.essence = 1000;
  assert.ok(G.addProp(s, D, 'peach', 300, 500).ok);
  assert.ok(G.useTheme(s, D, 'beach').ok);
  assert.equal(s.garden.props.length, 0);
  assert.ok(G.addProp(s, D, 'palm', 400, 520).ok);
  assert.ok(G.useTheme(s, D, 'garden').ok);
  assert.deepEqual(s.garden.props.map((p) => p.id), ['peach']);
  assert.ok(G.useTheme(s, D, 'beach').ok);
  assert.deepEqual(s.garden.props.map((p) => p.id), ['palm']);
  G.gardenOf(s); assert.deepEqual(s.garden.layouts.garden.map((p) => p.id), ['peach']);
});
