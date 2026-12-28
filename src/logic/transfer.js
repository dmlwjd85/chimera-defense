import { decodeCloud, progressOf } from './cloud.js';
import { hasSaveData } from './meta.js';
import { savedRegroup } from './runSave.js';

// Progress only. Never copy the cloud envelope, login hints, multiplayer
// identity, purchase receipts, account flags or lobby credentials.
const keys = new Set(('version essence unlocks codex spiritGradeReset hintShards hints speciesXp stages achievements ' +
  'shards talents talentVer favor tutorialDone settings daily dailyStreak deck endless genePity godBest guideOff ' +
  'guideSeen legend legendShards meterAuto meterLive openingSeen pouch prep runSave savedAt shop soulPath soulPet ' +
  'soulStore spiritPity stats storyDone storySeen talentPoints trackedAchievement unlockGauge unlockedAnimals').split(' '));

export function transferable(raw, stages) {
  if (typeof raw !== 'string' || raw.length > 1050000) throw Error('invalid');
  const parsed = decodeCloud(raw);
  const save = Object.fromEntries(Object.entries(parsed).filter(([key]) => keys.has(key)));
  if (save.runSave && !savedRegroup(save, { stageById: Object.fromEntries(stages.map(s => [s.id, s])) }))
    throw Error('invalid');
  const stats = progressOf(save);
  if (!Object.values(stats).every(n => Number.isSafeInteger(n) && n >= 0) ||
      Object.values(save.stages).some(stage => !stage || typeof stage !== 'object' || Array.isArray(stage)))
    throw Error('invalid');
  if (!hasSaveData(save) && !save.storyDone?.length && !save.endless?.runs && !save.tutorialDone) throw Error('empty');
  return { raw: JSON.stringify(save), stats };
}

// Stable across sign-in providers for a linked account. No raw UID or email
// is sent to the playground, even when the family selects a different child.
export async function sourceKey(uid) {
  const bytes = new TextEncoder().encode('bichum/chimera/import/v1/' + uid);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return [...digest].map(b => b.toString(16).padStart(2, '0')).join('');
}
