// 난이도(노멀·하드·하드코어·신계)가 갈라지지 않게 지키는 시험(2026-11-29 "신계랑 하드모드에 가면 업데이트가 적용 안된 것들이 보여").
// 장면·규칙 코드는 난이도마다 따로 복사하지 않고 하나를 같이 씀 → 모드별로 따로 있는 '자료'(그림 시트·방향 표·설정 칸)가 빠지지 않았는지 검사.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { loadData } from './helpers.js';
import { raidSummonIds } from '../src/logic/raid.js';
import { ENEMY_ART_DIR } from '../src/logic/enemyFace.js';

const D = loadData();
const TIERS = ['normal', 'hard', 'hardcore', 'god'];
const stages = D.stages.filter((s) => s.boss && s.id !== 'arena');
const json = (p) => JSON.parse(readFileSync(new URL(`../public/data/${p}`, import.meta.url), 'utf8'));

test('보스 레이드가 불러내는 졸개·장판 적은 그 스테이지에서 미리 불러오는 목록에 들어간다', async () => {
  // rigs.js는 Phaser를 부르므로 글 속 규칙만 따로 검사: raid.json의 enemy·spawn 칸이 모두 실제 적 id
  for (const st of stages) {
    const got = raidSummonIds(st.boss, D);
    for (const id of got) assert.ok(D.enemyById[id], `${st.boss}: ${id}`);
  }
  assert.ok(raidSummonIds('boss_shadow', D).has('ghost'), '숲의 그림자 2단계 유령 졸개');
  assert.ok(raidSummonIds('boss_gate', D).has('normal'), '문지기 균열 졸개');
  assert.equal(raidSummonIds('없는보스', D).size, 0);
});

test('난이도 4단계 모두 설정 칸이 있다(마릿수·보스 마릿수·조각·권장 별)', () => {
  const g = D.config.gauntlet, T = D.talents ?? json('talents.json');
  for (const t of TIERS) {
    assert.ok(g.squadMaxTier[t] >= 6, `squadMaxTier.${t}`);
    assert.ok(g.bossSquadTier[t] >= 3, `bossSquadTier.${t}`);
    assert.ok(T.shards.relicMult[t] >= 1, `shards.relicMult.${t}`);
    if (t !== 'normal') { assert.ok(T.shards.clear[t] > 0, `shards.clear.${t}`); assert.ok(T.shards.first[t] > 0, `shards.first.${t}`); assert.ok(T.advice[t] > 0, `advice.${t}`); }
  }
  for (const t of ['hard', 'hardcore', 'god']) assert.ok(g.tierMul[t], `tierMul.${t}`);
  assert.ok(g.squadMaxTier.normal <= g.squadMaxTier.hard && g.squadMaxTier.hard <= g.squadMaxTier.hardcore && g.squadMaxTier.hardcore <= g.squadMaxTier.god, '올라갈수록 많거나 같음');
});

test('보스마다 하드(_t1)·하드코어/신계(_t2) 그림 시트·방향 표·도감 그림이 있다', () => {
  const idx = new Set(json('dotm/index.json').species);
  for (const st of stages) for (const suf of ['', '_t1', '_t2']) {
    const key = st.boss + suf;
    assert.ok(idx.has('en_' + key), `동작 시트 목록에 en_${key}`);
    assert.ok(existsSync(new URL(`../public/data/dotm/en_${key}.dot.json`, import.meta.url)), `en_${key}.dot.json`);
    assert.ok(ENEMY_ART_DIR[key], `방향 표에 ${key}`);
    const mv = json(`dotm/en_${key}.dot.json`);
    assert.ok(existsSync(new URL(`../public/${mv.file}`, import.meta.url)), `${key} 시트 그림 파일 ${mv.file}`);
    assert.ok(mv.frames.some((f) => /_down_/.test(f)), `${key}: 쓰러짐 장(마지막 적 슬로우모션이 쓰러지는 그림을 쓰려면 필요)`);
    assert.ok(mv.frames.some((f) => /_idle_/.test(f)) || mv.frames.some((f) => /_walk_/.test(f)), `${key}: 대기·걷기 장`);
  }
});

test('레이드 난이도 덮어쓰기(tiers)가 가리키는 기술 이름은 모두 실제 기술이다', () => {
  for (const [b, B] of Object.entries(D.raid.bosses)) {
    const ids = new Set((B.patterns ?? []).map((p) => p.id));
    for (const [tier, ov] of Object.entries(B.tiers ?? {})) {
      assert.ok(['hard', 'hardcore', 'god'].includes(tier), `${b}: ${tier}`);
      for (const pid of Object.keys(ov)) assert.ok(ids.has(pid), `${b}.${tier}.${pid} 없는 기술`);
    }
  }
});

test('보스 하드·하드코어 그림도 규격을 지키고, 전투가 쓰는 모든 동작(걷기·맞기·쓰러짐·필살기)을 에러 없이 돌린다', async () => {
  const { validateDot } = await import('../src/rig/dotData.js');
  const { DotInstance } = await import('../src/rig/DotInstance.js');
  for (const st of stages) for (const suf of ['', '_t1', '_t2']) {
    const key = st.boss + suf, mv = json(`dotm/en_${key}.dot.json`);
    assert.deepEqual(validateDot(mv), [], `en_${key} 규격`);
    const inst = new DotInstance(mv, { stage: 'adult', scale: 1, motion: 'move' });
    for (const m of ['idle', 'move', 'attack', 'skill', 'hit', 'down']) { inst.play(m); for (let i = 0; i < 40; i++) inst.update(0.05); assert.ok(inst.getPose().frame != null, `en_${key} ${m}`); }
  }
});

test('패배 띠 글자는 난이도 이름을 가린다(하드/하드코어/신계를 모두 하드라고 쓰지 않음)', () => {
  const src = readFileSync(new URL('../src/scenes/GauntletScene.js', import.meta.url), 'utf8');
  assert.match(src, /패배 — 하드는 여기서 끝/);
  assert.match(src, /패배 — 하드코어는 여기서 끝/);
  assert.match(src, /패배 — 신계는 여기서 끝/);
});
