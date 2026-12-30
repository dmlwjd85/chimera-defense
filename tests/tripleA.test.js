// 트리플A 묶음(2026-12-30): 맛보기 · 합체기 이름 · 붓글씨 글자 · 얼굴 컷 그림 · 이야기 땅 지도
import { existsSync, readFileSync } from 'node:fs';
import { describe, it, expect } from './expect.js';
import { loadData } from './helpers.js';
import { PROLOGUE, prologueDue, prologueState, prologueHold, prologueFire, prologueKinds } from '../src/logic/prologue.js';
import { createGauntlet, startEncounter, tickGauntlet } from '../src/logic/gauntlet.js';
import { destinyOf, destinyWish, nextDestiny } from '../src/logic/destiny.js';
import { fuseCfg } from '../src/logic/fuse.js';
import { rush, rushBlock } from '../src/logic/hanta.js';
import { climbOn, flagDue } from '../src/logic/climb.js';
import { fuseName, kitOf } from '../src/logic/kits.js';
import { defaultSave } from '../src/logic/meta.js';
import { BRUSH } from '../src/scenes/brushChars.js';
import { FACE_X, FACE_Y, CUT_W } from '../src/scenes/cutMeta.js';

const D = loadData(), IDS = Object.keys(D.unitById), pub = (p) => new URL('../public/' + p, import.meta.url), src = (p) => readFileSync(new URL('../src/' + p, import.meta.url), 'utf8');

describe('맛보기', () => {
  it('처음 하는 사람에게 한 번만', () => { const s = defaultSave(); expect(prologueDue(s)).toBe(true); s.prologueSeen = true; expect(prologueDue(s)).toBe(false); const b = defaultSave(); b.stages['forest-1'] = { cleared: true }; expect(prologueDue(b)).toBe(false); const c = defaultSave(); c.tutorialDone = true; expect(prologueDue(c)).toBe(false); });
  it('주인공은 처음 덱에 있는 두 동물의 진키메라라서 1스테이지에서 다시 만들 수 있음', () => { for (const id of PROLOGUE.hero) expect(D.config.roster.starter).toContain(id); const s = prologueState(D), h = s.field.find((u) => u.kind === 'chimera'); expect([...h.parts].sort()).toEqual([...PROLOGUE.hero].sort()); expect(h.grade).toBe(6); expect(kitOf(h, D).active.some((k) => k.slot === 'X')).toBe(true); expect(prologueKinds(D).length).toBeGreaterThanOrEqual(4); });
  it('1분 동안 지지도 이기지도 않고, 큰 기술은 부를 때까지 안 나오고, 부르면 나옴', () => {
    const s = prologueState(D); let x = 0; const run = (sec) => { for (let i = 0; i < sec * 20; i++) { s.events.length = 0; s.encTime = Math.min(s.encTime, 40); if (rushBlock(s) === null) rush(s); tickGauntlet(s, D, 0.05); prologueHold(s); for (const e of s.events) if (e.type === 'act' && e.kit?.slot === 'X') x++; } };
    run(12); expect(x).toBe(0); const h = s.field.find((u) => u.kind === 'chimera'); for (let i = 0; i < 6 && !x; i++) { prologueFire(s, h, 'X'); run(1.5); } expect(x).toBeGreaterThanOrEqual(1); run(14); expect(s.phase).toBe('fight'); expect(s.field.every((u) => !u.down && u.hp > 0)).toBe(true); const b = s.enemies.find((e) => e.id === PROLOGUE.boss); expect(b.hp / b.maxHp).toBeGreaterThanOrEqual(PROLOGUE.floor - 0.001);
  });
  it('배움·깃발은 맛보기에 없음', () => { const s = prologueState(D); expect(climbOn(s, D)).toBe(false); expect(flagDue(s, D)).toBe(false); });
});

describe('합체기 이름과 붓글씨', () => {
  it('120쌍 모두 다른 이름, 열두 글자까지', () => { const N = []; for (let i = 0; i < IDS.length; i++) for (let j = i + 1; j < IDS.length; j++) { const n = fuseName(D.kits, [IDS[j], IDS[i]]); expect(n).not.toBe('합체기'); expect(n.length).toBeLessThanOrEqual(12); N.push(n); } expect(new Set(N).size).toBe(120); });
  it('붓글씨로 쓰는 이름의 글자가 모두 글꼴에 있음', () => { const miss = new Set(), chk = (t) => { for (const c of String(t)) if (!BRUSH.has(c)) miss.add(c); }; Object.values(D.kits.fuseNames).forEach(chk); Object.values(D.recipeById).forEach((r) => chk(r.name)); D.units.forEach((u) => chk(u.name)); Object.values(D.reactions.list).forEach((r) => chk(r.name + '!!')); chk(D.reactions.same.name); chk('합체가 풀렸다'); for (const n of [2, 3, 4, 5]) chk(`${n}이음! 대단해요`); chk('모두 이음!!'); for (const q of Object.values(D.kits.species)) chk(q.E.name); expect([...miss].join('')).toBe(''); });
});

