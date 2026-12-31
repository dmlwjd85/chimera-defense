// 스테이지마다 다른 보물의 이름과 힘의 모습(2026-12-30 "세갈래길 없어도 돼. 박진감 넘치는 한타를 위해서"). 그림은 tools/scenery/hanta_set.py.
// 규칙(상대의 발을 잠깐 붙잡고 느리게)은 어디서나 같고(config.gauntlet.hanta.prize), 그 땅의 것이 발을 붙잡음.
//  name 이름(모두 받침이 있어 '을') · u 우리가 차지했을 때 · e 빼앗겼을 때 · halo 아무도 안 가졌을 때의 빛 · bit 발밑에서 튀는 조각과 색 · off 풀릴 때 부서지는 조각의 색
export const LOOK = {
  'forest-1': { name: '숲의 씨앗', u: '덩굴이 적의 발을 감았어요', e: '우리 발이 덩굴에 감겼어요', halo: 0xa6f070, bit: ['leaf', 0x9ce060], off: 0x86c850 },
  'forest-2': { name: '달 연꽃', u: '물살이 적의 발을 잡았어요', e: '우리 발이 물살에 잡혔어요', halo: 0x8ff0f0, bit: ['bubble', 0x9fe8ff], off: 0x7fd8e8 },
  'forest-3': { name: '달의 돌', u: '달빛 서리가 적을 묶었어요', e: '우리 발에 서리가 내렸어요', halo: 0xbcd6ff, bit: ['snow', 0xd6e4ff], off: 0xc0d4f4 },
  'stage-4': { name: '해의 돌', u: '적의 발이 모래에 빠졌어요', e: '우리 발이 모래에 빠졌어요', halo: 0x7fe8dc, bit: ['puff', 0xf0cc86], off: 0xd8a860 },
  'stage-5': { name: '얼음 심장', u: '적의 발이 꽁꽁 얼었어요', e: '우리 발이 얼었어요', halo: 0x7fd8ff, bit: ['snow', 0xbfe6ff], off: 0xbfeaff },
  'stage-6': { name: '번개 구슬', u: '적의 발이 찌릿찌릿 굳었어요', e: '우리 발이 찌릿 굳었어요', halo: 0x9cc4ff, bit: ['spark', 0xd8e8ff], off: 0xaac8ff },
  'stage-7': { name: '불씨 알', u: '굳은 용암이 적을 붙잡았어요', e: '우리 발이 용암에 굳었어요', halo: 0xff9a50, bit: ['rise', 0xffa850], off: 0xc86a3c },
  'stage-8': { name: '빛버섯', u: '끈끈한 포자가 적을 잡았어요', e: '우리 발에 포자가 붙었어요', halo: 0x86f0b0, bit: ['bubble', 0x8cf0a8], off: 0x70d090 },
  'stage-9': { name: '넋불', u: '뼈다귀 손이 적을 붙잡았어요', e: '뼈다귀 손이 우리를 잡았어요', halo: 0x90f0e8, bit: ['puff', 0xa8f0e8], off: 0xe0e4dc },
  'stage-10': { name: '마계의 눈', u: '마계 가시가 적을 붙잡았어요', e: '우리 발이 가시에 걸렸어요', halo: 0xff6a78, bit: ['shard', 0xd04a68], off: 0xb03a58 },
  'stage-11': { name: '땅속 수정', u: '흙더미가 적의 발을 덮었어요', e: '우리 발이 흙에 묻혔어요', halo: 0x7fe4f4, bit: ['puff', 0xd0a878], off: 0xa88058 },
  'stage-12': { name: '불의 심장', u: '굳은 용암이 적을 붙잡았어요', e: '우리 발이 용암에 굳었어요', halo: 0xff7a48, bit: ['rise', 0xffa040], off: 0xc05a34 },
  'stage-13': { name: '심장 조각', u: '붉은 조각이 적을 붙잡았어요', e: '우리 발이 조각에 걸렸어요', halo: 0xff6a6a, bit: ['shard', 0xff6a60], off: 0xe04a50 },
};
export const lookOf = (id) => LOOK[id] ?? LOOK['stage-5'];

/** 화면 바로 앞을 스치는 큰 알갱이(stageDepth.js): n 개수 · v 빠르기[가로, 세로] · dot 모양(cross 눈송이 · bit 네모 · leaf 납작 · streak 빗줄기 · glow 깜박이는 빛) · c 색 · sway 흔들리는 폭 */
export const DRIFT = {
  'forest-1': { n: 7, v: [-38, 34], dot: 'leaf', c: [0xb8e070, 0xf0e890], sway: 40 },
  'forest-2': { n: 9, v: [-150, 760], dot: 'streak', c: [0xbfe8f4], sway: 0 },
  'forest-3': { n: 7, v: [-14, -10], dot: 'glow', c: [0xe6ff9a], sway: 34 },
  'stage-4': { n: 8, v: [-230, 26], dot: 'bit', c: [0xffe2a0, 0xf0bc70], sway: 12 },
  'stage-5': { n: 9, v: [-83, 158], dot: 'cross', c: [0xffffff], sway: 16 },
  'stage-6': { n: 10, v: [-240, 820], dot: 'streak', c: [0xc8ccf4], sway: 0 },
  'stage-7': { n: 9, v: [-26, -92], dot: 'bit', c: [0xffb050, 0xff7a34], sway: 26 },
  'stage-8': { n: 8, v: [-12, -26], dot: 'glow', c: [0x9cffb8, 0xd0ff9a], sway: 30 },
  'stage-9': { n: 6, v: [-22, -18], dot: 'glow', c: [0x9ff4ea], sway: 38 },
  'stage-10': { n: 8, v: [18, -60], dot: 'bit', c: [0xd890ff, 0xff7ac0], sway: 24 },
  'stage-11': { n: 7, v: [-10, 46], dot: 'bit', c: [0xd8b890, 0x9cdcf0], sway: 14 },
  'stage-12': { n: 10, v: [-20, -120], dot: 'bit', c: [0xffc058, 0xff6a34], sway: 24 },
  'stage-13': { n: 10, v: [24, -85], dot: 'glow', c: [0x78ffe0, 0xffdb79], sway: 28 },
};
