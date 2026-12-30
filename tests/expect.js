// node:test 위에 얹은 작은 expect(시험 글을 말하듯 쓰려고). 새 꾸러미를 깔지 않음
import { describe as nodeDescribe, it as nodeIt } from 'node:test';
import assert from 'node:assert/strict';

export const describe = nodeDescribe;
export const it = nodeIt;

const show = (v) => { try { return JSON.stringify(v)?.slice(0, 200); } catch { return String(v); } };
const like = (got, want) => {
  if (want === null || typeof want !== 'object') return Object.is(got, want);
  if (got === null || typeof got !== 'object') return false;
  if (Array.isArray(want)) return Array.isArray(got) && got.length === want.length && want.every((w, i) => like(got[i], w));
  return Object.keys(want).every((k) => like(got[k], want[k]));
};
const same = (a, b) => { try { assert.deepEqual(JSON.parse(JSON.stringify(a ?? null)), JSON.parse(JSON.stringify(b ?? null))); return true; } catch { return false; } };

export function expect(got) {
  const make = (no) => {
    const ok = (pass, say) => assert.ok(no ? !pass : pass, `${show(got)} ${no ? '아니어야 함: ' : '이어야 함: '}${say}`);
    return {
      toBe: (w) => ok(Object.is(got, w), show(w)),
      toEqual: (w) => ok(same(got, w), show(w)),
      toMatchObject: (w) => ok(like(got, w), `${show(w)} 담음`),
      toBeCloseTo: (w, d = 2) => ok(Math.abs(got - w) < 10 ** -d / 2, `${w}쯤`),
      toHaveLength: (n) => ok(got?.length === n, `길이 ${n}(지금 ${got?.length})`),
      toMatch: (re) => ok(typeof re === 'string' ? String(got).includes(re) : re.test(String(got)), String(re)),
      toContain: (w) => ok(typeof got === 'string' ? got.includes(w) : [...(got ?? [])].includes(w), `${show(w)} 들어 있음`),
      toBeNull: () => ok(got === null, 'null'),
      toBeUndefined: () => ok(got === undefined, 'undefined'),
      toBeTruthy: () => ok(!!got, '참'),
      toBeFalsy: () => ok(!got, '거짓'),
      toBeGreaterThan: (w) => ok(got > w, `${w}보다 큼`),
      toBeGreaterThanOrEqual: (w) => ok(got >= w, `${w} 이상`),
      toBeLessThan: (w) => ok(got < w, `${w}보다 작음`),
      toBeLessThanOrEqual: (w) => ok(got <= w, `${w} 이하`)
    };
  };
  return { ...make(false), not: make(true) };
}
