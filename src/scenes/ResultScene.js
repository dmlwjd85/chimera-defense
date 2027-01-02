import { magicButton } from './grimoire.js';
import { prizeFor,chapter } from '../logic/spellTree.js';
import { worldResult } from './realmBoard.js';
import { resultJourney } from './journeyUi.js';
import { fsGap } from './fullscreenBtn.js';
import { phoneLayout } from '../logic/reading.js';
import { fitLine, readDetails } from './readingUi.js';
import { helpButton } from './systemGuideUi.js';
import { resourceZone, resourceText, resourceRow } from './resourceUi.js';
import Phaser from 'phaser';
import { tacticLines, tacticHeadline } from '../logic/tacticReport.js';
import { showBossCard } from './raidfx.js';
import { activeCover, FINALE, hasFinale, storeAction, training, TRAIN_MAX, TRAIN_STEP } from '../logic/soulStore.js';
import { selectedTheme } from '../logic/playThemes.js';
import { loadThemes, victoryBackdrop } from './PlayThemes.js';
import { queueArt } from './lazyArt.js';
import { achName, journeyGoal } from '../logic/achievements.js';
import { showShop } from './shopUi.js';
import { button, title, style, panel } from './ui.js';
import { buildData } from '../logic/data.js';
import { writeSave, unlockGauge, unlockCandidates, setLegend, legendDeparture, legendShown } from '../logic/meta.js';
import { traitView } from '../logic/traits.js';
import { DAILY_RULES } from '../logic/gauntlet.js';
import { drawGauge, showUnlockPicker } from './unlockFx.js';
import { showMeterCard } from './meterUi.js';
import { meterNameOf } from '../logic/meter.js';   // 딜 미터기(2026-11-28): 이번 판 전체·마지막 교전 기록
import { VIEW, shopView, doneLabel } from '../logic/doneState.js';
import { gradeDef } from '../logic/spiritGrade.js';
import { DONE_BTN } from './doneUi.js';
import { defeatOn, drawDefeat, queueDefeat } from './defeatUi.js';   // 졌을 때(2026-12-30)


/**
 * 결과 화면(2026-11-26 단순화): 별 → 받은 것 한 줄 → 전설 새기기 → 해금 게이지 → 버튼 셋.
 * 자세한 내역(에센스 줄·종 경험치·주인공)은 '자세히'를 눌러야 펼쳐짐.
 */
export default class ResultScene extends Phaser.Scene {
  constructor() { super('Result'); }
  init(d) { this.inData = d; }

  preload() {
    if (this.inData?.report && defeatOn(this.inData) && !this.inData.plain) queueDefeat(this, this.inData);
    const save = this.registry.get('save');
    const cover = activeCover(save);
    if (cover) queueArt(this, [cover.art]);
    if (selectedTheme(save)) loadThemes(this);
  }

