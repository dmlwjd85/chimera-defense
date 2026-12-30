// 가운데 연출판(2026-11-27 선생님 "가운데 공간은 필살기나 멘트 같은 거 띄워서 화면 공간 활용 알차게").
// 땅으로 내려 싸우면서 생긴 위·가운데 빈 하늘에 필살기 이름 띠·동물 말풍선·보스 예고를 띄움.
// 짧게 떴다 사라지고, 여러 개가 같이 뜨면 줄을 세워 겹치지 않게(자리 없으면 잠깐 기다렸다 뜨거나 버림).
// 문구는 public/data/text.json 의 mid.* 한 곳에서만 가져옴(다국어).
import { reserveHud, layoutPanels, priority, enqueue, urgent } from './battleMessages.js';
import { PAL, BORDER } from './tokens.js';
import { FONT } from '../text.js';
import { midPlace, midRows } from '../logic/battlefield.js';
import { speciesImage, drawBubble } from './ui.js';
import { faceBand } from './fuseCut.js';

const DEPTH = 1840;   // 동물·적(100+y)·클로즈업(960)보다 위, 위 알림(1850)·필살기 컷(1900)·배너(2400)보다 아래

export class MidStage {
  constructor(scene, bf, art) {
    this.sc = scene;
    this.rows = midRows(bf, art);
    this.hud = [];
    this.live = [];   // { rect, until, objs }
    this.wait = [];   // 자리가 없어 기다리는 것 { make, w, h, want, expire }
    const dict = scene.cache.json.get('text') ?? {};
    this.T = scene.registry.get('T') ?? ((k) => dict[k] ?? k);
    this.pools = {};
    for (const k of Object.keys(dict)) { const m = k.match(/^(mid\.[a-zA-Z]+)\.\d+$/); if (m) (this.pools[m[1]] ??= []).push(k); }
  }

  /** 같은 상황 문구 중 하나(번호 붙은 키 mid.start.1, mid.start.2 …) */
  line(group, vars = {}) {
    const keys = this.pools['mid.' + group];
    if (!keys?.length) return null;
    return this.T(keys[Math.floor(Math.random() * keys.length)], vars);
  }

  busy(rank=0) {
    const out=this.hud.slice();
    for(const l of this.live){
      if(l.until>this.sc.time.now&&!l.hidden&&priority(l.kind)>=rank)out.push(l.rect);
    }
    return out;
  }

  /** 필살기 컷(화면 전체 띠)이나 배너가 떠 있는 동안은 기다림 */
  blocked() {
    const now = this.sc.time.now;
    if(this.sc.state?.phase==='fight'&&urgent(this.sc))return true;
    return now - (this.sc.lastCutIn ?? -9999) < 1250 || !!this.sc.fx?._banner;
  }

  place(w, h, want, make, life, kind = 'quip', expire = this.sc.time.now+1600) {
    // 정비 화면에선 오른쪽 판(x 660~)이 덮으므로 왼쪽 절반 안에(2026-12-05 "다음 교전: 보스" 띠가 판 뒤로 잘림)
    const rg = this.sc.state?.phase === 'regroup';
    // Reserve the lower sky for the impact. Retire its cast title so the
    // result can land on the same frame, clear of tips and boss warnings.
    const result = kind==='ultResult';
    // 전투 안내는 전투 자막(139)과 지형 전환 경고(233) 사이 전용 줄에 둔다.
    const guideRow = kind === 'guide' && this.sc.state?.phase === 'fight' && this.sc.state.fronts?.ground;
    const rows = this.sc.inRally ? [246,306] : guideRow ? [186] : result ? [205,143] : this.rows;
    const rank=priority(kind);
    const tail=kind==='quip'||kind==='portal'?12:0;
    const find=busy=>midPlace({rows,w,h:h+2*tail,want:rg?Math.min(want,330):want,busy:rank===2?busy.filter(b=>!b.soft):busy,maxX:rg?652:1268});
    let at=null;
    if(result||!this.blocked()){
      at=find(this.busy());
      if(!at&&rank>0)at=find(this.busy(rank));
    }
    if(!at){
      enqueue(this.wait,{w,h,want,make,life,kind,expire},this.sc.time.now);
      return false;
    }
    const objs = make(at);
    if(!objs.length)return false;
    const until = this.sc.time.now + life;
    this.live.push({ rect: at, until, objs, kind });
    this.live.sort((a,b)=>priority(b.kind)-priority(a.kind));
    for (const o of objs) { o.setDepth?.(DEPTH + (o.__z ?? 0)); }
    // 사라질 때도 배정된 줄을 벗어나지 않는다.
    this.sc.tweens.add({ targets: objs, alpha: { from: 0, to: 1 }, duration: 120 });
    this.sc.time.delayedCall(life - 220, () => { const on = objs.filter((o) => o.active); if (on.length) this.sc.tweens.add({ targets: on, alpha: 0, duration: 220, onComplete: () => on.forEach((o) => o.destroy()) }); });
    return true;
  }

