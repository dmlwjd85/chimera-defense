// Rig data for the battle: part-drawn animals (quadruped/bird/frog/bug templates) and one-image enemies (sprite template).
import { RigInstance } from '../rig/RigInstance.js';
import { RigView } from '../rig/RigView.js';
import { DotInstance } from '../rig/DotInstance.js';
import { DotView, ensureDotFrames } from '../rig/DotView.js';
import { repaletted } from '../rig/plte.js';
import { DOT_PX, validateDot } from '../rig/dotData.js';
import { aliveDot, aliveOn, dropAlive } from '../rig/alive/alive.js';
import { lookDot, wearDot } from '../rig/alive/look.js';
import { LINE } from '../rig/alive/AliveGL.js';
import { castIds } from '../logic/enemyKin.js';
import { enemyFace, enemyFaceRig } from '../logic/enemyFace.js';   // re-export만으로는 이 파일 안에서 쓸 수 없음(2026-11-27, main 합친 뒤 교전 시작 오류)
import { noteOld } from './artWatch.js';
import { artName, stillDot } from './stillArt.js';
import { raidSummonIds } from '../logic/raid.js';
import { gradeOf, slimeTier } from '../logic/slime.js';   // 슬라임 등급 몸 색(slime.json grades[].body)

/** Queue every rig JSON in Boot's preload. */
export function preloadRigs(scene) {
  // 예전 조각 그림(동물·키메라 40종)은 이제 안 부름. 적 한 장 그림이 쓰는 'sprite' 틀만 남김(2026-12-26)
  scene.load.json('rigT-sprite', 'data/rig/sprite.template.json'); scene.load.json('rigA-sprite', 'data/rig/sprite.anims.json');
  // 도트 그림이 있는 종: 설정 파일만 여기서 읽음(시트 그림은 manifest/art-pack에 dot-<종> 키로 들어 있음)
  scene.load.json('dotIndex', 'data/dot/index.json');
  scene.load.json('dotmIndex', 'data/dotm/index.json');
  scene.load.json('aliveIndex', 'data/alive/index.json');
  scene.load.once('filecomplete-json-dotIndex', (k, t, idx) => {
    for (const id of idx?.species ?? []) scene.load.json('dotD-' + id, `data/dot/${id}.dot.json`);
  });
}

