import test from 'node:test';
import assert from 'node:assert/strict';
import { smallTouchScreen, phoneLayout, phoneButtonSize, readingPages } from '../src/logic/reading.js';

test('touch layout follows the fitted canvas, independent of pixel density', () => {
  for (const [w,h] of [[640,320],[740,360],[844,390],[960,540],[1080,480]]) {
    assert.equal(smallTouchScreen(w,h,true),true);
  }
  assert.equal(smallTouchScreen(1280,720,true),false);
  assert.equal(smallTouchScreen(740,360,false),false);
  assert.equal(phoneLayout(),false);
});

test('important actions have a 16px or larger target font on a 360px high phone', () => {
  for (const h of [52,56,64,76,88]) assert.ok(phoneButtonSize(h,18)*.5 >= 16);
  assert.equal(phoneButtonSize(64,44),44);
});

test('details keep whole paragraphs together and preserve manual line breaks', () => {
  const lines = ['첫째',null,'둘째\n셋째',false,'넷째\n다섯째'];
  assert.deepEqual(readingPages(lines,s=>[s],3), ['첫째\n둘째\n셋째','넷째\n다섯째']);
});

test('long details continue without dropping or duplicating lines', () => {
  const rows = Array.from({length:18},(_,i)=>'친구 '+i);
  const pages = readingPages(['전체'],()=>rows);
  assert.deepEqual(pages.map(x=>x.split('\n').length),[7,7,4]);
  assert.deepEqual(pages.join('\n').split('\n'),rows);
});