  update() {
    const now = this.sc.time.now;
    this.live = this.live.filter(l=>{
      if(l.until>now)return true;
      for(const o of l.objs)if(o.active)o.setVisible(false);
      return false;
    });
    const fight=this.sc.state?.phase==='fight';
    this.hud=fight?reserveHud(this.sc):[];
    const waiting=this.wait;
    this.wait=[];
    for(const it of waiting){
      if(it.expire>now)this.place(it.w,it.h,it.want,it.make,it.life,it.kind,it.expire);
    }
    layoutPanels(this.live,this.hud,now,fight&&(urgent(this.sc)||this.sc.stageFx?.busy));
  }

  /** 도트 느낌 판: 진한 2px 테두리 + 색 2px 안쪽 테두리(둥글림·그림자 번짐 없음) */
  panel(x, y, w, h, fill, edge) {
    const g = this.sc.add.graphics();
    const X = Math.round(x - w / 2), Y = Math.round(y - h / 2);
    drawBubble(g, X, Y, w, h, fill, edge);   // UI 2차: 공용 말풍선 모양(둥근 모서리·짙은 테두리·뜻 색 테)
    return g;
  }

  /** 필살기 이름 띠: [얼굴] ✨ 기술 이름! / 누구의 필살기. 쓴 동물 쪽에서
   *  fx = { c: [밝은, 주, 짙은, 아주 짙은], o: 외곽선, myth, slant, stripes, slide } 이면 컷인처럼(비스듬한 판 + 속성 색 줄무늬 + 옆에서 미끄러져 들어옴) */
  ult(who, skill, x, color = PAL.gold, speciesId = null, stage = 'adult', fx = null, seq = null, faceId = null) {
    const sc = this.sc, band = faceId ? faceBand(sc, faceId, skill, who, color, x < 700) : null;
    if (band) { let used = false; const ok = this.place(band.w, band.h, x, (at) => { used = true; return band.make(at); }, 1500, 'ultTitle' + seq); if (!ok) sc.time.delayedCall(1700, () => { if (!used) band.title.destroy(); }); return ok; }          // 얼굴 띠(2026-12-30, fuseCut.js)
    if (fx?.c) return this.ultCut(who, skill, x, speciesId, stage, fx, seq);
    const title = this.T('mid.ult.title', { skill }), sub = this.T('mid.ult.who', { name: who });
    const probe = sc.add.text(0, 0, title, { fontFamily: FONT, fontSize: '22px', fontStyle: 'bold' });
    const tw = Math.ceil(probe.width); probe.destroy();
    const face = speciesId ? 40 : 0, w = Math.max(160, tw + 28 + face), h = 52;
    const hex = '#' + color.toString(16).padStart(6, '0');
    return this.place(w, h, x, (at) => {
      const g = this.panel(at.x, at.y, w, h, 0x10162a, color);
      const left = Math.round(at.x - w / 2) + 10 + face;
      const t = sc.add.text(left, at.y - 13, title, { fontFamily: FONT, fontSize: '22px', fontStyle: 'bold', color: '#ffffff', stroke: '#000000', strokeThickness: 4 }).setOrigin(0, 0.5);
      const s2 = sc.add.text(left, at.y + 13, sub, { fontFamily: FONT, fontSize: '13px', color: hex, stroke: '#000000', strokeThickness: 3 }).setOrigin(0, 0.5);
      const out = [g, t, s2];
      if (speciesId) {
        const img = speciesImage(sc, speciesId, stage, Math.round(at.x - w / 2) + 26, at.y - 2, 40);
        if (img) {
          // 도트가 뭉개지지 않게 정수배(2·1배) 또는 정수분의 1(½·⅓·¼)로만
          const fh = img.height || 1, k = [2, 1, 1 / 2, 1 / 3, 1 / 4].find((q) => fh * q <= 46) ?? 1 / 4;
          img.setScale(k);
          img.__z = 1; out.push(img);
        }
      }
      return out;
    }, 1700, 'ultTitle'+seq);
  }

