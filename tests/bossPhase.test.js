// 보스 단계에 맞춰 전장·보스 겉모습이 바뀜(2026-12-18 선생님 "화산 폭발부터")
// 규칙은 그대로 두고 이미 있는 단계만 읽는지, 설정이 싸우는 줄을 건드리지 않는지, 화면 쪽 코드가 오류 없이 도는지 확인
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bossPhase, fieldPhase, phaseMix, phaseStep, fieldLook, bossLook, mixColor, mulColor, colorOf, riverPath, walkPath } from '../src/logic/bossPhase.js';
import { bfOf, groundOf } from '../src/logic/battlefield.js';
import { StagePhase } from '../src/scenes/stagePhase.js';

const J = (p) => JSON.parse(readFileSync(new URL('../' + p, import.meta.url), 'utf8'));
const RAW = J('public/data/battlefield.json'), BF = bfOf(RAW), SP = RAW.stagePhase;

test('보스 단계: 레이드 보스는 raid.phase, 그 밖의 보스는 2단계·광폭화를 읽음', () => {
  const raid = (phase, extra = {}) => ({ boss: true, hp: 10, raid: { phase, ...extra } });
  assert.equal(bossPhase(raid(0)), 1);
  assert.equal(bossPhase(raid(1)), 2);
  assert.equal(bossPhase(raid(2)), 3);
  assert.equal(bossPhase(raid(5)), 3, '3을 넘지 않음');
  assert.equal(bossPhase({ boss: true, hp: 10, raid: {} }), 1, '중간 보스처럼 단계가 없는 레이드 적');
  assert.equal(bossPhase(raid(2, { minion: true })), 1, '부하는 단계 없음');
  assert.equal(bossPhase({ boss: true, hp: 10 }), 1);
  assert.equal(bossPhase({ boss: true, hp: 10, phase2: true }), 2);
  assert.equal(bossPhase({ boss: true, hp: 10, phase2: true, phase3: true }), 3);
  assert.equal(bossPhase({ boss: true, hp: 0, phase3: true }), 1, '쓰러지면 평소로');
  assert.equal(bossPhase({ hp: 10, phase3: true }), 1, '보스가 아니면 평소');
  assert.equal(bossPhase(null), 1);
});

test('전장 단계: 교전 중 살아 있는 보스 가운데 가장 높은 단계, 교전이 아니면 평소', () => {
  const es = [{ hp: 5 }, { boss: true, hp: 10, raid: { phase: 0 } }, { boss: true, hp: 10, raid: { phase: 2 } }];
  assert.equal(fieldPhase({ phase: 'fight', enemies: es }), 3);
  assert.equal(fieldPhase({ phase: 'regroup', enemies: es }), 1);
  assert.equal(fieldPhase({ phase: 'fight', enemies: [] }), 1);
  assert.equal(fieldPhase({ phase: 'fight' }), 1);
  assert.equal(fieldPhase(null), 1);
});

test('실제 규칙: 7스테이지 용암 바위 거인은 체력 70%·40%에서 단계가 오름(raid.json)', () => {
  const R = J('public/data/raid.json');
  assert.ok(R.bosses?.boss_lava, '레이드 보스');
  assert.deepEqual(R.common.phases, [0.7, 0.4]);
  assert.equal(J('public/data/stages.json').find((s) => s.id === 'stage-7')?.boss, 'boss_lava');
});

test('세기 고르기·한 걸음씩 다가가기', () => {
  assert.equal(phaseMix(0, 4, 10), 0);
  assert.equal(phaseMix(1, 4, 10), 4);
  assert.equal(phaseMix(2, 4, 10), 10);
  assert.equal(phaseMix(1.5, 4, 10), 7);
  assert.equal(phaseMix(0.5, 4, 10), 2);
  assert.equal(phaseMix(9, 4, 10), 10);
  assert.equal(phaseMix(-1, 4, 10), 0);
  assert.equal(phaseStep(0, 2, 0.5, 1), 0.5);
  assert.equal(phaseStep(1.8, 2, 0.5, 1), 2, '넘지 않음');
  assert.equal(phaseStep(2, 0, 0.5, 1), 1.5);
  assert.equal(phaseStep(1, 1, 0.5, 1), 1);
});

