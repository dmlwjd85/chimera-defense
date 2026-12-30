// 첫 결계 대응은 보스 행동 코드와 같은 버전으로 배포한다.
// 서비스 워커를 쓰지 않는 브라우저가 이전 config.json을 재사용해도 빠지지 않는다.
const WARD_RESPONSE_FROM = { 'stage-5': 2.5, 'stage-8': 2.5 };

/** 노멀만 따로 맞춘 세기(2026-12-30 tools/climb-tune.mjs): [적 체력 배수, 보스 체력 배수]. 없으면 null → 예전 값(stageScale · pressure.bossHp)을 그대로. 하드부터는 예전 값 */
export const normalTune = (s, data) => (s.hard || s.tier || s.duel || s.endless || s.daily || s.special ? null : data?.config?.gauntlet?.normalTune?.[s.stage?.id] ?? null);

// Normalize the approach to the final encounter, including the eight-fight
// opening stage. Other modes have their own economy, scaling and raid clocks.
export function pressureAt(s, data, index = s.enc) {
  const cfg = data?.config?.gauntlet?.pressure;
  const last = (s.plan?.length ?? 0) - 1;
  if (!cfg || s.mode !== 'gauntlet' || s.duel || s.endless || s.daily || s.special || last < 2 || index < 0) return null;
  const key = s.tier ?? (s.hard ? 'hard' : 'normal');
  const tuning = cfg[key];
  if (!tuning) return null;
  const intro = s.stage.id === 'forest-1' && key === 'normal';
  const progress = Math.min(1, index / (last - 1));
  const ramp = Math.pow(Math.max(0, (progress - cfg.start) / (1 - cfg.start)), cfg.curve);
  const weight = ramp * (intro ? cfg.intro : 1);
  const boss = !!s.plan[index]?.boss;
  const hp = normalTune(s, data)?.[1] ?? cfg.bossHp[s.stage.id] ?? cfg.defaultBossHp;
  return {
    boss, ramp, weight,
    finalHp: tuning.finalHp ?? 1,
    benchHeal: cfg.benchHeal,
    lossFloor: cfg.lossFloor,
    hp: 1 + tuning.hp * weight,
    attack: 1 + tuning.attack * weight,
    bossHp: hp * tuning.bossHp * (s.hard && s.stage.id === 'forest-1' ? cfg.openingHard : 1),
    bossAttack: tuning.bossAttack,
    skillDelay: tuning.skillDelay,
    wardResponseFrom: boss && key === 'normal' ? WARD_RESPONSE_FROM[s.stage.id] : undefined,
    counter: cfg.counter,
    recovery: Math.round(tuning.recovery * (1 - weight * cfg.healCut)),
    gold: 1 - weight * cfg.goldCut,
    medicine: (cfg.medicineBase ?? 1) * (1 + weight * cfg.medicineUp),
    extra: 1 + weight * cfg.extraUp,
  };
}

// A stop immediately before the boss uses the last regular fight's prices,
// including on a retry. No saved transient fields or extra RNG draws.
export const campPressure = (s, data) => pressureAt(s, data, s.enc - 1);

export function beginCounter(state, enemy, pressure) {
  if (!pressure?.boss || enemy.id !== state.stage.boss || enemy.countered ||
      enemy.hp <= 0 || enemy.hp > enemy.maxHp * pressure.counter.at) return;
  enemy.countered = true;
  enemy.counterPending = true;
  enemy.slamT = 0;
  if (state.ward?.eid === enemy.eid) state.ward.left = Math.max(state.ward.left, pressure.counter.layers);
  state.events.push({ type:'bossCounter', eid:enemy.eid, layers:state.ward?.left ?? 0 });
}