describe('그림', () => {
  it('열여섯 동물의 얼굴 컷이 온 크기·반쪽 모두 있음', () => { for (const id of IDS) { expect(FACE_Y[id]).toBeGreaterThan(200); expect(existsSync(pub(`assets/cut/${id}.webp`))).toBe(true); expect(existsSync(pub(`assets/cut/m/${id}.webp`))).toBe(true); } expect(FACE_X * 2).toBeGreaterThan(CUT_W); });
  it('이야기 땅 지도: 모든 스테이지에 자리가 있고 서로 겹치지 않음', () => { const m = src('scenes/worldMap.js').match(/export const NODES = \{([^}]*)\}/)[1], N = {}; for (const [, id, x, y] of m.matchAll(/'([^']+)': \[(\d+), (\d+)\]/g)) N[id] = [+x, +y]; for (const s of D.stages.filter((q) => q.id !== 'arena')) expect(N[s.id]).toBeTruthy(); const L = Object.values(N); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) expect(Math.hypot(L[i][0] - L[j][0], L[i][1] - L[j][1])).toBeGreaterThan(72); for (const [x, y] of L) { expect(x > 60 && x < 1240).toBe(true); expect(y > 90 && y < 620).toBe(true); } expect(existsSync(pub('assets/map/world.webp'))).toBe(true); expect(existsSync(pub('assets/map/m/world.webp'))).toBe(true); });
});

describe('소리 크기 · 번쩍임', () => {
  it('효과음과 음악의 크기를 다섯 칸으로 따로 고르고, 처음 값은 지금까지와 같음', async () => { const S = await import('../src/scenes/sfx.js'), B = await import('../src/scenes/bgm.js'); expect(S.VOLUME.length).toBe(5); expect(S.VOLUME[S.getSfxLevel() - 1]).toBe(1); expect(S.VOLUME[B.getMusicLevel() - 1]).toBe(1); S.setSfxLevel(9); expect(S.getSfxLevel()).toBe(5); S.setSfxLevel(4); });
  it('화면 전체 번쩍임은 1초에 세 번까지, 밝기는 낮게', async () => { const { calmFlash } = await import('../src/scenes/feel.js'); let n = 0; const sc = { time: { now: 0 } }, cam = { scene: sc, flashEffect: { alpha: 1 }, flash: () => { n++; return cam; } }; calmFlash(cam); calmFlash(cam); for (let i = 0; i < 10; i++) { sc.time.now = i * 60; cam.flash(100, 255, 255, 255); } expect(n).toBe(3); expect(cam.flashEffect.alpha).toBeLessThanOrEqual(0.6); sc.time.now = 1700; cam.flash(100, 1, 2, 3); expect(n).toBe(4); });
});

describe('진키메라 만나기(운명의 짝 · 맛보기)', () => {
  const start = (extra = {}) => { const s = createGauntlet(D, 'forest-2', 5, { startUnits: 4, ...extra }); return s; };
  it('가장 가까운 짝을 목표로 잡고, 모자란 종을 저절로 찜함', () => { const s = start(), d = destinyOf(s, D); expect(d.ids.length).toBe(2); expect(d.ready).toBe(false); destinyWish(s, D); expect(d.ids).toContain(s.wish); const n = nextDestiny(s, D); expect(n.ids.join()).not.toBe(d.ids.join()); expect(s.destiny.mine).toBe(true); });
  it('맛보기는 장면이 켠 판의 첫 교전에서만: 합쳐진 채 시작해 아홉 초 뒤 둘로', () => {
    const plain = start(); startEncounter(plain, D); expect(plain.fuse ?? null).toBe(null);
    const s = start(); s.tasteDue = true; const n = s.field.length; startEncounter(s, D); expect(!!s.fuse).toBe(true); const c = s.field.find((u) => u.uid === s.fuse.uid); expect(c.grade).toBe(6); expect(s.field.length).toBe(n - 1);
    for (let i = 0; i < 800 && s.fuse && s.phase === 'fight'; i++) { s.events.length = 0; for (const u of s.field) u.hp = Math.max(u.hp, u.maxHp * 0.6); for (const e of s.enemies) e.hp = Math.max(e.hp, e.maxHp * 0.6); if (rushBlock(s) === null) rush(s); tickGauntlet(s, D, 0.05); } expect(!!s.fuse).toBe(false); expect(s.field.length).toBe(n); expect(s.destiny.ids).toEqual(c.parts);
  });
  it('싸우는 중 합체 단추는 꺼 둠', () => { expect(fuseCfg(D)).toBe(null); });
});
