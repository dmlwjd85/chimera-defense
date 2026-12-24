# 우두머리 동작 표(2026-12-24 사용자 "실제 동물들의 움직임을 반영하되 더 크고 강하게 과장 · 다른 동물에 전부 반영할 예정이니 구조를 잘 짜줘").
# 동물 하나 = 한 묶음. 새 동물은 여기만 채우면 alpha.py(주문·사이 그림·레시피) → build_pixellab_motions.py → 게임 이펙트까지 이어짐.
#   real : 실제 그 동물이 우두머리 다툼에서 하는 짓(그림·이펙트의 근거)
#   who  : 단계별 생김새 한 줄
#   a1   : 기본 공격(짧고 묵직) · a2 : 강타(크게 뛰거나 온몸으로) · stagger : 세게 맞았을 때
#   fx   : 닿는 순간 이펙트 모양(src/scenes/alphaFx.js) claw 발톱 · bite 물기 · horn 뿔 들이받기 · kick 차기 · peck 부리 · slam 내려찍기 · grab 붙잡기
#   weight : 몸무게감 0.6(가벼움: 멈칫 짧게)~1.4(무거움: 땅이 울림)
#
# 주문 글 요령(호랑이로 확인): 실제 싸움 자세를 순서대로 적기 · "앞다리는 짧고 두툼한 길이 그대로"(안 적으면 고무팔) ·
#   '높이 치켜든다'·'맞는다(struck)' 금지(빛·불꽃·별이 붙음) → 몸이 어떻게 움직이는지로만 적기 · 끝은 늘 '처음 자세로 돌아옴'
BACK = 'and returns to the start pose'
H = {
 'tiger': {'real': '뒷발로 일어서서 서로 앞발로 후려치고, 낮게 웅크렸다 덮쳐 목덜미를 묾', 'weight': 1.15,
   'who': {'adult': 'a big chibi tiger on four legs with a large head and thick paws'},
   'a1': ('claw', f'stands up on its hind legs with an arched back and open snarling jaws, slaps forward with one thick front paw and then with the other thick front paw, falls forward onto all four paws with its whole weight, {BACK}. The front legs stay short and thick'),
   'a2': ('bite', f'crouches very low with its shoulders down and tail up, then leaps far forward through the air with both front paws spread wide and its jaws wide open, slams down on its front paws biting hard, shakes its head, {BACK}')},
 'bear': {'real': '뒷발로 서서 맞붙어 밀고, 앞발로 위에서 내려치고, 목을 물고 흔듦', 'weight': 1.35,
   'who': {'adult': 'a big chibi brown bear on four legs with a large head and thick paws'},
   'a1': ('claw', f'rises onto its hind legs with its chest out and jaws open, swings one thick front paw in a heavy downward slap, drops onto all fours with its whole weight, {BACK}. The front legs stay short and thick'),
   'a2': ('slam', f'stands fully upright on its hind legs with both thick arms open wide and jaws roaring, then falls forward like a tree and slams both front paws into the ground, {BACK}. The front legs stay short and thick')},
 'bison': {'real': '머리를 낮추고 앞발로 땅을 긁다가 돌진해 이마로 부딪치고, 뿔로 걸어 올림', 'weight': 1.4,
   'who': {'adult': 'a big chibi bison on four legs with a huge shaggy head and short horns'},
   'a1': ('horn', f'scrapes the ground with one front hoof with its head low, lunges forward driving its forehead in, then hooks its horns sharply upward tossing its head, {BACK}'),
   'a2': ('horn', f'lowers its head to the ground with its shoulders bunched and tail raised, charges far forward in a heavy gallop leap, rams with its forehead, lifts its front hooves off the ground and stomps down, {BACK}')},
 'bighorn': {'real': '뒷발로 일어섰다가 앞으로 떨어지며 온 체중으로 박치기', 'weight': 1.2,
   'who': {'adult': 'a chibi bighorn ram on four legs with huge curled horns'},
   'a1': ('horn', f'tucks its chin with its horns forward, springs forward and butts with its curled horns, bounces back a step, {BACK}'),
   'a2': ('horn', f'rears up tall on its hind legs with its front hooves tucked, tips forward with its horns pointed down and falls onto the target horns first with its whole weight, lands on its front hooves, shakes its head, {BACK}')},
 'wolf': {'real': '입을 벌리고 주둥이로 맞붙다가, 뛰어들어 목덜미를 물고 흔듦', 'weight': 1.0,
   'who': {'adult': 'a chibi gray wolf on four legs with a thick mane and a bushy tail'},
   'a1': ('bite', f'lowers its head with bared teeth and raised hackles, lunges forward snapping its jaws twice left and right, hops back, {BACK}'),
   'a2': ('bite', f'crouches with its hackles up, leaps forward with its jaws wide open, clamps its jaws shut and shakes its whole head and neck violently from side to side, {BACK}')},
 'dog': {'real': '뒷발로 서서 앞발로 껴안듯 맞붙고, 물고 세차게 흔듦', 'weight': 0.95,
   'who': {'adult': 'a chibi dog on four legs with a big head and thick paws'},
   'a1': ('bite', f'plants its front paws wide, barks with its whole body bouncing forward, then snaps its jaws forward, {BACK}'),
   'a2': ('bite', f'rises onto its hind legs pushing forward with both front paws, drops down biting with wide jaws and shakes its head hard from side to side, {BACK}. The front legs stay short and thick')},
 'fox': {'real': '뒷발로 서서 입을 벌린 채 앞발로 밀고, 높이 솟았다가 머리부터 내리꽂힘(눈밭 사냥)', 'weight': 0.8,
   'who': {'adult': 'a chibi orange fox on four legs with a huge bushy tail'},
   'a1': ('claw', f'rises onto its hind legs with its mouth gaping open and ears back, pushes and scratches quickly with both small front paws, drops down, {BACK}. The front legs stay short'),
   'a2': ('bite', f'crouches still with its tail low, springs very high up in a steep arc with its back curved, dives down head first with its front paws together and its jaws open, {BACK}')},
 'monkey': {'real': '땅을 내리치며 겁을 주고, 달려들어 두 손으로 움켜쥐고 묾', 'weight': 0.85,
   'who': {'adult': 'a chibi monkey with a long tail'},
   'a1': ('grab', f'slaps the ground with one hand baring its teeth, then swings its other arm in a wide hook slap forward, {BACK}. The arms keep their length'),
   'a2': ('slam', f'jumps up high with both fists together over its shoulders, comes down hammering both fists into the ground in front, bounces up, {BACK}. The arms keep their length')},
 'rabbit': {'real': '산토끼는 뒷발로 서서 앞발로 권투하고, 등을 돌려 뒷발로 걷어참', 'weight': 0.7,
   'who': {'adult': 'a chibi rabbit with long ears and big hind feet'},
   'a1': ('kick', f'stands up tall on its big hind feet and boxes forward very fast with both short front paws, ears flying back, drops down, {BACK}'),
   'a2': ('kick', f'thumps the ground, leaps up high twisting in the air and kicks far forward with both big hind feet together, lands, {BACK}')},
 'rooster': {'real': '목털을 세우고 마주 보다가, 날개를 치며 뛰어올라 두 발 며느리발톱으로 참', 'weight': 0.75,
   'who': {'adult': 'a chibi rooster with a red comb and long tail feathers'},
   'a1': ('peck', f'puffs up its neck feathers with its head low, then drives its beak forward in two quick hard pecks, {BACK}'),
   'a2': ('kick', f'puffs up its neck feathers, beats both wings and jumps high, kicks far forward with both spurred feet, lands flapping, {BACK}')},
 'crow': {'real': '위에서 내리꽂히며 부리로 찍고 발톱으로 할큄', 'weight': 0.65,
   'who': {'adult': 'a chibi black crow with big wings'},
   'a1': ('peck', f'pulls its head far back with its wings half open, stabs its thick beak forward and down twice, {BACK}'),
   'a2': ('claw', f'flaps up high with its wings spread wide, folds them and dives forward, strikes with both feet stretched out in front, flaps back, {BACK}')},
 'eagle': {'real': '날개를 접고 내리꽂혀 발톱으로 움켜쥠. 하늘에서 서로 발톱을 맞잡고 돌기도 함', 'weight': 1.0,
   'who': {'adult': 'a chibi golden eagle with huge wings'},
   'a1': ('claw', f'spreads its huge wings wide, beats them once and rakes forward with both open talons, {BACK}'),
   'a2': ('claw', f'rises high with its wings fully spread, folds them tight and drops forward in a steep dive, brakes with wide wings and slams both talons forward, beats its wings, {BACK}')},
 'frog': {'real': '몸을 부풀리고 뛰어들어 온몸으로 밀치고 껴안아 넘김', 'weight': 0.8,
   'who': {'adult': 'a big chibi green frog'},
   'a1': ('slam', f'puffs up its throat and body very big, hops forward and shoves with its whole chest and both front hands, {BACK}'),
   'a2': ('slam', f'squeezes down flat, springs very high with its long hind legs fully stretched, comes down belly first and flattens on landing, bounces up, {BACK}')},
 'grasshopper': {'real': '긴 뒷다리로 걷어차고, 튀어 올라 온몸으로 부딪침', 'weight': 0.65,
   'who': {'adult': 'a chibi green grasshopper with long hind legs and wings'},
   'a1': ('kick', f'braces on its front legs, swings its long hind legs up and kicks forward over its body, {BACK}'),
   'a2': ('kick', f'folds its long hind legs tight, shoots up and forward with its wings buzzing open, crashes in feet first, lands, {BACK}')},
 'ant': {'real': '큰턱을 쫙 벌려 겁을 주고, 물어 들어 올려 던짐', 'weight': 0.7,
   'who': {'adult': 'a chibi red ant with big jaws and antennae'},
   'a1': ('bite', f'opens its big jaws very wide with its antennae back, lunges forward and snaps them shut, {BACK}'),
   'a2': ('grab', f'rears up on its hind legs with its big jaws wide open, clamps them shut in front, heaves its head up and back in a throwing motion, {BACK}')},
 'snake': {'real': '몸을 S자로 당겼다 찌르듯 물고, 수컷끼리는 몸을 세워 감아 눌러 넘김', 'weight': 1.05,
   'who': {'adult': 'a chibi serpent with a thick body'},
   'a1': ('bite', f'pulls its neck back into a tight S curve with its mouth closed, strikes far forward in a straight line with its jaws wide open, snaps back, {BACK}'),
   'a2': ('slam', f'raises the front half of its thick body very high swaying, bends over and whips its body down flat in front with its whole weight, coils back up, {BACK}')},
}
# 세게 맞았을 때(모두 같음). '맞는다'고 쓰면 별·불꽃이 붙어서 몸짓으로만
STAGGER = f'jerks backward: its head snaps back and up with eyes squeezed shut and teeth clenched, its chest and front feet lift off the ground, its body slides backward leaning on its bent hind legs, then it drops back down {BACK}'
KEEP = ('Side view facing right. Big exaggerated powerful poses with stretch and weight, clear strong silhouette. Same character, same markings, same colors, same head size in every frame. '
        "Only the character's own body moves: no effect lines, no motion trails, no claw marks, no swooshes, no flashes, no dust, no background, no props.")
