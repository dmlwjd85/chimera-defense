// The order of the two animals is intentional. The first leads, the other
// catches up on contact. Key, lead/finish footwork, normal and ultimate.
export const breeds = {
 B:'bear',T:'tiger',F:'fox',R:'rabbit',C:'rooster',K:'crow',O:'bison',W:'wolf',
 E:'eagle',H:'bighorn',A:'frog',G:'grasshopper',I:'ant',D:'dog',M:'monkey',S:'snake',
};
const aliases = {
 bear_tiger:'bear_tiger', bighorn_wolf:'wolf_in_sheep', bighorn_rabbit:'jackalope',
 crow_eagle:'thunderbird', eagle_rooster:'phoenix', crow_fox:'cheese_thief', bison_frog:'bullfrog',
};
// Footwork: brace, pounce, feint, vault, whirl, soar, charge, snap,
// plunge, rear, spring, dance, march, counter, tumble, weave.
const verses = `
BB bj 쑥잎손바닥|신단수의 품
TT pv 산발톱|태백산 포효
FF fw 불꽃속임수|아홉 꼬리의 밤
RR vk 달절구|보름달 방아
CC ww 볏차기|동틀 녘의 합창
KK ss 검은깃|세 발의 흑일식
OO cq 청동어깨|푸른 들판의 쇄도
WW np 서리송곳니|달을 삼킨 울음
EE oo 전광급강하|하늘을 가르는 벼락
HH jj 금양각|황금 산맥
AA kk 물갈퀴찍기|금빛 연못의 왕
GG dd 울림차기|천 개의 현
II mq 방진찌르기|붉은 군단 진격
DD qq 화염반격|세 머리의 문지기
MM tt 구름봉|여의봉 분신난무
SS us 역린물기|여의주 승천
BT bp 곰발톱|산을 쪼개는 두 발
HW jn 양털반격|털옷 속의 만월
RH vj 도약뿔|달의 나선뿔
KE so 검은뇌광|먹구름의 왕관
CE wo 불깃차기|불사조의 낙일
FB fb 꾀돌이손|불씨 품은 곰
BR bk 깡충손바닥|달토끼의 산울림
BO jc 졸음밀기|깨어난 대지
WB nb 보름할퀴기|큰곰자리의 밤
HB jb 모서리치기|바위뿔 산성
DB qb 멍발치기|수호수의 맹세
MB tb 취권돌리기|휘청이는 봉우리
FT fp 여우그림자|범의 위세
RT vp 토끼발톱|달빛 범도약
OT cp 칡줄돌파|줄무늬 폭주
TW pn 쌍송곳니|두 맹수의 합창
HT jp 백옥뿔|백택의 심판
DT qp 범발막기|맹견의 호령
MT tp 가지타기|숲 꼭대기 급습
RF vf 귀끝스침|귓속의 여우불
FO fc 꼬리충격|불씨의 행진
WF nf 헛물기|달그림자 유인
FH fj 포도탄|황혼의 포도송이
FD fq 슬쩍할퀴기|꼬리 아홉 수호진
MF tf 장난불|도깨비 재주
RO vc 널뛰기|보름달 굴리기
RW vn 위장발차기|달나라 늑대
DR qv 펄럭귀|달빛 구조대
MR tv 절구돌리기|구름 방아
CK ws 새벽부리|한낮의 검은 해
WO nc 초원송곳니|울부짖는 들판
OH cj 쌍뿔받기|쌍봉의 균열
DO qc 산책돌진|멈추지 않는 발자국
MO tc 껍질미끄럼|바나나 회오리
DW qn 사냥맞물기|무리의 맹세
MW tn 손뼉치기|늑대의 박수
HD jq 해태뿔|재앙을 막는 불꽃
MH tj 곡예받기|봉 위의 산양
AS ku 혀채찍|비늘 연못의 함정
IG md 더듬이찌르기|풀숲 행진곡
DM qt 견제손|등 맞댄 앙숙
KF sf 낚아채기|황금 치즈 탈출
AO kc 물결돌진|늪지 대폭주
CB wb 볏손바닥|우렁찬 새벽
KB sb 반짝내리기|흑요석 둥지
BE bo 날개곰발|하늘에서 온 산
AB kb 개굴장타|연꽃 봉우리
GB db 풀잎손|산울림 소나타
IB mb 쇠씹기|철을 먹는 짐승
BS bu 갈기독격|산왕의 독사굴
TC pw 새벽발톱|범의 일출
TK ps 먹빛할퀴기|검은 숲의 포효
ET op 날개발톱|천공의 사냥터
AT kp 뛰는줄무늬|늪의 호랑이
GT dp 피리발톱|호랑이 춤사위
IT mp 일꾼발톱|줄무늬 선봉대
TS pu 비늘갈퀴|이무기의 산맥
CF wf 볏불장난|여우가 부른 아침
EF of 하늘꼬리|푸른 불의 활공
FA fk 개굴불씨|안개 속 연꽃불
GF df 나비불|아홉 나비의 꿈
IF mf 불씨운반|여우굴의 불꽃길
FS fu 독불깨물기|석화의 아홉 시선
CR wv 새벽뒷발|해와 달의 교차
KR sv 망토스침|그믐달 낙하
ER ov 날개도약|하늘의 달토끼
AR kv 폴짝찍기|달을 튀긴 연못
GR dv 엇박차기|달밤의 풀피리
IR mv 당근찌르기|굴속의 달맞이
RS vu 뱀귀채찍|초승달 독니
CO wc 새벽박차|해돋이 쇄도
CW wn 볏송곳니|새벽 늑대의 노래
CH wj 뿔볏회전|새벽의 금양각
AC kw 개굴박차|연못의 첫 햇살
GC dw 풀잎박차|여명의 오케스트라
IC mw 일출찌르기|동틀 녘의 군단
DC qw 아침경계|해를 지키는 개
MC tw 깃털재주|구름 위의 아침
CS wu 독볏쪼기|코카트리스의 눈
OK cs 검은질주|먹구름 들이받기
KW sn 그림자부리|검은 달의 사냥
KH sj 흑깃박치기|밤하늘의 나팔
KA sk 깃털물방울|검은 연못의 소용돌이
KG sd 까악화음|한밤의 독창
IK ms 반짝찌르기|보석을 나르는 밤
DK qs 부리막기|까마귀 파수대
KM st 잔꾀부리|검은 구름 재주
KS su 살모깃|까마귀의 독무
EO oc 사자날개|그리핀의 천둥발
OG cd 발굽박자|벌판의 북소리
IO mc 황소턱|대군의 발구름
OS cu 독뿔쐐기|땅을 감는 비늘
EW on 날개물기|창공의 늑대 떼
WA nk 이슬물기|달빛 연못의 울음
GW dn 늑대가락|달밤의 고음
IW mn 줄지어물기|은빛 사냥대
WS nu 갈기독니|달을 감는 두 뱀
EH oj 구름뿔|뇌운을 여는 산양
EA ok 물수리찍기|낙뢰의 물보라
EG od 날갯박자|하늘의 현악단
IE mo 비행찌르기|번개 날개 편대
ED oq 활공엄호|하늘의 파수견
EM ot 황금낙하|가루다의 광륜
SE uo 깃비늘|칠색 폭풍의 용
AH kj 뿔물방울|산을 뛰어넘는 파도
GH dj 울림뿔|목동의 피리
IH mj 더듬뿔|뿔의 방진
SH uj 나선감기|황금 똬리 결계
GA dk 물장구|연잎 합주
IA mk 물가행군|수련잎 대열
DA qk 물보라방패|개울 수호대
MA tk 물수제비|연꽃 구름타기
DG qd 꼬리장단|경비대 행진곡
MG td 공중박수|구름 악단
SG ud 방울독니|독사의 자장가
DI qm 엄호찌르기|여왕의 근위대
MI tm 실타래손|아난시의 별그물
SI um 집게독니|철갑 뱀의 진군
DS qu 꼬리반격|쌍두 비늘수호
MS tu 뱀머리재주|천 갈래 봉인
`;

