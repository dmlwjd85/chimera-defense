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
  const hp = cfg.bossHp[s.stage.id] ?? cfg.defaultBossHp;
  return {
    boss, ramp, weight,
    hp: 1 + tuning.hp * weight,
    attack: 1 + tuning.attack * weight,
    bossHp: hp * tuning.bossHp * (s.hard && s.stage.id === 'forest-1' ? cfg.openingHard : 1),
    bossAttack: tuning.bossAttack,
    skillDelay: tuning.skillDelay,
    wardResponseFrom: boss && key === 'normal' ? cfg.wardResponseFrom?.[s.stage.id] : undefined,
    counter: cfg.counter,
    recovery: Math.round(tuning.recovery * (1 - weight * cfg.healCut)),
    gold: 1 - weight * cfg.goldCut,
    medicine: 1 + weight * cfg.medicineUp,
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
