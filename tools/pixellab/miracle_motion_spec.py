# 기적 키메라(강이 다른 짝, recipes의 auto_<짝> cross) 53종 + 모든 키메라 필살기(ult) 동작 주문서 — 2026-12-11 사용자 "키메라 모션 필요한거 픽셀랩으로 시작해줘"
# 원화: 지금 게임에 쓰는 정지 그림(public/assets/dot/auto_<짝>.png의 대기 장)을 첫 장으로 → PixelLab이 몸 전체를 다시 그림(잘라 붙이기·늘리기·사이 장 합성 없음)
# 몸(look) = 모양을 가진 동물, 색·부위(tintOf) = 다른 동물. 문장에 효과 이름(불꽃·연기·자국)을 넣지 않음(오히려 그림)
COMMON = ("Side view facing right. Same character, same colors, same size and proportions in every frame; "
          "feet stay on the same ground line unless jumping. No projectiles, no effects, no background, no props added. "
          "Nothing floats above or around the body: no steam, smoke, sparkles, swoosh or motion lines. "
          "Plain body animation only, with no visual effects drawn.")

BODY = {   # 몸 동물: (몸 설명, 기본1, 강타, 기술(속성), 필살기 마무리 한 방)
 'bear': ('a chibi black bear', 'swipes forward with a heavy front paw, then returns to the start pose', 'rears up on its hind legs and slams down with both front paws, then returns to the start pose', 'stomps the ground with both front paws and roars with its mouth wide open, then returns to the start pose', 'slams both front paws down on the ground with all its weight'),
 'tiger': ('a chibi orange striped tiger', 'swipes forward with a striped front paw, then returns to the start pose', 'crouches, pounces forward and slams down with both front paws, then steps back to the start pose', 'puffs out its chest and roars proudly, tail held high, then returns to the start pose', 'pounces down claws first'),
 'fox': ('a chibi orange fox', 'pounces a little forward and swipes with a front paw, then returns to the start pose', 'leaps forward and bites hard, then lands back in the start pose', 'swishes its fluffy tail around itself with a sly grin, then returns to the start pose', 'dives down biting'),
 'rabbit': ('a chibi white rabbit', 'hops forward and kicks with a hind foot, then hops back to the start pose', 'jumps up high and stomps down with both hind feet, then returns to the start pose', 'thumps a hind foot on the ground three times fast, ears straight up, then returns to the start pose', 'stomps down with both hind feet'),
 'wolf': ('a chibi grey wolf', 'lunges forward and bites, then returns to the start pose', 'charges forward and slashes with both front claws, then steps back to the start pose', 'sits, raises its head and howls with its mouth open, then returns to the start pose', 'lands with a double claw slash'),
 'bighorn': ('a chibi woolly bighorn sheep with curled horns', 'lowers its head and butts forward with its curled horns, then steps back to the start pose', 'paws the ground, charges forward and rams hard with its horns, then steps back to the start pose', 'stamps its front hooves and shakes its head, then returns to the start pose', 'rams down head first with its horns'),
 'bison': ('a chibi shaggy brown bison', 'lowers its head and butts forward with its horns, then steps back to the start pose', 'paws the ground and charges forward in a heavy ram, then steps back to the start pose', 'snorts, shakes its shaggy mane and stomps, then returns to the start pose', 'crashes down in a heavy charge'),
 'dog': ('a chibi orange shiba dog', 'lunges forward and bites, then returns to the start pose', 'charges forward and tackles with its shoulder, then steps back to the start pose', 'barks happily twice, tail wagging hard, then returns to the start pose', 'tackles down with its whole body'),
 'crow': ('a chibi black crow', 'pecks forward hard with its beak, then returns to the start pose', 'flaps its wings, hops up and kicks forward with both clawed feet, then lands back in the start pose', 'spreads its wings wide and caws loudly with its beak open, then folds back to the start pose', 'dives down talons first'),
 'eagle': ('a chibi bald eagle', 'snaps forward with its hooked beak, then returns to the start pose', 'spreads its wings, hops up and strikes down with its talons, then folds back to the start pose', 'spreads its wings wide and screeches with its beak open, then folds back to the start pose', 'dives down talons first'),
 'rooster': ('a chibi red rooster', 'pecks forward hard with its beak, then returns to the start pose', 'flaps its wings, jumps and kicks forward with its spurs, then lands back in the start pose', 'puffs up its chest, flaps its wings and crows loudly with its beak wide open, then returns to the start pose', 'kicks down with both spurred feet'),
 'frog': ('a chibi green frog', 'opens its mouth and flicks its tongue straight forward in a short line, then pulls it back in, back to the start pose', 'crouches, leaps forward and belly-flops down, then hops back to the start pose', 'puffs out its throat sac and croaks, then returns to the start pose', 'belly-flops down with all its weight'),
 'ant': ('a chibi red ant', 'bites forward with its big jaws, then returns to the start pose', 'rears up on its back legs and drums down with its front legs, then returns to the start pose', 'waves its antennae and clacks its jaws, then returns to the start pose', 'drums down hard with its front legs'),
 'grasshopper': ('a chibi green grasshopper', 'kicks forward with one long hind leg, then returns to the start pose', 'leaps forward and kicks with both hind legs, then lands back in the start pose', 'rubs its hind legs together to chirp, wings trembling, then returns to the start pose', 'kicks down with both long hind legs'),
 'snake': ('a chibi dark teal serpent with a gold belly and no legs', 'pulls its head back and snaps its head forward with the mouth open a little, then returns to the start pose', 'rears up tall and strikes forward twice quickly with its fangs out, then returns to the start pose', 'rises up tall and glares forward with wide open staring eyes, holding the stare, then returns to the start pose', 'strikes down fangs first'),
 'monkey': ('a chibi brown monkey', 'swings one long arm forward in a punch, then returns to the start pose', 'jumps up and smashes down with both long arms, then returns to the start pose', 'pounds its chest with both fists happily, then returns to the start pose', 'smashes down with both fists'),
}
PART = {   # 섞인 동물이 더하는 부위
 'bear': 'a heavy black bear build', 'tiger': 'orange tiger stripes', 'fox': 'a fluffy orange fox tail', 'rabbit': 'long rabbit ears',
 'wolf': 'grey wolf fur', 'bighorn': 'curled ram horns and woolly fleece', 'bison': 'a shaggy bison mane and short horns', 'dog': 'a shiba dog face',
 'crow': 'black crow wings', 'eagle': 'eagle wings and a white eagle head', 'rooster': 'a red rooster comb and green rooster tail feathers',
 'frog': 'green frog skin and webbed frog feet', 'ant': 'red ant armor, antennae and a round ant abdomen', 'grasshopper': 'green grasshopper wings and antennae', 'monkey': 'a curly monkey tail', 'snake': 'small dark teal snakes growing from its body (snake hair, snake tail or snake horns exactly as in the first frame, the little snakes only sway gently and stay the same size)',
}
FLY_BODY = {'crow', 'eagle'}


