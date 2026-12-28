import test from 'node:test';
import assert from 'node:assert/strict';
import { sourceKey, transferable } from '../src/logic/transfer.js';
import { defaultSave } from '../src/logic/meta.js';

test('세이브에서 도감, 진행, 정비 설정만 꺼내고 로그인과 구매 정보는 보내지 않는다', () => {
  const s = defaultSave();
  s.stages['forest-1'] = { cleared:true, stars:3 };
  s.essence = 719;
  s.codex.units.push('wolf');
  Object.assign(s, { savedAt: 12345, email: 'private', bought:{private:1}, ladderName:'private', token:'private', live:'private' });
  const copy = transferable(JSON.stringify(s), []);
  assert.deepEqual(copy.stats, { cleared:1, stars:3, essence:719, at:12345 });
  assert.ok(JSON.parse(copy.raw).codex.units.includes('wolf'));
  assert.ok(!copy.raw.includes('private'));
  assert.equal(s.bought.private,1);
});
test('빈 기록, 손상된 도감, 중단된 판을 복원할 수 없는 기록은 전송하지 않는다', () => {
  for (const data of [null, {}, defaultSave(), {stages:{},codex:{units:'wrong'},essence:1},
    {stages:{},codex:{},runSave:{stageId:'none'}}, {stages:[],codex:{},essence:3}]) {
    assert.throws(() => transferable(JSON.stringify(data), []));
  }
});
test('같은 원본은 로그인 방식과 기기에 관계없이 같은 가져오기 키를 쓴다', async () => {
  const key = await sourceKey('game-uid');
  assert.match(key, /^[0-9a-f]{64}$/);
  assert.equal(key, await sourceKey('game-uid'));
  assert.notEqual(key, await sourceKey('other'));
});
