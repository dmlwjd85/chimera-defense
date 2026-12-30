// 오르기(2026-12-30): 져도 배움이 자라고, 깃발에서 다시, 이기면 교전 평가. 규칙 src/logic/climb.js
import { describe, it, expect } from './expect.js';
import { loadData, finish } from './helpers.js';
import { createGauntlet, startEncounter, tickGauntlet, nextEncounter } from '../src/logic/gauntlet.js';
import { CLIMB, climbCfg, climbOn, flagsOf, flagDue, setFlag, flagOf, fromFlag, dropFlag, learnFrom, learnOf, learnText, learnTaken, learnDmg, rankFight, rootCause, trailOf } from '../src/logic/climb.js';
import { defaultSave, settleRun, battleOptions, starsFor } from '../src/logic/meta.js';
import { deckReacts, hitsPair, bossKnown, reactBook, keepReacts } from '../src/logic/relayInfo.js';

const D = loadData();
const run = (stage = 'forest-2', opts = {}) => { const s = createGauntlet(D, stage, 7, { startUnits: 5, ...opts }); return s; };
const calm = (s, sec = 2) => { for (let i = 0; i < sec * 20 && s.phase === 'fight'; i++) tickGauntlet(s, D, 0.05); return s; };
const lose = (s) => { finish(s, false); if (s.hanta?.gate) s.hanta.gate.u.hp = 0; for (let i = 0; i < 40 && s.phase === 'fight'; i++) tickGauntlet(s, D, 0.05); return s; };
const win = (s) => { finish(s, true); for (let i = 0; i < 40 && s.phase === 'fight'; i++) tickGauntlet(s, D, 0.05); return s; };

describe('배움', () => {
  it('지면 진 까닭에 맞는 배움이 하나 자라고, 세 번째부터는 두 개씩, 끝까지 자라면 다음 것으로', () => {
    const save = defaultSave(), s = run(); s.result = 'lose'; expect(learnFrom(save, s, D, 'gate')).toEqual([{ key: 'gate', from: 0, to: 1 }]); expect(learnFrom(save, s, D, 'gate')).toEqual([{ key: 'gate', from: 1, to: 2 }]); const b = learnFrom(save, s, D, 'gate'); expect(b).toHaveLength(2); expect(b[0]).toEqual({ key: 'gate', from: 2, to: 3 }); expect(b[1].key).toBe(CLIMB.next[0]);
    for (let i = 0; i < 20; i++) learnFrom(save, s, D, 'gate'); const L = learnOf(save, 'forest-2'); for (const k of Object.keys(CLIMB.cards)) expect(L[k]).toBe(3); expect(learnFrom(save, s, D, 'gate')).toEqual([]); expect(learnOf(save, 'forest-3')).toEqual({}); expect(learnOf(save, 'forest-2', 'hard')).toEqual({});
  });
  it('이기거나 그만두면 안 자람. 무제한·일일·덱 대결에는 없음', () => { const save = defaultSave(), s = run(); s.result = 'clear'; expect(learnFrom(save, s, D, 'gate')).toEqual([]); s.result = 'lose'; s.quit = true; expect(learnFrom(save, s, D, 'gate')).toEqual([]); expect(climbOn(createGauntlet(D, 'forest-1', 1, { endless: true }), D)).toBe(false); expect(climbOn(createGauntlet(D, 'forest-1', 1, { duel: { foePlan: 'front' } }), D)).toBe(false); });
  it('배움이 그대로 싸움에 통함: 성문 · 받는 피해 · 주는 피해 · 금화 · 이어치기 기운', () => {
    const a = run(), b = run('forest-2', { learn: { gate: 2, wall: 1, back: 3, time: 2, boss: 1, eye: 3, pals: 2 } }); expect(b.hanta.gate.u.max / a.hanta.gate.u.max).toBeCloseTo(1.32, 1); expect(b.gold - a.gold).toBe(28); expect(b.relay.v).toBeGreaterThan(a.relay.v);
    expect(learnTaken(b, D, true, {})).toBeCloseTo(0.92); expect(learnTaken(b, D, false, {})).toBeCloseTo(0.74); expect(learnTaken(b, D, true, { boss: true })).toBeCloseTo(0.92 * 0.92); expect(learnDmg(b, D, {})).toBeCloseTo(1.09); expect(learnDmg(b, D, { boss: true })).toBeCloseTo(1.09 * 1.06); expect(learnDmg(a, D, {})).toBe(1);
  });
  it('모든 배움에 이름과 글이 있음', () => { for (const [k, c] of Object.entries(climbCfg(D).cards)) for (const n of [1, 2, 3]) { expect(c.name).toBeTruthy(); expect(learnText(D, k, n)).not.toMatch(/[{}]|undefined/); expect(c.v[n - 1]).toBeGreaterThan(c.v[n - 2] ?? 0); } });
  it('진 판을 정리하면 배움이 기록되고 다음 판에 들고 감', () => {
    const save = defaultSave(); save.tutorialDone = true; const s = lose(run('forest-2', { ...battleOptions(save, D, 'forest-2') })); s.life = 0; s.phase = 'ended'; s.result = 'lose'; const r = settleRun(save, s, D); expect(r.learned.length).toBeGreaterThan(0); expect(r.root.tip).toBeTruthy(); expect(battleOptions(save, D, 'forest-2').learn[r.learned[0].key]).toBe(1); expect(battleOptions(save, D, 'forest-3').learn).toEqual({});
  });
});

