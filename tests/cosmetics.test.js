// 꾸미기 방: 사기 · 입기 · 벗기, 옛 저장, 상품표와 그림표가 서로 맞는지
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { loadData } from './helpers.js';
import { defaultSave, writeSave, loadSave } from '../src/logic/meta.js';
import { wallet, storeAction } from '../src/logic/soulStore.js';
import { ITEMS, SLOTS, STANDS, AIRS, CAMPS, CHEERS, GLOBES, CURRENCY, itemById, itemsOf, ownsItem, worn, skinOf, standAnimal, cosmeticAction } from '../src/logic/cosmetics.js';
import { SKINS, SPIRIT_SKINS, CHIMERA_SKINS } from '../src/logic/skins.js';
import { STAND_KEYS } from '../src/logic/standArt.js';
import { MAT_KEYS } from '../src/logic/matArt.js';
import { AIR, CHEER, SPRITES, airAt, cheerAt } from '../src/logic/showFx.js';
import { GLOBE_LOOK } from '../src/logic/globeLook.js';

const D = loadData(), ok = () => true;
const manifest = JSON.parse(readFileSync(new URL('../public/assets/manifest.json', import.meta.url))).images;
const rich = () => ({ ...defaultSave(), essence: 9999, stages: Object.fromEntries(D.stages.map((s) => [s.id, { cleared: true, god: true }])), soulStore: { soul: 9999, seal: 999 } });

test('상품표: 이름표가 겹치지 않고, 값은 플레이로 모으는 재화로만', () => {
  assert.equal(new Set(ITEMS.map((i) => i.id)).size, ITEMS.length);
  for (const i of ITEMS) {
    assert.ok(SLOTS.some((s) => s.id === i.slot) && i.name && i.desc, i.id);
    assert.ok(i.gift ? i.price === 0 : Number.isInteger(i.price) && i.price > 0 && CURRENCY[i.currency], i.id);
    if (i.need) assert.ok(D.stageById[i.need], `${i.id} ${i.need}`);
    if (i.art) assert.ok(manifest[i.art] && existsSync(new URL(`../public/${manifest[i.art].replace(/^\.\//, '')}`, import.meta.url)), `${i.id} ${i.art}`);
  }
});

test('상품마다 그려 줄 그림이 있음', () => {
  assert.deepEqual(STANDS.map((i) => i.key).sort(), [...STAND_KEYS].sort());
  assert.deepEqual(AIRS.map((i) => i.key).sort(), Object.keys(AIR).sort());
  assert.deepEqual(CHEERS.map((i) => i.key).sort(), Object.keys(CHEER).sort());
  assert.deepEqual([...new Set(CAMPS.map((i) => i.mat))].sort(), [...MAT_KEYS].sort());
  for (const g of GLOBES) assert.ok(GLOBE_LOOK[g.key], g.id);
});

test('날씨와 축하 연출: 언제 불러도 숫자가 깨지지 않고 있는 그림만 씀', () => {
  const look = (list, at) => { for (const o of list) { for (const v of o) if (typeof v === 'number') assert.ok(Number.isFinite(v), at); assert.ok(['img', 'box', 'halo', 'band'].includes(o[0]), `${at} ${o[0]}`); if (o[0] === 'img') assert.ok(SPRITES[o[1]], `${at} ${o[1]}`); } return list.length; };
  for (const k in AIR) { let n = 0; for (let t = 0; t < 40; t += 0.37) n += look(airAt(k, t), k); assert.ok(n > 0, k); }
  for (const k in CHEER) { let n = 0; for (let t = 0; t < 20; t += 0.21) n += look(cheerAt(k, t), k); assert.ok(n > 0, k); }
  assert.deepEqual(airAt('없는 것', 1), []); assert.deepEqual(cheerAt('없는 것', 1), []);
});

test('영물 스킨은 그 동물에게만, 키메라 스킨은 키메라에게만', () => {
  const s = rich();
  assert.equal(cosmeticAction(s, { type: 'buy', id: 'fox-aurora' }, ok), null);
  assert.equal(cosmeticAction(s, { type: 'buy', id: 'chimera-gold' }, ok), null);
  assert.equal(skinOf(s, { kind: 'base', stage: 'spirit', speciesId: 'fox' }).id, 'fox-aurora');
  assert.equal(skinOf(s, { kind: 'base', stage: 'spirit', speciesId: 'tiger' }), null);
  assert.equal(skinOf(s, { kind: 'base', stage: 'adult', speciesId: 'fox' }), null);
  assert.equal(skinOf(s, { kind: 'chimera', speciesId: 'cheese_thief' }).id, 'chimera-gold');
  assert.equal(skinOf(s, { kind: 'weak' }), null);
  assert.equal(skinOf(null, { kind: 'chimera' }), null);
});

