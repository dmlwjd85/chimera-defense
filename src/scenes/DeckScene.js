import { helpButton } from './systemGuideUi.js';
import { resourceText } from './resourceUi.js';
import { PAL, BORDER } from './tokens.js';
import Phaser from 'phaser';
import { speciesImage, button, title, style, panel } from './ui.js';
import { buildData } from '../logic/data.js';
import { rosterProgress, gateText, rosterPool, favorState, buyFavor, writeSave } from '../logic/meta.js';
import { deckOf, soulGaps, soulSig } from '../logic/soul.js';
import { leaderSkill, leaderDef, leaderDeckFit } from '../logic/leader.js';
import { speciesFit, stageProfile } from '../logic/matchup.js';
import { previewStats, BUILDS, BUILD_SETS, tuneOf, gcfg } from '../logic/gauntlet.js';
import { levelsOf } from '../logic/meta.js';
import { showBossCard } from './raidfx.js';   // 보스 레이드 카드12
import { doneLabel } from '../logic/doneState.js';
import { worn } from '../logic/cosmetics.js';
import { queueArt } from './lazyArt.js';
import { startStage } from './StoryScene.js';
import { storyPool } from '../logic/stageStory.js';

const ROLE = { bruiser: '🛡 막기', dealer: '⚔ 딜러', technician: '🎯 기술', buffer: '🎺 응원' };

/** 덱 짜기: 리더(소울펫) 하나를 세우면 그 동물만의 리더 스킬이 팀 전체에 듣는다. 스킬에 맞는 동료로 여섯 자리를 채운다. */
export default class DeckScene extends Phaser.Scene {
  constructor() { super('Deck'); }

  preload() { const c = worn(this.registry.get('save'), 'camp'); if (c) queueArt(this, [c.art]); }

  create(d) {
    this.D = buildData(this.registry.get('raw'));
    this.S = this.registry.get('save');
    this.stageId = d?.stageId ?? null;
    this.cameras.main.setBackgroundColor('#101820');
    const camp = worn(this.S, 'camp');
    this.camped = !!camp && this.textures.exists(camp.art);   // 산 진영 그림: 또렷하게 깔고 칸을 조금 비치게
    if (this.camped) { this.add.image(640, 360, camp.art).setDisplaySize(1280, 720); this.add.rectangle(640, 360, 1280, 720, PAL.shade, 0.16); } else if (this.textures.exists('bg-title')) this.add.image(640, 360, 'bg-title').setDisplaySize(1280, 720).setAlpha(0.3);
    helpButton(this, 201, 36, 'deck');
    title(this, 640, 40, '리더와 덱', 34);
    this.layer = this.add.container(0, 0);
    this.btns = [];
    this.sel = d?.sel ?? this.S.soulPet ?? this.D.config.roster.starter[0];
    button(this, 120, 676, 180, 44, '← 지도', () => this.scene.start('StageSelect'));
    this.paint();
  }

  save() { writeSave(this.registry.get('storage'), this.S); }