describe('진짜 진 까닭', () => {
  it('까닭마다 쓸 수 있는 배움과 다음에 할 일이 하나', () => {
    const s = calm(run()); const set = (o) => Object.assign(s, { noWall: false, timeUp: false, firstDown: null, enc: 1, relayRun: null }, o); set({}); s.hanta.gate.u.hp = 0; s.hanta.gate.u.by = { sneak: 70, siege: 30 }; expect(rootCause(s, D).key).toBe('gate');
    s.hanta.gate.u.by = { sneak: 0, siege: 90 }; set({ firstDown: 'bruiser' }); expect(rootCause(s, D).key).toBe('wall'); set({ firstDown: 'ranged' }); expect(rootCause(s, D).key).toBe('back'); set({ timeUp: true }); expect(rootCause(s, D).key).toBe('time'); set({ enc: 5, firstDown: 'bruiser' }); expect(rootCause(s, D).key).toBe('eye');
    for (const q of [rootCause(s, D)]) { expect(CLIMB.cards[q.key]).toBeTruthy(); expect(q.why.length).toBeLessThan(40); expect(q.tip.length).toBeLessThan(80); }
  });
  it('보스에게 졌으면 남은 체력을, 약점을 알아냈으면 우리 덱으로 찌르는 법을 알려 줌', () => {
    const s = run('forest-1', { pool: ['bighorn', 'frog', 'fox', 'rooster', 'rabbit'] }); s.enc = s.plan.length - 1; startEncounter(s, D); const b = s.enemies.find((e) => e.id === 'boss_boar'); b.hp = b.maxHp * 0.37; const q = rootCause(s, D); expect(q).toMatchObject({ key: 'boss' }); expect(q.why).toContain('37%'); expect(q.tip).toContain('약점'); const k = rootCause(s, D, { 'boss_boar:stun': 1 }); expect(k.tip).toMatch(/멈춤/); expect(k.tip).toMatch(/이으면/);
  });
});

describe('깃발', () => {
  it('깃발은 교전 수에 맞춰 셋(여덟 번이면 둘), 마지막은 늘 보스 앞', () => { expect(flagsOf(12, D)).toEqual([4, 8, 11]); expect(flagsOf(8, D)).toEqual([4, 7]); expect(flagsOf(9, D).at(-1)).toBe(8); });
  it('그 정비에 들어온 순간 한 번만 꽂힘. 하드부터는 없음', () => {
    const s = run(); s.enc = 3; startEncounter(s, D); win(s); expect(s.phase).toBe('regroup'); expect(s.enc).toBe(4); expect(flagDue(s, D)).toBe(true); const save = defaultSave(); setFlag(save, s); expect(flagDue(s, D)).toBe(false); expect(flagOf(save, 'forest-2')).toMatchObject({ enc: 4, of: 12 }); expect(flagOf(save, 'forest-3')).toBeNull(); s.flagSet = null; s.hard = true; expect(flagDue(s, D)).toBe(false);
  });
  it('깃발에서 다시: 그때 팀 그대로, 모두 가득, 새 배움이 붙고, 깨도 별은 하나', () => {
    const save = defaultSave(), s = run(); s.enc = 3; startEncounter(s, D); win(s); const team = s.field.map((u) => u.speciesId); setFlag(save, s); expect(JSON.stringify(save.flag).length).toBeLessThan(220000); s.field[0].hp = 1; s.life = 0; s.result = 'lose'; s.phase = 'ended'; learnFrom(save, s, D, 'gate');
    const b = fromFlag(save, D); expect(b.enc).toBe(4); expect(b.phase).toBe('regroup'); expect(b.field.map((u) => u.speciesId)).toEqual(team); expect(b.field.every((u) => u.hp === u.maxHp && !u.down)).toBe(true); expect(b.life).toBe(b.maxLife); expect(b.learn.gate).toBe(1); expect(b.flagUsed).toBe(1); b.offer.taken = true; expect(nextEncounter(b, D).ok).toBe(true); expect(b.phase).toBe('fight'); b.result = 'clear'; expect(starsFor(b, D)).toBe(1); expect(fromFlag(save, D).flagUsed).toBe(2);
  });
  it('깨면 깃발은 사라지고, 망가진 깃발은 못 씀', () => { const save = defaultSave(); save.flag = { stageId: 'forest-2', tier: 'normal', enc: 4, of: 12, snap: '{' }; expect(fromFlag(save, D)).toBeNull(); dropFlag(save, 'forest-3'); expect(save.flag).toBeTruthy(); const s = run(); s.result = 'clear'; s.phase = 'ended'; settleRun(save, s, D); expect(save.flag).toBeUndefined(); });
});