  /** 컷인 띠(스킬 이펙트, 2026-11-27): 평행사변형 판 + 속성 색 줄무늬가 흘러감 + 얼굴 + 이름. 쓴 동물 쪽에서 미끄러져 들어옴 */
  ultCut(who, skill, x, speciesId, stage, fx, seq) {
    const sc = this.sc;
    const title = this.T('mid.ult.title', { skill }), sub = this.T('mid.ult.who', { name: who });
    const size = fx.myth ? 26 : 22;
    const probe = sc.add.text(0, 0, title, { fontFamily: FONT, fontSize: size + 'px', fontStyle: 'bold' });
    const tw = Math.ceil(probe.width); probe.destroy();
    const sl = fx.slant ?? 18, face = speciesId ? 52 : 0, w = Math.max(200, tw + 48 + face + sl), h = fx.myth ? 62 : 54;
    const hx = (c) => '#' + c.toString(16).padStart(6, '0');
    const [c0, c1, c2, c3] = fx.c, o = fx.o ?? PAL.shade;
    const fromLeft = x < 640;
    return this.place(w, h, x, (at) => {
      const X = Math.round(at.x - w / 2), Y = Math.round(at.y - h / 2);
      const quad = (g, inset, col, a = 1) => g.fillStyle(col, a).fillPoints([{ x: X + sl + inset, y: Y + inset }, { x: X + w - inset, y: Y + inset }, { x: X + w - sl - inset, y: Y + h - inset }, { x: X + inset, y: Y + h - inset }], true);
      const g = sc.add.graphics();
      quad(g, -4, o); quad(g, 0, c1); quad(g, 4, c3, 0.96);
      // 줄무늬(비스듬히) — 흘러가게 따로 그림
      const st = sc.add.graphics(); st.__z = 1;
      const n = fx.stripes ?? 7, step = Math.ceil(w / n);
      const mask = sc.make.graphics({ add: false }); quad(mask, 4, 0xffffff);
      st.setMask(mask.createGeometryMask());
      const paint = (off) => { st.clear(); for (let i = -2; i < n + 2; i++) { const sx = X + i * step + (off % step); st.fillStyle(i % 2 ? c2 : c1, 0.28).fillPoints([{ x: sx + sl, y: Y }, { x: sx + sl + step * 0.45, y: Y }, { x: sx + step * 0.45, y: Y + h }, { x: sx, y: Y + h }], true); } };
      const flow = { v: 0 }; paint(0);
      sc.tweens.add({ targets: flow, v: step * 6, duration: (fx.life ?? 1700), onUpdate: () => paint(flow.v) });
      const edge = sc.add.graphics(); edge.__z = 2;
      edge.fillStyle(c0, 1).fillRect(X + sl + 6, Y + 5, w - sl - 14, 3);
      const left = X + sl + 12 + face;
      const t = sc.add.text(left, at.y - (fx.myth ? 12 : 11), title, { fontFamily: FONT, fontSize: size + 'px', fontStyle: 'bold', color: hx(c0), stroke: hx(o), strokeThickness: 6 }).setOrigin(0, 0.5);
      t.setShadow(2, 3, hx(c2), 0, true, true);
      const s2 = sc.add.text(left, at.y + (fx.myth ? 17 : 14), sub, { fontFamily: FONT, fontSize: '13px', color: hx(c1), stroke: hx(o), strokeThickness: 3 }).setOrigin(0, 0.5);
      t.__z = 3; s2.__z = 3;
      const out = [g, st, edge, t, s2];
      if (speciesId) {
        const img = speciesImage(sc, speciesId, stage, X + sl + 6 + face / 2, at.y - 2, 48);
        if (img) { const fh = img.height || 1, k = [2, 1, 1 / 2, 1 / 3, 1 / 4].find((q) => fh * q <= 56) ?? 1 / 4; img.setScale(k); img.__z = 4; out.push(img); }
      }
      // 옆에서 쓱 미끄러져 들어옴(쓴 동물 쪽에서)
      const dx = (fx.slide ?? 90) * (fromLeft ? -1 : 1);
      for (const ob of out) { const x0 = ob.x; ob.x = x0 + dx; sc.tweens.add({ targets: ob, x: x0, duration: 200, ease: 'Back.out' }); }
      mask.x = dx; sc.tweens.add({ targets: mask, x: 0, duration: 200, ease: 'Back.out' });
      st.once('destroy', () => { sc.tweens.killTweensOf(flow); mask.destroy(); });
      return out;
    }, fx.life ?? 1700, 'ultTitle'+seq);
  }