def who(look, tint):
    return f'{BODY[look][0]} chimera with {PART[tint]}'


def action(look, tint, m):
    w, a1, a2, el, fin = (who(look, tint), *BODY[look][1:])
    if m == 'idle': t = f'{w} standing still and breathing calmly, eyes blink once'
    elif m == 'walk': t = f'{w} walking forward with a steady gait' + (', calm face, mouth closed, the little snakes stay still' if tint == 'snake' else '')   # 뱀 키메라: 걷다가 머리 위에 김·자국이 그려져서 덧붙임(2026-12-13)
    elif m == 'a1': t = f'{w} {a1}'
    elif m == 'a2': t = f'{w} {a2}'
    elif m == 'el': t = f'{w} {el}'
    elif m == 'ult': t = ult_action(w, fin)
    elif m == 'hit': t = f'{w} flinches backward with a pained squint, then recovers to the start pose'
    else: t = f'{w} gets knocked out: legs give way, ends lying flat on its side, eyes shut, completely still'
    return t + '. ' + COMMON


def ult_action(w, fin):
    """필살기(16장): 모으기(움츠림) → 솟구침 → 덮치며 내려앉기 → 당당한 자세. 한 동작이 한 뜻(모아서·터뜨리고·버팀)
    2026-12-12 검수: '한 방(strike)'·'힘(power)'을 쓰면 PixelLab이 흰 휘두름 자국·고리를 덧그려서 몸 동작 말로만 씀"""
    return (f'{w} crouches down low with a determined face, springs up into a high jump, '
            f'comes down pouncing onto the ground in front of it, then stands up tall and proud. '
            'Plain body animation only, with no visual effects drawn')


FRAMES = {'idle': 4, 'walk': 8, 'a1': 8, 'a2': 8, 'el': 8, 'ult': 16, 'hit': 4, 'down': 8}
LAST = {'idle', 'walk'}
MOTIONS = ['idle', 'walk', 'a1', 'a2', 'el', 'ult', 'hit', 'down']