const BASE_KINDS = (scene) => scene._baseKinds ??= new Set((scene.cache.json.get('units')?.units ?? scene.cache.json.get('units') ?? []).map?.((u) => u.id) ?? []);
/** 동작 도트 시트(PixelLab 동작): 폰 메모리 때문에 전투에 들어갈 때 덱에 든 종만 불러오고, 전투가 끝나면 내림. */
/** grown = 성체·영물만(덱 대결 한 판: 어린 단계가 안 나와 받을 자료를 줄임) */
export function queueMotionSheets(scene, speciesIds, withSpirits = true, grown = false) {
  const have = new Set(scene.cache.json.get('dotmIndex')?.species ?? []), alive = aliveOn(scene) ? scene.cache.json.get('aliveIndex')?.ids ?? {} : {};
  for (const id of new Set(speciesIds)) for (const key of withSpirits ? [id, id + '_spirit'] : [id]) {
    // 살아 있는 도트(tools/alive)가 있는 단계는 그 자료를 불러옴. 모든 단계가 있으면 예전 시트는 안 부름
    const st = alive[key]; if (st) { for (const n of st) if (!(grown && /_(baby|teen)$/.test(n)) && !scene.cache.json.exists('alive-' + n)) scene.load.json('alive-' + n, `data/alive/${n}.json`); if (key.endsWith('_spirit') || !BASE_KINDS(scene).has(key) || st.length >= 3) continue; }
    if (!have.has(key)) continue;
    if (scene.cache.json.exists('dotM-' + key)) { loadSheet(scene, scene.cache.json.get('dotM-' + key)); continue; }
    scene.load.json('dotM-' + key, `data/dotm/${key}.dot.json`);
    scene.load.once('filecomplete-json-dotM-' + key, (k, t, d) => loadSheet(scene, d));
  }
}
/** 시트 그림 하나. 색판만 다른 난이도 옷(d.plte)은 같은 PNG를 받아 색판을 갈아 끼움 */
function loadSheet(scene, d) {
  if (!d?.sheet || scene.textures.exists(d.sheet)) return;
  if (!d.plte) { scene.load.image(d.sheet, d.file); return; }
  const bin = 'plte-' + d.sheet;
  scene.load.once('filecomplete-binary-' + bin, (k, t, buf) => {
    scene.cache.binary.remove(bin); const png = repaletted(buf, d.plte); if (!png || scene.textures.exists(d.sheet)) return;
    const url = URL.createObjectURL(new Blob([png], { type: 'image/png' })); scene.load.once('filecomplete-image-' + d.sheet, () => URL.revokeObjectURL(url)); scene.load.image(d.sheet, url);
  });
  scene.load.binary(bin, d.file);
}
/** 어려운 난이도: 그 판 보스의 난이도 옷을 받고, 다 받으면 보통 옷은 내림(보스 그림이 커서 하나만 올려 둠) */
export function queueBossSkin(scene, bossId, look) {
  const key = `en_${bossId}_t${look}`, base = 'dot-m-en_' + bossId; if (!look || !bossId) return;
  if (aliveOn(scene) && scene.cache.json.get('aliveIndex')?.ids?.['en_' + bossId]) { queueMotionSheets(scene, ['en_' + bossId], false); scene.load.start(); return; }      // 살아 있는 보스는 같은 자료에서 색판만 바꿔 입음
  queueMotionSheets(scene, [key], false);
  scene.load.once('complete', () => { const d = scene.cache.json.get('dotM-' + key); if (d && scene.textures.exists(d.sheet) && scene.textures.exists(base) && !scene.state?.enemies?.some((e) => e.id === bossId && !e.lookTier)) scene.textures.remove(base); });
  scene.load.start();
}
export function dropMotionSheets(scene) {
  for (const key of scene.textures.getTextureKeys()) if (key.startsWith('dot-m-') || key.startsWith('dot-alive-')) scene.textures.remove(key);
  for (const k of scene.cache.json.getKeys()) if (k.startsWith('alive-')) scene.cache.json.remove(k);
  dropAlive();
}

/** 도트 그림 켜짐 여부. ?dotart=0 이면 예전 조각 리그로 비교해 볼 수 있음(저장하지 않음). */
export const dotArtOn = () => { try { return new URLSearchParams(location.search).get('dotart') !== '0'; } catch { return true; } };

const dotBad = new Set();
/** 그 종·단계의 도트 설정(없거나 깨졌거나 시트가 없으면 null → 기존 리그로). 영물(spirit)은 도트 영물 그림이 있을 때만. */
export function dotDataFor(scene, speciesId, stage) {
  if (!dotArtOn()) return null;
  // 신화급은 따로 그린 시트(<종>_spirit)가 있으면 그걸로(팔레트 16색이 단계 묶음마다 따로라서)
  // 동작 시트가 불러와져 있으면 그걸 먼저(전투), 없으면 정지 그림 시트(덱·지도·초상화)
  const al = scene.cache.json.get('alive-' + speciesId + (stage === 'spirit' ? '_spirit' : stage === 'young' ? '_baby' : stage === 'teen' ? '_teen' : ''));
  if (al && aliveOn(scene)) { const d = aliveDot(al, stage); if (ensureDotFrames(scene, d)) return d; }
  const key = speciesId + (stage === 'spirit' ? '_spirit' : ''), newer = (scene.cache.json.get('aliveIndex')?.ids?.[key] ?? []).includes(artName(speciesId, stage)), calm = () => stillDot(scene, speciesId, stage);
  const mv = scene.cache.json.get('dotM-' + key);
  if (newer && (aliveOn(scene) || !mv || !scene.textures.exists(mv.sheet))) { const d = calm(); if (d) return d; }      // 새 그림이 있는데 아직 안 올라옴: 예전 그림 대신 새 그림의 멈춘 모습
  if (mv && mv.stages?.[stage] && !dotBad.has(mv.species + 'm') && scene.textures.exists(mv.sheet)) {
    if (!mv._checked) { const errs = validateDot(mv); if (errs.length) { console.warn(`dotm ${mv.species}:`, errs); dotBad.add(mv.species + 'm'); } else mv._checked = true; }
    if (mv._checked && ensureDotFrames(scene, mv)) { if (newer) noteOld('옛 도트', key + ':' + stage); return mv; }
  }
  const d = (stage === 'spirit' && scene.cache.json.get('dotD-' + speciesId + '_spirit')) || scene.cache.json.get('dotD-' + speciesId);
  if (!d || dotBad.has(d.species)) return calm();
  if (stage === 'spirit' && !d.stages.spirit) return calm();
  if (!d._checked) {
    const errs = validateDot(d);
    if (errs.length) { console.warn(`dot ${d.species}:`, errs); dotBad.add(d.species); return calm(); }
    d._checked = true;
  }
  if (!scene.textures.exists(d.sheet) || !ensureDotFrames(scene, d)) return calm();
  if (newer) noteOld('옛 정지 도트', key + ':' + stage);
  return d;
}

