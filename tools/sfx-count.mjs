// 한 판(연전)에서 화면이 냈을 소리 이름을, 규칙 이벤트만 보고 센다(오디오는 재생하지 않음).
// 사용: node tools/sfx-count.mjs [--stage=forest-1] [--seed=1]
import { loadData } from './sim.mjs';
import {
  createGauntlet, tickGauntlet, useRally, cheerClash, tapShield, castG, botPick, nextEncounter, botRegroup,
} from '../src/logic/gauntlet.js';

const args = process.argv.slice(2);
const stage = args.find((a) => a.startsWith('--stage='))?.slice(8) ?? 'forest-1';
const seed = +(args.find((a) => a.startsWith('--seed='))?.slice(7) ?? 1);
const D = loadData();
const spells = (D.config.spells?.list ?? []).slice(0, 2).map((s) => s.id);
const st = createGauntlet(D, stage, seed * 7919, { spells });

const SPELL = { meteor: 'meteor', chain: 'chain', wall: 'wall', drum: 'drum', guard: 'guard', hourglass: 'hourglass', snare: 'snare', gust: 'gust' };

function namesOf(ev) {
  switch (ev.type) {
    case 'encStart': return ev.boss ? ['boss'] : ['wave'];
    case 'act':
      if (ev.side === 'e') return ev.dodged ? ['dodge'] : [ev.boss ? 'slam' : 'hurt'];
      if (ev.side === 'u') {
        if (ev.ult || ev.move === 'ult') return ['bigKill'];
        if (ev.melee) return ['hit'];
        return ['shoot'];
      }
      return [];
    case 'down': return ['down'];
    case 'clashStart': return ['clash'];
    case 'collide': return ev.pairs?.length ? ['slam', 'clash'] : [];
    case 'spell': return [SPELL[ev.id] ?? 'magic'];
    case 'slimeSplit': return ['slimeSplit'];
    case 'slimeReform': return ['slimeReform'];
    case 'slimeGone': return ['slimeGone'];
    case 'slimeSwallow': return ['swallow'];
    case 'slimeCopy': return ['slimeCopy'];
    case 'trained': return ['train'];
    case 'revive': return ['respawn'];
    case 'shield':
    case 'eguard':
    case 'tapShield': return ['shield'];
    case 'shatter': return ['shatter'];
    case 'stance': return ['stance'];
    case 'phase2':
    case 'phase3': return ['boss'];
    default: return [];
  }
}

const counts = {};
const perEnc = [];
let cur = 0;
const push = (name) => { counts[name] = (counts[name] ?? 0) + 1; cur++; };

let guard = 0;
while (st.phase !== 'ended' && guard++ < 200) {
  while (st.phase === 'fight') {
    tickGauntlet(st, D, 0.5);
    for (const ev of st.events) for (const n of namesOf(ev)) push(n);
    st.events.length = 0;
    if (st.rally) useRally(st, D);
    if (st.cheerBot) {
      const c = [...(st.clashes ?? [])].sort((x, y) => x.push - y.push)[0];
      if (c) cheerClash(st, c.uid, D);
    }
    for (const m of st.raidMarks ?? []) tapShield(st, m.uid);
    if (st.mana >= 40 && st.spells.length) castG(st, D, st.spells[0]);
  }
  if (cur) { perEnc.push({ enc: st.enc, plays: cur, phase: st.phase }); cur = 0; }
  if (st.phase !== 'regroup') break;
  if (st.offer && !st.offer.taken) botPick(st, D);
  botRegroup(st, D);
  nextEncounter(st, D);
}

const total = Object.values(counts).reduce((a, b) => a + b, 0);
const frequentKeys = ['hit', 'hurt', 'shoot', 'slam', 'click', 'clash'];
const frequent = frequentKeys.reduce((a, k) => a + (counts[k] ?? 0), 0);
console.log(JSON.stringify({
  stage, seed, result: st.result ?? st.phase, encounters: st.enc, timeSec: Math.round(st.time),
  total, frequent, firstEnc: perEnc[0] ?? null, byName: Object.fromEntries(Object.entries(counts).sort((a, b) => b[1] - a[1])),
  perEnc,
}, null, 2));
