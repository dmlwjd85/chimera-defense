import { josa } from '../logic/josa.js';
import { fsGap } from './fullscreenBtn.js';
import { helpButton } from './systemGuideUi.js';
import { resourceText } from './resourceUi.js';
import { MotionBook } from './MotionBook.js';
import { PAL, BORDER } from './tokens.js';
import Phaser from 'phaser';
import { debutOf } from '../logic/enemyKin.js';
import { makePagedView } from './pagedView.js';
import { button, title, style, panel, unitToken, speciesImage, tab } from './ui.js';
import { enemyPortraitFlip, queueMotionSheets, dropMotionSheets } from './rigs.js';
import { ULTS, nativeStance, tuneOf, gcfg, CLASH_ULT, previewAnimal } from '../logic/gauntlet.js';
import { kitCfg } from '../logic/kits.js';
import { showAnimalDetail } from './animalDetail.js';
import { mcfg } from '../logic/matchup.js';
import { ultInfo } from '../logic/ultimates.js';
import { hybridText, parentJobs } from '../logic/hybrid.js';
import { buildData, pairKey } from '../logic/data.js';
import { levelInfo, favorState, buyFavor, writeSave } from '../logic/meta.js';
import { gradeDef, gradePips, gradeCollection, gradeCfg, GRADE_MAX, TRUE_GRADE } from '../logic/spiritGrade.js';   // 신화급 등급 도감
import { chimeraGradeCollection, chimeraCfg, migrateChimeraGrades } from '../logic/chimeraGrade.js';
import { trueAura, dropTrue } from './trueAura.js';
import { DONE_MARK } from '../logic/doneState.js';   // 공통 완료 표시: 은하수까지 모으면 ✔
import { classOf, chromoOf, className, geneChance, miracleChance } from '../logic/genes.js';
import { doneLabel } from '../logic/doneState.js';
import { codexCardKey, codexCardPath, codexCardsForTab, codexBigCard, codexSilKey, codexSilsForIds, visibleChimeraIds } from '../logic/codexCards.js';   // 도감 카드 그림 + 미발견 실루엣: 보이는 못 찾은 칸만 실루엣을 불러옴
import { unlockAudio, playCodexSfx, warmSfx, BASE_ANIMAL_IDS } from './sfx.js';   // 큰 카드를 열 때 그 동물(키메라는 얼굴) 소리
import { codexSfxName } from '../logic/codexSfx.js';
import { reactPage } from './reactBookUi.js';
import { queueReactFx } from './relayStage.js';

const TABS = [['units', '동물'], ['traits', '강점·약점'], ['spirits', '신화급'], ['chimeras', '키메라'], ['flops', '슬라임'], ['bonds', '인연'], ['legends', '전설'], ['enemies', '적'], ['reacts', '자연 반응']];
const CONT = { eurasia: '유라시아', america: '아메리카', africa: '아프리카' };

export default class CodexScene extends Phaser.Scene {
  constructor() { super('Codex'); }

  // 키메라 탭: 찾은 키메라·아이들 키메라의 정식 그림(동작 시트)을 불러와 도감 칸에 씀(2026-12-02 아이들 키메라). 나갈 때 내림(폰 메모리)
  init(d) { this.wantTab = d?.tab ?? 'units'; }
  preload() {
    this.cardKeys = [];
    const save = this.registry.get('save'), raw = this.registry.get('raw');
    let D = null;
    try { if (raw) D = buildData(raw); } catch (e) { console.warn('codex preload data', e); }
    const loadImg = (k, p) => { this.cardKeys.push(k); if (!this.textures.exists(k)) this.load.image(k, p); };
    if (this.wantTab === 'reacts') { queueReactFx(this); return; }
    if (this.wantTab==='motion') {
      loadImg('motion-grove','assets/bg/bg-forest-2.webp');
      return;
    }
    if (this.wantTab === 'chimeras') {
      // 목록 그림: 찾은 칸만 컬러 카드, 보이는 못 찾은 칸은 미리 만든 검은 실루엣(실패하면 예전 그림)
      const found = new Set(save?.codex?.recipes ?? []);
      for (const [k, p] of codexCardsForTab('chimeras', found)) loadImg(k, p);
      const visible = D ? visibleChimeraIds(D, found) : [];
      for (const [k, p] of codexSilsForIds('chimera', visible, found)) loadImg(k, p);
      try {
        const kids = Object.keys(raw?.config?.genes?.kids ?? {}).filter((k) => k.includes('+')).map((k) => 'auto_' + k.replace('+', '_'));
        // 찾았고 카드 그림이 있는 키메라는 동작 시트가 필요 없음. 실루엣이 없는 못 찾은 칸·아이들 키메라는 시트를 씀
        const need = [...found, ...kids].filter((id) => !(found.has(id) && codexCardKey('chimera', id, 'list')) && !( !found.has(id) && codexSilKey('chimera', id)));
        queueMotionSheets(this, [...new Set(need)]);
      } catch (e) { console.warn('codex sheets', e); }
      return;
    }
    if (this.wantTab === 'flops') { try { queueMotionSheets(this, ['slime', 'slime_king'], false); } catch (e) { console.warn('codex slime', e); } }   // 작은 옛 젤리 대신 전투와 같은 슬라임
    if (this.wantTab === 'spirits') {
      // 깨운 영물만 컬러 카드, 못 깨운 칸은 실루엣(컬러 그림이 메모리에 안 남게)
      const made = this.madeSpiritSet(D, save);
      for (const [k, p] of codexCardsForTab('spirits', made)) loadImg(k, p);
      const ids = (D?.units ?? []).map((u) => u.id);
      for (const [k, p] of codexSilsForIds('spirit', ids, made)) loadImg(k, p);
    }
    if (this.wantTab === 'enemies') {
      // 찾은 보스 중 카드 그림이 있는 칸만 작은 카드를 불러옴(큰 카드는 누를 때)
      for (const id of save?.codex?.enemies ?? []) { const k = codexCardKey('boss', id, 'list'); if (k) loadImg(k, codexCardPath('boss', id, 'list')); }
    }
  }

  /** 깨운 영물 id 모음(도감 기록 + 레벨 10 이상) */
  madeSpiritSet(D, S) {
    const made = new Set(S?.codex?.spirits ?? []);
    if (D) for (const u of D.units) { if (levelInfo(S?.speciesXp?.[u.id] ?? 0, D.config).level >= 10) made.add(u.id); }
    return made;
  }

  /** 미리 만든 검은 실루엣이 불러와져 있으면 그 이미지, 없으면 null(→ 예전 실루엣) */
  silImage(kind, id, x, y, px) {
    const k = codexSilKey(kind, id);
    return k && this.textures.exists(k) ? this.add.image(x, y, k).setDisplaySize(px, px).setAlpha(0.9) : null;
  }

  /** 미발견 칸에서 unitToken의 보라/금 장식 고리를 숨기고 검게 칠함 */
  paintUnfoundToken(tok) {
    tok.list.forEach((o) => { o.setTint?.(PAL.shade); if (o.type === 'Arc') o.setVisible(false); });
  }

