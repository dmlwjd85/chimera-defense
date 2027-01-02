// 누구의 기술인지 보이는 짧은 도트 효과. 타격은 공격 애니메이션의 기존 접촉 프레임에서만 호출한다.
import { guardLabel } from '../logic/stageTactics.js';
import { sfx } from './sfx.js';
import { style } from './ui.js';

function ink(sc, v, ms, draw) {
  if (!v?.c?.scene) return;
  const g = sc.add.graphics().setDepth(1524);
  const paint = (t) => {
    g.clear();
    if (!v.c?.scene) return;
    g.setPosition(Math.round(v.c.x), Math.round(v.c.y) - 18).setAlpha(Math.min(1, (1 - t) * 3));
    draw(g, t);
  };
  paint(0);
  sc.tweens.addCounter({
    from: 0,
    to: 1,
    duration: ms,
    onUpdate: (tw) => paint(tw.getValue()),
    onComplete: () => g.destroy(),
  });
}
function rune(g, r, color, angle = 0) {
  g.lineStyle(3, color, 0.92);
  for (let j = 0; j < 6; j++) {
    const a = angle + (j * Math.PI) / 3,
      b = a + Math.PI / 3;
    const x = Math.round(r * Math.cos(a)),
      y = Math.round(r * Math.sin(a));
    g.lineBetween(x, y, r * Math.cos(b), r * Math.sin(b))
      .fillStyle(0xffffdb)
      .fillRect(x - 2, y - 2, 5, 5);
  }
}
export function weaponImpact(sc, v, w, h) {
  if (!w || !h.dmg || !v.c?.scene) return;
  const { key, proc } = w,
    main = h.eid === w.eid,
    strong = main && proc;
  const color = {
    wolf: 0xb4edff,
    tiger: 0xffb44b,
    fox: 0xff6735,
    crow: 0xc284ff,
    snake: 0x9bf267,
    eagle: 0xffefaa,
    monkey: 0xffbf59,
  }[key];
  if (strong) {
    sc.fx.burst('shard', v.c.x, v.c.y - 22, 6, color);
    sfx(key === 'fox' ? 'aweBoom' : key === 'eagle' ? 'shatter' : 'alphaHit', -6);
  }
  ink(sc, v, strong ? 330 : 195, (g, t) => {
    const r = (strong ? 48 : 29) * (0.6 + 0.65 * t);
    if (key === 'wolf' || key === 'tiger') {
      const dir = key === 'wolf' ? -1 : 1;
      for (let j = 0; j < (key === 'tiger' ? 3 : strong ? 2 : 1); j++) {
        const x = j * 10 - 8,
          side = key === 'wolf' && j === 1 ? 1 : dir;
        g.fillStyle(color, 0.88)
          .fillTriangle(x - r, -r * side, x + r, r * side, x + r * 0.23, 0)
          .lineStyle(3, 0xfffceb)
          .lineBetween(x - r, -r * side, x + r, r * side);
      }
    } else if (key === 'eagle' || key === 'monkey') {
      g.lineStyle(4, color).lineBetween(-r, 6, r, -6).lineBetween(-5, -r, 5, r);
      if (strong) g.lineStyle(3, 0xfffdeb).strokeCircle(0, 0, r * 0.64);
    } else {
      rune(g, r, color, t * 1.3);
      if (strong) rune(g, r * 0.62, 0xfffceb, -t * 1.7);
      for (let j = 0; j < 5; j++)
        g.fillStyle(color).fillRect(
          Math.round(Math.cos(j * 8) * r * 0.6),
          Math.round(8 - r * (t + j * 0.22)),
          5,
          7,
        );
    }
  });
}
function wall(sc, v, strong) {
  ink(sc, v, 515, (g, t) => {
    const r = (strong ? 53 : 40) * (0.76 + Math.min(0.24, t));
    g.fillStyle(strong ? 0xffe996 : 0x61cdff, 0.13).fillCircle(0, 0, r);
    rune(g, r, strong ? 0xffd76b : 0x85eaff);
    g.lineStyle(5, 0xf1ffff)
      .lineBetween(-13, -11, -13, 7)
      .lineBetween(-13, 7, 0, 18)
      .lineBetween(0, 18, 13, 7)
      .lineBetween(13, 7, 13, -11)
      .lineBetween(13, -11, 0, -17)
      .lineBetween(0, -17, -13, -11);
  });
}
export function jobEffect(sc, e) {
  const frame = sc.roleActs.frame,
    self = sc.uViews.get(e.by);
  if (e.kind === 'wall') {
    if (!e.ids.length) return;
    for (const id of e.ids) wall(sc, sc.uViews.get(id), e.enhanced);
    if (self?.c?.scene) sc.roleActs.shot('burst', self, { s: 0.65, d: 1500, tint: 0x72dfff });
    sfx('shatter', -5);
    return;
  }
  if (['armor', 'aegis', 'fortify'].includes(e.kind)) return wall(sc, sc.uViews.get(e.id), e.kind !== 'aegis');
  if (e.kind === 'venom') {
    const v = sc.eViews.get(e.eid);
    if (v?.c?.scene) sc.fx.burst('rise', v.c.x, v.c.y, 3, 0xb3f74c);
    return;
  }
  if (e.kind === 'cast') {
    if (self?.c?.scene)
      sc.fx.burst('note', self.c.x, self.c.y - 58, 3, e.spell === 'rain' ? 0x62cdff : 0x93ffa2);
    return;
  }
  e.ids.forEach((id, i) => {
    const v = sc.uViews.get(id),
      n = e.amts[i];
    if (!v?.c?.scene || !n) return;
    frame.glow(id, 0);
    if (e.kind === 'chain') {
      const a = sc.uViews.get(e.from);
      if (a?.c?.scene) sc.aidLink(a, v, 0xffea75, () => {}, true);
    }
    if (e.kind === 'rain')
      ink(sc, v, 440, (g, t) => {
        for (let j = 0; j < 11; j++) {
          const y = -115 + Math.round(((t + j * 0.19) % 1) * 162);
          g.fillStyle(j % 2 ? 0x9dfff5 : 0x68caff).fillRect(((j * 37) % 91) - 43, y, 4, 12);
        }
        g.lineStyle(3, 0x79eaff, 0.8).strokeEllipse(0, 47, 48 + t * 48, 11 + t * 11);
      });
    if (e.kind === 'song') sc.fx.burst('note', v.c.x, v.c.y - 46, 2, 0x99ff84);
    sc.healFx(v, n, true);
  });
}
// 체력 창 밑 한 줄. 판정 장부에서 실제로 줄어든 피해·찬 체력만 1초 단위로 합친다.
export function combatLine(frame, s, box) {
  const now = frame.now;
  const op = s.operation;
  // 보스 등장 컷이 가리는 동안 안내 시간을 차감하지 않는다.
  if (op && (frame.sc.opening || s.encTime <= 0)) return;
  const change = op && frame.report?.live !== op.live;
  const remind = op?.boss && !op.live && now >= frame.report?.remindAt;
  const notice = change || remind;
  if (notice || !frame.report || now >= frame.report.until) {
    const from = frame.report?.last ?? frame.sc.meterEnc?.startN ?? 0,
      rows = (s.hpLog ?? []).filter((r) => r.n > from && r.side === 'u');
    const sums = new Map();
    for (const r of rows) {
      const block = r.kind === 'guard' && r.blocked > 0,
        who = block ? r.shieldBy : r.by;
      if (who?.side !== 'u' || (!block && (!(r.d > 0) || r.kind === 'regen' || r.kind === 'scale'))) continue;
      const k = who.id + ':' + block;
      if (!sums.has(k)) sums.set(k, { id: who.id, block, amount: 0, to: new Set() });
      const q = sums.get(k);
      q.amount += block ? r.blocked : r.d;
      q.to.add(r.id);
    }
    const log = [...sums.values()].sort((a, b) => +b.block - +a.block || b.amount - a.amount);
    const name = (id) =>
      s.field.find((u) => u.uid === id)?.stats?.name?.replace(/^(어린|성장기|성체|영물) /, '') ?? '아군';
    const lead = s.field
      .map((x) => ({ id: x.uid, d: s.clBook?.[x.uid]?.dmg ?? 0 }))
      .sort((a, b) => b.d - a.d)[0];
    const q = log[0],
      show = q && (q.block || !lead?.d || !frame.report?.aid);
    let text = '',
      color = '#ffda87';
    if (notice) {
      color = op.live ? '#94ffac' : '#ffcb86';
      if (op.live) text = '✓ ' + op.name + ' 발동';
      else if (!op.ready) text = remind ? guardLabel(op.id,op.act===null && op.id==='stage-13') : (op.roles ? '자리 변경' : '직업 보강') + ' 필요 · 적 강화';
      else text = op.act === 'rush' ? '신호 2개에 돌격!' : '성벽 방어를 켜요';
    } else if (show) {
      color = q.block ? '#8de7ff' : '#94ffac';
      const to = q.to.size > 1 ? q.to.size + '명' : name([...q.to][0]);
      text = name(q.id) + ' → ' + to + (q.block ? ' 방어 ' : ' +') + Math.round(q.amount);
    } else if (lead?.d) text = name(lead.id) + '  ·  초당 피해 ' + Math.round(lead.d / Math.max(1, s.encTime));
    frame.report = {
      live: op?.live, remindAt: notice ? now + 6500 : frame.report?.remindAt,
      aid: !notice && !!show, last: !notice && show ? s.hpN : from, until: now + (text ? 1280 : 240),
    };
    frame.line ??= frame.sc.add
      .text(0, 0, '', style(23, color, { fontStyle: 'bold' }))
      .setDepth(frame.D + 3)
      .setOrigin(0.5);
    frame.line
      .setText(text)
      .setColor(color)
      .setScale(Math.min(1, (box.x1 - box.x0 - 8) / Math.max(1, frame.line.width)));
  }
  if (frame.line.text) {
    frame.g.fillStyle(0x110f25, 0.88).fillRoundedRect(box.x0, box.y1 + 1, box.x1 - box.x0, 30, 5);
    frame.line.setPosition((box.x0 + box.x1) / 2, box.y1 + 16);
    box.y1 += 31;
  }
}