/** 동작 도감용: 불러온 동작 자료(살아 있는 도트가 있으면 그걸로). key는 bear·bear_spirit·auto_… */
export function motionDot(scene, key, stage) {
  const al = scene.cache.json.get('alive-' + key + (stage === 'young' ? '_baby' : stage === 'teen' ? '_teen' : ''));
  if (al && aliveOn(scene)) { const d = aliveDot(al, key.endsWith('_spirit') ? 'spirit' : stage === 'young' || stage === 'teen' ? stage : 'adult'); return ensureDotFrames(scene, d) ? d : null; }
  const d = scene.cache.json.get('dotM-' + key); return d && scene.textures.exists(d.sheet) && !validateDot(d).length ? d : null;
}
const json = (scene, key) => scene.cache.json.get(key);

/** 공격 동작들(할퀴기·들이받기·물기·덮치기 포함). 리그의 attacks 목록을 차례로 돌려 써서 공격이 단조롭지 않게 함. */
// 직접 그린 보스들의 기술 동작(시트의 bm_*). 새 기술을 그리면 여기 더함 — tests/bossMoves.test.js가 빠진 이름을 잡음
export const BOSS_CLIPS = ['gore', 'rip', 'toss', 'stomp', 'sweep', 'charge', 'quake', 'roar', 'scrape', 'stagger', 'channel',
  'claw', 'bite', 'gust', 'belly', 'dive', 'screech', 'eclipse', 'swarm',
  'swipe', 'grab', 'antler', 'reap', 'spikes', 'clone', 'sink', 'howl',
  'cleave', 'thrust', 'rise', 'whirl', 'cage', 'rally', 'sever',
  'smash', 'iceclaw', 'lance', 'spin', 'breath', 'raise', 'plant',
  'flog', 'feather', 'hook', 'squall', 'toll', 'call',
  'hammer', 'punch', 'upper', 'slam', 'erupt',
  'thwack', 'scratch', 'lob', 'fog', 'boil', 'cackle',
  'slash', 'bash', 'headtoss', 'moonwave', 'wraith', 'cross', 'dirge',
  'ram', 'edge', 'fling', 'sweepchain', 'wallslam', 'opengate',
  'maul', 'gnash', 'pound', 'boulder', 'dive', 'holler',
  'chop', 'devour', 'feast', 'decree'].map((k) => 'bm_' + k);
export const ATTACK_MOTIONS = ['attack', 'attack2', 'strike_sweep', 'strike_push',
  ...['push','slam','dive','sweep','claw','bite','shot'].flatMap(k=>['boss_'+k,'boss_'+k+'_alt']),
  'boss_spell_a','boss_spell_b',...BOSS_CLIPS,'claw', 'butt', 'bite', 'pounce', 'peck', 'swoop', 'shot', 'shot2', 'shot3'];