test('모든 상품을 사고 입고 벗을 수 있고, 적힌 값만큼만 줄어듦', () => {
  const s = rich(), start = { essence: s.essence, ...wallet(s) }, spent = { essence: 0, soul: 0, seal: 0 };
  for (const i of ITEMS.filter((x) => !x.gift)) {
    assert.equal(cosmeticAction(s, { type: 'buy', id: i.id }, ok), null, i.id); spent[i.currency] += i.price;
    assert.equal(worn(s, i.slot, i.animal)?.id, i.id);
    assert.match(cosmeticAction(s, { type: 'buy', id: i.id }, ok), /이미/);
    assert.equal(cosmeticAction(s, { type: 'off', slot: i.slot, animal: i.animal }, ok), null);
    assert.equal(worn(s, i.slot, i.animal), null);
    assert.equal(cosmeticAction(s, { type: 'wear', id: i.id }, ok), null);
  }
  assert.deepEqual({ essence: s.essence, ...wallet(s) }, { essence: start.essence - spent.essence, soul: start.soul - spent.soul, seal: start.seal - spent.seal });
});

test('재화 부족 · 잠긴 상품 · 안 산 것 · 저장 실패에는 아무것도 바뀌지 않음', () => {
  const s = defaultSave(), before = structuredClone(s);
  assert.match(cosmeticAction(s, { type: 'buy', id: 'stand-star' }, ok), /부족/);
  assert.match(cosmeticAction(s, { type: 'buy', id: 'farm' }, ok), /스테이지/);
  assert.match(cosmeticAction(s, { type: 'buy', id: 'dragon-rain' }, ok), /13/);
  assert.match(cosmeticAction(s, { type: 'wear', id: 'stand-star' }, ok), /먼저/);
  assert.ok(cosmeticAction(s, { type: 'buy', id: '없는 상품' }, ok));
  assert.ok(cosmeticAction(s, { type: 'off', slot: '없는 자리' }, ok));
  assert.deepEqual(s, before);
  const r = rich(), was = structuredClone(r);
  for (const id of ['fox-snow', 'fox-aurora', 'chimera-gold', 'farm']) if (itemById(id)) assert.match(cosmeticAction(r, { type: 'buy', id }, () => false), /저장하지 못/);
  assert.deepEqual(r, was);
});

test('저장하고 다시 불러도 그대로, 옛 저장과 깨진 저장도 열림', () => {
  const box = {}, st = { getItem: (k) => box[k] ?? null, setItem: (k, v) => { box[k] = v; }, removeItem: (k) => { delete box[k]; } }, s = rich();
  for (const id of ['tiger-lava', 'stand-lotus', 'air-aurora']) assert.equal(cosmeticAction(s, { type: 'buy', id }, (n) => { writeSave(st, n); return true; }), null);
  const back = loadSave(st);
  assert.equal(worn(back, 'spirit', 'tiger').id, 'tiger-lava'); assert.equal(worn(back, 'stand').key, 'lotus'); assert.equal(back.essence, s.essence); assert.deepEqual(wallet(back), wallet(s));
  for (const soulStore of [undefined, null, {}, { look: null }, { look: 3 }, { look: { spirit: null, stand: 5, air: 'stand-lotus' }, owned: null }, { look: { spirit: { tiger: 'fox-aurora' }, stand: 'stand-star' }, owned: { 'fox-aurora': {} } }]) {
    const old = { ...defaultSave(), soulStore };
    for (const { id } of SLOTS) assert.equal(worn(old, id, 'tiger'), null);
    assert.equal(standAnimal(old), 'tiger');
  }
});

test('첫 화면에 서는 영물: 리더, 스킨 입힌 동물, 호랑이 순서 · 아직 못 만난 동물은 세우지 않음', () => {
  const s = rich();
  assert.equal(standAnimal(s), 'tiger');
  cosmeticAction(s, { type: 'buy', id: 'fox-aurora' }, ok); assert.equal(standAnimal(s), 'fox');
  s.soulPet = 'bear'; assert.equal(standAnimal(s), 'bear');
  assert.equal(standAnimal(s, ['fox']), 'fox');
});

test('통합 상점의 예전 상품은 그대로 사고 쓸 수 있음', () => {
  const s = rich(); assert.ok(!storeAction(s, { type: 'buy', id: 'moon' }, ok)?.error);
  assert.ok(ownsItem(s, itemById('moon')));
});

test('스킨: 열여섯 동물에 세 벌씩, 키메라 열 벌', () => {
  assert.equal(new Set(SPIRIT_SKINS.map((s) => s.animal)).size, 16);
  for (const a of new Set(SPIRIT_SKINS.map((s) => s.animal))) { assert.ok(D.unitById[a], a); const t = itemsOf('spirit', a).map((i) => i.tier).sort(); assert.ok(t.length === 3 && t[2] === 3, `${a} ${t}`); }
  assert.equal(CHIMERA_SKINS.length, 10); assert.equal(new Set(SKINS.map((s) => s.name + (s.animal ?? ''))).size, SKINS.length);
});