  /** 큰 카드(동물은 자세히)를 열 때 그 소리를 한 번. 없으면 조용히, 소리 오류가 카드를 막지 않음 */
  playEntry(kind, id) {
    try { playCodexSfx(codexSfxName(kind, id, this.data2)); } catch { /* 카드는 그대로 */ }
  }

  create(d) {
    this.cardLoading = false;
    this.events.once('shutdown', () => { dropMotionSheets(this); dropTrue(this); (this.cardKeys ?? []).forEach((k) => this.textures.exists(k) && this.textures.remove(k)); });
    this.data2 = buildData(this.registry.get('raw'));
    migrateChimeraGrades(this.registry.get('save'), this.data2);
    this.save = this.registry.get('save');
    this.tab = d?.tab ?? 'units';
    this.input.on('pointerdown', unlockAudio);   // 모바일·PWA: 첫 터치로 소리 잠금 해제
    try { warmSfx(BASE_ANIMAL_IDS.map((id) => 'voice_' + id)); } catch { /* 미리 받기 실패해도 나중에 재생 */ }
    if (this.tab==='motion') {
      helpButton(this, 946, 40, 'motion');
      this.motionBook=new MotionBook(this,d.from ?? 'units');
      return;
    }
    this.motionBook=null;
    this.cameras.main.setBackgroundColor('#141a21');
    if (this.textures.exists('bg-title')) this.add.image(640, 360, 'bg-title').setDisplaySize(1280, 720).setAlpha(0.45);
    title(this, 640, 45, '도감', 36);
    const help = { traits:'traits', spirits:'spirit', chimeras:'chimera', flops:'slime', bonds:'bonds', legends:'legend', enemies:'boss' };
    helpButton(this, 466, 42, help[this.tab] ?? 'codex');
    button(this,258 + fsGap(14),42,223,49,'▶ 동작 도감',()=>this.scene.restart({tab:'motion',from:this.tab}));
    const TP = Math.min(148, 1214 / TABS.length); TABS.forEach(([id, label], i) => tab(this, 640 - (TABS.length - 1) * TP / 2 + i * TP, 100, TP - 8, 40, label, id === this.tab, () => this.scene.restart({ tab: id })));   // UI 2차: 공용 탭
    panel(this, 40, 130, 1200, 520);
    // 탭 내용은 한 판에 모아 장으로 나눠 봄(2026-12-13 "스크롤이 뻑뻑해" → 스크롤 대신 ◀ 이전 / 다음 ▶ · 쓸어 넘기기)
    const before = new Set(this.children.list);
    this.cellRects = [];
    this[this.tab]();
    this.pager = this.makePages(before, d?.page ?? 0);
    if (d?.open && this.data2.unitById[d.open]) this.showDetail(this.data2.unitById[d.open]);
    button(this, 120, 685, 160, 44, '← 타이틀', () => this.scene.start('Title'));
  }

  /** 자연 반응(이어치기) */
  reacts() { reactPage(this); }

  makePages(before, page = 0) {
    // 장으로 넘겨 보기(pagedView.js): 칸이 잘리지 않는 자리에서 나눔. 장 넘기는 단추는 오른쪽 위(아래 줄은 탭 안내 글 자리)
    const fresh = this.children.list.filter((o) => !before.has(o) && (o.depth ?? 0) < 3000);
    const overlayOpen = () => this.children.list.some((o) => (o.depth ?? 0) >= 3000 && (o.depth ?? 0) < 3500 && o.input?.enabled);   // 자세히 창의 가림막
    return makePagedView(this, fresh, { x: 40, top: 136, w: 1200, h: 506, rects: this.cellRects, page, nav: { x: 1090, y: 46 }, blocked: overlayOpen });
  }

  /** 도감 카드 그림이 불러와져 있으면 그 이미지를, 없으면 null(→ 예전 그림) */
  cardImage(kind, id, size, x, y, px) {
    const k = codexCardKey(kind, id, size);
    return k && this.textures.exists(k) ? this.add.image(x, y, k).setDisplaySize(px, px) : null;
  }

  /** 큰 카드는 칸을 누를 때 하나만 불러와 보여 줌. 이미 있으면 바로, 못 불러오면 show()가 예전 그림으로 그림 */
  openCard(kind, id, show) {
    const b = codexBigCard(kind, id);
    if (!b || this.textures.exists(b[0])) return show();
    if (this.cardLoading) return;
    this.cardLoading = true;
    if (!this.cardKeys.includes(b[0])) this.cardKeys.push(b[0]);   // 나갈 때 함께 내림
    this.load.image(b[0], b[1]);
    this.load.once('complete', () => { this.cardLoading = false; if (this.sys.isActive()) show(); });
    this.load.start();
  }

  cell(i, cols = 4, w = 290, h = 120) { const c = { x: 60 + (i % cols) * (w + 5), y: 145 + Math.floor(i / cols) * (h + 6), w, h }; this.cellRects?.push(c); return c; }   // 칸 자리는 장 나누기에 씀

  units() {
    const D = this.data2, S = this.save;
    D.units.forEach((u, i) => {
      const c = this.cell(i, 4, 290, 120), seen = S.codex.units.includes(u.id);
      const lv = levelInfo(S.speciesXp[u.id] ?? 0, D.config);
      const tok = unitToken(this, { kind: 'base', speciesId: u.id, stage: lv.level >= 10 ? 'spirit' : 'adult', stats: { color: u.color } }, D);
      tok.setPosition(c.x + 40, c.y + 45).setAlpha(seen ? 1 : 0.5);
      if (!seen) tok.list.forEach((o) => o.setTint?.(PAL.shade));
      this.add.text(c.x + 80, c.y + 8, seen ? `${u.name}  Lv.${lv.level}${S.favor?.[u.id] ? '  ' + '♥'.repeat(S.favor[u.id]) : ''}` : '???', style(17, lv.level >= 10 ? '#ffd84d' : '#ffffff'));
      if (seen) { const z = this.add.zone(c.x + c.w / 2, c.y + c.h / 2, c.w, c.h).setInteractive({ useHandCursor: true }); z.on('pointerup', () => { if (!this.scrollDragged) this.showDetail(u); }); this.add.text(c.x + c.w - 8, c.y + c.h - 18, '자세히 ▸', style(11, '#d4b06a')).setOrigin(1, 0); }
      this.add.text(c.x + 80, c.y + 32, `${CONT[u.continent]} · 영물 ${seen ? u.stageNames.spirit : '???'}`, style(12, '#aabbcc'));
      if (seen) {
        this.add.text(c.x + 80, c.y + 52, `"${u.codex}"`, style(12, '#dddddd', { wordWrap: { width: 200 } }));
        if (u.nickname && u.nickname !== '없음') this.add.text(c.x + 10, c.y + 100, `별명: ${u.nickname}`, style(11, '#8899aa'));
      }
    });
  }