export function playAttack(inst, move = null) {
  inst.timeScale = 1;   // 쉬는 동작(fidget)·달리기에서 바꾼 빠르기를 되돌림
  const list = (inst.rig.attacks || []).filter((n) => inst.anims[n]);
  // 기술 묶음: 기본1 = 첫 공격 동작, 기본2 = 둘째 동작, 속성·필살기 = 기술 동작
  if (move === 'ult' && (inst.form || inst.dot?.sets?.[inst.stageDef?.set]?.ult)) return inst.play('ult');
  if (move === 'el' || move === 'ult') return inst.play(inst.anims.skill ? 'skill' : list.at(-1) ?? 'attack');
  if (move === 'a1' || move === 'a2') { if (!list.length) return inst.play('attack'); return inst.play(list[move === 'a2' ? Math.min(1, list.length - 1) : 0]); }
  if (!list.length) return inst.play('attack');
  inst._atk = ((inst._atk ?? -1) + 1) % list.length;
  return inst.play(list[inst._atk]);
}
/** 도트 설정 하나로 몸을 만듦. 아직 멈춘 그림이면 움직이는 그림을 받아 두었다가 도착하는 대로 그 자리에서 갈아입힘 */
function wear(scene, dot, speciesId, stage, parent, scale) {
  const inst = new DotInstance(dot, { stage, scale }), view = new DotView(scene, inst, { parent, px: DOT_PX * (scale / 0.22) });
  if (dot.still && aliveOn(scene)) lateArt(scene, artName(speciesId, stage), (al) => view.adopt(aliveDot(al, stage)));
  return { inst, view, dot: true };
}
/** 빠졌거나 받다가 끊긴 그림 하나를 뒤늦게 받음(같은 화면에서 세 번까지) */
function lateArt(scene, name, done) {
  const key = 'alive-' + name, tries = (scene._lateArt ??= (scene.events.once('shutdown', () => { scene._lateArt = null; }), {})); if ((tries[name] = (tries[name] ?? 0) + 1) > 3 || !scene.load) return;
  noteOld('늦게 받음', name);
  const ev = 'filecomplete-json-' + key; scene.load.once(ev, (k, t, d) => { if (scene.sys?.isActive?.() && d) done(d); });
  scene.load.json(key, `data/alive/${name}.json`); if (!scene.load.isLoading()) scene.load.start();
}

/** Rig instance + view for a unit, inside `parent` container; null when there is no rig (weak chimera). */
export function unitRig(scene, unit, parent, scale = 0.17) {
  // 돌연변이 슬라임(PixelLab 동작, 2026-11-27): 회색 얼룩 두 곳에 두 부모 색을 입힌 시트로
  if (unit.kind === 'weak') {
    const sd = slimeDot(scene, unit);
    if (!sd) return null;
    const inst = new DotInstance(sd, { stage: 'adult', scale });
    return { inst, view: new DotView(scene, inst, { parent, px: DOT_PX * (scale / 0.22) }), dot: true };
  }
  const stage = unit.kind === 'chimera' ? 'adult' : unit.stage, dot = dotDataFor(scene, unit.speciesId, stage);
  if (dot) return wear(scene, dot, unit.speciesId, stage, parent, scale);
  noteOld('그림 없음', unit.speciesId + ':' + stage); return null;
}

