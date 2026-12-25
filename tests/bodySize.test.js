import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aliveDot } from '../src/rig/alive/aliveData.js';
import { loadData } from './helpers.js';
import {
  idleNativeMetrics, displaySizeOf, stageTarget, mythicHeight, GAUNTLET_UNIT_SCALE,
} from '../src/logic/bodySize.js';
import { strideOf, GAIT_WALK, GAIT_RUN } from '../src/logic/gait.js';

const D = loadData();
const B = D.config.gauntlet.bodySize;
const idx = JSON.parse(readFileSync(new URL('../public/data/alive/index.json', import.meta.url), 'utf8'));
const readAlive = (n) => JSON.parse(readFileSync(new URL(`../public/data/alive/${n}.json`, import.meta.url), 'utf8'));

function metricsOf(file, stage) {
  const d = aliveDot(readAlive(file), stage);
  const st = d.stages[stage];
  return { metrics: idleNativeMetrics(d, st.set), stageScale: st.scale ?? 0.25 };
}

function shown(unit, file, stage) {
  const { metrics, stageScale } = metricsOf(file, stage);
  let adultMetrics = null, adultStageScale = 0.5;
  if (unit.kind === 'base' && (stage === 'young' || stage === 'teen')) {
    const ad = metricsOf(unit.speciesId, 'adult');
    adultMetrics = ad.metrics; adultStageScale = ad.stageScale;
  }
  return displaySizeOf(unit, { bodySize: B, spiritK: D.battlefield?.spiritK ?? 1, unitScale: GAUNTLET_UNIT_SCALE, metrics, stageScale, adultMetrics, adultStageScale });
}

const SPECIES = Object.keys(B.adult).filter((id) => {
  try { readAlive(id); readAlive(id + '_baby'); readAlive(id + '_teen'); readAlive(id + '_spirit'); return true; } catch { return false; }
});

test('설정 표의 단계 목표 크기는 어린 < 성장기 < 성체 < 영물 = 키메라', () => {
  assert.ok(B.stage.young < B.stage.teen && B.stage.teen < B.stage.adult);
  assert.equal(B.spirit, B.chimera);
  assert.ok(B.spirit > (B.adult.tiger ?? 104));
  assert.ok(B.mythH > 100);
  for (const id of SPECIES) {
    const young = stageTarget({ kind: 'base', speciesId: id, stage: 'young' }, B);
    const teen = stageTarget({ kind: 'base', speciesId: id, stage: 'teen' }, B);
    const adult = stageTarget({ kind: 'base', speciesId: id, stage: 'adult' }, B);
    const spirit = stageTarget({ kind: 'base', speciesId: id, stage: 'spirit' }, B);
    const chimera = stageTarget({ kind: 'chimera', speciesId: 'auto_fox_tiger', stage: 'adult' }, B);
    assert.ok(young < teen && teen < adult, `${id} ${young} < ${teen} < ${adult}`);
    assert.ok(adult < spirit, `${id} 성체 ${adult} < 영물 ${spirit}`);
    assert.equal(spirit, chimera);
  }
});

test('실제 도트 표시 키도 어린 < 성장기 < 성체 < 영물이고 영물과 키메라는 같은 체급', () => {
  const spiritHs = [], chimeraHs = [];
  for (const id of SPECIES) {
    const y = shown({ kind: 'base', speciesId: id, stage: 'young' }, id + '_baby', 'young');
    const t = shown({ kind: 'base', speciesId: id, stage: 'teen' }, id + '_teen', 'teen');
    const a = shown({ kind: 'base', speciesId: id, stage: 'adult' }, id, 'adult');
    const s = shown({ kind: 'base', speciesId: id, stage: 'spirit' }, id + '_spirit', 'spirit');
    assert.ok(y.height < t.height && t.height < a.height, `${id} 키 ${y.height.toFixed(1)} < ${t.height.toFixed(1)} < ${a.height.toFixed(1)}`);
    assert.ok(a.height < s.height, `${id} 성체 키 ${a.height.toFixed(1)} < 영물 ${s.height.toFixed(1)}`);
    assert.ok(t.height / y.height >= 1.12, `${id} 성장기가 어린이보다 한눈에 커야 함`);
    assert.ok(a.height / t.height >= 1.12, `${id} 성체가 성장기보다 한눈에 커야 함`);
    spiritHs.push(s.height);
  }
  const chimeraIds = Object.keys(idx.ids).filter((k) => !SPECIES.includes(k) && !k.endsWith('_spirit') && idx.ids[k]?.length === 1 && !['slime'].includes(k));
  for (const id of chimeraIds) {
    try {
      const c = shown({ kind: 'chimera', speciesId: id, stage: 'adult' }, id, 'adult');
      chimeraHs.push(c.height);
    } catch { /* 그림 없는 짝 */ }
  }
  assert.ok(chimeraHs.length >= 20, '키메라 그림이 있어야 함');
  const mid = (arr) => [...arr].sort((a, b) => a - b)[arr.length >> 1];
  const sMid = mid(spiritHs), cMid = mid(chimeraHs);
  assert.ok(Math.abs(sMid - cMid) / sMid < 0.12, `영물 가운데 키 ${sMid.toFixed(1)} 키메라 ${cMid.toFixed(1)}`);
  const sSpread = Math.max(...spiritHs) / Math.min(...spiritHs);
  const cSpread = Math.max(...chimeraHs) / Math.min(...chimeraHs);
  assert.ok(sSpread < 1.22, `영물 키 들쭉날쭉 ${sSpread.toFixed(2)}`);
  assert.ok(cSpread < 1.22, `키메라 키 들쭉날쭉 ${cSpread.toFixed(2)}`);
  const classH = mythicHeight(B);
  for (const h of [...spiritHs, ...chimeraHs]) {
    assert.ok(h >= classH * 0.88 && h <= classH * 1.12, `체급 키 ${h.toFixed(1)} vs ${classH}`);
  }
});

test('커진 몸에 맞춰 보폭도 단계 순으로 커진다', () => {
  const id = 'tiger';
  const hs = ['young', 'teen', 'adult', 'spirit'].map((stage) => {
    const file = stage === 'young' ? id + '_baby' : stage === 'teen' ? id + '_teen' : stage === 'spirit' ? id + '_spirit' : id;
    return shown({ kind: 'base', speciesId: id, stage }, file, stage).height;
  });
  for (let i = 1; i < hs.length; i++) {
    assert.ok(strideOf(GAIT_WALK, hs[i]) > strideOf(GAIT_WALK, hs[i - 1]));
    assert.ok(strideOf(GAIT_RUN, hs[i]) > strideOf(GAIT_WALK, hs[i]));
  }
});
