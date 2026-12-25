// 중계석(2026-12-26): 판에서 일어난 일을 두 해설이 짧게 말함. 부엉 = 차분한 해설, 다람 = 흥분하는 캐스터. 같은 말이 되풀이되지 않게 돌려 씀.
const B = 'owl', C = 'sq';
/** 받침에 맞는 조사 */
export const josa = (w, a, b) => { const c = String(w).charCodeAt(String(w).length - 1); return w + (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b); };
const iga = (w) => josa(w, '이', '가'), eul = (w) => josa(w, '을', '를'), eun = (w) => josa(w, '은', '는');
/** 말할 거리 하나 → { who, text, pri } (pri 큰 말이 작은 말을 끊음). n(i) = 동물 이름, side(i) = 편, T = 팀 이름 둘 */
export function lineOf(e, n, side, T, ctx) {
  const p = (...L) => L[(ctx.k = (ctx.k ?? 0) + 1) % L.length], my = (i) => T[side(i)];
  switch (e.k) {
    case 'start': return { who: C, pri: 3, text: `${T[0]} 대 ${T[1]}, 지금 시작합니다!` };
    case 'kill': { const v = n(e.i); if (e.by < 0) return { who: B, pri: 2, text: `${iga(v)} 쓰러집니다. 탑을 너무 깊이 파고들었어요` }; const by = n(e.by), as = e.as?.length ?? 0; return { who: C, pri: ctx.multi >= 3 ? 5 : 3, text: ctx.multi >= 4 ? `${by}, 혼자서 넷! 믿을 수 없습니다!` : ctx.multi === 3 ? `${by}, 셋째까지 잡아냅니다!` : ctx.multi === 2 ? `${by}, 둘을 연달아 쓰러뜨립니다!` : as >= 2 ? p(`${eul(v)} 함께 몰아서 잡았습니다!`, `${as + 1}마리가 한마음으로 ${eul(v)} 쓰러뜨려요!`) : p(`${iga(by)} ${eul(v)} 잡았습니다!`, `${by}, ${eul(v)} 놓치지 않아요!`, `${v} 쓰러집니다! ${by}의 솜씨예요!`) }; }
    case 'evolve': return { who: C, pri: 4, text: p(`${iga(ctx.was ?? n(e.i))} ${josa(n(e.i), '으로', '로')} 깨어납니다! 이제 필살기가 열렸어요!`, `드디어 ${n(e.i)}! ${my(e.i)}에 영물이 나왔습니다!`) };
    case 'cast': return e.ult ? { who: C, pri: 4, text: `${n(e.i)}, ${ctx.ultName}!` } : null;
    case 'land': return e.n >= 3 ? { who: C, pri: 5, text: p(`${e.n}마리가 한꺼번에 걸렸습니다!`, `세상에, ${e.n}마리를 맞혔어요!`) } : null;
    case 'hook': return { who: C, pri: 3, text: p(`혀 낚시! ${eul(n(e.i))} 끌어옵니다!`, `${n(e.i)}, 낚였어요!`) };
    case 'fall': return { who: C, pri: 4, text: e.by >= 0 ? p(`${eul(n(e.i))} 다리 밖으로 밀어냅니다!`, `${n(e.i)}, 구름 아래로 떨어집니다!`) : `${n(e.i)}, 무너지는 길에서 못 빠져나왔어요!` };
    case 'dodge': return ctx.calm ? { who: B, pri: 1, text: p(`${n(e.i)}, 옆걸음으로 피했네요`, `방금 ${n(e.i)}의 발놀림 보셨나요?`) } : null;
    case 'cut': return { who: B, pri: e.ult ? 4 : 2, text: e.ult ? `${n(e.i)}의 필살기를 끊었어요! 이건 정말 큽니다` : `${n(e.i)}의 기술을 끊었습니다` };
    case 'alone': return { who: B, pri: 1, text: `${n(e.i)} 혼자 있던 틈을 ${iga(n(e.by))} 놓치지 않네요` };
    case 'gank': return { who: B, pri: 2, text: `${n(e.i)}, 안개 속으로 사라졌습니다. 어디로 갈까요?` };
    case 'init': return { who: C, pri: 4, text: `${iga(n(e.i))} 문을 엽니다! 들어가요!` };
    case 'warn': return { who: B, pri: 3, text: '윗길이 흔들립니다. 곧 무너지겠어요' };
    case 'warn2': return { who: B, pri: 3, text: '아랫길까지 흔들려요. 이제 가운데로 모일 때입니다' };
    case 'collapse': return { who: C, pri: 4, text: e.lane === 'top' ? '윗길이 무너집니다! 구름 아래로 사라져요!' : '아랫길도 무너졌습니다! 남은 길은 하나, 이제 한타입니다!' };
    case 'orb': return { who: B, pri: 3, text: '달빛 정령이 제단에 내려왔습니다' };
    case 'orbDown': return { who: C, pri: 4, text: `${iga(T[e.side])} 달빛 정령을 가져갑니다!` };
    case 'tower': return { who: C, pri: 4, text: `${T[e.side]}의 탑이 무너집니다!${e.lane === 'mid' ? ' 이제 수정이 드러났어요!' : ''}` };
    case 'ace': return { who: C, pri: 5, text: `전멸! ${iga(T[e.side])} 모두 쓰러뜨렸습니다!` };
    case 'surge': return { who: B, pri: 3, text: `${iga(T[e.side])} 기세를 탔습니다. 그대로 밀고 들어가요` };
    case 'plans': return { who: B, pri: 4, text: e.adv ? `${T[e.adv > 0 ? 0 : 1]}의 작전이 상대를 읽었습니다!` : '두 팀의 작전이 팽팽합니다' };
    case 'merge': return { who: C, pri: 5, text: `합체입니다! ${iga(ctx.mix ?? '키메라')} 태어났어요!` };
    case 'joker': return { who: C, pri: 5, text: `${T[e.side]}의 비밀 병기! ${iga(ctx.mix ?? n(e.i))} 달려 나옵니다!` };
    case 'heat': return { who: B, pri: 3, text: '이제 막판입니다. 한 번의 싸움으로 끝날 수 있어요' };
    case 'end': return { who: C, pri: 9, text: `수정이 깨졌습니다! ${T[e.win]}의 승리!` };
    default: return null;
  }
}
/** 줄 세우기: 한 줄은 hold초 동안 보이고, 더 급한 말만 끊음 */
export class Booth {
  constructor() { this.cur = null; this.left = 0; this.next = null; this.ctx = {}; this.quiet = 0; }
  say(l) { if (!l) return; if (!this.cur || l.pri > this.cur.pri || (l.pri === this.cur.pri && this.left < 1.1)) { this.cur = l; this.left = Math.min(3.4, 1.5 + l.text.length * 0.05); this.fresh = true; } else if (!this.next || l.pri > this.next.pri) this.next = { ...l, at: 0 }; this.quiet = 0; }
  tick(dt) { this.quiet += dt; if (this.next) { this.next.at += dt; if (this.next.at > 2.5) this.next = null; } if (!this.cur) return; this.left -= dt; if (this.left <= 0) { this.cur = null; if (this.next) { const l = this.next; this.next = null; this.say(l); } } }
}
