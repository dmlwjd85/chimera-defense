// 덱 대결 선수표(2026-12-26): 열여섯 동물이 하늘섬에서 맡는 일. 연전의 능력치와는 따로 두며, 여기 값은 덱 대결에만 씀.
// job = 경험치를 얻는 일(사용자 2026-12-26 "탱커는 막은 양, 딜러는 때린 양, 서포터는 회복과 버프 양에 가중치")
// role = 싸움에서 하는 일: 이니시(먼저 걸기) · 지킴이(뒷줄 지키기) · 암살 · 포킹(멀리서 갉기) · 광역 · 지속 · 교란 · 치유 · 응원
// lane·fight·late·gank = 밴픽 막대(1~5). hp·atk·gap(초)·range·spd·arm(덜 아픔 %)
export const JOB = { tank: { name: '탱커', icon: '🛡', xp: '막은 만큼 커요' }, deal: { name: '딜러', icon: '⚔', xp: '때린 만큼 커요' }, aid: { name: '서포터', icon: '💚', xp: '도운 만큼 커요' } };
export const KIT = {
  bear: { job: 'tank', role: '이니시', hp: 2120, atk: 67, gap: 1.15, range: 52, spd: 72, arm: 22, lane: 3, fight: 5, late: 3, gank: 2,
    skill: { cd: 8, name: '으르렁', line: '둘레 적이 잠깐 곰만 노려요' }, ult: { name: '곰의 일갈', line: '넓은 도발과 우리 편 보호막' } },
  bison: { job: 'tank', role: '이니시', hp: 2150, atk: 74, gap: 1.2, range: 54, spd: 76, arm: 20, lane: 3, fight: 5, late: 2, gank: 4,
    skill: { cd: 9, name: '들이받기', line: '달려가 처음 부딪친 적을 밀어내요. 벼랑이면 떨어져요' }, ult: { name: '대돌진', line: '한 줄로 내달려 모두 날려요' } },
  bighorn: { job: 'tank', role: '지킴이', hp: 2190, atk: 68, gap: 1.15, range: 52, spd: 74, arm: 24, lane: 4, fight: 4, late: 3, gank: 2,
    skill: { cd: 8, name: '박치기', line: '우리 딜러에게 붙은 적을 튕겨 내요' }, ult: { name: '황금 방패 벽', line: '우리 편이 4초 동안 훨씬 덜 아파요' } },
  dog: { job: 'tank', role: '지킴이', hp: 1750, atk: 64, gap: 1.0, range: 50, spd: 86, arm: 18, lane: 3, fight: 3, late: 3, gank: 4,
    skill: { cd: 8, name: '지켜 줄게', line: '위험한 친구에게 달려가 보호막을 주고 적을 물어요' }, ult: { name: '세 머리 도발', line: '셋을 물어 붙잡고 약한 친구를 살려요' } },
  ant: { job: 'tank', role: '이니시', hp: 1760, atk: 66, gap: 0.95, range: 62, spd: 74, arm: 20, lane: 4, fight: 4, late: 4, gank: 2,
    skill: { cd: 7, name: '창 벽', line: '앞줄에 창을 세워 느리게 해요. 탑도 잘 부숴요' }, ult: { name: '미르미돈 창진', line: '둘레 적을 땅에 붙들어요' } },
  frog: { job: 'tank', role: '교란', hp: 1500, atk: 53, gap: 1.1, range: 90, spd: 78, arm: 16, lane: 3, fight: 4, late: 3, gank: 5,
    skill: { cd: 10, name: '혀 낚시', line: '멀리 있는 적을 낚아채 끌어와요' }, ult: { name: '방석 쾅', line: '뛰어내려 기절시키고 친구를 풀어 줘요' } },
  tiger: { job: 'deal', role: '암살', hp: 1480, atk: 104, gap: 0.95, range: 54, spd: 88, arm: 8, lane: 4, fight: 4, late: 3, gank: 5,
    skill: { cd: 8, name: '덮치기', line: '뛰어들어 크게 할퀴고, 쓰러뜨리면 바로 또 뛰어요' }, ult: { name: '산군의 포효', line: '세 번 할퀴고 적을 얼어붙게 해요' } },
  wolf: { job: 'deal', role: '암살', hp: 1360, atk: 93, gap: 0.8, range: 52, spd: 94, arm: 6, lane: 3, fight: 3, late: 4, gank: 5,
    skill: { cd: 8, name: '뒤 물기', line: '적 뒤로 돌아 물어요. 혼자 있는 적에게 더 아파요' }, ult: { name: '연속 베기', line: '하나를 다섯 번 베고 그동안 안 맞아요' } },
  eagle: { job: 'deal', role: '포킹', hp: 1040, atk: 70, gap: 1.15, range: 215, spd: 84, arm: 4, fly: 1, lane: 3, fight: 3, late: 4, gank: 4,
    skill: { cd: 8, name: '급강하', line: '약한 적을 찍고 하늘로 돌아와요. 다리 밖도 날아다녀요' }, ult: { name: '아퀼라의 낙뢰', line: '뒷줄 셋에게 번개를 떨어뜨려요' } },
  crow: { job: 'deal', role: '포킹', hp: 1020, atk: 67, gap: 1.05, range: 225, spd: 82, arm: 4, fly: 1, lane: 5, fight: 3, late: 3, gank: 2,
    skill: { cd: 6, name: '깃털 화살', line: '아주 멀리까지 꿰뚫어 갉아요' }, ult: { name: '태양 광선', line: '한 줄을 모두 태워요' } },
  fox: { job: 'deal', role: '광역', hp: 1100, atk: 67, gap: 1.1, range: 185, spd: 80, arm: 4, lane: 4, fight: 5, late: 4, gank: 2,
    skill: { cd: 7, name: '여우불', line: '불을 던져 여럿을 태우고 홀려요' }, ult: { name: '여우불 회오리', line: '모인 적을 통째로 휘감아 태워요' } },
  snake: { job: 'deal', role: '지속', hp: 1220, atk: 70, gap: 0.9, range: 150, spd: 74, arm: 8, lane: 3, fight: 4, late: 5, gank: 2,
    skill: { cd: 8, name: '독 웅덩이', line: '독을 깔아 느리고 아프게 해요' }, ult: { name: '돌 눈빛', line: '앞의 적을 돌로 굳혀요' } },
  monkey: { job: 'deal', role: '교란', hp: 1450, atk: 90, gap: 0.95, range: 80, spd: 90, arm: 8, lane: 3, fight: 3, late: 3, gank: 4,
    skill: { cd: 9, name: '분신술', line: '분신을 세워 놓고 몸을 숨겨요' }, ult: { name: '여의봉', line: '길게 내려쳐 줄줄이 기절시켜요' } },
  rabbit: { job: 'aid', role: '치유', hp: 1180, atk: 42, gap: 1.0, range: 150, spd: 92, arm: 8, lane: 3, fight: 4, late: 3, gank: 2,
    skill: { cd: 5.5, name: '달떡', line: '약한 친구에게 떡을 던져 살려요' }, ult: { name: '달 구멍', line: '적 셋을 구멍에 빠뜨리고 모두 회복해요' } },
  rooster: { job: 'aid', role: '치유', hp: 1260, atk: 54, gap: 1.0, range: 145, spd: 78, arm: 8, lane: 3, fight: 5, late: 4, gank: 1,
    skill: { cd: 8, name: '꼬끼오', line: '기절을 깨우고 친구들에게 보호막을 줘요' }, ult: { name: '새벽 치유', line: '모두를 4초 동안 계속 살려요' } },
  grasshopper: { job: 'aid', role: '응원', hp: 1020, atk: 45, gap: 0.9, range: 180, spd: 86, arm: 4, fly: 1, lane: 3, fight: 4, late: 5, gank: 3,
    skill: { cd: 8, name: '풍악', line: '친구들이 빨리 걷고 빨리 때려요' }, ult: { name: '축제 깃발', line: '5초 동안 우리 편이 훨씬 세져요' } },
};
export const SPECIES = Object.keys(KIT);
/** 앞에 서는가 */
export const FRONT = (id) => KIT[id].job === 'tank';
/** 뛰어드는가 */
export const DIVER = (id) => KIT[id].role === '암살';
export const RANGED = (id) => KIT[id].range > 120;

