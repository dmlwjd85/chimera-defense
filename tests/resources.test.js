// 재화 안내(모으는 곳)가 실제 정산과 맞는지. 보상 숫자를 바꾸면 안내도 같이 바뀌어야 함
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { loadData } from './helpers.js';
import { defaultSave, essenceMult, settleRun, shopOffers, GENE_POTION_PRICE } from '../src/logic/meta.js';
import { wallet } from '../src/logic/soulStore.js';
import { createGauntlet, gcfg } from '../src/logic/gauntlet.js';
import { prepareChoices } from '../src/logic/deckChoices.js';
import { resourceInfo, RESOURCE_KEYS } from '../src/logic/resources.js';

const D = loadData();
const text = (key, save = defaultSave(), state = null) => resourceInfo(key, save, D, state).lines.join('\n');
/** 새 저장으로 한 판을 끝낸 것처럼 정산 */
function run(opts = {}, patch = {}, save = defaultSave()) {
  const s = createGauntlet(D, opts.stageId ?? 'forest-1', 7, opts);
  Object.assign(s, { result: 'clear', phase: 'ended', wins: 0, wavesCleared: 0, relics: [], gold: 0, downs: 9, life: 1, matchHits: 0 }, patch);
  s.finds = { recipes: [], species: [], flops: [], ...(patch.finds ?? {}) };
  const before = { ...wallet(save) };
  const report = settleRun(save, s, D);
  return { save, report, before, after: wallet(save) };
}

test('영혼석: 난이도마다 적힌 만큼, 업적은 하나에 2개', () => {
  const line = text('soul');
  for (const [tier, name] of [[null, '노멀'], ['hard', '하드'], ['hardcore', '하드코어'], ['god', '신계']]) {
    const { report, save } = run(tier === 'hard' ? { hard: true } : { tier });
    const got = report.soulGain - 2 * report.achievements.length;
    assert.match(line, new RegExp(`${name} ${got}(\\D|$)`), `${name} ${got}`);
    assert.equal(new Set(save.achievements).size, report.achievements.length);
  }
  assert.match(line, /업적을 하나 이룰 때마다 2개/);
});

test('신계 인장: 신계 첫 승리와 다시 이긴 때', () => {
  const save = defaultSave();
  const first = run({ tier: 'god' }, {}, save).report.sealGain, again = run({ tier: 'god' }, {}, save).report.sealGain;
  assert.match(text('seal'), new RegExp(`처음 깨면 ${first}개`));
  assert.match(text('seal'), new RegExp(`다시 깨면 ${again}개`));
  assert.equal(run({ tier: 'hardcore' }).report.sealGain, 0);
});

test('에센스: 클리어 · 첫 클리어 · 새 동물 · 새 키메라 · 패배 · 하드', () => {
  const save = defaultSave(), t = text('essence');
  const first = run({}, {}, save).report.essence, again = run({}, {}, save).report.essence;
  assert.match(t, new RegExp(`깨면 ${again}개, 처음 깨면 ${first - again}개 더`));
  assert.match(t, new RegExp(`새 동물을 만나면 ${run({}, { finds: { species: ['fox'] } }, save).report.essence - again}개`));
  assert.match(t, new RegExp(`새 키메라는 ${run({}, { finds: { recipes: [D.recipes[0].id] } }, save).report.essence - again}개`));
  assert.ok(run({}, { result: 'lose', wavesCleared: 5 }).report.essence > 0);
  assert.ok(run({ hard: true }, {}, save).report.essence > again);
});

test('난이도 고르기에 적힌 에센스 배수 = 실제로 받는 배수', () => {
  // 반올림이 묻히도록 웨이브를 많이 깬 판으로 견줌
  const got = (opts) => run(opts, { wavesCleared: 4000 }).report.essence, normal = got({});
  for (const [tier, opts] of [['normal', {}], ['hard', { hard: true }], ['hardcore', { tier: 'hardcore' }], ['god', { tier: 'god' }]]) {
    assert.ok(Math.abs(got(opts) / normal - essenceMult(D, tier)) < 0.001, `${tier}: 받은 배수 ${got(opts) / normal}, 적힌 배수 ${essenceMult(D, tier)}`);
  }
  assert.equal(essenceMult(D, 'hardcore'), 3);
  // 화면 글자는 숫자를 직접 적지 않고 essenceMult에서 읽음
  const src = readFileSync(new URL('../src/scenes/GauntletScene.js', import.meta.url), 'utf8');
  for (const tier of ['hard', 'hardcore']) assert.ok(src.includes("에센스 ×${essenceMult(this.D, '" + tier + "')}"), tier);
  assert.doesNotMatch(src, /에센스 ×\d/);
});

