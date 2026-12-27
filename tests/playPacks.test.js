import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadData } from './helpers.js';
import { SKU, createPlay } from '../src/logic/playThemes.js';
import { PACKS, takeGrants, carryBought, boughtTotal } from '../src/logic/playPacks.js';
import { defaultSave, writeSave, loadSave } from '../src/logic/meta.js';
import { wallet, storeAction } from '../src/logic/soulStore.js';
import { statFloor } from '../src/logic/achievements.js';

const file = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const R = (c) => c.repeat(32), [E300, E1000, S100] = PACKS.map((p) => p.id);
const store = () => { const db = new Map(); return { getItem: (k) => db.get(k) ?? null, setItem: (k, v) => db.set(k, v), removeItem: (k) => db.delete(k) }; };
function shop() {
  const sent = [], bridge = { postMessage: (m) => sent.push(m) }, play = createPlay(bridge);
  return { play, sent, tell: (d) => bridge.onmessage({ data: JSON.stringify({ id: SKU, owned: false, status: 'ready', ...d }) }) };
}

test('상품 이름은 게임 · Android · Play Console 목록이 모두 같고 소모성', () => {
  const list = JSON.parse(file('android-play/play-products.json')), java = file('android-play/src/com/jjaem/chimeradefense/PlayStore.java');
  assert.deepEqual(list.products.filter((p) => p.consumable).map((p) => p.productId), PACKS.map((p) => p.id));
  const inJava = java.match(/PACKS = [^;]+;/)[0].match(/chimera\.[a-z0-9.]+/g);
  assert.deepEqual(inJava, PACKS.map((p) => p.id));
  for (const p of PACKS) { const row = list.products.find((x) => x.productId === p.id); assert.ok(row.name.includes(p.n.toLocaleString('ko-KR')), p.id); assert.ok(p.id.includes(`.${p.kind}.${p.n}.`)); }
  assert.match(file('android-play/build.gradle'), new RegExp(`versionCode ${list.versionCode}\\b`));
});

test('살 수 있을 때만, 정해진 상품만 결제를 부름', () => {
  const { play, sent, tell } = shop();
  play.buyPack(E300); assert.deepEqual(sent, ['listen']);
  tell({ packs: { [E300]: { price: '₩1,200', canBuy: true }, [S100]: { price: '₩1,200', canBuy: true, pending: true }, [E1000]: { price: '', canBuy: true }, 'other.sku': { price: '₩1', canBuy: true } } });
  assert.deepEqual(Object.keys(play.state().packs).sort(), [E300, S100, E1000].sort());
  play.buyPack(S100); play.buyPack(E1000); play.buyPack('other.sku'); assert.equal(sent.length, 1);
  play.buyPack(E300); play.buyPack(E300);
  assert.deepEqual(sent.slice(1), ['purchase:' + E300]);
  assert.equal(play.state().packStatus, 'paying');
});

test('같은 영수증은 한 번만 더하고, 저장에 실패하면 받았다고 알리지 않음', () => {
  const { play, sent, tell } = shop(), save = defaultSave(), db = store();
  const grants = [{ receipt: R('a'), id: E300, count: 1 }, { receipt: R('b'), id: S100, count: 2 }, { receipt: 'bad', id: E300, count: 1 }, { receipt: R('c'), id: 'other', count: 1 }];
  tell({ grants });
  assert.deepEqual(takeGrants(play, save, () => false), []);
  assert.equal(save.essence, 0); assert.equal(save.bought, undefined); assert.equal(sent.length, 1);
  save.savedAt = 5000;
  assert.deepEqual(takeGrants(play, save, (n) => writeSave(db, n, { preserveTime: true })), [{ kind: 'essence', n: 300 }, { kind: 'soul', n: 200 }]);
  assert.equal(save.essence, 300); assert.equal(wallet(save).soul, 240);
  assert.equal(save.savedAt, 5002);      // 다른 기기의 더 최근 기록을 덮지 않게 조금만
  assert.deepEqual(sent.slice(1), ['granted:' + R('a'), 'granted:' + R('b')]);
  // 알리기 전에 꺼졌다 켜진 것처럼 또 옴: 더하지 않고 알리기만
  const again = loadSave(db); tell({ grants });
  assert.deepEqual(takeGrants(play, again, () => { throw Error('저장할 일이 없음'); }), []);
  assert.equal(again.essence, 300); assert.equal(sent.length, 5);
});

test('산 재화는 쓸 수 있고, 다른 기록으로 바꿔도 한 번만 따라감', () => {
  const { play, tell } = shop(), save = defaultSave(), keep = () => true;
  tell({ grants: [{ receipt: R('a'), id: S100, count: 1 }, { receipt: R('b'), id: E1000, count: 1 }] });
  takeGrants(play, save, keep);
  assert.equal(storeAction(save, { type: 'buy', id: 'globe' }, keep), null);
  assert.equal(wallet(save).soul, 50);
  const other = { ...defaultSave(), essence: 7 };
  assert.equal(carryBought(other, save), 2); assert.equal(carryBought(other, save), 0);
  assert.equal(other.essence, 1007); assert.equal(wallet(other).soul, 140);
  assert.equal(boughtTotal(other, 'essence'), 1000);
  assert.equal(carryBought(other, null), 0);
  assert.equal(carryBought(other, { bought: { [R('d')]: { kind: 'essence', n: -5 }, [R('e')]: { kind: 'seal', n: 5 }, x: { kind: 'essence', n: 5 } } }), 0);
});

test('돈으로 산 에센스는 모은 에센스 업적에 들어가지 않음', () => {
  const D = loadData(), save = { ...defaultSave(), essence: 120 };
  const before = statFloor(save, D).essence;
  carryBought(save, { bought: { [R('f')]: { kind: 'essence', n: 1000, at: 1 } } });
  assert.equal(save.essence, 1120); assert.equal(statFloor(save, D).essence, before);
});

test('기록을 고르거나 되살리거나 처음부터 다시 할 때 산 재화를 옮김', () => {
  const ui = file('src/scenes/accountUi.js');
  assert.match(ui, /if \(!r\.differentOwner\) moved=carryBought\(next,local\)/);
  assert.match(ui, /carryBought\(local,r\.cloud\)/);
  assert.match(ui, /carryBought\(restored,cur\)/);
  assert.match(ui, /import \{[^}]*writeSave[^}]*\} from '\.\.\/logic\/meta\.js'/);
  assert.match(file('src/scenes/TitleScene.js'), /carryBought\(fresh, this\.registry\.get\('save'\)\)/);
});
