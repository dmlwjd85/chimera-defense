// 직접 해 보고 고친 것(2026-12-28)이 다시 망가지지 않게: 받침, 키메라 탄생 장면, 첫 판의 성장 장면과 문 체력
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { josa } from '../src/logic/josa.js';
import { makeT } from '../src/text.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const G = read('../src/scenes/GauntletScene.js');

test('받침에 맞는 조사를 고름', () => {
  for (const [a, b] of [['개을(를) 한 마리 더', '개를 한 마리 더'], ['수탉와(과) 정이', '수탉과 정이'], ['토끼와(과) 정이', '토끼와 정이'], ['슬라임(으)로 변신', '슬라임으로 변신'],
    ['늑대(으)로 변신', '늑대로 변신'], ['달(으)로', '달로'], ['여우은(는)', '여우는'], ['성체 곰이(가)', '성체 곰이'], ['A은(는)', 'A는'], ['괄호(그냥) 글', '괄호(그냥) 글']]) assert.equal(josa(a), b);
  assert.equal(josa(null), '');
  assert.equal(makeT({ k: '성체 {name}이(가) 1마리뿐' })('k', { name: '여우' }), '성체 여우가 1마리뿐');
});

test('화면 코드의 고르는 조사는 모두 josa를 거침', () => {
  const miss = [];
  for (const dir of ['../src/scenes/', '../src/logic/']) for (const f of readdirSync(new URL(dir, import.meta.url)).filter((x) => x.endsWith('.js') && x !== 'josa.js')) {
    read(dir + f).split('\n').forEach((l, i) => { if (/\}(은\(는\)|이\(가\)|을\(를\)|와\(과\)|\(으\)로)/.test(l) && !/josa\(|this\.ticker\(|\bsay\(state/.test(l)) miss.push(`${f}:${i + 1}`); });
  }
  assert.deepEqual(miss, []);
});

test('안내 글의 {이름} 뒤 조사는 두 가지를 다 적어 둠', () => {
  for (const f of ['guide', 'hints']) for (const m of read(`../public/data/${f}.json`).matchAll(/\{(name|a|b|what|spell)\}(을|를|이|가|은|는|와|과)(?=[ ,.])/g)) assert.fail(`${f}.json: ${m[0]}`);
});

test('키메라가 태어나면 탄생 장면이 나옴(다른 갈래에 가리지 않음)', () => {
  const body = G.slice(G.indexOf('\n  celebrateMerge(r,to) {'), G.indexOf('// ---------- 끝 ----------'));
  const chain = body.slice(body.indexOf("if (r.kind === 'gradeUp')"));
  assert.ok(!/else\s*$/.test(body.slice(0, body.indexOf("if (r.kind === 'gradeUp')"))), '탄생 장면 갈래가 앞의 if에 이어지면 안 됨');
  assert.match(chain, /else if \(r\.kind === 'chimera'\) \{[^\n]*birthCut\(/);
  assert.match(chain, /r\.kind === 'chimera' && r\.miracle\) \{[^\n]*birthCut\(/);
});

test('첫 판에도 자라는 장면과 문 체력이 나옴', () => {
  const grow = G.slice(G.indexOf('\n  growFirst(next) {'), G.indexOf('\n  growFirst(next) {') + 700);
  assert.ok(!grow.includes('this.tut'));
  const feed = G.slice(G.indexOf('\n  feed(uid) {'), G.indexOf('\n  feed(uid) {') + 2600);
  assert.ok(!feed.includes('!this.tut'));
  assert.ok(!read('../src/scenes/gateBars.js').includes('sc.tut'));
});

test('싸울 때 비어 있는 체력·공격 글자 칸은 숨김(동물 옆 검은 막대)', () => {
  assert.match(G, /v\.stat\.setVisible\(!!v\.stat\.text && /);
});