  /** 동물 한 마리의 도감 쪽: 사는 곳·먹이·천적, 먹이사슬 인연, 신화급 모습, 에센스로 정 붙이기. */
  showDetail(u) {
    this.playEntry('unit', u.id);
    this.detail?.forEach((o) => o.destroy());
    const D = this.data2, S = this.save, T = D.tales ?? {}, objs = [];
    const add = (o) => { objs.push(o.setDepth?.(3002) ?? o); return o; };
    objs.push(this.add.rectangle(640, 360, 1280, 720, PAL.shade, 0.72).setInteractive().setDepth(3000));
    objs.push(panel(this, 190, 70, 900, 580, { depth: 3001, alpha: 0.98 }));
    const tok = unitToken(this, { kind: 'base', speciesId: u.id, stage: 'adult', stats: { color: u.color } }, D); tok.setPosition(270, 150).setScale(1.5); add(tok);
    const sp = unitToken(this, { kind: 'base', speciesId: u.id, stage: 'spirit', stats: { color: u.color } }, D); sp.setPosition(1000, 150).setScale(1.3); add(sp);
    const gotSp = (S.codex.spirits ?? []).includes(u.id);
    if (!gotSp) sp.list.forEach((o) => o.setTint?.(PAL.shade));
    add(this.add.text(350, 100, u.name, style(30, '#ffe6b0', { stroke: '#2a1a08', strokeThickness: 5 })));
    add(this.add.text(350, 142, `${CONT[u.continent]} · ${{ bruiser: '브루저', dealer: '딜러', technician: '테크니션', buffer: '버퍼' }[u.role]} · ${D.config.elements.defs[u.element]?.icon ?? ''} ${D.config.elements.defs[u.element]?.name ?? ''} 속성`, style(14, '#d4b06a')));
    add(this.add.text(350, 166, `"${u.codex}"`, style(13, '#cfd8dc', { wordWrap: { width: 520 } })));
    add(this.add.text(1000, 210, gotSp ? `🌟 ${u.stageNames.spirit}` : '🌟 ???', style(15, '#ffd84d')).setOrigin(0.5));
    add(this.add.text(1000, 232, T.myth?.[u.id] ? `${T.myth[u.id].flag} ${T.myth[u.id].source}` : '', style(12, '#cfd8dc')).setOrigin(0.5));
    let y = 228;
    const row = (icon, label, text, col = '#efe3c8') => { add(this.add.text(230, y, `${icon} ${label}`, style(14, '#9fd8ff'))); const o = add(this.add.text(340, y, text, style(14, col, { wordWrap: { width: 540 } }))); y += Math.max(24, o.height + 6); };
    row('🏡', '사는 곳', u.eco.home); row('🍽', '먹이', u.eco.diet); row('⚠', '천적', u.eco.foes); row('💡', '한마디', u.eco.fact);
    { const M = mcfg(D), H = M.hits[M.hitOf[u.id]], B = (l) => l.map((b) => `${M.bodies[b].icon}${M.bodies[b].name}`).join('·') || '없음', cu = CLASH_ULT[u.id];
      if (H) row(H.icon, H.name, `잘 들음 ${B(H.strong)}  /  안 들음 ${B(H.weak)}`, '#ffe6b0');
      if (cu) row('⚡', '힘싸움', `${cu.name} — ${cu.desc}`, '#ffb84d'); }
    y += 6; add(this.add.text(230, y, '🔗 먹이사슬과 인연', style(15, '#ffe6b0'))); y += 26;
    const rel = D.lore.bonds.filter((b) => b.pair.includes(u.id));
    if (!rel.length) { add(this.add.text(240, y, '아직 알려진 인연 없음.', style(13, '#8fa1b3'))); y += 22; }
    for (const b of rel.slice(0, 5)) {
      const other = D.unitById[b.pair.find((p) => p !== u.id)]?.name ?? '';
      const clash = b.kind === 'clash';
      add(this.add.text(240, y, josa(`${clash ? '⚡' : '♥'} ${b.name} — ${other}와(과)  ·  ${T.bonds?.[b.id] ?? b.desc}`), style(13, clash ? '#ffb27a' : '#ff9fbf', { wordWrap: { width: 800 } }))); y += 20;
      if (b.flip && (b.flip.by ?? b.pair).includes(u.id)) { add(this.add.text(262, y, `✨ 신화급이 되면 → ${b.flip.name}: ${T.flips?.[b.id] ?? ''}`, style(12, '#ffd84d', { wordWrap: { width: 780 } }))); y += 20; }
    }
    y += 6; add(this.add.text(230, y, '🧬 타고나는 특성 (둘을 갖고 태어나요)', style(15, '#ffe6b0'))); y += 24;
    const tr = D.traits[u.id];
    if (tr) {
      add(this.add.text(240, y, '강점  ' + tr.str.map((d) => d.name).join(' · '), style(13, '#7CFC9A'))); y += 20;
      add(this.add.text(240, y, '약점  ' + tr.weak.map((d) => `${d.name} ➜ ${d.flip.name}`).join(' · '), style(12, '#ffb27a', { wordWrap: { width: 820 } }))); y += 38;
    }
    const f = D.config.favor, st = favorState(S, D, u.id);
    const lv = st.level ?? 0;
    add(this.add.text(230, 596, `💗 정 붙이기 ${'♥'.repeat(lv)}${'♡'.repeat(f.max - lv)}  — ${u.name} 소환 확률 무게 +${lv * f.perLevel}%`, style(14, '#ff9fbf')));
    const close = () => { objs.forEach((o) => o.destroy()); fb.destroy(); cb.destroy(); this.detail = null; };
    const fb = button(this, 880, 606, 230, 40, st.reason === 'max' ? doneLabel('정 붙이기') : `정 붙이기 · 에센스 ${st.cost ?? f.costs[lv]}`, () => {
      const r = buyFavor(S, D, u.id);
      if (!r.ok) return;
      writeSave(this.registry.get('storage'), S); close(); this.scene.restart({ tab: 'units', open: u.id, page: this.pager?.page ?? 0 });
    }, { depth: 3003, size: 14, fill: 0x5a2a4a, stroke: 0xff9fbf });
    fb.setEnabled(st.ok);
    { const et = add(this.add.text(590, 596, `가진 에센스 ${S.essence}`, style(12, '#ffd84d'))); resourceText(this, et, 'essence', { depth: 3003, height: 36 }).forEach(add); }
    const cb = button(this, 1050, 100, 44, 44, '✕', close, { depth: 3003, size: 18 });
    this.detail = [...objs, { destroy: () => { fb.destroy(); cb.destroy(); } }];
  }