describe('교전 평가', () => {
  it('빠르고 덜 다치고 잘 이으면 S, 오래 걸리고 많이 다치면 C', () => {
    const s = calm(run()); s.encTime = 14; s.clBook = Object.fromEntries(s.field.map((u) => [u.uid, { taken: u.maxHp * 0.1 }])); s.relay.log = { chains: 2, best: 4, just: 4 }; expect(rankFight(s, D)).toMatchObject({ rank: 'S', pay: 10 }); s.encTime = 60; s.clBook = Object.fromEntries(s.field.map((u) => [u.uid, { taken: u.maxHp * 1.5 }])); s.relay.log = { chains: 1, best: 1, just: 0 }; expect(rankFight(s, D)).toMatchObject({ rank: 'C', pay: 0 });
  });
  it('이기면 평가만큼 금화를 받고 기록에 남음', () => { const s = calm(run()); win(s); expect(s.ranks).toHaveLength(1); expect(['S', 'A', 'B', 'C']).toContain(s.ranks[0]); });
});

describe('이어치기에 대해 물어보기', () => {
  it('덱이 낼 수 있는 반응과 갈래', () => { const q = deckReacts(D, D.config.roster.starter); expect(q.list.length).toBeGreaterThanOrEqual(10); expect(Object.values(q.fams).every((n) => n > 0)).toBe(true); expect(hitsPair(D, ['frog', 'tiger'], 'spread').r.name).toBe('감전'); expect(hitsPair(D, ['frog', 'snake'], 'spread')).toBeNull(); });
  it('보스 약점은 알아낸 것만', () => { expect(bossKnown(D, 'boss_boar').weak[0].seen).toBe(false); expect(bossKnown(D, 'boss_boar', { 'boss_boar:stun': 1 }).all).toBe(true); expect(bossKnown(D, 'destroyer', { 'destroyer:break': 1 }).all).toBe(false); });
  it('발자취: 몇 번 도전했고 어디까지 갔나', () => {
    const save = defaultSave(), go = (enc, over) => { const s = run(); s.enc = enc; Object.assign(s, { phase: 'ended', life: 0, wins: enc }, over); settleRun(save, s, D); };
    go(6, { result: 'lose', root: { key: 'gate' } }); go(9, { result: 'lose', root: { key: 'boss' } }); go(3, { result: 'lose', quit: true }); go(11, { result: 'clear' }); const t = trailOf(save, 'forest-2');
    expect(t.n).toBe(4); expect(t.far).toBe(t.of); expect(t.win).toBe(4); expect(t.at).toEqual({ 7: 1, 10: 1 }); expect(t.why).toEqual({ gate: 1, boss: 1 }); expect(t.q).toEqual({ 4: 1 }); expect(trailOf(save, 'forest-3')).toBe(null);
  });
  it('도감은 스물여덟 줄, 써 본 횟수는 한 번만 더함', () => { const save = defaultSave(), s = run(); s.reactRun = { 'fire+wind': 3 }; s.tasteRun = { 'boss_bat:push': 1 }; keepReacts(save, s); keepReacts(save, s); expect(save.reacts['fire+wind']).toBe(3); expect(save.tastes['boss_bat:push']).toBe(1); const B = reactBook(D, save.reacts); expect(B).toHaveLength(28); expect(B.find((r) => r.id === 'fire+wind')).toMatchObject({ n: 3, stars: 1, next: 12 }); });
});
