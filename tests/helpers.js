import { readFileSync, existsSync } from 'node:fs';
import { buildData } from '../src/logic/data.js';
import { aliveDot } from '../src/rig/alive/aliveData.js';
import { wearDot } from '../src/rig/alive/look.js';

const NAMES = ['config', 'units', 'recipes', 'enemies', 'stages', 'traits', 'lore', 'relics', 'tales', 'talents', 'story', 'battlefield', 'raid', 'formation', 'ultimates', 'kits', 'reactions', 'hints', 'slime'];
export function loadRaw() {
  const raw = {};
  for (const n of NAMES) raw[n] = JSON.parse(readFileSync(new URL(`../public/data/${n}.json`, import.meta.url), 'utf8'));
  return raw;
}
export function loadData() { return buildData(loadRaw()); }
const kept = new Map(), pub = (p) => new URL('../public/data/' + p, import.meta.url);
/** 적의 움직이는 그림 설정(전투와 같은 길): 살아 있는 도트가 있으면 그것, 없으면 예전 동작 시트. tier = 보스의 난이도 옷(1 하드 · 2 하드코어·신계) */
export function foeDot(id, tier = 0) {
  const key = 'en_' + id; if (!existsSync(pub(`alive/${key}.json`))) return JSON.parse(readFileSync(pub(`dotm/${key}${tier ? '_t' + tier : ''}.dot.json`), 'utf8'));
  if (!kept.has(key)) kept.set(key, aliveDot(JSON.parse(readFileSync(pub(`alive/${key}.json`), 'utf8')), 'adult')); return wearDot(kept.get(key), tier);
}
/** 역할 박자(내려찍기·휩쓸기·힘 모으기)와 이어치기·교전 평가를 끈 데이터: 다른 규칙 하나만 정해진 순서로 재는 시험에. 나머지는 그대로 */
export const withoutRoles = (D) => ({ ...D, config: { ...D.config, gauntlet: { ...D.config.gauntlet, roleBeats: { on: false }, relay: { on: false }, climb: { on: false } } } });
/** 이번 교전을 바로 끝냄: 그 편을 모두 쓰러뜨리고 문도 무너뜨림(한타 전장은 적을 다 잡아도 차원문이 남음) */
export function finish(st, win = true) { if (win) for (const e of st.enemies) e.hp = 0; else for (const u of st.field) { u.hp = 0; u.down = true; } if (st.hanta?.gate) st.hanta.gate[win ? 'e' : 'u'].hp = 0; }
/** 예전 길 셋 규칙을 시험할 때: 한타 전장(config.gauntlet.hanta)과 그 뒤에 생긴 이어치기·교전 평가를 끈 데이터 */
export function loadLaneData() { const raw = loadRaw(); raw.config.gauntlet.hanta.on = false; raw.config.gauntlet.relay = { on: false }; raw.config.gauntlet.climb = { on: false }; raw.config.gauntlet.normalTune = null; return buildData(raw); }
/** Data without the 2026-11-20 balance proposals (damageBoost, sameSpecies), for formula tests written against plan numbers. */
export function loadPlanData() {
  const raw = loadRaw();
  delete raw.config.damageBoost;
  delete raw.config.sameSpecies;
  delete raw.config.tempo;
  delete raw.config.difficulty;
  delete raw.config.speciesSpread;   // 계획서 숫자 그대로(종 차이 줄이기 없이)
  return buildData(raw);
}

/** Field unit for tests (base species). */
export async function mkUnit(D, uid, speciesId, stage, pos, extra = {}) {
  const { unitStats } = await import('../src/logic/stats.js');
  const inst = { uid, kind: 'base', speciesId, stage, parts: null };
  const stats = unitStats(inst, D);
  return { ...inst, stats, pos, targetPos: pos, hp: stats.hp, down: false, respawnLeft: 0, lastHitAt: -99, attackCd: 0, skillCd: {}, attackCount: 0, moving: false, ...extra };
}

/** Live enemy for tests at a given tile position. */
export async function mkEnemy(D, id, pos, eid = 1) {
  const { makeEnemy } = await import('../src/logic/waves.js');
  return { ...makeEnemy(id, 1, D.stages[0], D, eid), pos };
}

/** Minimal battle state for tests. */
export function mkState(D, field, enemies) {
  return { stage: D.stages[0], rng: () => 0.99, phase: 'wave', result: null, wave: 1, waveTime: 0, prepLeft: 0, time: 100, life: 20, gold: 0,
    field, bench: [], enemies, queue: [], nextUid: 99, nextEid: 99, known: { recipes: new Set(), failed: new Set() }, events: [] };
}
