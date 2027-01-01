import { showPredators } from './huntUi.js';
import { storyInvites } from '../logic/storyFights.js';
import { josa } from '../logic/josa.js';
import { journey, nextJourney, mapGuide, sealCount } from '../logic/stageJourney.js';
import { reducedMotion } from '../logic/gait.js';
import { writeSave } from '../logic/meta.js';
import { button, dimmer, panel, speciesImage, style, titleStyle } from './ui.js';
import { fitLine } from './readingUi.js';
import { PAL, TXT } from './tokens.js';
import { startStage } from './StoryScene.js';

const picture = j => 'thumb-' + (j.st.art ?? j.st.id);
const names = j => j.actors.map(a => a.unit.name).join(' · ');
function caption(sc, x, y, text, size, color, max, z, heading = false) {
  const font = heading ? titleStyle : style;
  const o = sc.add.text(x, y, text, font(size, color, { stroke: TXT.ink, strokeThickness: 4 })).setOrigin(.5).setDepth(z);
  fitLine(o, max);
  return o;
}

// Reuse the four actual growth drawings. No codex unlock, combat rig download
// or gameplay timer is required to see the next stage.
export function showJourney(sc, j, { depart, refresh } = {}) {
  if (!j || sc.closeJourney) return;
  const D = sc.D, save = sc.registry.get('save'), z = 3600, all = [];
  const add = o => { if (o) all.push(o); return o; };
  const text = (x, y, t, size, col, max, head) => add(caption(sc, x, y, t, size, col, max, z+5, head));
  const btn = (x, y, w, h, label, fn, variant = 'secondary') =>
    add(button(sc, x, y, w, h, label, fn, { size: 27, variant, depth: z+6 }));
  let index = 0, group = [], anim;
  const reset = () => {
    anim?.remove();
    group.forEach(o => o?.destroy());
    group = [];
  };
  const close = sc.closeJourney = () => {
    reset();
    for (const o of all) o.destroy();
    sc.events.off('shutdown', close);
    sc.closeJourney = null;
  };
  sc.events.once('shutdown', close);
  add(dimmer(sc, z, .84));
  add(panel(sc, 60, 48, 1160, 624, { depth: z+1, alpha: 1 }));
  text(370, 106, j.st.name, 39, TXT.title, 524, true);
  text(910, 106, j.title, 34, TXT.gold, 406, true);
  btn(1150, 104, 78, 60, '닫기', close);
  const key = picture(j);
  if (sc.textures.exists(key)) {
    add(sc.add.image(370, 289, key).setDisplaySize(550, 282).setAlpha(.79).setDepth(z+2));
  }
  const fx = add(sc.add.graphics().setDepth(z+3));
  const skill = text(370, 459, '', 27, TXT.jade, 554);
  const recipe = text(370, 502, '같은 동물의 성체 둘을 합치면 영물이 돼요', 24, TXT.main, 555);
  const hero = text(370, 186, '', 36, TXT.gold, 520, true);
  const guest = text(370, 546, '', 24, TXT.info, 545);
  const single = j.actors.length === 1;
  const selectors = j.actors.map(({unit}, k) => btn(single ? 370 : 231 + 278*k, 608, single ? 414 : 254, 66,
    single ? '진화 다시 보기' : unit.name + ' → ' + unit.stageNames.spirit, () => select(k)));
  text(851, 175, '보스  ·  ' + j.boss, 30, TXT.danger, 327, true);
  btn(1100, 173, 130, 56, '천적', () => showPredators(sc,[{id:j.st.boss}]), 'jade');
  const tip = add(sc.add.text(927, 248, j.tip, style(26, TXT.main, {
    align: 'center', lineSpacing: 5, wordWrap: { width: 478, useAdvancedWrap: true },
  })).setOrigin(.5).setDepth(z+5));
  if (tip.height > 112) tip.setScale(112 / tip.height);
  const bonus = j.spells.length
    ? (save.stages[j.st.id]?.cleared ? '배운 마법  ' : '첫 승리  ') + j.spells.join(' · ')
    : save.storyDone?.[j.st.id] ? '사연 완료  ·  ' + names(j) : '첫 승리  ·  ' + names(j) + ' 친밀도 +1';
  text(927, 330, bonus, 26, TXT.jade, 492);
  add(panel(sc, 681, 363, 494, 196, { depth: z+2, plain: true, tone: 'dark' }));
  text(928, 396, (j.earned ? '동행 배지 획득' : '선택 도전  ·  동행 배지') + '   ' + sealCount(D, save) + '/' + D.stages.length, 25, TXT.gold, 454);
  text(928, 445, j.task, 30, TXT.main, 448, true);
  const guide = text(928, 508, '', 24, TXT.magic, 444);
  const primary = btn(928, 608, 466, 66, '', () => {
    if (j.earned) {
      const id = j.actors[index].unit.id;
      save.mapGuide = mapGuide(D, save) === id ? null : id;
      writeSave(sc.registry.get('storage'), save);
      refresh?.();
      updateGuide();
    } else {
      close();
      depart?.();
    }
  }, 'primary');
  function updateGuide() {
    const u = j.actors[index].unit, on = mapGuide(D, save) === u.id;
    guide.setText(j.earned ? '세계 지도에서만 함께 걸어요' : '승리할 때 조건을 채우면 지도 친구가 돼요');
    fitLine(guide, 444);
    primary.set(j.earned ? (on ? '지도 동행 해제' : josa(u.stageNames.spirit + '와(과) 지도 걷기')) : depart ? '이 스테이지 도전' : '확인');
  }
  function select(k) {
    reset();
    index = k;
    const { unit: u, guest: visiting } = j.actors[k];
    selectors.forEach((o, i) => o.setVariant(k === i ? 'jade' : 'secondary'));
    hero.setText(u.name + '  →  ' + u.stageNames.spirit);
    const fights = storyInvites(j.st.id, j.actors.map(a => a.unit.id))
      .filter(event => event.id === u.id).map(event => event.fight);
    const visit = visiting ? '이번 땅 손님' : u.name;
    guest.setText(fights.length ? visit + '  ·  노멀 ' + fights.join('·') + '번째 전투 뒤 성체 등장' : names(j));
    skill.setText(u.spiritSkill.desc.replace(': ', '  ·  '));
    // Long passive descriptions get a second row before any font scaling.
    // A different animal in the same window can go back to a single row.
    const long = skill.width > 650;
    if (long) {
      const words = skill.text.split(' ');
      let split = 1, best = Infinity;
      for (let i = 1; i < words.length; i++) {
        const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
        const gap = Math.abs(a.length - b.length);
        if (gap < best) { best = gap; split = i; }
      }
      skill.setText([words.slice(0, split).join(' '), words.slice(split).join(' ')]).setAlign('center');
    }
    fitLine(skill, 545);
    skill.setY(long ? 465 : 459);
    recipe.setY(long ? 518 : 502);
    guest.setY(long ? 552 : 546);
    fitLine(hero, 520);
    fitLine(guest, 545);
    updateGuide();
    const calm = reducedMotion();
    const rows = [['young', 153, 86], ['teen', 262, 106], ['adult', 386, 132], ['spirit', 544, 189]];
    for (const [stage, x, h] of rows) {
      const o = speciesImage(sc, u.id, stage, x, 397 - h/2, h);
      group.push(o?.setDepth(z+4));
    }
    // Light travels through the actual four drawings, then bursts behind
    // the spirit. Leave the artwork and the stage labels unobstructed.
    const draw = ms => {
      fx.clear();
      if (!calm) {
        const t = Math.min(1, Math.max(0,(ms-830)/960));
        const a = Math.sin(Math.PI*t);
        const ink = k ? PAL.magic : PAL.info;
        if (a > .01) {
          for (let j = 0; j < 18; j++) {
            const theta = j*Math.PI/9 + .7*t, r = 65 + (j%3)*11 + 10*t;
            const ray = d => [544+r*Math.cos(theta+d), 321+r*Math.sin(theta+d)];
            fx.fillStyle(j%2 ? PAL.gold : ink, .68*a).fillTriangle(544,321,...ray(-.08*a),...ray(.08*a));
          }
          for (let j = 0; j < 44; j++) {
            const h = j * 2.39996, r = 46 + (j%7)*5 + t*22;
            const x = Math.round(544+Math.cos(h)*r), y = Math.round(317+Math.sin(h)*r-14*t);
            fx.fillStyle(j%2 ? PAL.rim : ink, a).fillRect(x-3,y,9,3).fillRect(x,y-3,3,9);
          }
        }
        for(let j=0;j<34;j++) {
          const p=ms/1030-j/98;
          if(p<0 || p>1)continue;
          const x=152+392*p, y=357-84*Math.sin(Math.PI*p)-32*p;
          fx.fillStyle(j%4 ? PAL.gold : PAL.rim, 1-j/34).fillRect(x,y+Math.sin(j)*j*.23,6,5);
        }
      }
      for (let i = 0; i < rows.length; i++) {
        const [, x, h] = rows[i], p = calm ? 1 : Math.min(1, Math.max(0, (ms - i*290) / 340));
        group[i]?.setAlpha(.19 + .81*p);
        fx.fillStyle(PAL.shade, .6).fillEllipse(x, 398, h*.86, 17);
        fx.lineStyle(3, i === 3 ? PAL.gold : PAL.info, .25 + .7*p).strokeEllipse(x, 399, h*.89, 19);
        if (i < 3) {
          const a = (x + rows[i+1][1])/2;
          for (let j = -2; j <= 2; j++) fx.fillStyle(PAL.gold, .45 + .55*p).fillRect(a - 4*Math.abs(j), 357+j*4, 5, 5);
        }
        if (p > 0 && p < 1) {
          for (let n = 0; n < 16; n++) {
            const a = n*Math.PI/8, r = h*(.11+.47*p);
            fx.fillStyle(n%2 ? PAL.gold : PAL.rim, 1-p*p).fillRect(x + r*Math.cos(a), 399-h*.41 + r*Math.sin(a), 5, 5);
          }
        }
      }
    };
    draw(0);
    if (!calm) anim = sc.tweens.addCounter({ from: 0, to: 1790, duration: 1790, onUpdate: t => draw(t.getValue()) });
  }
  select(0);
}