  paint() {
    const { D, S } = this, cfg = D.config, sc = cfg.soul, E = cfg.elements.defs;
    this.layer.removeAll(true); this.btns.forEach((b) => b.destroy()); this.btns = [];
    const add = (o) => { this.layer.add(o); return o; };
    const unlocked = rosterPool(S, D) ?? D.units.map((u) => u.id);
    const deck = deckOf(S, D, unlocked);
    const progress = rosterProgress(S,D);
    const order = [...cfg.roster.starter, ...cfg.roster.unlocks.map((u) => u.id)];
    const stage = this.stageId ? D.stageById[this.stageId] : null;

    // ---- left: the selected animal ----
    const g = add(this.add.graphics());
    g.fillStyle(PAL.shade, this.camped ? 0.8 : 0.92).fillRoundedRect(30, 76, 430, 572, 16).lineStyle(BORDER.outline, PAL.rim, 0.8).strokeRoundedRect(30, 76, 430, 572, 16);
    const u = D.unitById[this.sel], sig = soulSig(D, u.id), isSoul = S.soulPet === u.id, open = unlocked.includes(u.id);
    const lv = S.favor?.[u.id] ?? 0;
    { const im0 = speciesImage(this, u.id, 'adult', 110, 150, 120); if (im0) { const im = add(im0); if (!open) im.setTint(PAL.shade).setAlpha(0.5); } }
    add(this.add.text(180, 96, `${isSoul ? '👑 ' : ''}${open ? u.name : '???'}`, style(26, isSoul ? '#ffd84d' : '#ffffff')));
    add(this.add.text(180, 132, `${ROLE[u.role]}   ${E[u.element]?.icon ?? ''} ${E[u.element]?.name ?? ''}   사거리 ${u.range}`, style(14, '#cfe8ff')));
    add(this.add.text(180, 156, open ? u.baseSkillDesc : progress.slots ? '🔒 게이지를 채우고 지도에서 후보 중 한 마리를 고르세요.' : '🔒 다음 자리  '+gateText(progress.next)+' · 선택권은 보관돼요.', style(14, '#aabbcc', { wordWrap: { width: 265 }, maxLines: 2 })));
    // 수치 한 줄(출전 단계 기준, 고급 모드면 고른 빌드 반영): ❤ 체력 ⚔ 공격 ⚡ 빠르기 🛡 막기 💨 피하기
    { const lvl = levelsOf(S, D)[u.id] ?? 1, gl = cfg.gauntlet?.growLv ?? { teen: 3, adult: 6 };
      const stg = lvl >= (gl.adult ?? 99) ? 'adult' : lvl >= (gl.teen ?? 4) ? 'teen' : 'young';
      const b = S.advanced ? S.builds?.[u.id] ?? null : null, p = previewStats(D, u.id, stg, b);
      { const tn = tuneOf({ kind: 'base', speciesId: u.id }, gcfg(D)); if (tn && open) add(this.add.text(180, 198, `👍 ${tn.pro}   👎 ${tn.con}`, style(14, '#ffe9a8', { wordWrap: { width: 270 }, maxLines: 1 }))); }
      add(this.add.text(50, 234, `❤${p.hp}  ⚔${p.atk}  ⚡${p.spd}/초${p.def ? `  🛡${p.def}%` : ''}${p.dodge ? `  💨${p.dodge}%` : ''}   Lv${lvl}`, style(15, '#ffffff', { stroke: '#000', strokeThickness: 3 }))); }
    let y = 262;
    // 리더 스킬: 이 동물을 👑 리더로 세우면 연전 내내 팀 전체에 듣는 효과(정 ♥마다 수치가 커짐)
    const lead = leaderSkill(D, u.id, lv);
    if (lead) {
      add(this.add.text(50, y, `👑 리더 스킬 · ${lead.icon} ${lead.name}`, style(18, '#ffd84d'))); y += 28;
      { const t0 = add(this.add.text(50, y, `· ${lead.desc}`, style(14, '#ffffff', { wordWrap: { width: 390 }, maxLines: 3 }))); y += Math.ceil(t0.height) + 6; }
      { const t0 = add(this.add.text(50, y, `💡 ${lead.tip}`, style(14, '#9cff6b', { wordWrap: { width: 390 }, maxLines: 2 }))); y += Math.ceil(t0.height) + 4; }
      const fit = leaderDeckFit(D, u.id, deck);
      if (fit) { add(this.add.text(50, y, `내 덱에서 이 스킬을 받는 동물 ${fit.n}/${fit.of}마리`, style(14, fit.n ? '#7fd1ff' : '#ff9f9f'))); y += 22; }
    }
    { const t0 = add(this.add.text(50, y, `🔥 리더 본인 · ${sig.name} · 적을 쓰러뜨릴 때마다 피해 +${sc.perKill}% (최대 ${sc.maxKills}번), 정 ♥마다 피해 +${sc.favorDmg}%·체력 +${sc.favorHp}%`, style(13, '#ffb27a', { wordWrap: { width: 390 }, maxLines: 2 }))); y += Math.ceil(t0.height) + 6; }
    if (y <= 450) {
      add(this.add.text(50, y, '⚠ 혼자서는 힘든 것', style(14, '#ff9f9f'))); y += 21;
      for (const gp of soulGaps(D, u.id, stage).slice(0, 1)) { if (y > 470) break; const t0 = add(this.add.text(58, y, `· ${gp.text}  →  ${gp.need}`, style(14, '#ffd0c0', { wordWrap: { width: 380 }, maxLines: 1 }))); y += Math.ceil(t0.height) + 4; }
    }
    // 갈림길: 정 2단계부터 둘 중 하나
    const forkOpen = lv >= sc.pathAt && open, cur = S.soulPath?.[u.id] ?? null;
    add(this.add.text(50, 498, `🔀 갈림길${forkOpen ? '' : `  (정 ${sc.pathAt}단계에 열림)`}`, style(14, forkOpen ? '#7fd1ff' : '#667788')));
    ['a', 'b'].forEach((k, i) => {
      const p = sig.paths[k], on = cur === k;
      const pb = button(this, 145 + i * 200, 540, 192, 36, `${on ? '✔ ' : ''}${p.name}`, () => { (S.soulPath ??= {})[u.id] = k; this.save(); this.paint(); }, { size: 14, fill: on ? 0x1f4d6b : 0x1a2636, stroke: on ? PAL.info : 0x55657a, tip: p.desc });
      pb.setEnabled(forkOpen);
      this.btns.push(pb);
    });
    add(this.add.text(50, 576, `💗 정 ${'♥'.repeat(lv)}${'♡'.repeat(cfg.favor.max - lv)}`, style(16, '#ff9fbf')));
    resourceText(this, add(this.add.text(300, 576, `💠 에센스 ${S.essence}`, style(16, '#ffd84d'))), 'essence', { height: 36 }).forEach(add);
    const st = favorState(S, D, u.id);
    const fb = button(this, 135, 624, 180, 34, st.reason === 'max' ? doneLabel('정 붙이기') : `정 붙이기 · 💠${st.cost ?? cfg.favor.costs[lv] ?? '-'}`, () => { if (buyFavor(S, D, u.id).ok) { this.save(); this.paint(); } }, { size: 14, variant: 'secondary', tip: `리더일 때 ♥마다 리더 스킬 수치 +${cfg.leader?.favorPct ?? 0}%, 본인 피해·체력 +${sc.favorDmg}%\n가진 에센스 ${S.essence}` });
    fb.setEnabled(st.ok && open);
    const sb = button(this, 345, 624, 200, 34, isSoul ? '👑 지금 리더' : '👑 리더로', () => { S.soulPet = u.id; if (!deck.includes(u.id)) S.deck = [u.id, ...deck.filter((x) => x !== u.id)].slice(0, sc.deckSize); else S.deck = deck; this.save(); this.paint(); }, { size: 15, fill: isSoul ? 0x6b5a1a : 0x2e5a3a, stroke: PAL.gold });
    sb.setEnabled(open && !isSoul);
    this.btns.push(fb, sb);

    // ---- right: roster grid ----
    g.fillStyle(PAL.shade, this.camped ? 0.8 : 0.92).fillRoundedRect(476, 76, 774, 572, 16).lineStyle(BORDER.outline, PAL.rim, 0.8).strokeRoundedRect(476, 76, 774, 572, 16);
    const plusN = S.soulPet ? leaderSkill(D, S.soulPet, S.favor?.[S.soulPet] ?? 0)?.eco?.fieldPlus ?? 0 : 0;   // 호랑이 리더: 처음부터 한 마리 더
    add(this.add.text(496, 88, `덱 ${deck.length}/${sc.deckSize}${(this.D?.config?.gauntlet?.startUnits ?? 6) < sc.deckSize ? `  (처음엔 앞 ${this.D.config.gauntlet.startUnits + plusN}마리만 출전${plusN ? ' 👑+' + plusN : ''}, 나머지는 보상으로 합류)` : ''}${S.legend ? `   ⭐ 데려가는 친구: ${S.legend.name} (한 칸, 어른으로 출전)` : ''}`, style(14, '#ffe2b8')));
    if (S.legend) this.btns.push(button(this, 1180, 96, 110, 26, '⭐ 두고 가기', () => { S.legend = null; this.save(); this.paint(); }, { size: 12, fill: 0x4a3d14 }));
    // 동물 칸: 한 줄에 여섯(세 줄 = 18칸). 다섯씩 놓으면 16번째 동물이 넷째 줄로 내려가 아래 '덱 점검' 글을 덮었음(2026-12-17 화면 확인)
    const GW = 116, GP = 124, GN = 6;
    order.forEach((id, i) => {
      const a = D.unitById[id]; if (!a) return;
      const cx = 496 + (i % GN) * GP, cy = 116 + Math.floor(i / GN) * 138, has = unlocked.includes(id), inDeck = deck.includes(id), soul = S.soulPet === id;
      g.fillStyle(inDeck ? 0x1d3346 : PAL.s0, 1).fillRoundedRect(cx, cy, GW, 128, 10);
      g.lineStyle(this.sel === id ? 4 : 2, soul ? PAL.gold : this.sel === id ? 0xffffff : inDeck ? PAL.info : 0x3b4b5e, 1).strokeRoundedRect(cx, cy, GW, 128, 10);
      { const im0 = speciesImage(this, id, 'adult', cx + GW / 2, cy + 46, 72); if (im0) { const im = add(im0); if (!has) im.setTint(PAL.shade).setAlpha(0.45); else if (!inDeck) im.setAlpha(0.55); } }
      add(this.add.text(cx + GW / 2, cy + 92, has ? `${soul ? '👑 ' : ''}${a.name}` : '🔒 '+(progress.slots?'해금 게이지':gateText(progress.next)), style(14, soul ? '#ffd84d' : has ? '#ffffff' : '#8899aa')).setOrigin(0.5));
      add(this.add.text(cx + GW / 2, cy + 112, has ? `${ROLE[a.role].split(' ')[0]}${E[a.element]?.icon ?? ''} ${leaderDef(D, id)?.name ?? soulSig(D, id).name}` : '', style(11, '#aabbcc')).setOrigin(0.5));
      if (inDeck) add(this.add.text(cx + 8, cy + 6, '✔', style(14, '#7CFC9A')));
      if (S.advanced && S.builds?.[id]) add(this.add.text(cx + 8, cy + 26, BUILDS[S.builds[id]].icon, style(14)));
      if (stage && has) { const f = speciesFit(id, stage, D); if (f.label !== 'mid') add(this.add.text(cx + GW - 8, cy + 8, f.label === 'good' ? '▲좋음' : '▼별로', style(12, f.label === 'good' ? '#7CFC9A' : '#ff8a80', { stroke: '#000', strokeThickness: 3 })).setOrigin(1, 0)); }
      const z = add(this.add.zone(cx + GW / 2, cy + 64, GW, 128).setInteractive({ useHandCursor: true }));
      z.on('pointerdown', () => { this.sel = id; this.paint(); });
    });
    // coverage of the deck
    const du = deck.map((id) => D.unitById[id]);
    const cover = [['🛡 막기', du.some((a) => a.block >= 2)], ['🏹 대공', du.some((a) => a.range >= cfg.flyingMinRange)], ['💥 광역', du.some((a) => a.aoeRadius > 0)], ['🧊 둔화·제어', du.some((a) => a.role === 'technician')], ['🎺 응원', du.some((a) => a.role === 'buffer')], ['⚔ 근접', du.some((a) => a.range <= 1)]];
    add(this.add.text(496, 540, '덱 점검', style(14, '#ffe2b8')));
    const bossCard = !!(stage && D.raid?.bosses?.[stage.boss]), cp = bossCard ? 96 : 112;   // 🎯 보스 카드 단추가 있으면 점검 글을 좁혀 놓음(단추가 맨 끝 '근접'을 가렸음)
    cover.forEach(([name, ok], i) => add(this.add.text(566 + i * cp, 540, `${ok ? '✔' : '✘'} ${name}`, style(14, ok ? '#8ee69c' : '#ff9a8a', { stroke: '#1c1024', strokeThickness: 3 }))));
    const rec = D.recipes.filter((r) => r.parts.every((p) => deck.includes(p)));
    const story = rec.filter((r) => !r.auto), autoN = rec.length - story.length;
    add(this.add.text(496, 566, `🧬 만들 수 있는 키메라: ${story.length ? story.map((r) => (S.codex.recipes.includes(r.id) ? r.name : '???')).join(', ') : '이야기 조합 없음'}${autoN ? `  + 같은 강 짝 ${autoN}쌍` : ''}`, style(13, '#d7bde2')));
    if (stage) {
      const c = cfg.climates[stage.climate];
      { const t0 = add(this.add.text(496, 590, `${stage.name} · ${c.icon} ${c.name} · ${stageProfile(stage, D).tags.join('  ')}`, style(13, '#cfe8ff'))); if (t0.width > 524) t0.setScale(524 / t0.width); }   // 특징이 많은 판(13)은 줄이 길어 오른쪽 단추 밑으로 들어갔음 → 단추 앞까지만 차게 줄임
      if (bossCard) this.btns.push(button(this, 1182, 552, 128, 32, this.registry.get('T')?.('raid.card.button') ?? 'raid.card.button', () => showBossCard(this, D, stage, 3100), { size: 13, fill: 0x3a2a6a, stroke: 0x9b6cf0 }));
      const f = speciesFit(u.id, stage, D);
      add(this.add.text(496, 612, `${u.name}: ${f.label === 'good' ? '▲ 이 판에 좋음' : f.label === 'bad' ? '▼ 이 판엔 별로' : '보통'}${f.why.length ? '  · ' + f.why.slice(0, 3).join('  · ') : ''}`, style(12, f.label === 'good' ? '#7CFC9A' : f.label === 'bad' ? '#ff8a80' : '#aabbcc', { wordWrap: { width: 520 } })));
    }
    const inDeck = deck.includes(u.id), full = deck.length >= sc.deckSize;
    const tb = button(this, 1130, 604, 200, 40, isSoul ? '👑 리더' : inDeck ? '➖ 빼기' : full ? '가득 참' : '➕ 넣기', () => {
      S.deck = inDeck ? deck.filter((x) => x !== u.id) : [...deck, u.id];
      this.save(); this.paint();
    }, { size: 15, fill: inDeck ? 0x4a2a2a : 0x2a4a6a });
    tb.setEnabled(open && !isSoul && (inDeck ? deck.length > 3 : !full));
    this.btns.push(tb);
    // 고급: 역할을 내 취향대로(추천 → 탱커·탱딜·회피탱·딜탱·딜러 / 원딜·저격·응원·전투응원)
    this.btns.push(button(this, 1190, 40, 120, 36, S.advanced ? '⚙ 고급 켜짐' : '⚙ 고급', () => { S.advanced = !S.advanced; this.save(); this.paint(); }, { size: 14, fill: S.advanced ? 0x5a3a8a : 0x24303f, tip: '역할을 내 마음대로 바꾸기(고급자용)' }));
    if (S.advanced && open) {
      const set = u.range > 1 || u.role === 'buffer' ? 'ranged' : 'melee', cur = S.builds?.[u.id] ?? null, B = cur ? BUILDS[cur] : null;
      this.btns.push(button(this, 990, 40, 250, 36, `🔧 ${B ? `${B.icon} ${B.name}` : '추천(기본)'}`, () => {
        const list = [null, ...BUILD_SETS[set]], nx = list[(list.indexOf(cur) + 1) % list.length];
        S.builds ??= {}; if (nx) S.builds[u.id] = nx; else delete S.builds[u.id];
        this.save(); this.paint();
      }, { size: 15, fill: 0x3a2a5a, stroke: PAL.magic, tip: B ? B.tip : '이 동물에게 맞는 역할' }));
      if (B) add(this.add.text(990, 64, B.tip, style(12, '#c4a6ff')).setOrigin(0.5, 0));
    }
    if (this.stageId) this.btns.push(button(this, 1140, 676, 200, 44, '▶ 출발', () => startStage(this, this.stageId), { size: 17, fill: 0x3a7bd5 }));
    // 🔒 사연 칸: 이 판에 꼭 함께 가는 동물(덱 맨 앞 칸). 덱이 가득이면 맨 끝 친구가 쉼
    if (this.stageId) {
      const sp = storyPool(deck, D, this.stageId, sc.deckSize);
      if (sp.story.length) {
        const nm = (ids) => ids.map((id) => D.unitById[id]?.name ?? id).join(' · ');
        const guest = sp.story.filter((id) => !unlocked.includes(id));
        add(this.add.text(640, 676, `🔒 사연 친구 ${nm(sp.story)}: 꼭 함께 가요 (체력·공격 +${cfg.gauntlet?.storyBuff ?? 10}%)${guest.length ? ` · ${nm(guest)}: 이 판만 손님` : ''}${sp.rest.length ? `\n덱이 가득이라 ${nm(sp.rest)}은(는) 이번 판에 쉬어요` : ''}`, style(13, '#0d1222', { align: 'center', backgroundColor: '#ffe27aee', padding: { x: 10, y: 5 } })).setOrigin(0.5));
      }
    }
  }
}
