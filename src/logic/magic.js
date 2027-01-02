// 마법 개편(2026-11): 마법마다 분명한 역할 + 마법별 재사용 대기 + "지금 쓸 만한 때" 안내.
//  수치는 모두 public/data/config.json 의 spells.list (cost 마력, cd 재사용 대기, role·when 설명) — 코드는 규칙만.
import { spellDef } from './spells.js';

const alive = (e) => e.hp > 0;
const isFrontSeat = (seat) => Math.floor((seat ?? 1) / 3) === 0;

/** 이 마법의 재사용 대기가 남은 초(0이면 가능) */
export const spellCdLeft = (state, id) => Math.max(0, ((state.spellCds ?? {})[id] ?? 0) - (state.time ?? 0));

/** 쓴 직후 호출: 이 마법의 대기 시작 */
export function spellStartCd(state, data, id) {
  const def = spellDef(data, id);
  (state.spellCds ??= {})[id] = (state.time ?? 0) + (def?.cd ?? 0)*(state.arc ? .82 : 1);
}

/**
 * 지금 이 마법을 쓰면 도움이 되는 순간인가. 맞으면 이유(짧은 글), 아니면 null.
 * 단추가 살짝 반짝이고 안내 말풍선이 이걸 씀. 규칙(수치)은 마법 정의의 effect 별로 한 줄씩.
 */
export function spellWhy(state, data, id) {
  const def = spellDef(data, id);
  if (!def || state.phase !== 'fight' || state.charging) return null;
  const es = state.enemies.filter(alive), us = (state.field ?? []).filter((u) => !u.down && !u.resting);
  if (!es.length) return null;
  const nonBoss = es.filter((e) => !e.boss);
  switch (def.effect) {
    case 'meteor': { const n = es.filter((e) => isFrontSeat(e.seat)).length + es.filter((e) => !isFrontSeat(e.seat) && Math.floor((e.seat ?? 1) / 3) === 1).length; return nonBoss.length >= 4 && n >= 3 ? '적이 몰려 있어요' : null; }
    case 'chain': { const back = nonBoss.filter((e) => e.heal || e.style === 'support' || e.style === 'ranged'); return back.length >= 1 && (back.some((e) => e.heal) || back.length >= 2) ? '뒤에 숨은 치료·원거리 적' : null; }
    case 'wall': {
      const losing = (state.clashes ?? []).some((c) => c.push < -0.25);
      const cast = es.some((e) => e.raid?.cast?.need != null);
      return cast ? '보스 기술을 끊을 때' : losing ? '힘싸움에서 밀려요' : null;
    }
    case 'drum': {
      const buffed = state.allyBuffs.some((b) => b.stat === 'dmg' && b.src == null && b.left > 0);
      return !buffed && us.length >= 3 && (es.some((e) => e.boss) || nonBoss.length >= 5) ? '큰 싸움이에요' : null;
    }
    case 'guard': {   // 쓰러진 친구는 살릴 수 있는 친구만 셈(슬라임 빼고, 한 교전 되살리기 횟수 안)
      const cap = data?.config?.gauntlet?.reviveCap ?? 1, down = (state.skillRevives ?? 0) < cap ? (state.field ?? []).filter((u) => u.down && !u.resting && u.kind !== 'weak').length : 0, low = us.filter((u) => u.hp < u.maxHp * 0.4).length;
      return down >= 1 ? '쓰러진 친구가 있어요' : low >= 2 ? '위태로운 친구가 둘 이상' : null;
    }
    case 'hourglass': { const ready = es.filter((e) => (e.gauge ?? 0) > 0.65 && !(e.slowLeft > 0)).length; return nonBoss.length >= 3 && ready >= 2 ? '여럿이 한꺼번에 덮쳐요' : null; }
    case 'snare': { const div = es.some((e) => e.diveMark?.uid || (e.style === 'skirm' && !e.boss)); return div && !((state.snareT ?? 0) > state.time) ? '뒷줄을 노리는 적' : null; }
    case 'gust': {
      const cast = es.some((e) => e.raid?.cast?.need != null && e.raid.cast.pts < e.raid.cast.need);
      if (cast) return '보스가 기술을 모으는 중!';
      return es.filter((e) => (e.gauge ?? 0) > 0.85).length >= 3 ? '적 행동이 한꺼번에 차요' : null;
    }
    default: return null;
  }
}
