import {clearLine} from './terrain.js';
import {lane as activeLane} from './lineup.js';
// 역할별 필살기(2026-11-29 선생님: "브루저 필살기는 딜이 아니라 3초 날려 보내기·방패 세우기, 딜러는 화려한 딜기술,
// 서포터는 함정 구멍·끈끈이·회복 장판·버프 깃발"). 신화급·키메라가 게이지를 채워 쓰는 팀 필살기(gauntlet.js teamUlt)에 연결됨.
// 이름·설명·수치는 전부 public/data/ultimates.json 한 곳. 이 파일은 규칙(순수 함수)만 — 화면은 scenes/ultfx.js 가 그림.
//  - 브루저(곰·개·들소·큰뿔양·개미·개구리): 제어(도발·날려 보내기·방패 벽·창진·기절 충격파). 피해는 약하게
//  - 딜러(늑대·독수리·까마귀·여우, 호랑이는 산군 전용 연출 그대로): 연속 베기·낙뢰·관통 광선·회오리 같은 화려한 피해
//  - 서포터(토끼·원숭이·수탉·베짱이): 구멍 함정·끈끈이 장판·회복 장판·버프 깃발
// 보스는 날려 보내기·구멍 같은 강한 제어를 거의 받지 않음(아주 짧은 비틀거리기, 느려짐 절반).
// 새 상태: 적 awayLeft(화면 밖으로 날아가 있는 시간) · pitLeft(구멍에서 허우적), 우리 wallT(방패 벽), state.ultZones(장판·깃발).

/** 새 발동 모양 이름(skillfx.json ults.release 와 scenes/ultfx.js 가 같은 이름을 씀) */
export const ULT_RELEASES = ['u_taunt', 'u_launch', 'u_wall', 'u_spears', 'u_quake', 'u_pit', 'u_sticky', 'u_heal', 'u_flag', 'u_slash', 'u_thunder', 'u_beam', 'u_whirl'];

/** 설정(꺼져 있거나 없으면 null → 예전 규칙) */
export const ultCfg = (data) => (data?.ultimates && data.ultimates.enabled !== false ? data.ultimates : null);

/** 종 필살기의 이름·설명·역할(없으면 null) — 도감·안내 글에서 씀 */
export function ultInfo(data, id) {
  const s = ultCfg(data)?.species?.[id];
  return s ? { name: s.name, desc: s.desc, role: s.role, kind: s.kind } : null;
}

/** 필살기 기본 한 방에 곱할 배수(브루저·서포터는 약하게) */
export function ultDmgMul(data, id) {
  const c = ultCfg(data), s = c?.species?.[id];
  if (!s) return 1;
  return c.damage?.[s.role] ?? 1;
}

/** 지금 화면 밖으로 날아가 있는(맞지도 때리지도 못하는) 적인가 */
export const isAway = (e) => (e?.awayLeft ?? 0) > 0;

const front = (e) => Math.floor((e.seat ?? 1) / 3) === 0;
const col = (e) => Math.floor((e.seat ?? 1) / 3);
const laneOfE = (e) => (e.seat ?? 1) % 3;

/** 보스는 제어를 짧게만: 일반 적은 secs, 보스는 boss.stun 까지만 */
function stun(C, e, secs) { e.stunLeft = Math.max(e.stunLeft ?? 0, e.boss ? Math.min(secs, C.boss?.stun ?? 0.5) : secs); }
/** 느려짐: 보스는 세기를 slowMul 배로 */
function slow(C, e, pct, dur) {
  const p = e.boss ? pct * (C.boss?.slowMul ?? 0.5) : pct;
  e.slowPct = Math.max(e.slowLeft > 0 ? e.slowPct : 0, p); e.slowLeft = Math.max(e.slowLeft ?? 0, dur);
}
/** 앞줄 적부터(앞줄이 비면 다음 줄), 보스는 뒤로 */
const frontFirst = (list) => [...list].sort((a, b) => (a.boss ? 1 : 0) - (b.boss ? 1 : 0) || col(a) - col(b) || laneOfE(a) - laneOfE(b));

/** 적을 힘싸움·붙잡기에서 빼냄(날아가는 동안 아무와도 엮이지 않게) */
function detach(state, e) {
  state.clashes = (state.clashes ?? []).filter((c) => {
    if (c.eid === e.eid) { state.events.push({ type: 'clashEnd', uid: c.uid, eid: c.eid }); return false; }
    c.helpers = (c.helpers ?? []).filter((id) => id !== e.eid);
    return true;
  });
  for (const u of state.field) if (u.pinnedBy === e.eid) { u.pinnedBy = null; u.pinUntil = 0; }
  e.pinnedBy = null; e.advance = false; e.advNote = false; e.diveMark = null;
}

