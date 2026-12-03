// 보라 시전 막대 '막기 구간'(타이밍 맞춰 누르면 끊김) 시험 — 2026-12-04 선생님 "보라색 필살기 막대 타이밍에 맞게 터치해서 막을 수 있게"
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData, loadRaw } from './helpers.js';
import { buildData } from '../src/logic/data.js';
import { createGauntlet, tickGauntlet, startEncounter } from '../src/logic/gauntlet.js';
import { raidTap, parryCfg, parryWindow } from '../src/logic/raid.js';

const D = loadData();
const POOL = ['bear', 'tiger', 'rabbit', 'wolf', 'crow'];

/** 시전 막대가 막 뜬 보스 하나가 있는 교전(손으로 만든 막대: 길이 2.5초, 끊기 3점) */
function castFight(data = D, { need = 3, len = 2.5 } = {}) {
  const st = createGauntlet(data, 'forest-3', 5, { pool: POOL, startUnits: 5 });
  st.enc = 4; startEncounter(st, data); st.charging = false; st.phase = 'fight';
  const e = st.enemies[0]; e.boss = true; e.hp = e.maxHp = 99999;
  const win = need != null ? parryWindow(data, st.time, len) : null;
  e.raid = { cast: { pid: 'x', end: st.time + len, len, need, pts: 0, p: { id: 'x' }, ...(win ? { win } : {}) }, pats: {}, phase: 0 };
  st.events.length = 0;
  return { st, e };
}
const at = (st, t) => { st.time = t; };

test('막기 구간 설정: raid.json common.parry 에 있고, 시전이 끝나기 endGap초 전에 끝나며 길이는 width초(시전의 절반 이하)', () => {
  const P = parryCfg(D);
  assert.ok(P && P.width > 0 && P.endGap >= 0 && P.missLock > 0);
  const [a, b] = parryWindow(D, 10, 2.5);
  assert.ok(Math.abs(b - (12.5 - P.endGap)) < 1e-9);
  assert.ok(Math.abs(b - a - Math.min(P.width, 1.25)) < 1e-9);
  const [c, d] = parryWindow(D, 10, 1);   // 짧은 시전: 절반까지만
  assert.ok(Math.abs(d - c - 0.5) < 1e-9);
  assert.equal(parryWindow(buildData({ ...loadRaw(), raid: { ...loadRaw().raid, common: { ...loadRaw().raid.common, parry: { enabled: false } } } }), 0, 2.5), null);
});

test('막기 구간 안에서 누르면 시전이 통째로 끊기고 보스가 기절, 응원 톡 1번만 씀', () => {
  const { st, e } = castFight();
  const [a, b] = e.raid.cast.win, cheers0 = st.cheers ?? 0;
  at(st, (a + b) / 2);
  const r = raidTap(st, D);
  assert.deepEqual([r.ok, r.parry], [true, true]);
  assert.equal(e.raid.cast, null, '시전 끊김');
  assert.ok((e.stunLeft ?? 0) >= D.raid.common.interruptStun - 1e-9);
  assert.equal(st.cheers - cheers0, 1);
  const ev = st.events.map((x) => x.type);
  assert.ok(ev.includes('raidParry') && ev.includes('raidInterrupt'));
  assert.equal(st.events.find((x) => x.type === 'raidParry').ok, true);
});

test('막기 구간 경계(처음·끝)에서도 성공, 바로 앞뒤는 실패', () => {
  for (const [dt, ok] of [[0, true], [-0.01, false], [1, true], [1.01, false]]) {
    const { st, e } = castFight();
    const [a, b] = e.raid.cast.win;
    at(st, dt === 0 ? a : dt === 1 ? b : dt < 0 ? a + dt : b + 0.01);
    assert.equal(raidTap(st, D).parry === true, ok, String(dt));
    assert.equal(e.raid.cast == null, ok);
  }
});