test('설정 켜고 끄기: 전체·전장별·보스별', () => {
  assert.equal(fieldLook(BF, 'stage-7')?.kind, 'volcano');
  assert.equal(fieldLook(BF, 'forest-1'), null);
  assert.ok(bossLook(BF, 'boss_lava'));
  assert.equal(bossLook(BF, 'slime'), null);
  const off = { stagePhase: { ...SP, enabled: false } };
  assert.equal(fieldLook(off, 'stage-7'), null);
  assert.equal(bossLook(off, 'boss_lava'), null);
  const one = { stagePhase: { ...SP, fields: { 'stage-7': { ...SP.fields['stage-7'], enabled: false } } } };
  assert.equal(fieldLook(one, 'stage-7'), null);
  assert.ok(bossLook(one, 'boss_lava'));
  assert.equal(fieldLook(null, 'stage-7'), null);
  assert.equal(fieldLook({}, 'stage-7'), null);
});

test('색 섞기·곱하기·읽기', () => {
  assert.equal(mixColor(0x000000, 0xffffff, 0), 0x000000);
  assert.equal(mixColor(0x000000, 0xffffff, 1), 0xffffff);
  assert.equal(mixColor(0xff0000, 0x0000ff, 0.5), 0x800080);
  assert.equal(mulColor(0xffffff, 0x336699), 0x336699);
  assert.equal(mulColor(0x808080, 0xff8000), 0x804000);
  assert.equal(colorOf('#ff7a2a'), 0xff7a2a);
  assert.equal(colorOf(0x123456), 0x123456);
  assert.equal(colorOf('red', 0x111111), 0x111111);
  assert.equal(colorOf(undefined), 0xffffff);
});

test('용암 줄기 길: 분화구에서 끝점 높이까지, 일정한 간격으로', () => {
  const p = riverPath([640, 122], [680, 314], 14, 9, 0.7);
  assert.equal(p.length, 15);
  assert.equal(p[0][1], 122);
  assert.equal(p[14][1], 314);
  assert.ok(Math.abs(p[14][0] - 680) <= 9 * 1.4, '끝은 굽이(sway×1.4) 안쪽');
  for (const seed of [0.7, 2.8, 4.9]) for (const q of riverPath([640, 122], [680, 314], 24, 14, seed)) assert.ok(Math.abs(q[0] - 660) < 60, '산비탈을 벗어나지 않음');
  for (let i = 1; i < p.length; i++) assert.ok(p[i][1] > p[i - 1][1], '늘 아래로 흐름');
  assert.deepEqual(riverPath([640, 122], [680, 314], 14, 9, 0.7), p, '같은 seed면 같은 길');
  const w = walkPath(p, 2);
  assert.ok(w.length > 80);
  for (let i = 1; i < w.length; i++) { const d = Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1]); assert.ok(d > 1.2 && d < 2.6, `간격 ${d}`); }
  assert.deepEqual(walkPath([[0, 0], [0, 0]], 2), []);
});

