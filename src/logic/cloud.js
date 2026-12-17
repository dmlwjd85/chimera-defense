// 기기와 계정에서 읽어 온 두 기록을 비교한다. 별이 같아도 덱·인연·정비 상태는 다를 수 있다.
import { saveProgress, hasSaveData, parseSave } from './meta.js';

export const progressOf = saveProgress;
export function newerOf({local,remote}) {
  const a=local.at, b=remote.at;
  if (![a,b].every(t=>Number.isSafeInteger(t) && t>0) || a===b) return null;
  return a>b ? 'local' : 'remote';
}

export function pickSource(local, cloud, auto=false) {
  if (!cloud) return 'upload';
  if (JSON.stringify(local)===JSON.stringify(cloud)) return 'same';
  if (hasSaveData(cloud) && !hasSaveData(local)) return 'download';
  if (hasSaveData(local) && !hasSaveData(cloud)) return 'upload';
  const latest=newerOf({local:progressOf(local),remote:progressOf(cloud)});
  if (auto && latest) return latest==='local' ? 'upload' : 'download';
  return 'ask';
}

// A malformed document must never be mistaken for a new account.
export function decodeCloud(raw) {
  if (typeof raw!=='string') throw new Error('Missing account save');
  const obj=JSON.parse(raw);
  if (!obj?.stages || typeof obj.stages!=='object' || Array.isArray(obj.stages) ||
      !obj.codex || typeof obj.codex!=='object' || Array.isArray(obj.codex) ||
      (obj.version!=null && obj.version!==1)) throw new Error('Invalid account save');
  return parseSave(raw);
}

// Only the caller may apply a result. An auth response arriving after the
// loading screen has closed cannot change a running game.
export async function readBeforeDeadline(read, ms=4500) {
  let timer;
  try {
    return await Promise.race([
      read(),new Promise(resolve=>{timer=setTimeout(()=>resolve({offline:true}),ms);}),
    ]);
  } catch { return {offline:true}; }
  finally { clearTimeout(timer); }
}