export const repertoire = {};
for (const line of verses.trim().split('\n')) {
  const [pair, gait, ...text]=line.split(' ');
  const [a,b]=pair, [normal,ultimate]=text.join(' ').split('|');
  const slug=[breeds[a],breeds[b]].sort().join('_');
  const id=a===b ? breeds[a]+'_spirit' : aliases[slug] ?? 'auto_'+slug;
  repertoire[id]={id,pair,gait,normal,ultimate,a,b};
}
export const formKey = u=>u?.stage==='spirit' ? u.speciesId+'_spirit' : u?.speciesId;

// Each stance has a different centre of gravity and contact beat.
// Contact fraction, backswing, reach, height, pitch, follow-through.
const step = {
  b:[.53,7,4,3,5,1], p:[.47,5,12,13,9,4], f:[.56,11,6,4,-5,-3],
  v:[.54,4,7,18,-10,5], w:[.45,4,5,9,8,-4], s:[.50,7,5,15,-4,3],
  c:[.61,8,14,3,7,5], n:[.39,5,9,6,6,-6], o:[.57,5,10,19,12,3],
  j:[.64,4,5,13,-8,4], k:[.60,7,7,17,6,7], d:[.44,6,5,7,-7,2],
  m:[.48,3,12,4,3,1], q:[.58,10,6,3,-4,-4], t:[.51,6,8,15,12,-2],
  u:[.55,8,10,5,-5,6],
};
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));

