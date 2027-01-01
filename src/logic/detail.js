// 동물 상세보기 내용(2026-11-29): 누르면 그 동물이 가진 기술·필살기·고유 스킬·패시브·특성과 능력치를 쉬운 말로 보여 줌.
// 화면(그림)과 따로 둔 순수 함수라 시험할 수 있음. 숫자는 모두 데이터(config·units·lore·traits)에서 읽음 — 여기서 지어내지 않음.
import { ultInfo } from './ultimates.js';
import { hybridText, dutyOf, JOB_ICON } from './hybrid.js';
import { reachOf } from './reach.js';
import { statLine, styleOf, nativeStance, tuneOf, gcfg, ULTS, ultTier } from './gauntlet.js';
import { beatOf, powOf } from './beat.js';
import { movesOf, a2Of, ultName } from './moves.js';
import { traitView } from './traits.js';
import { gradeOfUnit, gradeDef, gradePips, gradeCfg, TRUE_GRADE } from './spiritGrade.js';
import { kitView, ROMAN, kitGain, kitCfg } from './kits.js';
import { gradeOfChimera, chimeraCfg, chimeraGradeMult } from './chimeraGrade.js';
import { spHp } from './stats.js';

export const STAGE_LABEL = { young: '어린', teen: '성장기', adult: '성체', spirit: '신화급' };
export const STYLE_LABEL = {
  bruiser: '🛡 브루저 — 1열에서 막기',
  skirm: '⚔ 딜러 — 2열에서 때리기',
  ranged: '🏹 원거리 딜러 — 3열에서 멀리 때리기',
  support: '✚ 서포터 — 3열에서 응원하기',
};
const ROLE_LABEL = { bruiser: '맷집', dealer: '딜러', technician: '기술', buffer: '응원', weak: '슬라임' };

/** 기본2(성장기부터) 한 줄 설명 — config.moves.a2ByRole / a2BySpecies 의 수치를 풀어 씀 */
export function a2Text(a2, k = 1) {
  if (!a2) return '';
  const p = [];
  if (a2.hits) p.push(`${a2.hits}번 연달아 때림`);
  if (a2.aoe) p.push('주변 적도 같이 맞음');
  if (a2.stun) p.push(`${a2.stun}초 기절`);
  if (a2.push) p.push('적을 밀어 공격을 늦춤');
  if (a2.healAlly) p.push(`동료 체력 ${a2.healAlly}% 회복`);
  if (a2.poison) p.push(`독(피해의 ${a2.poison}%를 3초에 걸쳐)`);
  if (a2.mark) p.push(`${a2.mark.dur}초 동안 받는 피해 +${a2.mark.percent}%`);
  if (a2.slow) p.push(`${a2.slow.dur}초 동안 ${a2.slow.percent}% 느려짐`);
  if (a2.buff) p.push(`${a2.buff.dur}초 동안 동료들이 빨라짐`);
  return `${a2.name ?? '기본2'}: 공격력 ×${+(a2.mult * k).toFixed(2)}${p.length ? ' · ' + p.join(' · ') : ''}`;
}

/** 속성 기술 설명(불·물·바람…) */
export function elementText(def) {
  if (!def) return '';
  if (def.burnPct) return `${def.name} 속성: 맞은 적이 ${def.dur}초 동안 불에 탐`;
  if (def.slow) return `${def.name} 속성: 맞은 적이 ${def.dur}초 동안 ${def.slow}% 느려짐`;
  if (def.push) return `${def.name} 속성: 맞은 적을 밀어냄`;
  if (def.stun) return `${def.name} 속성: 맞은 적이 ${def.stun}초 기절`;
  if (def.chain) return `${def.name} 속성: 번개가 옆의 적 ${def.chain}마리에게 옮겨 감`;
  if (def.curse) return `${def.name} 속성: ${def.dur}초 동안 받는 피해 +${def.curse}%`;
  if (def.root) return `${def.name} 속성: 맞은 적이 ${def.root}초 동안 뿌리에 묶임`;
  if (def.delay) return `${def.name} 속성: 맞은 적의 다음 행동이 ${def.delay}초 늦어짐`;
  return `${def.name} 속성 기술`;
}

