// 이어치기(2026-12-30): 친구를 차례로 눌러 이어 치면 두 속성이 만나 자연 반응이 터짐. 규칙 src/logic/relay.js · 글 public/data/reactions.json
import { describe, it, expect } from './expect.js';
import { loadData, finish } from './helpers.js';
import { createGauntlet, startEncounter, tickGauntlet, tapRelay, relayChoices, relayAdvice, relayAim, fighters } from '../src/logic/gauntlet.js';
import { RELAY, FAMS, relayCfg, elsOf, pairId, reactionOf, tasteOf, relayReady, relayOpen, justNow, starOf, meet } from '../src/logic/relay.js';
import { makeUnit } from '../src/logic/battle.js';
import { rush, rushBlock } from '../src/logic/hanta.js';

const D = loadData(); D.config.gauntlet.relay = { ...(D.config.gauntlet.relay ?? {}), on: true };
const EL = ['earth', 'fire', 'grass', 'light', 'moon', 'thunder', 'water', 'wind'];
/** 다섯 마리로 시작한 교전: 이어치기 기운만 가득 */
function ready(stage = 'forest-1', opts = {}, enc = 2) {
  const s = createGauntlet(D, stage, 7, { startUnits: 5, ...opts }); s.enc = enc; startEncounter(s, D);
  for (let i = 0; i < 60 && s.charging; i++) tickGauntlet(s, D, 0.05); s.relay.v = 1; tickGauntlet(s, D, 0.01); s.events.length = 0; return s;
}
const of = (s, t) => s.events.filter((e) => e.type === t);

describe('자연 반응 표', () => {
  it('두 속성 짝 28가지가 모두 있고 여섯 갈래가 고루 섞임', () => {
    const L = D.reactions.list, n = {}; let k = 0;
    for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) { const r = L[pairId(EL[i], EL[j])]; expect(r, EL[i] + '+' + EL[j]).toBeTruthy(); expect(FAMS).toContain(r.fam); expect(r.name.length).toBeLessThanOrEqual(8); expect(r.line).toMatch(/([요다]|에취!)$/); n[r.fam] = (n[r.fam] ?? 0) + 1; k++; }
    expect(k).toBe(28); expect(Object.keys(L)).toHaveLength(28); for (const f of FAMS) expect(n[f]).toBeGreaterThanOrEqual(4);
    expect(new Set(Object.values(L).map((r) => r.name)).size).toBe(28);
  });
  it('처음 받는 여섯 마리로도 여섯 갈래를 모두 낼 수 있음', () => {
    const E = D.config.roster.starter.map((id) => D.unitById[id].element), f = new Set(); for (const a of E) for (const b of E) if (a !== b) f.add(reactionOf(D, a, b).fam); expect(f.size).toBe(6);
  });
  it('보스마다 약한 갈래와 잘 버티는 갈래가 있고 서로 다름', () => {
    for (const st of D.stages) { const B = D.reactions.bosses[st.boss]; if (!st.boss || st.id === 'arena') continue; expect(B, st.boss).toBeTruthy(); const w = [].concat(B.weak); for (const f of w) { expect(FAMS).toContain(f); expect(f).not.toBe(B.resist); } expect(B.hint).toBeTruthy(); }
  });
});