// Side space stays clear of the legend choice, unlock gauge and shop.
export function resultJourney(sc, d) {
  const D = sc.D, save = sc.registry.get('save');
  if (!d.gauntlet || !d.report.clear || d.special || d.report.endless || d.report.daily) return;
  const here = journey(D, save, d.stageId), next = nextJourney(D, save, d.stageId);
  if (!here) return;
  const link = (j, x, now) => {
    const z = 14, key = picture(j);
    panel(sc, x-137, 394, 274, 181, { plain: true, depth: z, alpha: 1 });
    if (sc.textures.exists(key)) sc.add.image(x, 463, key).setDepth(z+1).setDisplaySize(256, 119).setAlpha(.7);
    const title = now ? (j.earned ? '동행 배지  ' + sealCount(D,save) + '/' + D.stages.length : '선택 도전') : '다음  ' + j.st.name;
    caption(sc, x, 426, title, 25, TXT.gold, 243, z+3, true);
    const cast = j.actors;
    cast.forEach(({unit}, i) => {
      const cx = x + (i-(cast.length-1)*.5)*116;
      speciesImage(sc, unit.id, 'spirit', cx, 481, 86)?.setDepth(z+2);
    });
    caption(sc, x, 547, now ? (j.earned ? '지도 친구 고르기' : j.task) : cast.map(a=>a.unit.stageNames.spirit).join(' · ') + ' 보기', 23, TXT.main, 246, z+3);
    sc.add.zone(x,485,274,181).setInteractive({ useHandCursor: true }).setDepth(z+4).on('pointerup', () =>
      showJourney(sc, j, { depart: () => startStage(sc, j.st.id) }));
  };
  link(here, 164, true);
  if (next) {
    link(next, 1116, false);
    button(sc, 1116, 650, 263, 74, next.st.name + '  ▶', () => startStage(sc, next.st.id), { variant: 'primary', size: 25 });
  }
  return !!next;
}