/**
 * 필살기 한 번의 새 규칙. K = gauntlet.js 가 넘겨 주는 도구 { aliveE, fighters, healA, aid, noteStatus, setHp, lowest, refOf, target(표적 적), base(기본 한 방) }
 * 반환 null = 새 규칙 없음(예전 그대로). 아니면 { done, hits, fx, name, desc }
 *   done = true 면 예전 switch(종별 효과)를 건너뜀(새 규칙이 대신함), false 면 예전 효과 위에 얹음(딜러)
 *   hits = [[적, 배수]] 기본 한 방(base)에 곱해 더 때림 · fx = 화면 연출에 넘기는 값
 */
export function roleUlt(state, data, u, id, K) {
  const C = ultCfg(data), S = C?.species?.[id];
  if (!S || S.kind === 'roar') return null;
  const es = state.enemies.filter((e) => K.aliveE(e) && !isAway(e)), us = K.fighters(state);
  const out = { done: true, hits: [], fx: { kind: S.kind, uid: u.uid, species: id, role: S.role }, name: S.name, desc: S.desc };
  if (S.kind === 'taunt' && u.stats?.name) {
    out.desc = u.stats.name + ' · ' + S.taunt + '초 도발 + 보호막' +
      (S.healWeak ? ' · 약한 동료 체력 ' + S.healWeak + '% 회복' : ' · 아군 피해 ' + S.teamTaken + '% (' + S.teamDur + '초)');
  }
  const tgt = es.includes(K.target) ? K.target : es[0];
  const bosses = es.filter((e) => e.boss);
  switch (S.kind) {
    case 'launch': {
      const pool = frontFirst(es.filter((e) => !e.boss));
      let picks = pool.slice(0, Math.min(S.count ?? 3, C.limits?.launchMax ?? 3));
      if (C.limits?.keepOne !== false && es.length - picks.length < 1) picks = picks.slice(0, Math.max(0, es.length - 1));
      const dur = S.away ?? 3;
      // 피해를 준 다음에 날아가게(gauntlet.js 가 피해 처리 뒤에 부름)
      out.after = () => {
        for (const e of picks) {
          if (!K.aliveE(e)) continue;
          e.awayLeft = dur; e.stunLeft = Math.max(e.stunLeft ?? 0, dur + (S.landStun ?? 0.6)); e.gauge = 0;
          detach(state, e);
          state.events.push({ type: 'ultAway', eid: e.eid, dur, by: u.uid });
        }
        // 보스는 날아가지 않고 비틀거리기만
        for (const b of bosses) if (K.aliveE(b)) { stun(C, b, 0.5); b.gauge = Math.max(0, (b.gauge ?? 0) - (C.boss?.gaugeCut ?? 0.3)); state.events.push({ type: 'ultResist', eid: b.eid }); }
        for (const c of state.clashes ?? []) c.push = Math.min(0.95, c.push + (S.clashPush ?? 0.4));
      };
      out.fx.eids = picks.map((e) => e.eid); out.fx.bosses = bosses.map((b) => b.eid); out.fx.dur = dur;
      break;
    }
    case 'wall': {
      const t = state.time + S.wall;
      for (const x of us) { x.shieldT = Math.max(x.shieldT ?? 0, t); x.wallT = t; x.shieldBy = K.refOf(u); }
      K.aid(state, 'shield', u, us, { dur: S.wall });
      K.noteStatus(state, 'buff', u, us, 'shield', S.name, S.wall, true);
      // 밀고 들어온 적은 멈칫(보스는 아주 잠깐)
      for (const e of es.filter((x) => x.advance)) { e.advance = false; stun(C, e, S.stopAdvance ?? 1.5); }
      out.fx.uids = us.map((x) => x.uid); out.fx.dur = S.wall;
      break;
    }
    case 'taunt': {
      state.focus = u.uid; state.focusUntil = state.time + S.taunt;
      u.shieldT = Math.max(u.shieldT ?? 0, state.time + S.wall); u.wallT = state.time + S.wall; u.shieldBy = K.refOf(u);
      K.aid(state, 'shield', u, [u], { dur: S.wall });
      if (S.teamTaken) { state.allyBuffs.push({ stat: 'taken', percent: S.teamTaken, left: S.teamDur ?? 4, by: u.uid }); K.aid(state, 'buff', u, us, { stat: 'taken', dur: S.teamDur ?? 4 }); K.noteStatus(state, 'buff', u, us, 'shield', S.name, S.teamDur ?? 4, true); }
      if (S.healWeak) { const w = K.lowest(us.filter((x) => x !== u).length ? us.filter((x) => x !== u) : us); if (w) { const a = K.healA(state, w, w.maxHp * S.healWeak / 100, u, S.name); K.aid(state, 'heal', u, w, { amt: a }); w.shieldT = Math.max(w.shieldT ?? 0, state.time + 3); w.shieldBy = K.refOf(u); } }
      out.fx.dur = S.taunt; out.fx.enemies = es.map((e) => e.eid);
      break;
    }
    case 'spears': {
      const row = frontFirst(es.filter((e) => front(e)));
      const hold = (row.length ? row : frontFirst(es).slice(0, 3)).filter(e=>clearLine(state,u,e));
      for (const e of hold) stun(C, e, S.stun);
      for (const e of es) { slow(C, e, S.slow, S.slowDur); if (e.style === 'skirm' && !e.boss) { e.pinnedBy = u.uid; e.pinUntil = state.time + (S.pin ?? 4); e.diveMark = null; } }
      K.noteStatus(state, 'debuff', u, es, 'slow', S.name, S.slowDur);
      out.fx.eids = hold.map((e) => e.eid); out.fx.all = es.map((e) => e.eid);
      break;
    }
    case 'quake': {
      const row = frontFirst(es.filter((e) => front(e)));
      const hold = row.length ? row : frontFirst(es).slice(0, 3);
      for (const e of hold) stun(C, e, S.stun);
      const sick = us.filter((x) => (x.stunLeft ?? 0) > 0 || x.suppressed);
      const amts = us.map((x) => (S.heal ? K.healA(state, x, x.maxHp * S.heal / 100, u, S.name) : 0));
      for (const x of us) { x.stunLeft = 0; x.suppressed = false; }
      if (S.heal) K.aid(state, 'heal', u, us, { amts });
      if (sick.length) K.aid(state, 'cleanse', u, sick, { what: ['stun'] });
      out.fx.eids = hold.map((e) => e.eid);
      break;
    }
    case 'pit': {
      const pool = frontFirst(es.filter((e) => !e.boss)), picks = pool.slice(0, S.count ?? 3);
      const all = picks.length ? picks : bosses.slice(0, 1);
      for (const e of all) {
        stun(C, e, S.stun); e.pitLeft = e.boss ? Math.min(S.stun, C.boss?.stun ?? 0.5) : S.stun;
        slow(C, e, S.slow, (e.boss ? C.boss?.stun ?? 0.5 : S.stun) + S.slowDur); e.gauge = Math.min(e.gauge ?? 0, 0.3);
      }
      for (const x of us) x.gauge = Math.min(1, (x.gauge ?? 0) + (S.gauge ?? 0));
      K.noteStatus(state, 'debuff', u, all, 'snare', S.name, S.stun + S.slowDur);
      out.fx.eids = all.map((e) => e.eid);
      break;
    }
    case 'sticky': {
      state.ultZones ??= [];
      state.ultZones.push({ id: (state.zoneSeq = (state.zoneSeq ?? 0) + 1), kind: 'sticky', side: 'e', left: S.dur, dur: S.dur, tick: S.tick ?? 0.5, acc: 99, slow: S.slow, by: u.uid });
      state.snareT = Math.max(state.snareT ?? 0, state.time + 6); state.gold += 3;   // 예전 분신술: 몰래 파고드는 적을 낚아챔 · 금화 +3
      out.fx.dur = S.dur;
      break;
    }
    case 'healField': {
      state.ultZones ??= [];
      state.ultZones.push({ id: (state.zoneSeq = (state.zoneSeq ?? 0) + 1), kind: 'healField', side: 'u', left: S.dur, dur: S.dur, tick: S.tick ?? 1, acc: 99, heal: S.heal, by: u.uid, first: true });
      // 예전 금계: 쓰러진 동료 하나가 일어남(한 마리가 교전에 한 번)
      const d = state.field.find((x) => x.down && !x.resting);
      if (d && (u.ultRevive ?? 0) < 1) { u.ultRevive = (u.ultRevive ?? 0) + 1; d.down = false; K.setHp(state, d, d.maxHp * 0.4, 'revive', u, S.name); state.events.push({ type: 'revive', uid: d.uid }); }
      out.fx.dur = S.dur;
      break;
    }
    case 'flag': {
      state.ultZones ??= [];
      state.ultZones.push({ id: (state.zoneSeq = (state.zoneSeq ?? 0) + 1), kind: 'flag', side: 'u', left: S.dur, dur: S.dur, tick: 99, acc: 0, by: u.uid });
      state.allyBuffs.push({ stat: 'dmg', percent: S.dmg, left: S.dur, by: u.uid }, { stat: 'interval', percent: S.interval, left: S.dur, by: u.uid });
      K.aid(state, 'buff', u, us, { stat: 'dmg', dur: S.dur }); K.aid(state, 'haste', u, us);
      K.noteStatus(state, 'buff', u, us, 'atk', S.name, S.dur, true);
      K.aid(state, 'mana', u, [], { amt: S.mana });
      state.mana = Math.min(data.config.spells?.max ?? 100, (state.mana ?? 0) + (S.mana ?? 0));
      state.cheers = Math.max(-3, (state.cheers ?? 0) - 2);
      out.fx.dur = S.dur;
      break;
    }
    // ---- 딜러: 예전 효과(done=false) 위에 화려한 연속 피해를 얹음 ----
    case 'slash': {
      out.done = false;
      if (!tgt) return null;
      for (let i = 0; i < (S.slashes ?? 5); i++) out.hits.push([tgt, S.slashMult ?? 0.3]);
      out.fx.eid = tgt.eid; out.fx.n = S.slashes ?? 5;
      break;
    }
    case 'thunder': {
      out.done = false;
      const pool = [tgt, ...[...es].filter((e) => e !== tgt).sort((a, b) => b.hp - a.hp)].filter(Boolean).slice(0, S.bolts ?? 3);
      for (const e of pool) { out.hits.push([e, S.boltMult ?? 0.6]); if (!e.boss && (e.style === 'ranged' || e.style === 'support')) e.stunLeft = Math.max(e.stunLeft ?? 0, S.stun ?? 0.8); }
      out.fx.eids = pool.map((e) => e.eid);
      break;
    }
    case 'beam': {
      out.done = false;
      if (!tgt) return null;
      const row = es.filter((e) => activeLane(state,e)===activeLane(state,tgt) && clearLine(state,u,e));
      for (const e of row) { out.hits.push([e, S.beamMult ?? 0.6]); e.burnDps = Math.max(e.burnLeft > 0 ? e.burnDps : 0, (K.base ?? 0) * (S.burnPct ?? 12) / 100); e.burnLeft = S.burn ?? 3; e.burnBy = u.uid; }
      out.fx.eids = row.map((e) => e.eid); out.fx.lane = activeLane(state,tgt); out.fx.eid = tgt.eid;
      break;
    }
    case 'whirl': {
      out.done = false;
      const row = frontFirst(es).slice(0, 6);
      // 뒤따르는 피해: 기본은 화상(여우불), dot이 'poison'이면 독(뱀 — 물 속성이 불을 붙이던 것 고침 2026-12-13). 수치는 같음
      const dps = (K.base ?? 0) * (S.burnPct ?? 12) / 100, left = S.burn ?? 3;
      for (const e of row) {
        out.hits.push([e, S.whirlMult ?? 0.35]);
        if (S.dot === 'poison') { e.poisonDps = Math.max(e.poisonLeft > 0 ? e.poisonDps ?? 0 : 0, dps); e.poisonLeft = left; e.poisonBy = u.uid; }
        else { e.burnDps = Math.max(e.burnLeft > 0 ? e.burnDps : 0, dps); e.burnLeft = left; e.burnBy = u.uid; }
      }
      out.fx.eids = row.map((e) => e.eid);
      break;
    }
    default: return null;
  }
  return out;
}