const partName = (data, id) => data.unitById[id]?.name ?? id;

/**
 * 한 마리의 상세. 반환:
 * { name, stageLabel, styleLabel, elem, stats:{hp,maxHp,atk,spd,def,dodge,range,block}, tabs:[{ key, title, sections:[{ icon, title, rows:[{ name, desc, locked? }] }] }] }
 * 필살기·고유 스킬은 아직 못 쓰는 단계면 locked(🔒)로 보여 주고, 언제 열리는지 적음.
 */
/** 스킬셋 탭: 칸마다 이름·등급·설명. 잠긴 칸은 어느 등급에 열리는지 */
function kitTab(rows, kind, gD) {
  const open = rows.filter((r) => !r.locked).length - Math.max(0, rows.filter((r) => r.slot === 'X').length - 1), who = (r) => (kind === 'chimera' && r.spName ? `${r.spName}의 ` : '');
  return { key: 'kit', title: '🎯 스킬셋', sections: [{ icon: '🎯', title: `${gD ? gD.name + ' 등급 · ' : ''}스킬 ${open}개`, rows: rows.map((r) => ({ kit: r, name: `${r.label} · ${who(r)}${r.name}${r.locked ? '' : '  ' + ROMAN[r.rank]}`, locked: r.locked,
    desc: (r.locked ? `${r.atName ?? '더 높은'} 등급이 되면 열려요. ` : '') + r.desc + (r.slot === 'X' ? ' (두 부모의 스킬 3을 한꺼번에)' : ''), plus: r.plus ? `${r.plusOn && !r.locked ? '✔' : '🔒'} Ⅲ  ${r.plus}` : '', plusOn: r.plusOn && !r.locked })) }] };
}

