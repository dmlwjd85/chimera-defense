import test from 'node:test';
import assert from 'node:assert/strict';
import { spellGrid, spellLabel } from '../src/scenes/spellBar.js';

test('휴대폰 마법 1~8개가 모두 화면 안에 있고 배속, 마력, 이웃 버튼을 침범하지 않는다', () => {
  for (let n=1;n<=8;n++) {
    const {slots}=spellGrid(n,true);
    assert.equal(slots.length,n);
    for (const a of slots) {
      assert.ok(a.x-a.w/2>748+36 && a.x+a.w/2<=1258);
      assert.ok(a.y-a.h/2>=636 && a.y+a.h/2<=716);
      assert.ok(a.w>=100 && a.h>=38);
      for (const b of slots) if (b!==a) assert.ok(Math.abs(a.x-b.x)>a.w || Math.abs(a.y-b.y)>a.h);
    }
  }
});

test('마법은 휴대폰에서 이름과 비용을 표시하고 재사용 대기 중에는 초를 올림한다', () => {
  const b={id:'guard',def:{name:'수호의 장막',icon:'🛡'},rows:2,w:109};
  assert.equal(spellLabel({...b,id:'meteor'},true,40,0),'별똥별 40');
  assert.equal(spellLabel(b,true,45,0),'수호 45');
  assert.equal(spellLabel(b,true,45,1.3),'수호 2초');
  assert.equal(spellLabel(b,false,45,0),'🛡 45');
});