/** 매 틱: 날아간 적 돌아오기 · 구멍 허우적 · 장판(끈끈이·치유)·깃발 */
export function tickUlt(state, data, d, K) {
  for (const e of state.enemies) {
    if (e.pitLeft > 0) e.pitLeft = Math.max(0, e.pitLeft - d);
    if (e.awayLeft > 0) {
      e.awayLeft -= d;
      if (e.awayLeft <= 1e-9) { e.awayLeft = 0; state.events.push({ type: 'ultAwayBack', eid: e.eid }); }
    }
  }
  const zs = state.ultZones;
  if (!zs?.length) return;
  const C = ultCfg(data);
  for (const z of zs) {
    z.left -= d; z.acc += d;
    if (z.kind === 'flag') continue;
    if (z.acc < z.tick) continue;
    z.acc = 0;
    if (z.kind === 'sticky') {
      for (const e of state.enemies) if (K.aliveE(e) && !isAway(e)) slow(C ?? {}, e, z.slow, z.tick + 0.35);
    } else if (z.kind === 'healField') {
      const by = state.field.find((x) => x.uid === z.by), us = K.fighters(state);
      const amts = us.map((x) => K.healA(state, x, x.maxHp * z.heal / 100, by, '새벽 치유 장판'));
      K.aid(state, 'heal', z.first ? by : null, us, { amts }); z.first = false;
    }
  }
  state.ultZones = zs.filter((z) => z.left > 0);
}