test('설정값(battlefield.json stagePhase): 색은 #rrggbb, 용암은 싸우는 줄 위(먼 산)에만', () => {
  assert.equal(SP.enabled, true);
  const stages = J('public/data/stages.json'), enemies = J('public/data/enemies.json');
  const hex = (v) => assert.match(v, /^#[0-9a-f]{6}$/i);
  for (const [art, f] of Object.entries(SP.fields)) {
    assert.ok(stages.some((s) => (s.art ?? s.id) === art), `${art}: 있는 배경`);
    assert.equal(f.kind, 'volcano');
    const top = groundOf(BF, art);   // 뒷줄(위 라인) 발 높이
    assert.ok(f.crater[1] < top - 200);
    for (const r of f.rivers) { assert.ok(r.to[1] < top - 100, '용암 줄기는 싸우는 줄에 닿지 않음'); assert.ok(r.reach[0] >= 0 && r.reach[1] <= 1 && r.reach[0] <= r.reach[1]); }
    for (const [x, y] of f.bombs.land) { assert.ok(y < top - 100, '용암탄은 싸우는 줄에 떨어지지 않음'); assert.ok(x > 262 && x < 1076, '성·차원문 사이'); }
    assert.ok(f.bombs.max <= 4);
    for (const k of ['sky', 'ground', 'grade']) { hex(f[k].color); assert.ok(f[k].alpha[1] <= 0.65 && f[k].alpha[0] <= f[k].alpha[1]); }
    assert.ok(f.grade.alpha[1] <= 0.12, '화면 전체 색은 옅게(싸움이 잘 보이게)');
    hex(f.clouds.color); hex(f.clouds.back); hex(f.clouds.backHot); hex(f.landmarkTint);
    assert.ok(f.clouds.top + 48 * f.clouds.scale + 32 < f.crater[1], '구름 밑(뒷줄은 32px 더 아래)이 분화구보다 위');
    assert.ok(f.ash.rate[1] <= 12 && f.embers.rate[1] <= 12, '재·불티는 드문드문');
  }
  for (const [id, b] of Object.entries(SP.bosses)) {
    assert.ok(enemies.find((e) => e.id === id)?.boss, `${id}: 있는 보스`);
    hex(b.accent); hex(b.hot); b.body.forEach(hex); b.aura.forEach(hex);
    assert.ok(b.scale[0] <= b.scale[1] && b.scale[1] <= 0.1, '보스는 조금만 커짐');
    assert.ok(b.outline[1] <= 4);
  }
});

// ---------- 화면 쪽: 가짜 장면으로 끝까지 돌려 봄(Phaser 없이) ----------
const CHAIN = ['setDepth', 'setScale', 'setBlendMode', 'setPosition', 'setX', 'setOrigin', 'setFlipX', 'setRotation', 'setVisible', 'setStrokeStyle',
  'fillStyle', 'fillRect', 'fillCircle', 'fillGradientStyle', 'clear', 'generateTexture', 'emitParticleAt'];
class Fake {
  constructor(kind, key) {
    Object.assign(this, { kind, active: true, visible: true, alpha: 1, x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0, originX: 0.5, originY: 1, flipX: false,
      tintFill: false, tintTopLeft: 0xffffff, tinted: null, emitting: false, frequency: 0, list: [], bursts: 0, texture: { key }, frame: { name: 'f0' } });
  }
  setAlpha(a) { this.alpha = a; return this; }
  setTint(c) { this.tinted = c; this.tintFill = false; return this; }
  setTintFill(c) { this.tinted = c; this.tintFill = true; return this; }
  clearTint() { this.tinted = null; this.tintFill = false; return this; }
  setTexture(key, frame) { this.texture = { key }; this.frame = { name: frame }; return this; }
  start() { this.emitting = true; return this; }
  stop() { this.emitting = false; return this; }
  add(o) { this.list.push(o); return this; }
  addAt(o, i) { this.list.splice(i, 0, o); return this; }
  destroy() { this.active = false; this.gone = true; }
}
for (const m of CHAIN) Fake.prototype[m] = function () { if (m === 'emitParticleAt') this.bursts++; return this; };

function fakeScene(bf, art, enemies) {
  const made = [], mk = (kind) => (x, y, key) => { const o = new Fake(kind, key); made.push(o); return o; };
  const sc = {
    made, art, BF: bf, D: { battlefield: bf }, state: { phase: 'fight', enemies }, eViews: new Map(), time: { now: 0 },
    textures: { exists: (k) => !String(k).startsWith('sp-cloud'), get: () => ({ setFilter() {} }) }, calm: () => null,
    add: { graphics: mk('graphics'), image: mk('image'), particles: mk('particles'), rectangle: mk('rectangle'), ellipse: mk('ellipse') },
    make: { graphics: () => new Fake('graphics') },
    landmarks: [new Fake('image', 'lm-stage-7-castle'), new Fake('image', 'lm-stage-7-castle-rim'), null],
  };
  for (const e of enemies) {
    const sprite = new Fake('image', 'en_' + e.id);
    sc.eViews.set(e.eid, { c: new Fake('container'), holder: new Fake('container'), rig: { view: { sprite, tint: undefined } }, look: { power: 1, scale: 1.05, tintMix: 0 }, px: 165, eRef: e, dying: false });
  }
  return sc;
}
function run(sp, sc, sec) { for (let t = 0; t < sec; t += 1 / 30) { sc.time.now += 1000 / 30; sp.update(1 / 30); } assert.equal(sp.off, false, '효과 코드가 오류 없이 돎'); }

test('화면: 평소엔 아무것도 안 만들고, 분노·각성에서 켜지고, 보스가 쓰러지면 제자리로', () => {
  const boss = { eid: 7, id: 'boss_lava', boss: true, hp: 100, maxHp: 100, raid: { phase: 0 } };
  const sc = fakeScene(BF, 'stage-7', [boss, { eid: 8, id: 'miniboss', boss: true, hp: 50, raid: {} }]);
  const v = sc.eViews.get(7), castle = sc.landmarks[0], rim = sc.landmarks[1];
  const sp = new StagePhase(sc);
  run(sp, sc, 2);
  assert.equal(sc.made.length, 0, '평소(1단계)에는 화면에 아무것도 올리지 않음');
  assert.equal(v.look.scale, 1.05);

  boss.raid.phase = 1;   // 체력 70% 아래 = 분노
  run(sp, sc, 3);
  assert.equal(sp.k, 1);
  const emit = sc.made.filter((o) => o.kind === 'particles' && o.emitting).length;
  assert.ok(emit >= 3, '불티·재가 켜짐');
  assert.ok(sp.field.bombs.length === 0, '분노 때는 용암탄 없음');
  assert.ok(v.look.scale > 1.05 && v.look.scale < 1.05 * 1.05, '조금 커짐');
  assert.equal(typeof v.rig.view.tint, 'number', '몸 색');
  assert.equal(v.holder.list.length, 5, '테두리 4장 + 틈새 빛 1장');
  assert.ok(v.holder.list.slice(0, 4).every((o) => o.tintFill && o.texture.key === 'en_boss_lava'), '테두리는 같은 그림을 한 색으로');
  assert.equal(v.c.list.length, 2, '발밑 고리 + 불꽃 기운');
  assert.equal(sc.eViews.get(8).holder.list.length, 0, '설정에 없는 보스는 그대로');

  boss.raid.phase = 2;   // 체력 40% 아래 = 각성
  run(sp, sc, 6);
  assert.equal(sp.k, 2);
  assert.ok(v.look.scale > 1.05 * 1.07);
  assert.equal(typeof castle.tinted, 'number', '성에 붉은 빛');
  assert.equal(rim.tinted, null, '성 테두리 그림은 제 색 그대로');
  assert.ok(sc.made.some((o) => o.kind === 'particles' && o.bursts > 0), '단계가 오를 때 분화구가 한 번 터짐');

  // 맞아서 하얗게 번쩍이는 순간: 틈새 빛은 비켜 줌
  v.rig.view.sprite.tintFill = true; run(sp, sc, 0.1);
  assert.equal(v.holder.list[4].alpha, 0);
  v.rig.view.sprite.tintFill = false;

  boss.hp = 0;   // 쓰러짐 → 보스 겉모습은 바로 걷고, 전장은 천천히 가라앉음
  run(sp, sc, 0.1);
  assert.equal(v.look.scale, 1.05);
  assert.equal(v.rig.view.tint, undefined);
  assert.ok(v.holder.list.every((o) => o.gone) && v.c.list.every((o) => o.gone));
  run(sp, sc, 8);
  assert.equal(sp.k, 0);
  assert.ok(sc.made.filter((o) => o.kind === 'particles' && !o.gone).every((o) => !o.emitting), '불티·재가 멎음');
  assert.equal(sp.field.bombs.length, 0);
  assert.equal(castle.tinted, null);
});

test('화면: 교전이 끝나면 가라앉고, 꺼 두면 아무것도 안 함, 다른 배경은 보스만', () => {
  const boss = { eid: 1, id: 'boss_lava', boss: true, hp: 100, raid: { phase: 2 } };
  const sc = fakeScene(BF, 'stage-7', [boss]);
  const sp = new StagePhase(sc);
  run(sp, sc, 4);
  assert.equal(sp.k, 2);
  sc.state.phase = 'regroup';
  run(sp, sc, 4);
  assert.equal(sp.k, 0);
  assert.equal(sc.eViews.get(1).look.scale, 1.05);

  const offSc = fakeScene(bfOf({ ...RAW, stagePhase: { ...SP, enabled: false } }), 'stage-7', [{ ...boss }]);
  const offSp = new StagePhase(offSc);
  run(offSp, offSc, 3);
  assert.equal(offSc.made.length, 0);
  assert.equal(offSc.eViews.get(1).holder.list.length, 0);

  const other = fakeScene(BF, 'forest-1', [{ ...boss }]);
  const otherSp = new StagePhase(other);
  run(otherSp, other, 3);
  assert.equal(otherSp.field, null, '다른 배경에는 화산이 없음');
  assert.equal(other.eViews.get(1).holder.list.length, 5, '보스 겉모습은 어디서나');

  const none = fakeScene(bfOf({ ...RAW, stagePhase: undefined }), 'stage-7', [{ ...boss }]);
  const noneSp = new StagePhase(none);
  run(noneSp, none, 1);
  assert.equal(none.made.length, 0, '설정이 없으면 예전과 같음');
});
