// 도감 항목 → 효과음 이름(2026-12-06). 새 소리 파일을 만들지 않고 이미 있는 울음·보스 등장을 고른다.
// 키메라 머리: 이야기 7종은 public/data/codexSfx.json 의 chimeraHead(도감 큰 카드 얼굴), 자동 키메라는 레시피 look.
import map from '../../public/data/codexSfx.json' with { type: 'json' };

export const CODEX_SFX = map;

/** 이야기 키메라 머리 표, 또는 자동 키메라의 look. 정할 수 없으면 null(지어내지 않음). */
export function chimeraHeadSpecies(recipe, table = CODEX_SFX) {
  if (!recipe || typeof recipe !== 'object') return null;
  const head = table?.chimeraHead?.[recipe.id];
  if (typeof head === 'string' && head) return head;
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
    const head = chimeraHeadSpecies(r, table);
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