  /** 말풍선: 말하는 쪽(x) 위 하늘에, 꼬리는 아래로 */
  quip(text, x, side = 'u') {
    if (!text) return false;
    const sc = this.sc;
    const probe = sc.add.text(0, 0, text, { fontFamily: FONT, fontSize: '17px', fontStyle: 'bold' });
    const w = Math.ceil(probe.width) + 26, h = 34; probe.destroy();
    const ink = side === 'u' ? 0x2a1606 : 0x2a0a3a, edge = side === 'u' ? PAL.gold : PAL.magic;
    return this.place(w, h, x, (at) => {
      const g = this.panel(at.x, at.y, w, h, 0xfdf6e3, edge);
      // 꼬리(계단 모양 3칸): 말한 쪽으로 기울게
      const tx = Math.round(Math.max(at.x - w / 2 + 12, Math.min(at.x + w / 2 - 12, x))), ty = Math.round(at.y + h / 2);
      g.fillStyle(PAL.shade, 1).fillRect(tx - 6, ty, 12, 4).fillRect(tx - 4, ty + 4, 8, 4).fillRect(tx - 2, ty + 8, 4, 4);
      g.fillStyle(0xfdf6e3, 1).fillRect(tx - 4, ty - 2, 8, 4).fillRect(tx - 2, ty + 2, 4, 4);
      const t = sc.add.text(at.x, at.y, text, { fontFamily: FONT, fontSize: '17px', fontStyle: 'bold', color: '#' + ink.toString(16).padStart(6, '0') }).setOrigin(0.5);
      return [g, t];
    }, 1900);
  }

  /** 예고·안내 한 줄(가운데) */
  notice(text, color = PAL.danger) {
    if (!text) return false;
    const sc = this.sc;
    const probe = sc.add.text(0, 0, text, { fontFamily: FONT, fontSize: '20px', fontStyle: 'bold' });
    const w = Math.ceil(probe.width) + 30, h = 38; probe.destroy();
    return this.place(w, h, 640, (at) => {
      const g = this.panel(at.x, at.y, w, h, PAL.shade, color);
      const t = sc.add.text(at.x, at.y, text, { fontFamily: FONT, fontSize: '20px', fontStyle: 'bold', color: '#' + color.toString(16).padStart(6, '0'), stroke: '#000000', strokeThickness: 4 }).setOrigin(0.5);
      return [g, t];
    }, 2400, 'notice');
  }