  /** 신화급(영물) 도감: 만든 적 있으면 이름·고향·기술·설화, 아니면 실루엣과 '성체 둘을 합치면' 힌트. */
  spirits() {
    const D = this.data2, S = this.save, T = D.tales ?? {};
    const made = new Set([...(S.codex.spirits ?? []), ...D.units.filter((u) => levelInfo(S.speciesXp[u.id] ?? 0, D.config).level >= 10).map((u) => u.id)]);
    D.units.forEach((u, i) => {
      const c = this.cell(i, 3, 385, 122), got = made.has(u.id), m = T.myth?.[u.id];
      const g = this.add.graphics();
      g.fillStyle(got ? 0x3a2a10 : PAL.shade, got ? 0.55 : 0.6).fillRoundedRect(c.x, c.y, c.w, c.h, 12);
      g.lineStyle(BORDER.outline, got ? PAL.gold : 0x3b4b5e, got ? 0.9 : 0.6).strokeRoundedRect(c.x, c.y, c.w, c.h, 12);
      if (got) g.fillStyle(PAL.gold, 0.18).fillCircle(c.x + 48, c.y + 52, 40);
      const card = got ? this.cardImage('spirit', u.id, 'list', c.x + 48, c.y + 52, 92) : null;   // 깨운 영물은 카드 그림, 못 깨우면 새 실루엣(없으면 예전 그림)
      if (!card) {
        const sil = !got ? this.silImage('spirit', u.id, c.x + 48, c.y + 52, 92) : null;
        if (!sil) {
          const tok = unitToken(this, { kind: 'base', speciesId: u.id, stage: 'spirit', stats: { color: u.color } }, D);
          tok.setPosition(c.x + 48, c.y + 52);
          if (!got) this.paintUnfoundToken(tok);
        }
      }
      this.add.text(c.x + 96, c.y + 8, got ? `🌟 ${u.stageNames.spirit}` : '🌟 ???', style(19, got ? '#ffd84d' : '#7f8c99', { stroke: '#000', strokeThickness: 3 }));
      this.add.text(c.x + c.w - 10, c.y + 10, m ? `${m.flag} ${got ? m.land : '???'}` : '', style(12, '#cfd8dc')).setOrigin(1, 0);
      // 등급 기록(종마다 가장 높은 등급): 그림 아래 ◆ 점과 등급 이름
      const best = S.codex.spiritGrades?.[u.id] ?? 0, bd = best ? gradeDef(D, best) : null;
      if (gradeCfg(D)) this.add.text(c.x + 48, c.y + c.h - 14, bd ? `${gradePips(best)}${best >= GRADE_MAX ? ' ' + DONE_MARK : ''}` : got ? '◇◇◇◇◇' : '', style(11, bd ? bd.color : '#5d6b7a', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5);
      if (bd && !card) { g.lineStyle(BORDER.outline, Phaser.Display.Color.HexStringToColor(bd.color).color, 0.9).strokeCircle(c.x + 48, c.y + 52, 41); }
      if (bd && card) this.add.graphics().lineStyle(BORDER.outline, Phaser.Display.Color.HexStringToColor(bd.color).color, 0.95).strokeRoundedRect(c.x + 1, c.y + 5, 94, 94, 8);   // 등급 테두리: 카드 둘레
      if (got) {
        const z = this.add.zone(c.x + c.w / 2, c.y + c.h / 2, c.w, c.h).setInteractive({ useHandCursor: true }); z.on('pointerup', () => !this.scrollDragged && this.openCard('spirit', u.id, () => this.showMyth(u)));
        this.add.text(c.x + c.w - 8, c.y + c.h - 18, '그림으로 보기 ▸', style(11, '#ffd84d')).setOrigin(1, 0);
        this.add.text(c.x + 96, c.y + 36, `${m?.source ?? ''} · ✦ ${u.spiritSkill.name}`, style(12, '#e8c3ff'));
        this.add.text(c.x + 96, c.y + 56, T.skills?.[`${u.id}_spirit`]?.[1] ?? u.spiritSkill.desc, style(12, '#efe3c8', { wordWrap: { width: 275 } }));
        this.add.text(c.x + 96, c.y + 94, `"${u.spiritCodex}"`, style(11, '#aab4be', { wordWrap: { width: 275 } }));
      } else {
        this.add.text(c.x + 96, c.y + 40, `성체 ${S.codex.units.includes(u.id) ? u.name : '???'} 둘을 겹치면 깨어난대요.`, style(12, '#8fa1b3', { wordWrap: { width: 275 } }));
        this.add.text(c.x + 96, c.y + 64, m ? `${m.flag} 어느 ${m.source.endsWith('신화') ? '신화' : '이야기'} 속 짐승…` : '', style(12, '#6f7f8f'));
      }
    });
    const gc = gradeCfg(D) ? gradeCollection(S, D) : null;
    // 모음 줄은 마지막 칸 아래(예전엔 y 632에 고정이라 넷째 줄 칸 위에 겹쳤음)
    const last = this.cell(D.units.length - 1, 3, 385, 122), sumY = last.y + last.h + 22;
    this.add.text(640, sumY, `깨운 신화급 ${made.size} / ${D.units.length}${gc ? `  ·  ${gc.got >= gc.total ? doneLabel('등급 모음') : `등급 모음 ◆${gc.got} / ${gc.total}`}  ·  은하수 ${gc.top}` : ''}`, style(15, '#ffd84d')).setOrigin(0.5);
    if (gc) this.add.text(640, sumY + 24, gradeCfg(D).grades.map((x) => `${x.name}`).join(' < ') + '   (정을 붙이고 별자리 나무를 밝힐수록 높은 등급이 잘 나와요)', style(12, '#aab4be')).setOrigin(0.5);
  }

  /** 신화급 자세히(7살도 알게): 큰 그림 · 성체 둘 → 신화급 그림식 · 나라 · 짧은 옛이야기 · 필살기(무엇을 도와주나) · 좋은 점/약한 점 */
  showMyth(u) {
    this.playEntry('spirit', u.id);
    this.detail?.forEach((o) => o.destroy());
    const D = this.data2, T = D.tales ?? {}, objs = [];
    const add = (o) => { o.setDepth?.(3002); objs.push(o); return o; };
    objs.push(this.add.rectangle(640, 360, 1280, 720, PAL.shade, 0.8).setInteractive().setDepth(3000));
    objs.push(panel(this, 110, 60, 1060, 600, { depth: 3001, alpha: 0.98 }));
    const m = T.myth?.[u.id] ?? {};
    // 왼쪽: 큰 신화급 그림 + 빛
    const card = this.cardImage('spirit', u.id, 'card', 330, 262, 300);   // 카드 그림(이름판 포함)이 있으면 그걸 크게
    if (card) add(card);
    else {
      const glow = add(this.add.circle(330, 300, 150, PAL.gold, 0.18).setStrokeStyle(BORDER.outline, PAL.gold, 0.8));
      this.tweens.add({ targets: glow, scale: { from: 0.95, to: 1.05 }, yoyo: true, repeat: -1, duration: 900 });
      const big = speciesImage(this, u.id, 'spirit', 330, 250, 240); if (big) add(big);
    }
    // 그림식: 성체 + 성체 → 신화급
    const a1 = speciesImage(this, u.id, 'adult', 220, 500, 80), a2 = speciesImage(this, u.id, 'adult', 330, 500, 80), sp = speciesImage(this, u.id, 'spirit', 450, 500, 90);
    [a1, a2, sp].forEach((o) => o && add(o));
    add(this.add.text(275, 520, '+', style(34, '#ffffff')).setOrigin(0.5));
    add(this.add.text(388, 520, '→', style(34, '#ffd84d')).setOrigin(0.5));
    add(this.add.text(330, 600, `어른 ${u.name} 둘을 겹치면!`, style(16, '#ffe9a8')).setOrigin(0.5));
    { const best = this.save.codex.spiritGrades?.[u.id] ?? 0, bd = best ? gradeDef(D, best) : null;
      if (gradeCfg(D)) add(this.add.text(330, 632, bd ? `가장 높은 등급: ✦ ${bd.name} ${gradePips(best)}` : '아직 등급 기록이 없어요', style(15, bd ? bd.color : '#8fa1b3', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5)); }
    // 오른쪽: 이름·나라·이야기·필살기·장단점
    add(this.add.text(560, 90, `🌟 ${u.stageNames.spirit}`, style(36, '#ffd84d', { stroke: '#2a1a08', strokeThickness: 6 })));
    add(this.add.text(560, 144, `${m.flag ?? ''} ${m.land ?? ''}  ·  📜 ${m.source ?? ''}`, style(18, '#cfe8ff')));
    add(this.add.text(560, 186, '📖 옛이야기', style(18, '#ffe6b0')));
    add(this.add.text(560, 214, T.mythStory?.[u.id] ?? u.spiritCodex, style(17, '#f4f1e8', { wordWrap: { width: 560 }, lineSpacing: 6 })));
    const ult = ultInfo(D, u.id) ?? ULTS[u.id];
    if (ult) { add(this.add.text(560, 360, '✨ 필살기', style(18, '#ffe6b0'))); add(this.add.text(560, 388, `${ult.name}`, style(22, '#ffd84d'))); add(this.add.text(560, 420, `👉 ${ult.desc}`, style(16, '#9cff6b', { wordWrap: { width: 560 } }))); }
    const tn = tuneOf({ kind: 'base', speciesId: u.id }, gcfg(D));
    if (tn) { add(this.add.text(560, 480, `👍 잘하는 것  ${tn.pro}`, style(16, '#7CFC9A', { wordWrap: { width: 560 } }))); add(this.add.text(560, 514, `👎 약한 것  ${tn.con}`, style(16, '#ffb27a', { wordWrap: { width: 560 } }))); }
    const ROLE = { bruiser: '🛡 막는 친구', dealer: '⚔ 때리는 친구', technician: '🎯 재주꾼', buffer: '📣 응원하는 친구' };
    // 때리는 유형·힘싸움 필살기(2026-12-05)
    { const M = mcfg(D), H = M.hits[M.hitOf[u.id]], B = (l) => l.map((b) => `${M.bodies[b].icon}${M.bodies[b].name}`).join('·') || '없음';
      add(this.add.text(560, 560, `${ROLE[u.role] ?? ''}  ·  ${H ? `${H.icon} ${H.name}` : ''}  ·  ${D.config.elements.defs[u.element]?.icon ?? ''} ${D.config.elements.defs[u.element]?.name ?? ''}`, style(16, '#d4b06a')));
      if (H) add(this.add.text(560, 588, `잘 들음 ${B(H.strong)}  /  안 들음 ${B(H.weak)}`, style(15, '#e8dcc0')));
      const cu = CLASH_ULT[u.id]; if (cu) add(this.add.text(560, 616, `⚡ 힘싸움 필살기  ${cu.name} — ${cu.desc}`, style(15, '#ffb84d', { wordWrap: { width: 600 } }))); }
    const close = () => { objs.forEach((o) => o.destroy()); cb.destroy(); kb?.destroy(); this.detail = null; };
    const cb = button(this, 1130, 90, 48, 48, '✕', close, { depth: 3003, size: 20 }); const kb = this.kitButton(1010, 90, u.id, 'spirit', this.save.codex.spiritGrades?.[u.id]);
    this.detail = [...objs, { destroy: () => { cb.destroy(); kb?.destroy(); } }];
  }

  /** 전설 그림자 퍼즐(2026-11-28): 조각은 검은 그림자, 자리·방향을 섞어 한눈에는 누군지 모르게. 다 모이면 제자리로 맞춰지고 색과 레시피 공개 */
  legends() {
    const D = this.data2, S = this.save, L = D.config.genes?.legends ?? {}, need = D.config.genes?.legendPieces ?? 6;
    this.add.text(60, 140, `🧩 전설 그림자 퍼즐: 전설 짝이 될 두 동물을 한 판에서 둘 다 성체로 키우면 조각을 하나 얻어요(판마다 하나). ${need}조각을 모으면 조합이 밝혀져요!`, style(14, '#ffd84d', { wordWrap: { width: 1160 } }));
    Object.keys(L).forEach((key, i) => {
      const c = this.cell(i, 3, 385, 236); c.y += 34;
      const r = D.recipeByPair?.[key], n = Math.min(need, S.legendShards?.[key] ?? 0), done = (S.codex.legends ?? []).includes(key);
      const g = this.add.graphics();
      g.fillStyle(done ? 0x2a1d10 : PAL.shade, 0.85).fillRoundedRect(c.x, c.y, c.w, c.h, 12).lineStyle(BORDER.outline, done ? PAL.gold : 0x6a5a8a, 0.9).strokeRoundedRect(c.x, c.y, c.w, c.h, 12);
      const tex = 'legend-' + (r?.id ?? ''), bx = c.x + 14, by = c.y + 40, BW = 186, BH = 156;
      g.fillStyle(done ? PAL.shade : 0xb9ad94, done ? 0.9 : 1).fillRect(bx, by, BW, BH);   // 퍼즐 판: 밝은 한지색(검은 그림자 조각이 보이게)
      if (this.textures.exists(tex)) {
        const src = this.textures.get(tex).getSourceImage(), cols = 3, rows = 2;
        const tw = Math.ceil(src.width / cols), th = Math.ceil(src.height / rows), k = Math.min((BW - 12) / src.width, (BH - 12) / src.height);
        if (done) this.add.image(bx + BW / 2, by + BH / 2, tex).setScale(k);
        else {
          // 조각 순서·돌림은 전설마다 고정(이름 글자로 섞음): k번째로 얻은 조각은 원래 자리와 다른 칸에, 돌려서 놓임
          let h = 0; for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
          const order = [0, 1, 2, 3, 4, 5].sort((a, b) => ((h >> (a * 3)) & 7) - ((h >> (b * 3)) & 7) || a - b);
          const slots = [3, 0, 5, 1, 4, 2];
          for (let p = 0; p < cols * rows; p++) {
            const sx = bx + 6 + (slots[p] % cols) * ((BW - 12) / cols), sy = by + 6 + Math.floor(slots[p] / cols) * ((BH - 12) / rows);
            g.lineStyle(BORDER.inner, 0x7a6e58, 1).strokeRect(sx, sy, (BW - 12) / cols, (BH - 12) / rows);
            if (p >= n) { this.add.text(sx + (BW - 12) / cols / 2, sy + (BH - 12) / rows / 2, '?', style(20, '#8a7e66')).setOrigin(0.5); continue; }
            const piece = order[p], key2 = `${tex}-p${piece}`;
            if (!this.textures.exists(key2)) { const cv = this.textures.createCanvas(key2, tw, th); cv.context.drawImage(src, (piece % cols) * tw, Math.floor(piece / cols) * th, tw, th, 0, 0, tw, th); cv.refresh(); }
            const ang = [90, 180, 270, 180, 90, 270][p], side = ang % 180 ? [th, tw] : [tw, th], cw = (BW - 12) / cols, ch = (BH - 12) / rows;
            this.add.image(sx + cw / 2, sy + ch / 2, key2).setScale(Math.min(cw * 0.9 / side[0], ch * 0.9 / side[1])).setAngle(ang).setTintFill(PAL.shade);
          }
        }
      }
      const tx = bx + BW + 14;
      this.add.text(tx, c.y + 12, done ? `✨ ${r?.name ?? '전설'}` : '??? 전설', style(19, done ? '#ffd84d' : '#9a8cc0'));
      this.add.text(tx, c.y + 44, `조각 ${n} / ${need}`, style(15, n >= need ? '#9cff6b' : '#ffffff'));
      const bar = this.add.graphics(); bar.fillStyle(0x2a2540, 1).fillRect(tx, c.y + 70, 150, 8).fillStyle(PAL.gold, 1).fillRect(tx, c.y + 70, 150 * n / need, 8);
      if (done && r) {
        this.add.text(tx, c.y + 90, r.parts.map((p) => D.unitById[p]?.name ?? p).join(' + '), style(15, '#9cff6b'));
        this.add.text(tx, c.y + 116, L[key]?.[1] ?? r.desc ?? '', style(12, '#dddddd', { wordWrap: { width: 160 } }));
        this.add.text(tx, c.y + 196, L[key]?.[2] ?? '', style(11, '#a89a80'));
      } else this.add.text(tx, c.y + 90, n ? '그림자가 조금씩 모여요…\n누구일까?' : '아직 조각이 없어요', style(12, '#aabbcc'));
    });
  }

  chimeras() {
    const D = this.data2, S = this.save;
    // 염색체 합성 안내 줄: 같은 강끼리만, 염색체 수가 비슷할수록 잘 붙음
    const cls = [...new Set(D.units.map((u) => classOf(u.id, D)).filter(Boolean))];
    this.add.text(60, 140, `🧬 같은 강끼리만 섞여요 · 염색체 수가 비슷할수록 성공!  ${cls.map((c) => { const [n, ic] = className(c, D); return `${ic}${n} ${D.units.filter((u) => classOf(u.id, D) === c).length}`; }).join('  ')}`, style(14, '#c9f27a'));
    // 🌈 기적의 키메라(강이 다른 짝): 이야기 조합 8종·아이들 키메라는 늘 보이고, 자동 이종은 찾은 것만(visibleChimeraIds와 같은 목록)
    const list = visibleChimeraIds(D, S.codex.recipes).map((id) => D.recipeById[id]);
    list.forEach((r, i) => {
      const c = this.cell(i, 3, 385, 120), known = S.codex.recipes.includes(r.id), old = false, cross = !!r.cross;
      c.y += 26;
      const hint = S.hints[r.id] ?? [];
      const g = this.add.graphics();
      g.fillStyle(cross ? 0x2a1630 : r.auto ? PAL.s0 : 0x22163a, 0.6).fillRoundedRect(c.x, c.y, c.w, c.h, 10);
      if (cross) { [PAL.danger, PAL.warning, PAL.gold, PAL.success, 0x5ab0ff, PAL.magic].forEach((col, k) => g.fillStyle(col, 0.9).fillRect(c.x + 8 + k * 12, c.y + c.h - 6, 12, 3)); }
      const card = known ? this.cardImage('chimera', r.id, 'list', c.x + 40, c.y + 50, 76) : null;   // 찾은 키메라는 카드 그림(누르면 크게), 못 찾은 칸은 새 실루엣(없으면 예전 그림)
      if (card) {
        const z = this.add.zone(c.x + 40, c.y + 50, 80, 80).setInteractive({ useHandCursor: true }); z.on('pointerup', () => !this.scrollDragged && this.openCard('chimera', r.id, () => this.showChimera(r)));
        this.add.text(c.x + 74, c.y + 84, '🔍', style(13, '#ffffff', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5);
      } else {
        const sil = !known ? this.silImage('chimera', r.id, c.x + 40, c.y + 50, 76) : null;
        if (!sil) {
          const tok = unitToken(this, { kind: 'chimera', speciesId: r.id, stage: 'adult', parts: r.parts, stats: {} }, D);
          tok.setPosition(c.x + 40, c.y + 50).setAlpha(known ? 1 : 0.5);
          if (!known) this.paintUnfoundToken(tok);
        }
      }
      const lgOpen = (S.codex.legends ?? []).includes([...r.parts].sort().join('+'));
      const parts = r.parts.map((p) => (known || lgOpen || hint.includes(p) ? D.unitById[p].name : `?(${CONT[D.unitById[p].continent]})`)).join(' + ');
      const [cn, ci] = className(classOf(r.parts[0], D), D);
      this.add.text(c.x + 85, c.y + 8, known ? r.name : '???', style(18, old ? '#777777' : known ? '#d7bde2' : '#888888'));
      this.add.text(c.x + c.w - 8, c.y + 10, cross ? `🌈 기적 ${miracleChance(r.parts[0], r.parts[1], D, S.codex.bonds)}%` : `${ci}${cn} · 🧬${geneChance(r.parts[0], r.parts[1], D)}%`, style(12, cross ? '#e8a0ff' : '#c9f27a')).setOrigin(1, 0);
      this.add.text(c.x + 85, c.y + 34, parts, style(13, '#aabbcc'));
      const say = this.add.text(c.x + 85, c.y + 56, cross && !known ? `강이 달라 거의 안 되지만… 이야기의 힘이 있어요. 출처: ${r.source}` : known ? r.desc : `출처: ${r.source}`, style(11, '#dddddd', { wordWrap: { width: 290 } }));
      if (known && r.codex) this.add.text(c.x + 85, Math.max(c.y + 94, say.y + say.height + 1), `"${r.codex}"`, style(11, '#c0c0c0', { wordWrap: { width: 290 } }));
      // 키메라 등급: 그림 아래 ◆ 점(은하수면 ✔). 영물과 같은 점, 앞에 🧬로 구별
      const best = S.codex.chimeraGrades?.[r.id] ?? 0, bd = best ? gradeDef(D, best) : null;
      if (chimeraCfg(D)) this.add.text(c.x + 40, c.y + c.h - 12, known ? (best >= TRUE_GRADE ? `🧬✦ ${bd.name}` : bd ? `🧬${gradePips(best)}${best === GRADE_MAX ? ' ' + DONE_MARK : ''}` : '🧬◇◇◇◇◇') : '', style(11, bd ? bd.color : '#5d6b7a', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5);
    });
    const cc = chimeraCfg(D) ? chimeraGradeCollection(S, D) : null;
    this.add.text(720, 684, `키메라 ${S.codex.recipes.filter((id) => D.recipes.some((r) => r.id === id)).length}/${D.recipes.length} · 🌈 기적 ${(D.crossRecipes ?? []).filter((r) => S.codex.recipes.includes(r.id)).length}${cc ? `  ·  ${cc.got >= cc.total ? doneLabel('등급 모음') : `등급 모음 ◆${cc.got} / ${cc.total}`}  ·  은하수 ${cc.top}${cc.truth ? ` · 진키메라 ${cc.truth}` : ''}` : ''} · 힌트 조각 ${S.hintShards}/${D.config.hintShardsPerReveal} . 슬라임이 나올 때마다 1개`, style(14, '#ffd84d')).setOrigin(0.5).setDepth(3500);

  }

  /** 스킬셋 창 열기 단추: 도감에 남은 가장 높은 등급으로 보여 줌 */
  kitButton(x, y, id, stage, grade) {
    const D = this.data2; if (!kitCfg(D)) return null;
    return button(this, x, y, 168, 46, '🎯 스킬셋', () => showAnimalDetail(this, previewAnimal(D, id, stage, null, grade || 1), D), { depth: 3003, size: 18, variant: 'jade' });
  }

  /** 키메라 카드 크게 보기(2026-12-05 도감 카드): 큰 카드 · 이름 · 섞인 동물 · 설명 · 등급 */
  showChimera(r) {
    this.playEntry('chimera', r.id);
    this.detail?.forEach((o) => o.destroy());
    const D = this.data2, S = this.save, objs = [];
    const add = (o) => { o.setDepth?.(3002); objs.push(o); return o; };
    objs.push(this.add.rectangle(640, 360, 1280, 720, PAL.shade, 0.8).setInteractive().setDepth(3000));
    objs.push(panel(this, 190, 60, 900, 600, { depth: 3001, alpha: 0.98 }));
    const best = S.codex.chimeraGrades?.[r.id] ?? 0, holy = best >= TRUE_GRADE ? trueAura(this, r.parts, { h: 280, w: 356, max: 3, tall: 0.86 }) : null;   // 진키메라로 만난 적이 있으면 카드 둘레에 두 부모 빛깔의 아우라
    if (holy) add(holy.back.setPosition(430, 582));
    const card = this.cardImage('chimera', r.id, 'card', 430, 360, 420);
    if (card) add(card);
    else {   // 큰 카드를 못 불러왔으면 예전 그림을 크게
      add(this.add.circle(430, 360, 170, PAL.magic, 0.15).setStrokeStyle(BORDER.outline, 0xe8c3ff, 0.7));
      add(unitToken(this, { kind: 'chimera', speciesId: r.id, stage: 'adult', parts: r.parts, stats: {} }, D).setPosition(430, 360).setScale(3));
    }
    add(this.add.text(670, 110, `🧬 ${r.name}`, style(32, '#e8c3ff', { stroke: '#1a0f2a', strokeThickness: 6 })));
    add(this.add.text(670, 164, r.parts.map((p) => D.unitById[p]?.name ?? p).join(' + '), style(18, '#9cff6b')));
    let y = 204;
    const line = (t, size, col, gap = 18) => { if (!t) return; const o = add(this.add.text(670, y, t, style(size, col, { wordWrap: { width: 390 }, lineSpacing: 5 }))); y += o.height + gap; };
    // 하이브리드(2026-12-27): 두 부모의 역할과 필살기
    { const hu = { kind: 'chimera', speciesId: r.id, parts: r.parts, stats: { role: r.role, range: r.range, jobs: parentJobs(r.parts, D) } }, ht = hybridText(hu, nativeStance(hu)), us = r.parts.map((p) => ultInfo(D, p) ?? ULTS[p]).filter(Boolean);
      if (ht) line(`🧬 ${ht.title}`, 19, '#ffd84d', 6);
      if (ht && us.length) line(us.map((x) => `✨ ${x.name}`).join('\n'), 17, '#9cff6b', 16); }
    line(r.desc ?? '', 16, '#f4f1e8'); line(r.codex ? `"${r.codex}"` : '', 15, '#cfd8dc'); line(r.source ? `📜 ${r.source}` : '', 14, '#d4b06a');
    if (holy) add(holy.front.setPosition(430, 582)).setDepth(3002.5);
    const bd = best ? gradeDef(D, best) : null;
    if (chimeraCfg(D)) add(this.add.text(670, Math.max(y + 6, 520), bd ? `가장 높은 등급: 🧬 ${bd.name} ${gradePips(best)}` : '아직 등급 기록이 없어요', style(15, bd ? bd.color : '#8fa1b3', { stroke: '#000', strokeThickness: 3 })));
    const close = () => { objs.forEach((o) => o.destroy()); cb.destroy(); kb?.destroy(); this.detail = null; };
    const cb = button(this, 1050, 100, 44, 44, '✕', close, { depth: 3003, size: 18 }); const kb = this.kitButton(980, 620, r.id, 'chimera', best);
    this.detail = [...objs, { destroy: () => { cb.destroy(); kb?.destroy(); } }];
  }

  /** 강점·약점: 종마다 타고나는 강점 3 · 약점 3. 약점이 각성(신화급·역전 각성)으로 뒤집히면 무엇이 되는지는 한 번 본 뒤에만 보임. */
  traits() {
    const D = this.data2, S = this.save, seenF = new Set(S.codex.flips ?? []);
    let found = 0, total = 0;
    D.units.forEach((u, i) => {
      const c = this.cell(i, 2, 585, 214), seen = S.codex.units.includes(u.id), tr = D.traits[u.id];
      const g = this.add.graphics();
      g.fillStyle(PAL.shade, 0.7).fillRoundedRect(c.x, c.y, c.w, c.h, 12).lineStyle(BORDER.outline, 0x3b4b5e, 0.8).strokeRoundedRect(c.x, c.y, c.w, c.h, 12);
      const tok = unitToken(this, { kind: 'base', speciesId: u.id, stage: 'adult', stats: { color: u.color } }, D);
      tok.setPosition(c.x + 44, c.y + 60).setAlpha(seen ? 1 : 0.4);
      if (!seen) tok.list.forEach((o) => o.setTint?.(PAL.shade));
      const [cn, ci] = className(classOf(u.id, D), D);
      this.add.text(c.x + 10, c.y + 104, seen ? u.name : '???', style(16, '#ffe6b0')).setOrigin(0, 0);
      this.add.text(c.x + 10, c.y + 128, `${ci}${cn}`, style(12, '#c9f27a'));
      this.add.text(c.x + 10, c.y + 146, `🧬 염색체 ${chromoOf(u.id, D) ?? '?'}개`, style(12, '#9fd8ff'));
      const tn = tuneOf({ kind: 'base', speciesId: u.id }, gcfg(D));
      if (!tr) return;
      let y = c.y + 8;
      const line = (t, col, size = 12) => { const o = this.add.text(c.x + 100, y, t, style(size, col, { wordWrap: { width: 470 } })); y += o.height + 3; };
      if (!seen) { line('아직 만난 적 없는 동물. 덱에 넣고 데려가 봐요.', '#7f8c99', 13); return; }
      if (tn) line(`👍 ${tn.pro}   👎 ${tn.con}`, '#d4b06a');
      const cl = gcfg(D).comeback?.clutch?.[u.id];
      if (cl) line(`🔥 역전: ${cl.name} — ${cl.desc}`, '#ff9f43');
      for (const d of tr.str) line(`💪 ${d.name} — ${d.desc}`, '#7CFC9A');
      for (const d of tr.weak) {
        total += 1;
        const got = seenF.has(d.id); if (got) found += 1;
        line(`💧 ${d.name} — ${d.desc}`, '#ffb27a');
        y -= 1; line(got ? `     ✨ 각성하면 → ${d.flip.name}: ${d.flip.desc}` : '     ✨ 각성하면 → ??? (각성하거나 신화급이 되면 알 수 있어요)', got ? '#ffd84d' : '#6f7f8f', 11);
      }
    });
    this.add.text(720, 684, `✨ 찾은 약점 극복 ${found}/${total || D.units.length * 3} · 위기에 각성하거나 신화급으로 깨우면 약점이 강점으로 뒤집혀요`, style(14, '#ffd84d')).setOrigin(0.5).setDepth(3500);
  }

  flops() {
    const D = this.data2, S = this.save;
    if (!S.codex.failedPairs.length) this.add.text(640, 380, '아직 슬라임 없음. 강이 다르거나 염색체가 안 맞으면 생겨요.', style(18, '#888888')).setOrigin(0.5);
    S.codex.failedPairs.forEach((k, i) => {
      const [a, b] = k.split('+');
      const c = this.cell(i, 4, 290, 92);
      const tok = unitToken(this, { kind: 'weak', speciesId: null, stage: 'adult', parts: [a, b], stats: {} }, D);
      tok.setPosition(c.x + 34, c.y + 40);
      this.add.text(c.x + 70, c.y + 8, D.config.slimeName ? D.config.slimeName.replace('{a}', D.unitById[a]?.name ?? a).replace('{b}', D.unitById[b]?.name ?? b) : `어설픈 ${D.unitById[a]?.name ?? a}${D.unitById[b]?.name ?? b}`, style(16, '#c9f27a'));
      const ch = geneChance(a, b, D);
      this.add.text(c.x + 70, c.y + 34, ch ? `🧬 같은 강, 성공 ${ch}%였는데…` : `🧬 ${className(classOf(a, D), D)[0]}+${className(classOf(b, D), D)[0]}: 안 섞임`, style(12, '#aab4be'));
      this.add.text(c.x + 70, c.y + 54, '말랑말랑. 적들이 구경함.', style(11, '#888888'));
    });
    this.add.text(720, 684, `돌연변이 슬라임 ${S.codex.failedPairs.length}마리 발견`, style(14, '#c9f27a')).setOrigin(0.5).setDepth(3500);
  }

  bonds() {
    const D = this.data2, S = this.save;
    D.lore.bonds.forEach((b, i) => {
      const c = this.cell(i, 3, 385, 62), seen = S.codex.bonds.includes(b.id);
      const names = b.pair.map((p) => D.unitById[p]?.name ?? p).join(' + ');
      this.add.text(c.x + 10, c.y + 4, `${b.kind === 'clash' ? '⚡' : '♥'} ${seen ? b.name : '???'}${seen && b.flip ? '  ✨' + b.flip.name : ''}`, style(15, b.kind === 'clash' ? '#f0883e' : '#ff8fb1'));
      this.add.text(c.x + 10, c.y + 26, `${names} · ${b.sameTeam ? '함께 출전' : b.tiles + '타일 안'}`, style(12, '#aabbcc'));
      this.add.text(c.x + 10, c.y + 42, seen ? b.desc : `출처: ${b.source}`, style(11, '#dddddd'));
    });
  }

  enemies() {
    const D = this.data2, S = this.save;
    D.enemies.forEach((e, i) => {
      const c = this.cell(i, 4, 290, 100), seen = S.codex.enemies.includes(e.id);
      const bossCard = seen && e.boss ? this.cardImage('boss', e.id, 'list', c.x + 30, c.y + 40, 58) : null;   // 보스 카드 그림이 있으면 그걸, 누르면 큰 카드
      if (bossCard) { const z = this.add.zone(c.x + c.w / 2, c.y + c.h / 2, c.w, c.h).setInteractive({ useHandCursor: true }); z.on('pointerup', () => !this.scrollDragged && this.openCard('boss', e.id, () => this.showBoss(e))); }
      else if (this.textures.exists('enemy-' + e.id)) { const im = this.add.image(c.x + 30, c.y + 40, 'enemy-' + e.id).setDisplaySize(e.boss ? 58 : 46, e.boss ? 58 : 46).setFlipX(enemyPortraitFlip(e.id)); if (!seen) im.setTint(PAL.shade).setAlpha(0.4); }
      else this.add.rectangle(c.x + 30, c.y + 40, e.boss ? 44 : 30, e.boss ? 44 : 30, Phaser.Display.Color.HexStringToColor(e.color).color).setAlpha(seen ? 1 : 0.15);
      this.add.text(c.x + 65, c.y + 8, seen ? e.name : '???', style(17));
      if (!seen && !e.boss) { const t = debutOf(D, e.id); if (t !== 'normal') this.add.text(c.x + 65, c.y + 36, `${{ hard: '하드', hardcore: '하드코어', god: '신계' }[t]}부터 만나요`, style(13, '#d7bde2')); }
      if (seen) {
        const a = this.add.text(c.x + 65, c.y + 32, e.desc, style(11, '#aabbcc', { wordWrap: { width: 215 } })), b = this.add.text(c.x + 65, c.y + 66, `"${e.codex}"`, style(11, '#dddddd', { wordWrap: { width: 215 } }));
        for (const k of [1, 0.92, 0.86, 0.8]) { a.setScale(k).setWordWrapWidth(215 / k); b.setScale(k).setWordWrapWidth(215 / k).setY(Math.max(c.y + 66, a.y + a.displayHeight + 1)); if (b.y + b.displayHeight <= c.y + c.h + 2) break; }      // 설명이 길면 한마디를 그 아래로, 칸을 넘으면 조금 작게
      }
    });
  }

  /** 보스 큰 카드(2026-12-06): 왼쪽 카드 그림, 오른쪽 이름·설명. 카드를 못 불러오면 예전 초상화 */
  showBoss(e) {
    this.playEntry('boss', e.id);
    this.detail?.forEach((o) => o.destroy());
    const objs = [], add = (o) => { o.setDepth?.(3002); objs.push(o); return o; };
    objs.push(this.add.rectangle(640, 360, 1280, 720, PAL.shade, 0.8).setInteractive().setDepth(3000));
    objs.push(panel(this, 110, 60, 1060, 600, { depth: 3001, alpha: 0.98 }));
    const card = this.cardImage('boss', e.id, 'card', 360, 360, 460);
    if (card) add(card);
    else if (this.textures.exists('enemy-' + e.id)) add(this.add.image(360, 360, 'enemy-' + e.id).setDisplaySize(360, 360).setFlipX(enemyPortraitFlip(e.id)));
    add(this.add.text(640, 120, `👑 ${e.name}`, style(36, '#ffd84d', { stroke: '#2a1a08', strokeThickness: 6 })));
    add(this.add.text(640, 190, e.desc, style(18, '#cfe8ff', { wordWrap: { width: 480 }, lineSpacing: 6 })));
    add(this.add.text(640, 330, `"${e.codex}"`, style(18, '#f4f1e8', { wordWrap: { width: 480 }, lineSpacing: 6 })));
    const close = () => { objs.forEach((o) => o.destroy()); cb.destroy(); this.detail = null; };
    const cb = button(this, 1130, 90, 48, 48, '✕', close, { depth: 3003, size: 20 });
    this.detail = [...objs, { destroy: () => cb.destroy() }];
  }
}