export { poolExtraIds, mixArtIds } from '../logic/mixArt.js';
/** 슬라임 시트를 두 부모 색으로 물들인 복사본(회색 얼룩: 그림 왼쪽 반 = 첫 부모, 오른쪽 반 = 둘째 부모). 없으면 null. */
export function slimeDot(scene, unit) {
  // 왕 슬라임 이상(등급 1·2): 왕관 쓴 근엄한 왕슬라임 시트(tools/gen_king_slime.py), 없으면 보통 슬라임 시트
  const D0 = scene.D ?? scene.data2;
  const kingMv = D0?.slime && slimeTier(unit) >= 1 ? scene.cache.json.get('dotM-slime_king') : null;
  const mv = kingMv && scene.textures.exists(kingMv.sheet) ? kingMv : scene.cache.json.get('dotM-slime');
  if (!dotArtOn() || !mv || !scene.textures.exists(mv.sheet) || unit.parts?.length !== 2) return null;
  const D = scene.D ?? scene.data2;
  const cols = unit.parts.map((p) => D?.unitById?.[p]?.color ?? '#888888');
  // 등급 몸 색: 보통은 원래 회녹색, 왕은 금빛, 신화급은 보랏빛(얼룩 = 두 부모 색은 그대로)
  const tier = D?.slime ? slimeTier(unit) : 0, body = tier > 0 ? gradeOf(unit, D)?.body : null;
  const key = `${mv.sheet}-${cols.join('-').replace(/#/g, '')}${body ? '-g' + body.slice(1) : ''}`;
  if (!scene.textures.exists(key)) {
    const src = scene.textures.get(mv.sheet).getSourceImage();
    const cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height;
    const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0);
    const img = g.getImageData(0, 0, cv.width, cv.height), px = img.data;
    // 얼룩 색 = 팔레트에서 채도가 거의 없는 중간 밝기 회색(몸은 회녹색, 외곽선은 짙음)
    const spot = new Map(), bodyPx = new Map();
    for (const h of mv.palette ?? []) {
      const r = parseInt(h.slice(1, 3), 16), gg = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16);
      const lum = (r * 299 + gg * 587 + b * 114) / 1000;
      if (Math.max(r, gg, b) - Math.min(r, gg, b) < 16 && lum > 95 && lum < 225) spot.set((r << 16) | (gg << 8) | b, lum / 170);
      else if (body && gg >= r && gg >= b && lum > 60 && lum < 215) bodyPx.set((r << 16) | (gg << 8) | b, lum / 150);   // 몸(초록 기운) → 등급 색
    }
    const bc = body ? [parseInt(body.slice(1, 3), 16), parseInt(body.slice(3, 5), 16), parseInt(body.slice(5, 7), 16)] : null;
    const rgb = cols.map((c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]);
    for (const r of Object.values(mv.rects)) {
      const [x0, y0, w, h, lx] = r, mid = x0 - lx;   // 기준점(몸 가운데) x
      for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
        const i = (y * cv.width + x) * 4;
        if (!px[i + 3]) continue;
        const id = (px[i] << 16) | (px[i + 1] << 8) | px[i + 2], k = spot.get(id);
        if (k == null) { const kb = bc && bodyPx.get(id); if (kb) { px[i] = Math.min(255, bc[0] * kb); px[i + 1] = Math.min(255, bc[1] * kb); px[i + 2] = Math.min(255, bc[2] * kb); } continue; }
        const c = rgb[x < mid ? 0 : 1];
        px[i] = Math.min(255, c[0] * k); px[i + 1] = Math.min(255, c[1] * k); px[i + 2] = Math.min(255, c[2] * k);
      }
    }
    g.putImageData(img, 0, 0);
    scene.textures.addCanvas(key, cv);
  }
  const d = { ...mv, sheet: key };
  if (!d._checked && validateDot(mv).length) return null;
  return ensureDotFrames(scene, d) ? d : null;
}

/** 적 동작 시트(PixelLab, en_<id>): 그 판에 나올 적만. 보스가 불러내는 졸병도 같이. */
export function stageEnemyIds(stage, data, tier = null) {
  const ids = new Set();
  for (const w of stage?.waves ?? []) { for (const id of Object.keys(w.mix ?? {})) ids.add(id); for (const id of w.extra ?? []) ids.add(id); }
  if (stage?.boss) ids.add(stage.boss);
  for (const id of castIds(stage, data, tier)) ids.add(id);      // 새 졸개(난이도마다 다름: enemyKin.js). tier를 안 주면 모든 난이도 것
  for (const id of [...ids]) { const p = data?.enemyById?.[id]?.pattern; if (p?.enemy) ids.add(p.enemy); }
  // 보스 레이드가 불러내는 졸개·장판에서 나오는 적(raid.json의 enemy·spawn)도 같이 — 안 불러오면 예전 조각 그림으로 나옴(모든 난이도)
  for (const id of raidSummonIds(stage?.boss, data)) ids.add(id);
  // 새 보스는 아직 전용 그림이 없어 기존 그림(skin)에 색만 입힘 → 그 그림 시트도 불러옴
  for (const id of [...ids]) { const sk = data?.enemyById?.[id]?.skin; if (sk) ids.add(sk); }
  return [...ids].map((id) => 'en_' + id);
}

