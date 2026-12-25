// 출발 칸은 인연·합성의 기준이다. 전투에서 이동하더라도 이 칸은 바꾸지 않는다.
export const LANES = ['위', '가운데', '아래'];
export const home = x => x.seat == null || x.seat < 0 ? 1 : x.seat % 3;
export const key = x => x.uid != null ? 'u'+x.uid : 'e'+x.eid;
export const post = (s,x) => s.fronts?.posts[key(x)];
export const lane = (s,x) => post(s,x)?.at ?? home(x);
export const blood = x => x.kind === 'chimera' && x.parts?.length ? x.parts : [x.speciesId];
export const has = (x,id) => blood(x).includes(id);
export const PAIRS = [
  ['dog','eagle','비행 엄호','반대편 길까지 날아가 엄호'],
  ['bear','ant','이중 성벽','옆길도 함께 지탱'],
  ['wolf','fox','협공 사냥','뒤를 칠 때 동료도 합류'],
  ['bison','tiger','돌파 구원','합류하며 적을 밀어냄'],
  ['snake','frog','독 늪','끌어당겨 중독'],
  ['rabbit','rooster','순회 치료','합류한 길 전체 치료']
];
export const DUTIES = {
  dog:['호위','옆길 위험에 달려가 보호'], bear:['수성','밀릴 때 길을 지탱'],
  bison:['선봉','앞에서 적을 밀어냄'], bighorn:['돌진','합류하며 적을 밀어냄'],
  fox:['기습','옆으로 돌아 뒷줄 사냥'], wolf:['추격','돌파한 동료와 협공'],
  tiger:['구원','밀리는 곳의 적을 끊음'], eagle:['유격','두 길을 한 번에 건넘'],
  rabbit:['구조','다친 동료에게 달려가 치료'], rooster:['지휘','옆길까지 공격 준비 단축'],
  ant:['진지','동료가 모이면 더 잘 버팀'], snake:['매복','진입하는 적을 둔화'],
  frog:['낚아채기','옆길의 빈틈에서 적을 끌어옴'], crow:['마무리','체력이 적은 적을 추격'],
  grasshopper:['응원','합류할 때 동료 공격 준비 단축'], monkey:['교란','옆으로 돌아 적 공격 지연']
};
export function duty(u) {
  const pair = PAIRS.find(([a,b])=>has(u,a)&&has(u,b));
  if (pair) return pair.slice(2);
  const traits = blood(u).map(id=>DUTIES[id]).filter(Boolean);
  if (!traits.length) return ['자유','가까운 길에 합류'];
  return [traits.map(t=>t[0]).join('·'),traits.map(t=>t[1]).join(' + ')];
}
export const PLANS = [
  ['hold','함께 버티기','가운데를 지키고 한곳에 모여요',[1,4,7,0,2,3,5,6,8]],
  ['raid','돌아서 공격','위에서 돌아 적 뒤를 노려요',[1,3,7,0,4,6,2,5,8]],
  ['lure','유인 작전','가운데로 끌어들여 양쪽에서 덮쳐요',[2,0,7,4,3,5,6,8,1]],
  ['wing','한쪽 밀기','위에 힘을 모아요. 아래가 위험해요',[1,0,3,4,6,7,2,5,8]],
  ['wall','세 길 방어','앞을 넓게 막아 서로 지켜요',[1,0,2,4,3,5,7,6,8]]
];
// 후열은 먼저 보호된 곳에, 유격수는 옆길에. 쉬는 동물도 중복 없이 남은 자리에 둔다.
export function planSeats(field, id, style, flip=false) {
  const p=PLANS.find(a=>a[0]===id);
  if (!p) return null;
  const seats=Array(9).fill(null);
  const units=field.filter(x=>!x.resting);
  const rank=x=>style(x)==='bruiser'?0:style(x)==='support'?3:style(x)==='skirm'||has(x,'fox')?1:2;
  units.sort((a,b)=>rank(a)-rank(b));
  const order=p[3].slice(0,units.length);
  const place=(x,i)=>{
    const n=order.splice(i,1)[0];
    seats[flip ? n + 2 - 2*(n%3) : n]=x.uid;
  };
  for (const x of units.filter(u=>style(u)==='support')) {
    place(x,order.indexOf(Math.max(...order)));
  }
  for (const x of units.filter(u=>style(u)!=='support')) place(x,0);
  for (const x of field.filter(u=>u.resting)) seats[seats.indexOf(null)]=x.uid;
  return seats;
}
export const SHAPE_TIP = {
  eo:'가운데 선봉이 먼저 밀어요', hak:'적이 들어오면 양 날개가 모여요',
  bang:'세 길이 서로 버텨 줘요', wing:'겹친 날개로 빠르게 돌파해요'
};
export const ORDERS = {
  press:['돌파','밀고 들어가 협공'], guard:['위치 사수','자리를 지키며 방어'],
  call:['지원 요청','친구 한 명 부르기'], back:['후퇴','다음 공격 피해 감소'],
  shift:['전군 이동','움직일 수 있는 전원'],
  seal:['샛굴 봉쇄','두더지 잠복 해제']
};
