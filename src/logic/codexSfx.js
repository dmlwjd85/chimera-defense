// 도감 항목 → 효과음 이름(2026-12-06). 새 소리 파일을 만들지 않고 이미 있는 울음·보스 등장을 고른다.
// 키메라 머리: 이야기 7종은 public/data/codexSfx.json 의 chimeraHead(도감 큰 카드 얼굴).
// 자동 키메라는 더 센 쪽(look)이 기본. 이름에 재료 동물 이름이 하나만 있으면 그 동물(2026-12-06 선생님).
import map from '../../public/data/codexSfx.json' with { type: 'json' };

export const CODEX_SFX = map;

/**
 * 이름 문자열에서, 재료 동물(한국어 이름)이 들어 있는 종 id.
 * 긴 이름을 먼저 찾아 '개구리' 안의 '개'처럼 짧은 이름이 겹치지 않게 한다.
 * 둘 다 있거나 없으면 빈 배열.
 */
export function namedAnimalsInTitle(title, parts, unitById) {
  if (typeof title !== 'string' || !Array.isArray(parts) || !unitById) return [];
  const cands = [];
  for (const id of parts) {
    const name = unitById[id]?.name;
    if (typeof name === 'string' && name) cands.push({ id, name });
  }
  cands.sort((a, b) => b.name.length - a.name.length);
  const used = Array(title.length).fill(false);
  const hits = [];
  for (const c of cands) {
    let from = 0;
    while (from <= title.length - c.name.length) {
      const i = title.indexOf(c.name, from);
      if (i < 0) break;
      const end = i + c.name.length;
      const overlap = used.slice(i, end).some(Boolean);
      if (!overlap) {
        for (let k = i; k < end; k++) used[k] = true;
        if (!hits.includes(c.id)) hits.push(c.id);
        break;
      }
      from = i + 1;
    }
  }
  return hits;
}

/** 이야기 키메라 머리 표, 또는 자동 키메라의 얼굴(이름에 동물이 하나면 그 동물, 아니면 look). 정할 수 없으면 null. */
export function chimeraHeadSpecies(recipe, data, table = CODEX_SFX) {
  if (!recipe || typeof recipe !== 'object') return null;
  const head = table?.chimeraHead?.[recipe.id];
  if (typeof head === 'string' && head) return head;
  const hits = namedAnimalsInTitle(recipe.name, recipe.parts, data?.unitById);
  if (hits.length === 1) return hits[0];
  if (typeof recipe.look === 'string' && recipe.look) return recipe.look;
  return null;
}

function unitCry(id, table = CODEX_SFX) {
  const p = table?.unitCryPrefix ?? 'voice_';
  return typeof id === 'string' && id ? p + id : null;
}

function bossEnter(id, table = CODEX_SFX) {
  const a = table?.bossEnterPrefix ?? 'vo_';
  const b = table?.bossEnterSuffix ?? '_enter';
  return typeof id === 'string' && id ? a + id + b : null;
}

/**
 * 도감에서 누른 항목의 효과음 이름.
 * kind: 'unit' | 'spirit' | 'chimera' | 'boss'
 * 모르거나 머리가 안 정해지면 null. 호출 쪽에서 파일이 있는지는 sfx 쪽·시험이 확인한다.
 */
export function codexSfxName(kind, id, data, table = CODEX_SFX) {
  if (!kind || !id || !data) return null;
  if (kind === 'unit' || kind === 'spirit') {
    if (!data.unitById?.[id]) return null;
    return unitCry(id, table);
  }
  if (kind === 'chimera') {
    const r = data.recipeById?.[id];
    const head = chimeraHeadSpecies(r, data, table);
    return head ? unitCry(head, table) : null;
  }
  if (kind === 'boss') {
    const e = data.enemyById?.[id];
    if (!e?.boss) return null;
    return bossEnter(id, table);
  }
  return null;
}

/** 매핑된 이름에 대응하는 sfx.json 파일 경로들. 매핑이 없거나 표에 없으면 []. */
export function codexSfxFiles(name, sfxCfg) {
  if (!name || !sfxCfg) return [];
  const sounds = sfxCfg.sounds ?? sfxCfg;
  const d = sounds?.[name];
  return Array.isArray(d?.files) ? d.files : [];
}