test('너무 일찍/늦게 누르면 실패: 톡 1번만 쓰고 끊기 점수 없음, missLock초 동안은 다시 못 누름', () => {
  const { st, e } = castFight();
  const [a, b] = e.raid.cast.win, P = parryCfg(D);
  const t0 = a - 1.2;   // 구간보다 한참 이름(시전 시작 0.28초 뒤)
  assert.ok(t0 + P.missLock < a, '시험 값: 잠금이 풀려도 아직 구간 앞');
  at(st, t0);
  const r = raidTap(st, D);
  assert.deepEqual([r.ok, r.reason], [false, 'early']);
  assert.equal(e.raid.cast.pts, 0);
  assert.equal(st.cheers, P.missCost);
  assert.equal(st.events.find((x) => x.type === 'raidParry').why, 'early');
  at(st, t0 + P.missLock - 0.05);   // 아직 잠김
  assert.equal(raidTap(st, D).reason, 'cooldown');
  assert.equal(st.cheers, P.missCost, '잠긴 동안은 톡을 안 씀');
  at(st, (a + b) / 2);   // 잠금이 풀린 뒤 구간 안: 성공
  assert.equal(raidTap(st, D).parry, true);
  const t2 = castFight();
  at(t2.st, t2.e.raid.cast.win[1] + 0.05);
  assert.deepEqual([raidTap(t2.st, D).reason, t2.e.raid.cast != null], ['late', true]);
});

test('연타(막기 구간 밖 여러 번)로는 못 끊음: missPts 가 0 이면 아무리 눌러도 점수 0', () => {
  const { st, e } = castFight(D, { need: 3 });
  const [a] = e.raid.cast.win;
  for (let i = 0; i < 20; i++) { at(st, a - 2 + i * 0.09); raidTap(st, D); if (st.time >= a) break; }
  assert.equal(e.raid.cast.pts, 0);
  assert.ok(e.raid.cast != null);
});

test('응원 톡을 다 쓰면 막기도 못 함(noCheers)', () => {
  const { st, e } = castFight();
  st.cheers = 8;
  at(st, e.raid.cast.win[0] + 0.1);
  assert.equal(raidTap(st, D).reason, 'noCheers');
  assert.ok(e.raid.cast);
});

test('빨간(못 끊는) 막대에는 막기 구간이 없고 눌러도 아무 일 없음', () => {
  const { st } = castFight(D, { need: null });
  assert.equal(st.enemies[0].raid.cast.win, undefined);
  assert.equal(raidTap(st, D).reason, 'noCast');
});

test('시험·밸런스 로봇(opts.bot)과 enabled:false 는 예전 방식: 톡마다 끊기 +1, 간격 tapGap', () => {
  const { st, e } = castFight();
  at(st, e.raid.cast.win[0] - 1);
  assert.equal(raidTap(st, D, { bot: true }).ok, true);
  assert.equal(e.raid.cast.pts, 1);
  assert.equal(raidTap(st, D, { bot: true }).reason, 'cooldown');
  const off = buildData({ ...loadRaw(), raid: { ...loadRaw().raid, common: { ...loadRaw().raid.common, parry: { enabled: false } } } });
  const o = castFight(off);
  assert.equal(o.e.raid.cast.win, undefined);
  at(o.st, o.st.time + 0.3);
  assert.equal(raidTap(o.st, off).ok, true);
  assert.equal(o.e.raid.cast.pts, 1);
});

test('진짜 보스 전투: 보라 막대가 뜨면 막기 구간이 실리고, 구간에서 누르면 끊김 · 사건에 win이 실림', () => {
  const st = createGauntlet(D, 'forest-1', 3, { pool: POOL, startUnits: 6 });   // 멧돼지 왕: 보라 막대 '엄니'(길이 2초)
  st.enc = st.plan.length - 1; startEncounter(st, D); st.charging = false;
  for (const u of st.field) { u.maxHp *= 20; u.hp = u.maxHp; }
  let e = null, evCast = null;
  for (let i = 0; i < 1200 && !e; i++) {
    tickGauntlet(st, D, 0.1);
    evCast ??= st.events.find((x) => x.type === 'raidCast' && x.need != null) ?? null;
    st.events.length = 0;
    e = st.enemies.find((x) => x.hp > 0 && x.raid?.cast?.need != null) ?? null;
  }
  assert.ok(e, '보라 막대가 뜸');
  assert.ok(e.raid.cast.win && e.raid.cast.win[1] <= e.raid.cast.end, '막기 구간은 시전 끝 안쪽');
  assert.deepEqual(evCast?.win, e.raid.cast.win, '시작 사건에도 막기 구간이 실림(화면이 막대에 그림)');
  const [a, b] = e.raid.cast.win;
  assert.ok(a >= e.raid.cast.end - e.raid.cast.len);
  while (st.time < a) { tickGauntlet(st, D, 0.02); st.events.length = 0; }
  assert.ok(e.raid.cast, '구간이 열렸을 때도 아직 시전 중');
  assert.equal(raidTap(st, D).parry, true);
  assert.equal(e.raid.cast, null);
});