/** 적 방향 표(왼쪽을 보는 원화는 뒤집지 않음). 내용은 src/logic/enemyFace.js */
export { ENEMY_FACES_LEFT, PORTRAIT_FACES_RIGHT, enemyPortraitFlip, enemyFace, enemyFaceOld, enemyFaceRig } from '../logic/enemyFace.js';

/** 적 도트(동작 시트가 불러와져 있을 때만). 오른쪽을 보는 그림 → 왼쪽(동물 쪽)을 보게 뒤집음. */
function enemyDot(scene, enemy, parent, scale) {
  if (!dotArtOn()) return null;
  // 어려운 난이도 보스: 단계 그림(en_<id>_t1 하드 · _t2 하드코어·신계)이 있으면 그걸로
  const tierMv = enemy.lookTier ? scene.cache.json.get(`dotM-en_${enemy.id}_t${enemy.lookTier}`) ?? (enemy.lookTier === 2 ? scene.cache.json.get(`dotM-en_${enemy.id}_t1`) : null) : null;
  const al0 = scene.cache.json.get('alive-en_' + (enemy.skin ?? enemy.id)), al = !enemy.lookTier || !enemy.boss || al0?.boss ? al0 : null;
  if (al && aliveOn(scene)) {      // 살아 있는 도트(2026-12-25): 등급은 외곽선에 등급 색을 살짝 섞어 보여 줌
    const base = al.boss ? wearDot(aliveDot(al, 'adult'), enemy.lookTier) : lookDot(aliveDot(al, 'adult'), enemy.look?.el), d = enemy.rankTint ? lineDot(scene, base, enemy.rankTint) : base;
    if (ensureDotFrames(scene, base)) {
      const inst = new DotInstance(d, { stage: 'adult', scale, motion: 'move' }), faceId = enemy.skin ?? enemy.id; inst.setFacing(enemyFace(faceId));
      const view = new DotView(scene, inst, { parent, px: DOT_PX * (scale / 0.22) }); if (enemy.tint && !enemy.rankTint) view.tint = enemy.tint;
      return { inst, view, dot: true, ranked: !!enemy.rankTint, faceId };
    }
  }
  const mv = tierMv && scene.textures.exists(tierMv.sheet) ? tierMv : scene.cache.json.get('dotM-en_' + (enemy.skin ?? enemy.id));
  if (!mv || dotBad.has(mv.species + 'm') || !scene.textures.exists(mv.sheet)) return null;
  if (!mv._checked) { const errs = validateDot(mv); if (errs.length) { console.warn(`dotm ${mv.species}:`, errs); dotBad.add(mv.species + 'm'); return null; } mv._checked = true; }
  if (!ensureDotFrames(scene, mv)) return null;
  if (scene.cache.json.get('aliveIndex')?.ids?.['en_' + (enemy.skin ?? enemy.id)]) noteOld('적 옛 도트', enemy.id);
  // 적 등급(푸른·붉은·검은): 몸 색은 그대로 두고 외곽선만 등급 색으로 바꾼 시트를 씀(몸 전체 물들이기 대신)
  const rk = enemy.rankTint ? rankDot(scene, mv, enemy.rankTint) : null;
  const inst = new DotInstance(rk ?? mv, { stage: 'adult', scale, motion: 'move' });
  const faceId = tierMv && mv === tierMv ? mv.species.slice(3) : enemy.skin ?? enemy.id;   // 단계 그림은 종 이름에 _t1/_t2가 붙음. 방향은 enemyFace(faceId)가 정함
  inst.setFacing(enemyFace(faceId));
  const view = new DotView(scene, inst, { parent, px: DOT_PX * (scale / 0.22) });
  if (enemy.tint && !rk) view.tint = enemy.tint;
  return { inst, view, dot: true, ranked: !!rk, faceId };
}

