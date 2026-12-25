// Additional telegraphs share the existing slam timer, interruption and shield
// budget. The marks are chosen once and travel with their owners.
export const bossArts={
  // Footwork, paired attack names, then two casts (name, targeting, visual).
  // The third is the terrain cast: the stage itself strikes everyone (src/scenes/terrainUlts.js).
  miniboss:['kp','가시 박치기','덤불찍기',['덩굴 올무','edges','vine'],['가시 둥지','middle','briar']],
  boss_boar:['cj','엄니 돌진','대지 쪼개기',['엄니 쐐기','front','tusk'],['산사태','rear','quake'],['거목 쓰러뜨리기','all','treefall'],['가시덩굴 감옥','scatter','thorn']],
  boss_bat:['sn','음파 급강하','밤송곳니',['반향 사냥','ends','wave'],['핏빛 월식','weak','eclipse'],['늪물 해일','all','flood'],['박쥐 떼 습격','scatter','swarm']],
  boss_shadow:['fp','잔영 할퀴기','그림자 이동',['그림자 복제','mirror','mirror'],['등 뒤의 밤','ranged','shade'],['달 삼키기','all','maw']],
  boss_bone:['mq','뼈날 가르기','철퇴찍기',['해골 부대','corners','ranks'],['뼈 가시 감옥','strong','cage'],['모래 폭풍','all','sandstorm'],['장군의 일섬','middle','sever']],
  boss_frost:['os','눈보라 활공','빙륜 회전',['서리 관통','column','ice'],['유빙 붕괴','edges','hail'],['호수 깨뜨리기','all','lakebreak']],
  boss_lich:['wu','저주 깃털','영혼 갈고리',['침묵의 깃','support','feather'],['사령의 저울','balance','skull'],['폭풍 벼락','all','thunder']],
  boss_lava:['jb','화산 찍기','불길 밀기',['용암 단층','middle','eruption'],['화산탄 낙하','scatter','meteor'],['화산 대분화','all','volcano']],
  boss_witch:['dw','안개 부채','독거품',['독버섯 고리','rear','mushroom'],['늪의 숨결','near','mist'],['늪의 손아귀','all','grasp']],
  boss_knight:['qc','칠흑 베기','갑주 돌파',['그믐 결투','dealer','moon'],['십자 단죄','cross','cross'],['무덤의 손','all','graves']],
  boss_gate:['bm','성문 밀기','사슬 쓸기',['차원 봉쇄','ends','gate'],['저편의 쇠사슬','pair','chain'],['무너지는 기둥','all','pillars']],
  boss_mole:['kt','땅울림','땅굴 할퀴기',['땅굴 기습','isolated','pit'],['지층 뒤집기','front','strata'],['폭주 광차','all','cart']],
  overlord:['np','영혼 수확','왕좌 휩쓸기',['왕의 만찬','strong','fang'],['무너진 왕관','crown','crown'],['심장 박동','all','heartbeat']],
  destroyer:['uj','균열 발톱','파멸 내려찍기',['공간 절단','diagonal','rift'],['세계의 끝','all','nova'],['심장 가르기','all','rend']],
};
export const shapeNames={
 front:'전열',rear:'후열',edges:'양 날개',middle:'중앙',ends:'양 끝',weak:'체력 비율 최저',mirror:'대칭 자리',
 ranged:'원거리',corners:'모서리',strong:'최대 체력',column:'밀집 열',support:'지원가',balance:'체력 양극',
 scatter:'엇갈린 자리',near:'붙은 두 자리',dealer:'딜러',cross:'십자',pair:'마주 보는 두 자리',isolated:'고립된 자리',
 crown:'왕관 대형',diagonal:'대각선',all:'전원',lane:'밀집 줄',
};
const lane=u=>(u.seat??1)%3;
const col=u=>Math.floor(u.seat/3);
const front=u=>col(u)===0;
const ratio=u=>u.hp/Math.max(1,u.maxHp);
const gap=(a,b)=>Math.abs(lane(a)-lane(b))+Math.abs(col(a)-col(b));
export function marked(w,u) {
  return !!w && (w.uids ? w.uids.includes(u.uid) : lane(u)===w.lane);
}
export function chooseCast(enemy,live,turn,styleOf,baseName) {
  // Two casts, then the lane rush of old, then the terrain cast and any others.
  const def=bossArts[enemy.id], beat=turn%Math.max(3,(def?.length ?? 5)-2), art=beat===2?null:def?.[beat>2?beat+2:beat+3];
  const rows=[...live].sort((a,b)=>a.seat-b.seat);
  const counts=[0,1,2].map(l=>rows.filter(u=>lane(u)===l).length);
  const busy=counts.indexOf(Math.max(...counts));
  const original={lane:busy,name:baseName,shape:'lane',power:1};
  if(!art || !rows.length)return original;
  const [name,shape,fx]=art;
  const biggest=fn=>rows.reduce((a,b)=>fn(a)>=fn(b)?a:b);
  const ends=[rows[0],rows.at(-1)];
  const leader=biggest(u=>u.maxHp);
  const distance=u=>Math.min(...rows.filter(x=>x!==u).map(x=>gap(x,u)));
  const nearest=u=>biggest(x=>x===u?-100:-gap(x,u));
  const cols=[0,1,2].map(c=>rows.filter(u=>col(u)===c).length);
  let targets;
  switch(shape) {
    case 'front':targets=rows.filter(front);break;
    case 'rear':targets=rows.filter(u=>col(u)===Math.max(...rows.map(col)));break;
    case 'edges':targets=rows.filter(u=>lane(u)!==1);break;
    case 'middle':targets=rows.filter(u=>lane(u)===1);break;
    case 'ends':targets=ends;break;
    case 'weak':targets=[biggest(u=>-ratio(u))];break;
    case 'strong':targets=[leader];break;
    case 'mirror':targets=[leader,...rows.filter(u=>u.seat===8-leader.seat)];break;
    case 'ranged':targets=rows.filter(u=>styleOf(u)==='ranged');break;
    case 'corners':targets=rows.filter(u=>[0,2,6,8].includes(u.seat));break;
    case 'column':targets=rows.filter(u=>col(u)===cols.indexOf(Math.max(...cols)));break;
    case 'support':targets=rows.filter(u=>styleOf(u)==='support');break;
    case 'balance':targets=[biggest(ratio),biggest(u=>-ratio(u))];break;
    case 'scatter':targets=rows.filter(u=>u.seat%2===turn%2);break;
    case 'near':{const a=biggest(u=>-distance(u));targets=[a,nearest(a)];break;}
    case 'dealer':targets=[biggest(u=>['ranged','skirm'].includes(styleOf(u))?2+ratio(u):ratio(u))];break;
    case 'cross':targets=rows.filter(u=>col(u)===1||lane(u)===1);break;
    case 'pair':{
      const line=rows.filter(u=>lane(u)===busy);
      targets=[line[0],line.at(-1)];break;
    }
    case 'isolated':targets=[biggest(distance)];break;
    case 'crown':targets=rows.filter(u=>[0,2,4,6,8].includes(u.seat));break;
    case 'diagonal':targets=rows.filter(u=>[0,4,8].includes(u.seat));break;
    case 'all':targets=rows;break;
  }
  if(!targets?.length)return {...original,name,fx};
  const uids=[...new Set(targets.map(u=>u.uid))];
  // A wide cast spreads its old total damage across all the marks.
  return {name,shape,fx,uids,lane:lane(targets[0]),power:Math.min(1,counts[busy]/uids.length)};
}