export const T = {                         // 한 판의 값
  dt: 0.05,
  warn1: 38, fall1: 45, warn2: 80, fall2: 87,   // 윗길·아랫길이 흔들리고 무너지는 때(초)
  orb: 50,                                  // 달빛 정령이 나오는 때
  heat: 135, heatPer: 0.022,                // 막판: 그 뒤로 1초마다 모두 세짐
  end: 300,                                 // 그래도 안 끝나면 진영 체력으로
  lv: [0, 330, 760, 1290, 1920, 2650],      // 성장 1~6. 6 = 영물로 깨어남(필살기)
  lvUp: 0.075, spirit: 1.10,                // 성장마다 힘·체력, 영물 보너스
  xp: { base: 2.2, own: 1, side: 0.25, tank: 0.62, deal: 0.72, aid: 1.15 },   // 제 일 × own, 다른 일 × side, 일마다 맞춤 배수
  meat: 430,                                // 🍖 하나의 경험치
  prey: 1.18, fear: 0.92,                   // 천적
  plan: 1.13,                               // 한타 작전 맞물림
  respawn: [8, 0.14],                       // 돌아오는 시간 = 8 + 지난 초 × 0.14
  tower: { top: 1500, mid: 1500, bot: 1500, atk: 95, gap: 0.9, range: 150 }, core: 1900,
};