/** 살아 있는 도트의 등급 모습: 그림은 같고 외곽선 색만 다름 */
function lineDot(scene, dot, tint) {
  const M = dot.alive._ranks ??= {}, k = scene.cache.json.get('battlefield')?.enemyLook?.outlineMix ?? 0.3, c = [(tint >> 16) & 255, (tint >> 8) & 255, tint & 255];
  return M[tint] ??= { ...dot, line: LINE.map((v, i) => v + (c[i] * 0.62 - v) * Math.min(1, k * 1.7)) };      // 도트가 잘아 선이 가늘어진 만큼 조금 더 섞음
}
/** 등급 색 시트: 외곽선(#291a1f)만 등급 색 테두리로 바꿈. 팔레트 한 색만 바꾸므로 그림·몸 색은 그대로. */
export function rankDot(scene, mv, tint) {
  const key = `${mv.sheet}-r${tint.toString(16)}`;
  if (!scene.textures.exists(key)) {
    const src = scene.textures.get(mv.sheet).getSourceImage();
    if (!src?.width) return null;
    const cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height;
    const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0);
    const img = g.getImageData(0, 0, cv.width, cv.height), px = img.data;
    const tr = (tint >> 16) & 255, tg = (tint >> 8) & 255, tb = tint & 255;
    const map = new Map();
    const mixO = scene.cache.json.get('battlefield')?.enemyLook?.outlineMix ?? 0.3;   // 테두리는 원래 어두운 외곽선에 등급 색을 살짝만 섞음(진하지 않게, 2026-11-29)
    for (const h of mv.palette ?? []) {
      const r = parseInt(h.slice(1, 3), 16), gg = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16);
      const k = (r << 16) | (gg << 8) | b;
      if (Math.abs(r - 0x29) + Math.abs(gg - 0x1a) + Math.abs(b - 0x1f) < 24) map.set(k, [0x29 + (tr * 0.62 - 0x29) * mixO, 0x1a + (tg * 0.62 - 0x1a) * mixO, 0x1f + (tb * 0.62 - 0x1f) * mixO]);   // 외곽선(#291a1f) → 등급 색 테두리(몸 색·눈은 그대로)
    }
    for (let i = 0; i < px.length; i += 4) {
      if (!px[i + 3]) continue;
      const c = map.get((px[i] << 16) | (px[i + 1] << 8) | px[i + 2]);
      if (c) { px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; }
    }
    g.putImageData(img, 0, 0);
    scene.textures.addCanvas(key, cv);
  }
  const d = { ...mv, sheet: key };
  return ensureDotFrames(scene, d) ? d : null;
}

/** One-image enemy animated with the sprite template. */
export function enemyRig(scene, enemy, parent, px, dotScale = 0.22) {
  const dot = enemyDot(scene, enemy, parent, dotScale);   // dotScale = 그 화면의 동물 배율(전투 0.22, 연전 0.34)과 같게
  if (dot) return dot;
  const key = 'enemy-' + enemy.id; noteOld('적 한 장 그림', enemy.id + (enemy.lookTier ? '_t' + enemy.lookTier : ''));
  if (!scene.textures.exists(key)) return null;
  const template = json(scene, 'rigT-sprite'), anims = json(scene, 'rigA-sprite');
  if (!template || !anims) return null;
  const rig = { species: enemy.id, template: 'sprite', textures: { body: key }, artScale: 256 / (scene.textures.get(key).getSourceImage().width || 256), flipArt: true,
    stages: { adult: { scale: 1, speed: enemy.boss ? 0.8 : 1 + (enemy.speed - 1) * 0.4 } } };
  const inst = new RigInstance(template, anims, rig, { stage: 'adult', x: 0, y: 0, scale: px / 256, seed: enemy.eid, motion: 'move' });
  inst.setFacing(enemyFaceRig({ dot: false }, enemy.skin ?? enemy.id));   // 시트 없이 한 장 그림: 방향 뜻이 반대(enemyFaceRig 설명 참고)
  return { inst, view: new RigView(scene, inst, { parent }), dot: false };
}