export function gesture(form,time,hit,big,second=false) {
  let [a,b]=form.gait;
  if(!!big!==!!second)[a,b]=[b,a];
  const [,back,reach,lift,tilt,drag]=step[a], partner=step[b];
  const t=clamp(time/hit), out=clamp((time-hit)/(1-hit));
  const wind=Math.sin(Math.PI*smooth(t/.67)), land=smooth((t-.45)/.55)*(1-smooth(out));
  const hang=Math.sin(Math.PI*smooth((time/hit-.22)/(a==='v'||a==='s'?1.14:.78)));
  const follow=Math.sin(Math.PI*smooth(out)), gain=big?1:.58;
  const beats=a==='d'||a==='m'?Math.sin(t*4*Math.PI)*wind:0;
  return {
    dx:Math.round(gain*(reach*land-back*wind+partner[5]*follow+4*beats)),
    dy:Math.round(gain*(3*wind-lift*hang+drag*land-partner[3]*follow*.38-3*Math.abs(beats))),
    rotation:gain*(tilt*(land-.75*wind)-partner[4]*follow*.6)*Math.PI/180,
  };
}

// Build poses from the character's own cells. The charge, contact and exit
// use separate tracks. Preserve the original two bespoke full-length clips.
export function animateForm(inst) {
  const f=repertoire[inst.dot.species];
  inst.form=null;
  if (!f || !inst.dot.rects || !inst.set.attack) return;
  inst.form=f;
  if (inst.dot.alive) return;      // 살아 있는 도트는 제 동작의 박자를 그대로 씀
  const set=inst.set;
  for(const key of ['attack','attack2','ult']) {
    const raw=set[key] ?? (key==='ult' ? set.skill : null) ?? set.attack;
    const big=key==='ult', second=key==='attack2';
    const source=raw.frames;
    const [lead,end]=big||second?[...f.gait].reverse():f.gait;
    const origAt=raw.events?.find(e=>e[1]==='hit' || e[1]==='cast')?.[0];
    const duration=raw.durs.reduce((sum,d)=>sum+d,0);
    let idx=0, elapsed=0;
    while (idx<source.length-1 && elapsed+raw.durs[idx]<=(origAt ?? duration*.46)+1e-6)elapsed+=raw.durs[idx++];
    const pivot=Math.max(1,idx);
    const count=big?25:second?15:13;
    const peak=big?12:Math.round(count*step[lead][0]);
    const length=big?1:Math.min(.78,Math.max(.49,duration))*(.89+.2*step[end][0]);
    const hit=big?.48:Math.max(.16,Math.min(.35,(origAt??length*.44)*(.7+.58*step[lead][0])));
    const cells=[],durs=[];
    const prep=big ? set.skill??set.attack2 : ['m','c','p','v','s','o'].includes(lead)?set.move:null;
    for(let i=0;i<count;i++){
      const before=i<peak, u=before?i/peak:(i-peak)/(count-peak-1);
      const power=before?step[lead][0]*2.35:.47+step[end][0]*.82;
      const pos=before?pivot*u**power:pivot+(source.length-1-pivot)*u**power;
      const leadFrames=big?4:2;
      if(i<leadFrames && prep && prep.frames.length>1){
        cells.push(prep.frames[Math.floor(i*(prep.frames.length-1)/leadFrames*.63)]);
      }else cells.push(source[Math.min(source.length-1,Math.round(pos))]);
      durs.push(before?hit/peak:(length-hit)/(count-peak));
    }
    const custom=big && ['fox_spirit','tiger_spirit'].includes(f.id);
    inst.anims[key]=custom?{...raw,form:f,big,second,beat:.48}:
      {frames:cells,durs,form:f,big,second,beat:hit/length,events:[[hit,'hit']]};
  }
}
