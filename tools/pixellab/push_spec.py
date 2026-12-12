# 힘싸움 밀기 동작(push) 주문서 — 2026-12-13 사용자 "힘싸움은 스모처럼 서로 밀어내기 대결로. 머리가 강한 캐릭터는 머리로 박치기나 밀기,
#   두 발로 일어설 수 있는 캐릭터는 앞발로 서서 밀기 … 이기는 쪽은 아주 조금씩 걸어서 밀어내고, 밀리는 쪽은 버틴 상태로 먼지 일으키면서 밀리기"
# 탱커 6종 × 4단계. 반복 동작(끝 장 = 첫 장). 이기는 쪽은 이 동작을 천천히 돌리고, 밀리는 쪽은 가장 낮게 버틴 장에서 멈춤(코드).
# 효과 이름은 쓰지 않는다(쓰면 PixelLab이 그림).
from motion_spec import SPECIES, CANVAS
HEAD = ['bison', 'bighorn', 'ant']        # 머리로 박고 밂
PAWS = ['bear', 'dog', 'frog']            # 뒷발로 서서 앞발로 밂
STAGES = ['baby', 'teen', 'adult', 'myth']
FRAMES = 8
COMMON = ("Side view facing right. Same character, same colors, same size and proportions in every frame; feet stay on the same ground line. "
          "No projectiles, no background, no props added. Nothing is drawn in front of it. Plain body animation only, with no visual effects drawn.")
T = {
    'head': '{who} lowers its head and shoves forward with its forehead like a sumo wrestler, body leaning far forward, back legs digging in, taking tiny slow steps while straining with a determined face',
    # 2026-12-13 사용자 "옆으로 서서 두 손으로 밀어야지": 옆모습으로 일어서서 두 팔을 앞으로 곧게 뻗어 손바닥으로 밂
    'paws': '{who} stands up tall on its hind legs in side profile and pushes with both arms stretched straight out in front at chest height, both palms flat pressing forward like a sumo wrestler, body leaning forward, taking tiny slow steps while straining with a determined face',
    'upright': '{who} in side profile pushes with both arms stretched straight out in front at chest height, both palms flat pressing forward like a sumo wrestler, body leaning far forward with knees bent, taking tiny slow steps while straining with a determined face',
    'upright_head': '{who} in side profile bends forward at the waist and rams forward with its lowered head and both hands pressing forward like a sumo wrestler, body leaning far forward with knees bent, taking tiny slow steps while straining with a determined face',
}
def kind(sp, st): return ('upright_head' if sp in HEAD else 'upright') if st == 'myth' else ('head' if sp in HEAD else 'paws')
def action(sp, st): return T[kind(sp, st)].format(who=SPECIES[sp]['who'][st]) + '. ' + COMMON
def jobs(): return [(sp, st) for sp in HEAD + PAWS for st in STAGES]