export function animalDetail(u, data) {
  const cfg = data.config, g = gcfg(data), st = u.stats ?? {};
  const kind = u.kind;
  const sl = statLine(u, data);
  const elDef = st.element ? cfg.elements?.defs?.[st.element] : null;
  const moves = movesOf(u, cfg, true);
  const stageKey = kind === 'chimera' ? '키메라' : kind === 'weak' ? '슬라임' : STAGE_LABEL[u.stage] ?? u.stage;
  const sp = kind === 'base' ? data.unitById[u.speciesId] : null;

  // ── 탭 1: 기술(싸울 때 쓰는 공격)
  const skills = [];
  const PB = beatOf(data), PT = ultTier(u), pk = (m) => powOf(PB, PT, m), every = kind === 'chimera' ? '세 번째 공격마다' : '평타 두세 번 뒤에';
  skills.push({ name: '👊 평타', desc: `${st.range > 1 ? `멀리서 쏴요(사정거리 ${reachOf(u, data)}칸)` : `가까이서 때려요(사정거리 ${reachOf(u, data)}칸)`} · 공격력 ${Math.round(sl.atk * pk('a1'))} · 초당 ${sl.spd}번${st.aoeRadius > 0 ? ' · 주변 적도 같이 맞음' : ''}` });
  const hy = kind === 'chimera' ? dutyOf(u, u.stance ?? nativeStance(u)) : null;
  const a2 = a2Of(u, cfg, hy?.mainPart);
  if (kind !== 'weak') {
    if (hy) { skills.push({ name: `💥 강타 · ${partName(data, hy.mainPart)}`, desc: a2Text(a2, pk('a2')) + ` · ${every}` }); skills.push({ name: `💥 강타 · ${partName(data, hy.sidePart)}`, desc: a2Text(a2Of(u, cfg, hy.sidePart), pk('a2')) + ' · 두 부모가 번갈아' }); }
    else if (moves.includes('a2')) skills.push({ name: '💥 강타', desc: a2Text(a2, pk('a2')) + ` · ${every}` });
    else skills.push({ name: '💥 강타', desc: `${a2?.name ?? ''} : 성장기가 되면 써요`.trim(), locked: true });
    if (st.element) {
      if (moves.includes('el')) skills.push({ name: '✨ 스킬', desc: `${elDef?.icon ?? ''} ${elDef?.skill ?? ''}: 공격력 ×${+((cfg.moves?.el?.mult ?? 1) * pk('el')).toFixed(2)} · ${elementText(elDef)} · 기를 모았다가 터뜨려요`.trim() });
      else skills.push({ name: '✨ 스킬', desc: `${elDef?.icon ?? ''} ${elDef?.name ?? ''} 속성: 성체가 되면 써요`.trim(), locked: true });
    }
  }
  const ultRows = [];
  if (kind !== 'weak') {
    const gauge = cfg.moves?.ult?.gauge ?? 100;
    if (moves.includes('ult')) {
      const ids = kind === 'chimera' ? (u.parts ?? []) : [u.speciesId];
      const lines = ids.map((id) => ({ id, U: ultInfo(data, id) ?? ULTS[id] })).filter((x) => x.U);
      if (kind === 'chimera') {
        ultRows.push({ name: '두 부모의 필살기', desc: `지금 더 필요한 쪽부터, 다음엔 꼭 다른 쪽을 써요 · 게이지가 차면 머리 위 ⚡ — 톡 누르면 바로(안 누르면 잠시 뒤 저절로)` });
        for (const x of lines) ultRows.push({ name: `  ↳ ${data.unitById[x.id]?.stageNames?.spirit ?? partName(data, x.id)}의 ${x.U.name}`, desc: x.U.desc });
      } else {
        const U = ultInfo(data, u.speciesId) ?? ULTS[u.speciesId];
        ultRows.push({ name: U?.name ?? ultName(u, cfg), desc: `${U?.desc ?? '큰 피해를 줘요'} · 때리고 맞고 처치할수록 게이지가 차요. 차면 머리 위 ⚡ — 톡 누르면 바로(안 누르면 잠시 뒤 저절로)` });
      }
    } else {
      const U = ULTS[u.speciesId], ST = { young: '아기라 아주 약하게 · 교전마다 1번', teen: '성장기라 약하게 · 교전마다 1번', adult: '성체라 조금 약하게 · 교전마다 2번' };
      ultRows.push({ name: U?.name ?? '필살기', desc: `${U?.desc ?? '큰 피해를 줘요'} · ${ST[u.stage] ?? '약하게'} — 게이지가 차면 머리 위 ⚡, 톡 누르면 바로. 신화급이 되면 온전한 힘으로` });
    }
  }
  const ht = hy ? hybridText(u, u.stance ?? nativeStance(u)) : null;   // 하이브리드: 두 부모의 역할
  const hyRows = ht ? ht.jobs.map((j) => ({ name: `${JOB_ICON[j.job]} ${j.part ? partName(data, j.part) + '의 역할' : '역할'}`, desc: j.text })) : [];
  // 스킬셋(영물·키메라): 열린 칸과 잠긴 칸을 모두
  const kitRows = kitView(u, data, kind === 'chimera' ? (u.parts ?? []).map((id) => ({ id, ...(ultInfo(data, id) ?? ULTS[id]) })) : [{ id: u.speciesId, ...(ultInfo(data, u.speciesId) ?? ULTS[u.speciesId]) }]);
  for (const r of kitRows ?? []) { r.spName = data.unitById[r.sp]?.name ?? ''; if (r.locked) r.atName = gradeDef(data, r.at)?.name ?? null; }
  const tab1 = { key: 'moves', title: '⚔ 기술', sections: [...(ht ? [{ icon: '🧬', title: `하이브리드 · ${ht.title}`, rows: hyRows }] : []), { icon: '⚔', title: '싸울 때 쓰는 기술', rows: skills }, ...(ultRows.length ? [{ icon: '💥', title: '필살기', rows: ultRows }] : [])] };

  // ── 탭 2: 타고난 힘(고유 스킬·패시브·특성·특색)
  const born = [];
  if (kind === 'base' && sp) {
    born.push({ name: '기본 스킬', desc: sp.baseSkillDesc });
    const adult = u.stage === 'adult' || u.stage === 'spirit';
    const inKit = (s) => !!kitRows && (s?.effects ?? []).some((e) => e.type === 'timerSkill');   // 시간 기술은 스킬셋 칸으로 들어감
    if (!inKit(sp.adultSkill)) born.push({ name: sp.adultSkill?.name ?? '성체 스킬', desc: adult ? sp.adultSkill?.desc : `성체가 되면 깨어나요. ${sp.adultSkill?.desc ?? ''}`, locked: !adult });
    const spirit = u.stage === 'spirit';
    if (!inKit(sp.spiritSkill)) born.push({ name: sp.spiritSkill?.name ?? '신화급 스킬', desc: spirit ? sp.spiritSkill?.desc : `신화급이 되면 깨어나요. ${sp.spiritSkill?.desc ?? ''}`, locked: !spirit });
  } else if (kind === 'chimera') {
    born.push({ name: st.name ?? '키메라', desc: (st.skills ?? [])[0] ?? '' });
  } else if (kind === 'weak') {
    born.push({ name: '슬라임', desc: '합성에 실패해 태어났어요. 약하지만 구경거리라 팔면 금화를 많이 줘요' });
  }
  const passives = [];
  if (kind === 'base') { const p = data.lore?.passives?.[u.speciesId]; if (p) passives.push({ name: p.name, desc: `${p.desc}${p.source ? ` (${p.source})` : ''}` }); }
  const traits = (u.traits ?? []).map((t) => { const v = traitView(t, data); return { name: `${v.tone === 'weak' ? '👎 ' : v.tone === 'flip' ? '🔄 ' : '👍 '}${v.name}`, desc: v.desc }; });
  const tn = tuneOf(u, g);
  const sections2 = [{ icon: '✨', title: '타고난 스킬', rows: born.filter((r) => r.desc) }];
  // 신화급·키메라 등급(반딧불~은하수): 지금 등급의 힘과 다음 등급을 얻는 길
  const isChim = u.kind === 'chimera';
  const gN = isChim ? gradeOfChimera(u, data) : gradeOfUnit(u, data), gD = gN ? gradeDef(data, gN) : null;
  if (gD) {
    const pct = (x) => Math.round((x - 1) * 100);
    let power;
    if (isChim) {
      const cm = chimeraGradeMult(u, data), gx = chimeraCfg(data)?.galaxy;
      const bonus = chimeraCfg(data)?.statBonus ?? 1;
      const hp = cm?.hp ?? gD.hp * bonus, dmg = cm?.dmg ?? gD.dmg * bonus;
      if (cm?.galaxy) {   // 2026-12-04 은하수급 키메라: 은하수 영물과 견줘 보여 줌
        const up = [pct(hp / gx.hp[0]) > 0 ? `체력 +${pct(hp / gx.hp[0])}%` : null, pct(dmg / gx.dmg[0]) > 0 ? `공격 +${pct(dmg / gx.dmg[0])}%` : null, cm.ult > 1 ? `필살기 게이지 ${pct(cm.ult)}% 빨리` : null].filter(Boolean);
        power = up.length ? `은하수 영물보다 ${up.join(' · ')}` : '은하수 영물만큼 강해요';
      } else power = [hp !== 1 ? `체력 ${pct(hp) > 0 ? '+' : ''}${pct(hp)}%` : null, dmg !== 1 ? `공격 ${pct(dmg) > 0 ? '+' : ''}${pct(dmg)}%` : null, gD.ult > 1 ? `필살기 게이지 ${pct(gD.ult)}% 빨리` : gD.ult < 1 ? `필살기 게이지 ${-pct(gD.ult)}% 느리게` : null].filter(Boolean).join(' · ') || '보통 키메라의 힘';
    } else {
      // 체력은 같은 종 성체와 견줘 보여 줌(2026-11-29 '반딧불을 성체와 비슷한 체력으로'), 공격·필살기는 예전 신화급 대비
      const sp = data.unitById?.[u.speciesId], am = data.config?.stageMult?.adult;
      const adultHp = sp && am ? Math.round(spHp(sp, data) * am.damage) : null;
      power = [st.hp && adultHp ? `체력 ${st.hp}(성체 ${adultHp})` : gD.hp !== 1 ? `체력 ${pct(gD.hp) > 0 ? '+' : ''}${pct(gD.hp)}%` : null,
        gD.dmg !== 1 ? `공격 ${pct(gD.dmg) > 0 ? '+' : ''}${pct(gD.dmg)}%` : null,
        gD.ult > 1 ? `필살기 게이지 ${pct(gD.ult)}% 빨리` : gD.ult < 1 ? `필살기 게이지 ${-pct(gD.ult)}% 느리게` : null].filter(Boolean).join(' · ') || '보통 신화급의 힘';
    }
    const next = isChim || gN < gradeCfg(data).grades.length ? gradeDef(data, gN + 1) : null;
    const rows = [{ name: `✦ ${gD.name} 등급  ${gradePips(gN, gradeCfg(data).grades.length)}`, desc: isChim && chimeraCfg(data)?.galaxy ? power : `${gD.desc} — ${power}` }];
    rows.push(next
      ? { name: `다음: ${next.name} 등급`, desc: (kitCfg(data) ? `🎯 ${kitGain(data, u.kind, gN, gN + 1).join(' · ') || '능력치가 올라요'}\n` : '') + (next.g === TRUE_GRADE ? '키메라 둘을 합치면 꼭 태어나고, 서로 다른 영물 둘을 합쳐도 태어나요. 이 등급은 재료로만 정해져요' : isChim ? '재료로 쓴 두 종의 영물 등급을 이어받아요. 정을 붙이고 별자리 나무를 밝히거나, 재료 중 은하수가 있으면 한 단계 오를 기회가 있어요' : '이 동물에게 정을 붙이고, 별자리 나무를 밝히면(성장 가지 \'영물의 기품\') 신화급이 될 때 더 높은 등급이 잘 나와요') }
      : { name: '가장 높은 등급', desc: isChim ? '영물 둘의 힘을 하나도 잃지 않았어요. 도감에 기록돼요' : '은하수는 아주 드물어요. 도감에 기록돼요' });
    sections2.splice(1, 0, { icon: '💫', title: isChim ? '키메라 등급' : '신화급 등급', rows });   // 타고난 스킬 바로 아래
  }
  if (passives.length) sections2.push({ icon: '📜', title: '이야기 패시브', rows: passives });
  if (traits.length) sections2.push({ icon: '🧬', title: '개체 특성(강점·약점)', rows: traits });
  if (tn) sections2.push({ icon: '🐾', title: '종 특색', rows: [{ name: '👍 장점', desc: tn.pro }, { name: '👎 단점', desc: tn.con }] });
  const tab2 = { key: 'born', title: '✨ 타고난 힘', sections: sections2 };

  return {
    name: st.name ?? '?', stageLabel: stageKey, styleLabel: STYLE_LABEL[styleOf(u)] ?? '', roleLabel: ROLE_LABEL[st.role] ?? '',
    elem: elDef ? `${elDef.icon} ${elDef.name}` : '', legend: !!u.legend, star: false,
    grade: gD ? { g: gN, name: gD.name, color: gD.color, pips: gradePips(gN, gradeCfg(data).grades.length), kind: isChim ? 'chimera' : 'spirit' } : null,
    stats: { hp: Math.round(u.hp ?? u.maxHp ?? st.hp), maxHp: sl.hp, atk: sl.atk, spd: sl.spd, def: sl.def, dodge: sl.dodge, range: st.range, reach: reachOf(u, data), block: st.block },
    kit: kitRows, tabs: [...(kitRows ? [kitTab(kitRows, kind, gD)] : []), tab1, tab2],
  };
}