  create(d) {
    const phone = this.phone = phoneLayout();
    this.detailObjs = null;
    this.meterCard = null;   // 지난 결과 화면의 전투 기록 창 표시 지우기
    d = d?.report ? d : { report: { clear: false, essence: 0, lines: [], xp: [], newRecipes: [], newSpecies: [], newFlops: [], achievements: [], hintsMade: [] }, wave: 0, total: 12, life: 0, stageId: 'forest-1' };
    const D = this.D = buildData(this.registry.get('raw'));
    const r = d.report, save = this.registry.get('save'), storage = this.registry.get('storage');
    this.cameras.main.setBackgroundColor('#141a21');
    if (defeatOn(d) && !d.plain) { drawDefeat(this, d); return; }
    const themed = r.clear && victoryBackdrop(this, selectedTheme(save) ?? activeCover(save));
    if (!themed && this.textures.exists('bg-title')) this.add.image(640, 360, 'bg-title').setDisplaySize(1280, 720).setAlpha(0.35);
    const E = r.endless, DY = r.daily;
    helpButton(this, 201 + fsGap(24), 36, 'result');
    title(this, 640, 70, E ? `♾ ${E.floor}층` : r.clear ? (DY ? '일일 도전 성공!' : '클리어!') : DY ? '일일 도전 실패' : '패배', 56).setColor(E ? '#9fe0ff' : r.clear ? '#7CFC9A' : '#ff6b6b');
    this.add.text(640, 118, E ? `무제한 도전 · ${D.stageById[E.stageId]?.name ?? ''}까지` : DY ? `☀ ${DAILY_RULES[DY.rule]?.name ?? ''} · ${D.stageById[d.stageId]?.name ?? ''}` : `${D.stageById[d.stageId]?.name ?? ''}${d.tier === 'god' ? ' · ⚡ 신계' : d.tier === 'hardcore' ? ' · 하드코어' : d.hard ? ' · 하드' : ''}`, style(phone ? 24 : 16, '#cfd6e6')).setOrigin(0.5);
    // 무제한 도전: 기록 · 일일 도전: 오늘 성과
    if (E) {
      const t = this.add.text(640, 158, E.isNew ? `🏆 새 기록! (전 ${E.prev}층)` : `내 최고 ${E.best}층`, style(E.isNew ? 30 : 22, E.isNew ? '#ffd84d' : '#cfd6e6', { stroke: '#000', strokeThickness: 5 })).setOrigin(0.5);
      if (E.isNew) { t.setScale(0.3); this.tweens.add({ targets: t, scale: 1, duration: 500, ease: 'Back.out' }); }
    }
    if (DY && !r.clear) this.add.text(640, 150, `오늘 ${DY.tries}번째 도전 · 몇 번이든 다시 할 수 있어요`, style(15, '#aabbcc')).setOrigin(0.5);
    if (DY && r.clear && DY.streak > 1) this.add.text(640, 236, `🔥 ${DY.streak}일 연속`, style(16, '#ffb86b')).setOrigin(0.5);
    // 왜 졌나 + 바꿔 볼 것(2026-11-28)
    if (!r.clear && d.why) {
      const wy = E ? 192 : 176;
      if (phone && d.why.measured) {
        panel(this,275,wy-13,730,76,{alpha:.96});
        fitLine(this.add.text(640,wy+6,d.why.why,style(27,'#ffc4a5')).setOrigin(.5),696);
        fitLine(this.add.text(640,wy+42,'다음 작전 · '+d.why.tip,style(29,'#afffa0')).setOrigin(.5),696);
      } else if (phone) {
        const tip = !d.why.magic && d.stageId==='forest-2' && !DY && !E ? '앞줄은 탱커, 공중은 사정거리 2칸 이상!' : d.why.tip;
        panel(this,290,wy-10,700,68,{alpha:.94});
        fitLine(this.add.text(640,wy+24,tip || d.why.why,style(32,'#ffe2b8')).setOrigin(.5),668);
      } else {
        panel(this, 290, wy - 6, 700, 62, { alpha: 0.9 });
        this.add.text(640, wy + 12, `💡 ${d.why.why}`, style(17, '#ffd6a8')).setOrigin(0.5);
        this.add.text(640, wy + 38, !d.why.measured && !d.why.magic && d.stageId==='forest-2' && !DY && !E ? '→ 앞줄에 탱커를 두고, 사정거리 2칸 이상인 친구로 공중의 적을 노려요.' : `→ ${d.why.tip}`, style(15, '#9cff6b')).setOrigin(0.5);
      }
    }

    if(d.gauntlet && !d.special && r.clear && !(hasFinale(save)&&r.achievements?.includes('clear_stage-13'))){
      const next=prizeFor(chapter(r.world?.w??'normal',d.stageId)+1,D);
      const label=r.spellPrize?'✦ '+r.spellPrize.name+' 열림':'마법 트리';
      magicButton(this,192,140,320,{label:label+'\n'+(next?'다음 · '+next.name:'모든 주문 해금'),reward:r.spellPrize,h:92,size:23});
    }
    const goal = journeyGoal(save, D);
    const newly = r.achievements?.length ?? 0;
    const badge = newly ? '업적 ' + newly + '개 보상  ·  영혼석 +' + (2 * newly) : goal ? '다음 목표' : '모든 업적 달성';
    const next = goal ? goal.name + '  ' + goal.value + '/' + goal.target : '업적 둘러보기';
    const track = button(this, 1090, 129, 322, 84, badge + '\n' + next, () =>
      this.scene.start('Achieve', { tab: goal?.group ?? 'all' }), { size: 19, variant: newly ? 'jade' : 'secondary' });
    if (track.text.width > 300) track.text.setScale(300 / track.text.width);
    if (r.clear && hasFinale(save) && r.achievements?.includes('clear_stage-13')) {
      const equip = button(this, 196, 130, 304, 82, '완주 기념  ·  용이 내린 비\n무료 테마 적용하기', () => {
        const err = storeAction(save, { type: 'equip', id: FINALE.id }, next => writeSave(storage, next), D);
        if (err) equip.set('저장 실패 · 다시 시도');
        else this.scene.restart(d);
      }, { size: 19, variant: 'jade' });
      if (activeCover(save) === FINALE) equip.set('용이 내린 비  ·  적용 중').setEnabled(false);
    }
    if (!r.clear && !E && !DY) {
      const stage = D.stageById[d.stageId];
      if (D.raid?.bosses?.[stage?.boss]) button(this, 381 + fsGap(14), 38, 188, 48, '보스 공략 보기', () =>
        showBossCard(this, D, stage), { size: 17, variant: 'secondary' });
      const t = training(save, D);
      const status = t.reduction ? '적 체력·공격 −' + t.reduction + '%'
        : t.level ? '켜면 적 체력·공격 −' + (t.level * 2) + '%' : '교전 ' + (TRAIN_STEP - t.wins % TRAIN_STEP) + '승 뒤 개방';
      const progress = t.level === TRAIN_MAX ? '최고 단계' : t.level + '단계';
      if (t.level) {
        button(this, 154, 201, 214, 50, t.reduction ? '가호 끄기' : '무료 가호 켜기', () => {
          const error = storeAction(save, { type: 'assist' }, next => writeSave(storage, next), D);
          if (!error) this.scene.restart(d);
          else this.add.text(154, 240, error, style(14, '#ffd4bf')).setOrigin(0.5);
        }, { size: 17, variant: 'secondary' });
      }
      if (d.gauntlet) button(this, 1124, 207, 216, 52, d.stageId==='forest-2' ? '공중 대응 덱 편집' : '덱 다시 짜기', () =>
        this.scene.start('Deck', { stageId: d.stageId }), { size: 18, variant: 'jade' });
      this.add.text(154, 125, '수련의 가호  ·  ' + progress + '\n' + status,
        style(phone ? 20 : 17, '#acf0d5', { align: 'center', lineSpacing: 6 })).setOrigin(0.5);
    }
    // 별
    if (r.clear) {
      const st = this.add.text(640, 168, '★'.repeat(r.stars) + '☆'.repeat(3 - r.stars), style(56, '#ffd84d', { stroke: '#000', strokeThickness: 6 })).setOrigin(0.5).setScale(0.2);
      this.tweens.add({ targets: st, scale: 1, duration: 500, ease: 'Back.out' });
      const g = r.goals ?? {};
      if (!phone) this.add.text(640, 214, `${g.clear ? '✔' : '✘'} 클리어   ${g.life ? '✔' : '✘'} 생명   ${g.time ? '✔' : '✘'} 쓰러짐 ${g.downNeed ?? 3}↓`, style(15, '#aabbcc')).setOrigin(0.5);
    }

    // 받은 것 한 줄
    const ups = (r.xp ?? []).filter((x) => x.after > x.before);
    // [글자, 재화 이름]: 이름이 있으면 누를 때 모으는 곳이 뜸
    const got = [r.trainingXP && r.xp?.length ? [`동물별 수련 경험치 +${r.trainingXP}`, 'xp'] : null, r.soulGain ? [`영혼석 총 +${r.soulGain}${newly?' (업적 포함)':''}`, 'soul'] : null, r.sealGain ? [`신계 인장 +${r.sealGain}`, 'seal'] : null, [`에센스 +${r.essence}`, 'essence'], r.newBonds?.length ? '♥ 새 인연 '+r.newBonds.length+'개' : null, r.achievements?.includes('bonds_3') ? '🏆 인연 셋' : null, r.shards ? [`💎 ${r.shards}`, 'shards'] : null, ups.length ? `⬆ ${ups.map((x) => D.unitById[x.id]?.name).slice(0, 3).join('·')}` : null, r.newRecipes?.length ? `🧬 ${r.newRecipes.map((id) => D.recipeById[id]?.name).join('·')}` : null].filter(Boolean).map((x) => (Array.isArray(x) ? x : [x]));
    this.rewardSummary = [d.why?.why,d.why?.tip,...got.map(([t]) => t), ...(r.shardLines??[]).map(([k,v])=>k+' '+v)];
    const summary = [r.trainingXP && r.xp?.length ? ['경험치 +'+r.trainingXP,'xp'] : null,r.soulGain && ['영혼석 +'+r.soulGain,'soul'],
      ['에센스 +'+r.essence,'essence'],r.shards && ['조각 +'+r.shards,'shards']].filter(Boolean);
    if (phone && r.clear && r.goals) {
      const g=r.goals;
      this.rewardSummary.unshift((g.clear?'★':'☆')+' 클리어    '+(g.life?'★':'☆')+' 생명    '+(g.time?'★':'☆')+' 쓰러짐 '+(g.downNeed ?? 3)+'회 이하');
    }
    resourceRow(this, 640, phone ? r.clear ? 248 : 278 : 262, phone ? summary : got, style(phone ? 32 : 22, '#ffe2b8', { stroke: '#000', strokeThickness: 4 }), { max: 1100, height: phone ? 52 : 34 });
    // 조각이 어디서 나왔는지 한 줄(별자리 나무에 씀)
    if (!phone && r.shardLines?.length) this.add.text(640, 290, `💎 조각 ${r.shards} = ${r.shardLines.map((l) => `${l[0]} ${l[1]}`).join(' + ')}`, style(13, '#d9c8ff', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5);

    // 전설 새기기(1장): 이번 판에 만든 신화급·키메라
    let y = 318;
    if (r.legends?.length) {
      const title = this.add.text(640, y - 6, '다음 판에 한 마리 데려가기', style(phone ? 27 : 20, '#ffd84d')).setOrigin(.5);
      const list = legendShown(r.legends), perRow = 3;   // 6마리까지(한 줄 3개, 두 줄)
      const variants = c => list.filter(v => v.name === c.name && v !== c);
      const traits = c => (c.traits ?? []).map(t => traitView(t,D).name);
      const label = c => {
        const rivals = variants(c);
        const departure = legendDeparture(c,D);
        if (!rivals.length) return c.kind === 'chimera' ? c.name : c.name+' → '+departure;
        const distinct = traits(c).find(name => rivals.every(v => !traits(v).includes(name)));
        return departure+' · '+(distinct || (traits(c).length ? (list.indexOf(c)+1)+'번' : '기본'));
      };
      const pos = (i) => { const row = Math.floor(i / perRow), inRow = Math.min(perRow, list.length - row * perRow); return [640 - (inRow - 1) * 110 + (i % perRow) * 220, y + 40 + row * 48]; };
      const btns = list.map((c, i) => button(this, ...pos(i), 200, 44, label(c), () => {
        setLegend(save, c); writeSave(storage, save);
        const info = variants(c).length ? traits(c).join(' · ') : '';
        title.setText('다음 판 · '+legendDeparture(c,D)+' 출전'+(info ? '  /  '+info : ''));
        fitLine(title, 640);
        btns.forEach((b, k) => b.set(k === i ? '✔ '+legendDeparture(c,D) : label(list[k])));
        this.cameras.main.flash(200, 255, 230, 150);
      }, { size: 21, fill: 0x4a3d14, stroke: 0xffd84d }));
      y += 96 + (list.length > perRow ? 48 : 0);
    }

    // 해금 게이지
    if (r.gauge) {
      const gauge = drawGauge(this, 340, y + 20, 600, D, save, r.gauge, 25);
      resourceZone(this, 'gauge', 640, y + 18, 620, 44, { depth: 27 });
      if (unlockGauge(save, D).pending > 0) {
        const invite = () => '영입  ·  ' + unlockCandidates(save, D).map(id=>D.unitById[id].name).join(' 또는 ');
        const pb = button(this, 640, y + 75, 408, 58, invite(), () => showUnlockPicker(this, D, save, storage, () => {
          gauge.refresh();
          if (!unlockGauge(save,D).pending) pb.destroy(); else pb.set(invite());
        }), { size: 22, variant: 'jade', depth: 30 });
        this.tweens.add({ targets: pb.text, scale: { from: 1, to: 1.08 }, yoyo: true, repeat: -1, duration: 600 });
      }
    }

    if(r.tactics){
      button(this,162,349,264,84,'전술 분석\n'+tacticHeadline(r.tactics),
        ()=>readDetails(this,'이번 판 · 전술 분석',tacticLines(r.tactics)),{size:24,variant:'jade'});
    }
    const bonds = r.newBonds?.length ?? 0;
    if (r.bossReview || bonds) {
      const label = [r.bossReview ? '보스전 분석' : '',bonds ? '새 인연 '+bonds+'개' : ''].filter(Boolean).join(' · ');
      button(this, 1118, 339, 264, 66, label, () => this.battleReview(r), {size:18,variant:'secondary'});
    }

    // 지면 힌트(2026-11-29): 내 상태에 맞는 다음 행동 1~2줄(문구·기준은 public/data/hints.json)
    if (!r.clear && d.hints?.length) this.showHints(d, d.hints, 424);

    const offset = (r.world ? worldResult(this,d) : resultJourney(this, d)) ? 137 : 0;
    const retry = () => (d.special === 'endless' ? this.scene.start('Gauntlet', { endless: true }) : d.special === 'daily' && d.dailyIn ? this.scene.start('Gauntlet', { daily: d.dailyIn }) : this.scene.start(d.gauntlet ? 'Gauntlet' : 'Battle', { stageId: d.stageId, hard: d.gauntlet ? !!d.hard : undefined, tier: d.tier ?? null }));
    button(this, 330 - offset, 650, 200, phone ? 76 : 56, '▶ 지도', () => this.scene.start('StageSelect'), { size: 22, fill: 0x3a7bd5 });
    button(this, 550 - offset, 650, 200, phone ? 76 : 56, '↻ 다시', retry, { size: 22 });
    { const sv = shopView(save); button(this, 770 - offset, 650, 200, phone ? 76 : 56, sv === VIEW.DONE ? doneLabel('🛒 상점') : `🛒 상점 💰${save.pouch ?? 0}`, () => showShop(this, D, save, this.registry.get('storage'), () => this.scene.restart(d)), { size: 18, ...(sv === VIEW.DONE ? DONE_BTN : { fill: 0x5a4a14, stroke: 0xffd84d }) }); }
    button(this, 990 - offset, 650, 200, phone ? 76 : 56, '📋 자세히', () => this.details(r), { size: 20 });
    if (phone && d.gauntlet && !E && !DY) resourceText(this, this.add.text(640,590,'저금한 금화 +'+(r.pouchIn??0)+'   ·   가진 금화 '+(save.pouch??0),style(24,'#ffd95e')).setOrigin(.5), 'pouch', { height: 40 });
    else if (d.gauntlet && !E && !DY) resourceText(this, this.add.text(640, 598, `금화 이월 +${r.pouchIn ?? 0}   ·   주머니 총 ${save.pouch ?? 0}   ·   다음 출전이나 상점에서 써요`, style(17, '#ffd84d')).setOrigin(0.5), 'pouch', { height: 36 });
    // 딜 미터기: 이번 판 전체·마지막 교전(항목별 막대·숫자·1등)
    if (d.meter?.run) {
      const T = this.registry.get('T') ?? ((k) => k), names = d.meter.names ?? {};
      const open = () => { if (this.meterCard) return; this.meterCard = showMeterCard(this, { tabs: [{ label: T('meter.run'), meter: d.meter.run, nameOf: (uid) => meterNameOf(uid, { names: d.meter.runNames ?? names, runNames: d.meter.runNames, fallback: '이름 없음' }) }, ...(d.meter.last ? [{ label: T('meter.last'), meter: d.meter.last }] : [])], nameOf: (uid) => meterNameOf(uid, { names, runNames: d.meter.runNames, fallback: '이름 없음' }), depth: 4500, onClose: () => { this.meterCard = null; } }); };
      button(this, 1150, 40, 200, 40, T('meter.button'), open, { size: 16, fill: 0x24303f });
    }
    this.input.keyboard.on('keydown-R', () => { if (!this.closeJourney) retry(); });
    this.input.keyboard.on('keydown-ESC', () => this.closeJourney ? this.closeJourney() : this.scene.start('Title'));
  }

  /** 패배 힌트 칸: 줄마다 짧은 글 + (있으면) 그 화면으로 가는 단추. 버튼 줄(y 650)·남은 금화 줄(y 600) 위에 둠 */
  showHints(d, list, y0) {
    const D = this.D, save = this.registry.get('save'), storage = this.registry.get('storage');
    const rowH = this.phone ? 64 : 54, h = 38 + list.length * rowH;
    if (this.phone) y0 = 410;
    panel(this, 150, y0, 980, h, { alpha: 0.9 });
    this.add.text(176, y0 + 10, '💡 다음엔 이렇게 해 봐요', style(this.phone ? 24 : 15, '#ffd84d'));
    const go = (b) => {
      const a = b.args ?? {};
      if (b.shop) return showShop(this, D, save, storage, () => this.scene.restart(d));
      if (b.scene === 'Deck') return this.scene.start('Deck', { stageId: a.stageId ?? null, sel: a.sel });
      if (b.scene === 'Talent') return this.scene.start('Talent', { back: 'StageSelect' });
      return this.scene.start(b.scene);
    };
    list.forEach((hnt, i) => {
      const ty = y0 + 38 + i * rowH;
      if (this.phone) {
        const txt = this.add.text(176,ty+26,hnt.text,style(24,'#fff8ee',{wordWrap:{width:hnt.btn?716:918,useAdvancedWrap:true}})).setOrigin(0,.5);
        txt.setScale(Math.min(1,60/txt.height));
        this.rewardSummary.push(hnt.text);
      } else this.add.text(176, ty, hnt.text, style(16, '#e8f0ff', { wordWrap: { width: hnt.btn ? 730 : 920 }, lineSpacing: 3 }));
      if (hnt.btn) button(this, 1020, ty + 20, 190, this.phone ? 52 : 36, hnt.btn.label, () => go(hnt.btn), { size: 15, fill: 0x2e5a3a, stroke: 0x9cff6b });
    });
  }

  /** 자세한 내역: 에센스 줄, 종 경험치, 주인공, 새로 찾은 것 */
  battleReview(r, page = 0) {
    const D=this.D, stats=r.bossReview;
    const bonds=(r.newBonds??[]).map(id=>D.lore.bonds.find(b=>b.id===id)).filter(Boolean);
    const objects=[], add=obj=>objects.push(obj);
    const close=()=>objects.forEach(o=>o.destroy());
    add(this.add.rectangle(640,360,1280,720,0x050813,.83).setDepth(3300).setInteractive().on('pointerdown',close));
    add(this.add.rectangle(640,360,866,576,0x162235).setStrokeStyle(2,0xc69d58).setInteractive().setDepth(3301));
    const line=(y,text,size,color='#f1f6fe')=>add(fitLine(this.add.text(640,y,text,style(this.phone ? Math.max(32,size) : size,color)).setOrigin(.5).setDepth(3302),830));
    line(121,stats ? stats.name+'  ·  보스전 분석' : '새 인연',31,'#ffd78d');
    if (stats) {
      line(184,'추가 소환 '+stats.summons+'마리     ·     보스에게 준 피해 '+Math.round(stats.damage).toLocaleString('ko-KR'),23);
      const ward = stats.firstBreak!=null ? '첫 결계 파괴   '+stats.firstBreak.toFixed(1)+'초    ·    '+stats.breaker
        : stats.wardSeen ? '결계를 파괴하지 못했어요. 영물이나 키메라로 공격해 보세요.' : '이번 교전에는 결계가 나타나지 않았어요.';
      line(230,ward,21,'#a4edd5');
    }
    const pages=Math.ceil(bonds.length/5);
    if (bonds.length) {
      line(290,'함께 싸운 친구들  ·  새 인연 '+bonds.length+'개'+(pages>1?'   ('+(page+1)+'/'+pages+')':''),21,'#ffd6eb');
      bonds.slice(5*page,5*page+5).forEach((b,i)=>{
        const names=b.pair.map(id=>D.unitById[id]?.name??D.recipeById[id]?.name??id);
        line(337+i*44,b.name+'     ·     '+names.join(' + '),21);
      });
    }
    const action=(x,label,fn)=>add(button(this,x,587,196,60,label,()=>{close();fn?.();},{size:21,depth:3303}));
    if(page) action(403,'이전',()=>this.battleReview(r,page-1));
    action(640,'닫기');
    if(page+1<pages) action(877,'다음',()=>this.battleReview(r,page+1));
  }

  details(r) {
    if (this.detailObjs) { this.detailObjs.forEach((o) => o.destroy()); this.detailObjs = null; return; }
    const D = this.D, objs = [];
    const add = (o) => { objs.push(o.setDepth?.(4000) ?? o); return o; };
    const finds = [...(r.newRecipes ?? []).map((id) => `새 키메라: ${D.recipeById[id].name}`), ...(r.achievements ?? []).map((a) => `🏆 업적: ${achName(D, a)}`)];
    // 신화급 등급 새 기록(도감 등급 모음)
    for (const x of r.spiritGrades ?? []) { const gn = D.config.spiritGrade?.grades?.find((q) => q.g === x.g)?.name; if (gn) finds.unshift(`💫 도감 등급 기록: ${D.unitById[x.id]?.stageNames?.spirit ?? x.id} ${gn}`); }
    for (const x of r.chimeraGrades ?? []) { const gn = gradeDef(D, x.g)?.name; if (gn) finds.unshift(`🧬 도감 등급 기록: ${D.recipeById[x.id]?.name ?? x.id} ${gn}`); }
    for (const l of r.legendShards ?? []) finds.unshift(l.done ? `✨ 전설 레시피 공개! ${D.recipeByPair?.[l.key]?.name ?? ''} = ${l.key.split('+').map((p) => D.unitById[p]?.name ?? p).join(' + ')}` : `🧩 전설 그림자 조각 +1 (${l.n}/${l.need}) 누구의 그림자일까?`);
    if (this.phone) {
      const amounts = rows => (rows ?? []).map(([name,n])=>name+'  +'+n);
      return readDetails(this,'이번 판에 얻은 것',[
        ...this.rewardSummary, ...finds, ...amounts(r.lines),
        r.gauge && '새 친구 해금 게이지 +'+r.gauge.gain, ...amounts(r.gauge?.parts),
        ...(r.xp ?? []).map(x=>D.unitById[x.id]?.name+'  +'+x.gain+'   레벨 '+x.before+' → '+x.after),
        r.xp?.length && '레벨 3부터 성장기, 레벨 6부터 어른으로 시작해요.',
        ...(r.mvp ?? []).map(m=>m.name+' · 준 피해 '+Math.round(m.dmg))
      ]);
    }
    add(this.add.rectangle(640, 360, 1280, 720, 0x000000, 0.75).setInteractive().on('pointerdown', () => this.details(r)));
    add(panel(this, 60, 80, 560, 520)).setDepth?.(4001);
    add(this.add.text(85, 96, `💠 에센스 +${r.essence}`, style(22, '#ffd84d')));
    (r.lines ?? []).forEach(([t, v], i) => { add(this.add.text(95, 136 + i * 26, t, style(16))); add(this.add.text(590, 136 + i * 26, `+${v}`, style(16, '#ffd84d')).setOrigin(1, 0)); });
    let y = 146 + (r.lines?.length ?? 0) * 26;
    if (r.gauge) { add(this.add.text(85, y, `🎁 해금 게이지 +${r.gauge.gain}`, style(18, '#9cff6b'))); y += 28; r.gauge.parts.forEach(([t, v]) => { add(this.add.text(95, y, `${t} +${v}`, style(14, '#cfe8ff'))); y += 22; }); }
    finds.slice(0, 5).forEach((t, i) => add(this.add.text(95, y + 10 + i * 22, t, style(14, '#d7bde2'))));
    add(panel(this, 660, 80, 560, 520)).setDepth?.(4001);
    add(this.add.text(685, 96, '종 경험치', style(22, '#ffe2b8')));
    (r.xp ?? []).slice(0, 8).forEach((x, i) => {
      const up = x.after > x.before;
      add(this.add.text(700, 136 + i * 28, `${D.unitById[x.id]?.name}  +${x.gain}`, style(16)));
      add(this.add.text(1190, 136 + i * 28, up ? `Lv.${x.before} → ${x.after} ▲` : `Lv.${x.after}`, style(16, up ? '#58d68d' : '#aaaaaa')).setOrigin(1, 0));
    });
    add(this.add.text(700, 380, 'Lv3 성장기 · Lv6 성체로 출전 (신화급은 합성만)', style(13, '#8899aa')));
    if (r.mvp?.length) {
      const top = r.mvp[0].dmg || 1;
      add(this.add.text(700, 420, '🏆 주인공', style(15, '#ffd84d')));
      r.mvp.forEach((m, i) => {
        const yy = 448 + i * 24;
        add(this.add.text(700, yy, `${['🥇', '🥈', '🥉'][i]} ${m.name}`, style(14)));
        add(this.add.rectangle(880, yy + 9, 220 * m.dmg / top, 10, 0x7fd1ff).setOrigin(0, 0.5));
      });
    }
    objs.forEach((o) => o.setDepth?.(Math.max(o.depth ?? 0, 4000)));
    this.detailObjs = objs;
  }
}