test('유물 조각: 유물 · 이긴 교전 · 클리어 · 일일 도전', () => {
  const save = defaultSave(), t = text('shards');
  run({}, {}, save);
  const base = run({}, {}, save).report.shards;
  const relic = D.relicCfg.relics.find((r) => r.gauntlet).id;
  assert.ok(run({}, { relics: [relic] }, save).report.shards > base);
  const per = +t.match(/교전을 (\d+)번/)[1];
  assert.equal(run({}, { wins: per }, save).report.shards, base + 1);
  assert.equal(run({}, { wins: per - 1 }, save).report.shards, base);
  const god = run({ tier: 'god' }); run({ tier: 'god' }, {}, god.save);
  assert.match(t, new RegExp(`깨면 ${base}~${run({ tier: 'god' }, {}, god.save).report.shards}개`));
  assert.match(t, new RegExp(`하루 한 번 ${gcfg(D).daily.shards}개`));
});

test('금화: 남은 금화가 주머니로, 한도까지 · 유전자 물약 값은 상점과 같음', () => {
  const { save } = run({}, { gold: 9999 });
  assert.match(text('pouch'), new RegExp(`주머니에는 ${save.pouch}까지`));
  const item = shopOffers(defaultSave(), D).items.find((x) => x.kind === 'gene');
  assert.equal(item.price, GENE_POTION_PRICE);
  assert.match(text('potion'), new RegExp(`금화 ${item.price}`));
  assert.match(item.desc, new RegExp(text('potion').match(/\+\d+%/)[0].replace('+', '\\+')));
});

test('해금 게이지와 별: 적힌 만큼 참', () => {
  const t = text('gauge'), all = run({}, { downs: 0, life: 99 }).report, some = run({}, {}).report, lost = run({}, { result: 'lose', wins: 1 }).report;
  const [, clear, star] = t.match(/깨면 (\d+), 별 하나마다 (\d+)/).map(Number), flawless = +t.match(/않으면 (\d+)/)[1];
  assert.equal(some.stars, 1); assert.equal(all.stars, 3);
  assert.equal(some.gauge.gain, clear + star);
  assert.equal(all.gauge.gain, clear + 3 * star + flawless);
  assert.equal(lost.gauge.gain, +t.match(/이긴 교전마다 (\d+)/)[1]);
  assert.equal(run({ hard: true }, { downs: 9 }).report.gauge.gain, +t.match(/하드부터는 (\d+)배/)[1] * (clear + 2 * star));
  const downs = +text('stars').match(/(\d+)번 이하/)[1];
  assert.equal(run({}, { downs }).report.stars, 2);
  assert.equal(run({}, { downs: downs + 1 }).report.stars, 1);
});

test('연성석: 모험에서 교전 3번마다 1개', () => {
  const s = createGauntlet(D, 'forest-1', 7, {}); s.offer = { relic: [] }; s.stones = 0;
  for (let enc = 1; enc <= 6; enc++) { s.enc = enc; prepareChoices(s, D, {}); }
  assert.equal(s.stones, 2);
  assert.match(text('stone'), /3번 할 때마다 1개/);
});

test('화면에서 부르는 재화 이름은 모두 안내가 있고, 한 장(7줄)에 들어감', () => {
  const dir = new URL('../src/scenes/', import.meta.url), used = new Set();
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.js') && x !== 'resourceUi.js')) {
    const src = readFileSync(new URL(f, dir), 'utf8');
    for (const m of src.matchAll(/resourceZone\(\w+, '(\w+)'/g)) used.add(m[1]);
    for (const m of src.matchAll(/resourceText\([^\n]*?, '(\w+)'(?:, \{ (?:depth|height)|\))/g)) used.add(m[1]);
  }
  for (const k of ['soul', 'seal', 'essence', 'shards', 'pouch', 'gold', 'gauge', 'stars', 'potion', 'stone']) assert.ok(used.has(k), k);
  for (const k of [...used, ...RESOURCE_KEYS]) {
    const info = resourceInfo(k, defaultSave(), D);
    assert.ok(info, k);
    assert.ok(info.lines.length <= 7, `${k} ${info.lines.length}줄`);
    // 글자 36px, 줄 너비 1000px: 한글은 한 칸, 숫자·기호·빈칸은 반 칸으로 셈
    const cells = (l) => [...l].reduce((n, c) => n + (c > '\u1100' ? 1 : 0.5), 0);
    for (const l of info.lines) { assert.ok(cells(l) <= 28, `${k}: ${l}`); assert.doesNotMatch(l, /undefined|NaN|null/); }
  }
  assert.equal(resourceInfo('constructor', defaultSave(), D), null);
});