  /**
   * 마계 포탈에서 들려오는 보스 목소리(2026-12-05 "웨이브마다 한 번씩은 마계포탈 쪽에서 말풍선"):
   * 화면 오른쪽 위(포탈 위 하늘)에 보라 말풍선 + 👑 이름. 꼬리는 포탈 쪽(오른쪽 아래)으로
   */
  portal(text, name) {
    if (!text) return false;
    const sc = this.sc, label = `👑 ${name}`;
    const probe = sc.add.text(0, 0, text, { fontFamily: FONT, fontSize: '17px', fontStyle: 'bold' }), p2 = sc.add.text(0, 0, label, { fontFamily: FONT, fontSize: '13px' });
    const w = Math.ceil(Math.max(probe.width, p2.width)) + 28, h = 52; probe.destroy(); p2.destroy();
    return this.place(w, h, 1268 - w / 2, (at) => {
      const g = this.panel(at.x, at.y, w, h, 0x1c0f2e, 0xc48aff);
      const tx = Math.round(at.x + w / 2 - 22), ty = Math.round(at.y + h / 2);
      g.fillStyle(0xc48aff, 1).fillRect(tx - 6, ty, 12, 4).fillRect(tx - 2, ty + 4, 8, 4).fillRect(tx + 2, ty + 8, 4, 4);
      const n = sc.add.text(at.x - w / 2 + 12, at.y - h / 2 + 5, label, { fontFamily: FONT, fontSize: '13px', color: '#ffb0d8' });
      const t = sc.add.text(at.x - w / 2 + 12, at.y + 8, text, { fontFamily: FONT, fontSize: '17px', fontStyle: 'bold', color: '#f0dcff', stroke: '#000000', strokeThickness: 3 }).setOrigin(0, 0.5);
      return [g, n, t];
    }, 3200, 'portal');
  }

  /** 안내(💡): 노란 판, 가운데, 조금 길게 */
  guide(text) {
    const sc = this.sc;
    const probe = sc.add.text(0, 0, text, { fontFamily: FONT, fontSize: '17px' });
    const w = Math.ceil(probe.width) + 30, h = 40; probe.destroy();
    return this.place(w, h, 640, (at) => {
      const g = this.panel(at.x, at.y, w, h, PAL.gold, 0xb8860b);
      const t = sc.add.text(at.x, at.y, text, { fontFamily: FONT, fontSize: '17px', color: '#0d1222' }).setOrigin(0.5);
      return [g, t];
    }, 3400, 'guide');
  }

  /** 큰 글자 띠(배너)가 뜰 때: 그 높이에 걸친 말풍선·안내를 치움(겹침 방지, 2026-11-29 전투 검수) */
  clearBand(y0, y1) {
    const hit = (l) => l.rect && l.rect.y1 > y0 && l.rect.y0 < y1;
    for (const l of this.live) if (hit(l)) l.objs.forEach((o) => o.active && o.destroy());
    this.live = this.live.filter((l) => !hit(l));
  }

  /** 교전이 끝날 때: 남은 💡 안내(힘싸움 요령 등)를 치움 — '승리!'·'후퇴…' 큰 글자와 겹치지 않게(2026-11-29 검수) */
  clearKind(kind) {
    for (const l of this.live) if (l.kind === kind) l.objs.forEach((o) => o.active && o.destroy());
    this.live = this.live.filter((l) => l.kind !== kind);
    this.wait = this.wait.filter((w) => w.kind !== kind);
  }

  clear() { this.hud=[];for (const l of this.live) l.objs.forEach((o) => o.destroy()); this.live = []; this.wait = []; }
}
