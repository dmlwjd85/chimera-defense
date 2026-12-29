import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import { createGauntlet, tickGauntlet, gcfg } from '../src/logic/gauntlet.js';
import { openingPair, frontPair, entryProgress, runFraction, faceBeat } from '../src/scenes/engagement.js';

test('출전 대치는 살아 있는 실제 힘싸움 조만 사용하고 보스를 우선한다', () => {
  const field = [null, {uid:1,hp:10}, {uid:2,hp:10}];
  const enemies = [{eid:3,hp:10}, {eid:4,hp:10,boss:true}];
  const state = {field,enemies,clashes:[{uid:1,eid:3},{uid:2,eid:4}]};
  assert.deepEqual(openingPair(state), {hero:field[2],foe:enemies[1]});
  field[2].resting = true;
  assert.equal(openingPair(state).hero.uid, 1);
  assert.equal(openingPair(state).foe, enemies[1], '보스가 다른 길에 있어도 얼굴 대치는 보스');
  enemies[0].hp = 0;
  assert.equal(openingPair(state), undefined);
  assert.equal(openingPair({field,enemies}), undefined);
});

test('얼굴 대치는 출발 후 한 번만 보이고 마지막 돌진과 충돌은 전장에서 보인다', () => {
  let visible = false, count = 0;
  for (let i=0; i<=100; i++) {
    const p = i/100, {alpha} = faceBeat(p);
    if (alpha>0 && !visible) count++;
    visible = alpha>0;
    if (p<=.1 || p>=.67) assert.equal(alpha,0);
    if (p>=.21 && p<=.55) assert.equal(alpha,1);
  }
  assert.equal(count,1);
  assert.equal(runFraction(.1,.16,false),0);
  assert.ok(runFraction(.1,0,true)>0);
  assert.equal(entryProgress(0,1,0,0,false),1);
});

for (const speed of [1,1.5,2]) {
  test(`첫 교전 ×${speed}에서 출전과 돌격이 끊김 없이 실제 충돌 한 번으로 이어진다`, () => {
    const data=loadData(), s=createGauntlet(data,'forest-1',351,{});
    const pair=openingPair(s), charge=gcfg(data).charge, duration=1.21/Math.sqrt(speed);
    let front=0, rear=0, contacts=0;
    for (let frame=0;frame<180;frame++) {
      const left=Math.max(0,duration-frame/60);
      s.events.length=0;
      if (!left) tickGauntlet(s,data,1.35*speed/60);
      const p=entryProgress(left,duration,charge,s.encTime,s.charging);
      const a=runFraction(p,0,true), b=runFraction(p,.16,false);
      assert.ok(a>=front && a<=1 && b>=rear && b<=1);
      if (s.charging) assert.ok(a<1);
      for (const ev of s.events.filter(e=>e.type==='collide')) {
        assert.equal(a,1);
        assert.equal(b,1);
        assert.ok(front>.95 && front<1);
        assert.ok(ev.pairs.some(c=>c.uid===pair.hero.uid && c.eid===pair.foe.eid));
        contacts++;
      }
      front=a; rear=b;
    }
    assert.equal(contacts,1);
  });
}

test('탱커 맞대결 클로즈업은 교전마다: 맞붙은 짝이 없으면 양쪽 맨 앞 친구끼리', () => {
  const st = (u) => u.style, field = [{ uid: 1, hp: 5, seat: 4, style: 'ranged' }, { uid: 2, hp: 5, seat: 2, style: 'bruiser' }, { uid: 3, hp: 5, seat: 1, style: 'bruiser' }], enemies = [{ eid: 1, hp: 4, seat: 7, style: 'support' }, { eid: 2, hp: 4, seat: 1, style: 'skirm' }];
  assert.equal(frontPair({ field, enemies }, st).hero.uid, 3, '가운데 탱커'); assert.equal(frontPair({ field, enemies }, st).foe.eid, 2); assert.equal(frontPair({ field, enemies: [...enemies, { eid: 9, hp: 4, seat: 4, boss: true, style: 'bruiser' }] }, st).foe.eid, 9); assert.equal(frontPair({ field: [], enemies }, st), undefined);
});