describe('기운과 순서', () => {
  it('기운이 차면 알리고, 안 찼으면 못 누름', () => {
    const s = createGauntlet(D, 'forest-1', 3, { startUnits: 5 }); s.enc = 2; startEncounter(s, D); expect(s.relay.v).toBeCloseTo(RELAY.start); expect(relayChoices(s, D)).toEqual([]);
    let at = null; for (let i = 0; i < 400 && at == null; i++) { tickGauntlet(s, D, 0.05); if (of(s, 'relayReady').length) at = s.encTime; s.events.length = 0; } expect(at).toBeGreaterThan(1.5); expect(at).toBeLessThan(6); expect(relayReady(s)).toBe(true); expect(relayChoices(s, D).length).toBeGreaterThan(1);
  });
  it('첫 스테이지 첫 교전에는 없음(돌격을 먼저 배움), 덱 대결에도 없음', () => {
    const s = createGauntlet(D, 'forest-1', 3); expect(s.relay).toBeNull(); const t = createGauntlet(D, 'forest-2', 3); expect(t.relay).toBeTruthy();
    const d = createGauntlet(D, 'forest-2', 3, { duel: { foePlan: 'front' } }); expect(d.relay).toBeNull();
  });
  it('셋까지 이어지고, 같은 친구는 한 번만, 끝나면 기운이 빔', () => {
    const s = ready(), ids = relayChoices(s, D).map((p) => p.uid); expect(tapRelay(s, D, ids[0])).toMatchObject({ ok: true, n: 1, more: true }); expect(relayOpen(s).n).toBe(1);
    expect(tapRelay(s, D, ids[0]).ok).toBe(false); for (const p of relayChoices(s, D)) expect(p.react).toBeTruthy();
    expect(tapRelay(s, D, ids[1], { just: false })).toMatchObject({ ok: true, n: 2, more: true }); expect(tapRelay(s, D, ids[2], { just: false })).toMatchObject({ ok: true, n: 3, more: false });
    expect(relayOpen(s)).toBeNull(); expect(s.relay.v).toBe(0); expect(of(s, 'relayEnd')).toHaveLength(1); expect(s.relay.log).toMatchObject({ chains: 1, best: 3 });
  });
  it('셋째를 딱! 맞히면 한 번 더 이어짐(친구 수만큼)', () => {
    const s = ready(); for (const e of s.enemies) e.hp = e.maxHp = 1e6; const ids = relayChoices(s, D).map((p) => p.uid); let last; ids.forEach((id) => { last = tapRelay(s, D, id, { just: true }); }); expect(ids.length).toBe(5); expect(last).toMatchObject({ ok: true, n: 5, more: false }); expect(s.relay.log.best).toBe(5);
  });
  it('딱!은 고리가 겹치는 순간에만', () => {
    const s = ready(); tapRelay(s, D, relayChoices(s, D)[0].uid); const t0 = s.time, B = relayCfg(D).beat; expect(justNow(s, D, t0)).toBe(false); expect(justNow(s, D, t0 + B.every)).toBe(true); expect(justNow(s, D, t0 + B.every + B.ok * 0.9)).toBe(true); expect(justNow(s, D, t0 + B.every * 1.5)).toBe(false); expect(justNow(s, D, t0 + B.every * 2)).toBe(true);
  });
  it('기다려도 안 누르면 거기서 끝나고, 그동안 다른 동물은 끼어들지 않음', () => {
    const s = ready(); tapRelay(s, D, relayChoices(s, D)[0].uid); s.events.length = 0; for (const u of fighters(s)) u.gauge = 1; tickGauntlet(s, D, RELAY.wait * 0.9); expect(of(s, 'act')).toHaveLength(0); expect(relayOpen(s)).toBeTruthy(); tickGauntlet(s, D, RELAY.wait * 0.3); expect(relayOpen(s)).toBeNull(); expect(of(s, 'relayEnd')[0].n).toBe(1);
  });
  it('제 차례(행동 게이지)와 따로 덤으로 침', () => {
    const s = ready(), u = s.field.find((x) => x.uid === relayChoices(s, D)[0].uid); u.gauge = 0.63; tapRelay(s, D, u.uid); expect(u.gauge).toBeCloseTo(0.63); expect(of(s, 'act')[0]).toMatchObject({ side: 'u', uid: u.uid, relay: true });
  });
  it('좋은 때의 돌격은 기운도 채움', () => {
    const s = ready(); s.relay.v = 0.1; s.hanta.gather = 1; for (let i = 0; i < 40 && rushBlock(s); i++) tickGauntlet(s, D, 0.05); const v = s.relay.v; if (rush(s).q) expect(s.relay.v).toBeGreaterThan(v);
  });
});