# 사이 그림: 앞뒤 장을 다 주므로 무슨 동작의 중간인지만
TWEEN = {'idle': 'breathing calmly, a very small smooth movement between two close poses', 'walk': 'walking forward, one smooth part of a single step',
         'hit': 'flinching, one smooth part of the flinch', 'down': 'falling down onto the ground, one smooth part of the fall',
         'a1': 'dropping its weight forward, one smooth part of the movement', 'a2': 'leaping forward and landing, one smooth part of the movement', 'stagger': 'leaning back, one smooth part of the movement'}
TKEEP = ('Moves directly from the first pose to the last pose without any extra movement. Side view facing right. Same character, same markings, same colors, same size and proportions in every frame. '
         'No motion blur, no afterimage, no effects, no projectiles, no background, no props added.')
# 걷기 한 바퀴를 한 번에(alpha.py gait). 장 사이를 따로 메우면 장마다 몸통 높이·무늬가 튀어 드르륵거림(2026-12-25 사용자)
GAIT = {'quad': 'walks forward in place with a slow heavy prowling gait like a real big animal: the four legs step one after another, each paw lifts, swings forward low and is set down softly, the shoulders roll gently, the head and back stay level and steady at the same height, the tail sways slowly',
        'biped': 'walks forward in place with a steady calm gait: the left and right feet step in turn, each foot lifts, swings forward and is set down softly, the head and body stay level and steady at the same height'}
BIPED = ('rooster', 'crow', 'eagle', 'monkey', 'rabbit')
def order(sp, st, m):
    who = H[sp]['who'][st]
    if m == 'gait': return f"{who} {GAIT['biped' if sp in BIPED else 'quad']}. Smooth seamless loop. {TKEEP.split('pose without any extra movement. ')[1]}"
    act = STAGGER if m == 'stagger' else H[sp][m][1]
    return f'{who} {act}. {KEEP}'