describe('반응이 하는 일', () => {
  const chain = (a, b, set = () => {}, opts) => {          // 속성 a인 친구 다음 b인 친구
    const s = ready('forest-1', opts), id = { earth: 'bighorn', fire: 'dog', moon: 'rabbit', light: 'rooster', wind: 'crow', water: 'frog', thunder: 'tiger', grass: 'grasshopper' };
    const U = [a, b].map((e, i) => { const old = s.field[i], u = Object.assign(makeUnit(s, D, { kind: 'base', speciesId: id[e], stage: 'adult', parts: null }), { seat: old.seat, gauge: 0, temp: [], skillT: {}, statusT: {}, mods: old.mods, ultGauge: 0, elCd: 0 }); s.seats[old.seat] = u.uid; s.field[i] = u; return u; });
    for (const e of s.enemies) { e.hp = e.maxHp = 1e6; e.boss = false; } s.hanta.beat = 'clash'; set(s, U); s.events.length = 0; tapRelay(s, D, U[0].uid); const r = tapRelay(s, D, U[1].uid, { just: false }); return { s, U, r, ev: of(s, 'relay')[1], aim: s.enemies.find((e) => e.eid === of(s, 'relay')[1].at) };
  };
  it('물 다음 번개 = 감전: 모든 적에게 번짐', () => { const { s, ev } = chain('water', 'thunder'); expect(ev).toMatchObject({ name: '감전', fam: 'spread', first: true }); expect(new Set(ev.hits.map((h) => h.eid)).size).toBe(s.enemies.length); expect(s.enemies.every((e) => e.burnLeft > 0)).toBe(true); });
  it('순서를 바꿔도 같은 반응', () => { expect(chain('thunder', 'water').ev.name).toBe('감전'); });
  it('땅과 물 = 진흙 늪: 노린 적이 멈춤', () => { const { aim } = chain('earth', 'water'); expect(aim.stunLeft).toBeGreaterThan(1); });
  it('빛과 달 = 일식: 더 아프게 맞음', () => { const { aim } = chain('light', 'moon'); expect(aim.markPct).toBeGreaterThanOrEqual(RELAY.fam.break.mark * 0.9); });
  it('빛과 풀 = 광합성: 우리 모두 회복', () => { const { s, ev } = chain('light', 'grass', (q) => { for (const u of q.field) u.hp = u.maxHp * 0.5; }); expect(ev.heals).toHaveLength(fighters(s).length); expect(ev.heals.every((h) => h.amt > 0)).toBe(true); });
  it('바람과 물 = 태풍: 적의 차례가 밀리고 느려짐', () => { const { s } = chain('wind', 'water', (q) => { for (const e of q.enemies) e.gauge = 0.9; }); for (const e of s.enemies) { expect(e.gauge).toBeLessThan(0.55); expect(e.slowLeft).toBeGreaterThan(0); } });
  it('같은 속성 = 공명: 필살기 기운', () => { const { U, ev } = chain('fire', 'fire'); expect(ev.fam).toBe('same'); expect(U[1].ultGauge).toBeGreaterThan(0); });
  it('보스의 약한 갈래는 더 세고, 잘 버티는 갈래는 약함', () => {
    const boss = (id) => (q) => { for (const e of q.enemies) { e.boss = true; e.id = id; } }, a = chain('earth', 'water', boss('boss_boar')), b = chain('earth', 'water', boss('boss_frost')); expect(a.ev.taste).toBe(1); expect(b.ev.taste).toBe(-1); expect(a.aim.stunLeft).toBeGreaterThan(b.aim.stunLeft * 2); expect(a.s.tasteRun['boss_boar:stun']).toBe(1);
    expect(tasteOf(D, { id: 'destroyer', boss: true, hp: 100, maxHp: 100 }, 'break')).toBe(1); expect(tasteOf(D, { id: 'destroyer', boss: true, hp: 10, maxHp: 100 }, 'burst')).toBe(1);
  });
  it('키메라는 두 속성을 다 가져서 앞뒤를 이음', () => {
    const s = ready(), k = { kind: 'chimera', parts: ['fox', 'crow'], stats: {} }; expect(elsOf(k, D).sort()).toEqual(['fire', 'wind']);
    const m = meet(s, D, ['earth'], k); expect(['용암 솟음', '모래 폭풍']).toContain(m.r.name); expect(m.left).toHaveLength(1); expect(m.left[0]).not.toBe(m.r.b);
  });
  it('많이 쓴 반응은 별이 붙음', () => { expect([0, 1, 11, 12, 40].map((n) => starOf(D, n))).toEqual([0, 1, 1, 2, 3]); });
});

describe('안 누를 때와 고르기', () => {
  it('안 누르면 친구들끼리 둘이 약하게 이어 침. 기록과 발견에는 안 셈', () => {
    const s = ready(); for (const e of s.enemies) e.hp = e.maxHp = 1e6; for (const u of s.field) u.hp = u.maxHp = 1e6; for (let i = 0; i < 120 && !s.relay.log.auto; i++) tickGauntlet(s, D, 0.05); expect(s.relay.log).toMatchObject({ chains: 0, auto: 1 }); expect(s.reactRun ?? {}).toEqual({}); expect(Object.keys(s.reactN)).toHaveLength(0);
  });
  it('추천은 쓸모 있는 반응을 고름: 모두 다쳤으면 되살림', () => {
    const s = ready('forest-1', { pool: ['rooster', 'grasshopper', 'fox', 'dog', 'bighorn'] }); for (const u of s.field) u.hp = u.maxHp * 0.3; const L = relayChoices(s, D), light = s.field.find((u) => u.stats.element === 'light'); expect(L.length).toBeGreaterThan(3); tapRelay(s, D, light.uid); expect(relayAdvice(s, D).react.fam).toBe('heal');
  });
  it('노릴 적을 직접 고를 수 있음', () => { const s = ready(); for (const e of s.enemies) e.hp = e.maxHp = 1e6; const t = s.enemies.at(-1); expect(relayAim(s, t.eid)).toBe(true); tapRelay(s, D, relayChoices(s, D)[0].uid); expect(relayOpen(s).eid).toBe(t.eid); expect(relayAim(s, 999)).toBe(false); });
  it('적이 모두 쓰러지면 바로 끝남', () => { const s = ready(); tapRelay(s, D, relayChoices(s, D)[0].uid); finish(s); tickGauntlet(s, D, 0.05); expect(relayOpen(s)).toBeNull(); });
});
