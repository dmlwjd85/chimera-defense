# 새 영물(제미나이 도트 도안, 2026-12-06) 동작 주문서 — 다시 뽑지 않게 여기서만 고친다. 산군·구미호 시안 방식.
# 대기(숨쉬기)·걷기·공격·기술 4가지를 PixelLab animate-with-text-v3(원본을 첫 장, 160칸, 8장)로. 깜빡임은 원본에서 코드로.
COMMON = ("Side view facing right. Same character, same colors, same size and proportions in every frame; "
          "feet stay on the same ground line unless jumping. Only the character's own body moves: do not draw any effect lines, motion trails, swooshes, "
          "flashes, sparks, smoke, dust, water, bubbles, fire or glow anywhere. No projectiles, no background.")   # 2026-12-06 첫 판(s5101)에 효과가 붙어 나와 강하게
# 종: (몸 설명, 숨쉬기 때 흔들리는 것, 걷기, 공격, 기술)
S = {
 'ant': ('the red ant warrior standing upright with a golden helmet, a round gold shield and a spear', 'its antennae twitch',
         'marches forward in place on its two legs, holding the shield and spear', 'steps forward and thrusts the spear straight forward, then pulls it back to the start pose',
         'raises the round shield in front of its chest and braces firmly, then lowers it back to the start pose'),
 'bear': ('the big brown bear spirit with a jade necklace and golden ornaments', 'its fur ripples softly',
          'walks forward in place on all four heavy paws', 'rears up on its hind legs and swipes down hard with one front paw, then drops back to the start pose',
          'rises up on its hind legs, opens its mouth wide in a roar with its chest puffed out, then drops back to the start pose'),
 'bighorn': ('the cream bighorn ram spirit with huge curled horns, thick fleece and gold ornaments', 'its fleece ripples softly',
             'walks forward in place on four hooves', 'lowers its head and charges forward, ramming hard with its curled horns, then steps back to the start pose',
             'rears up on its hind legs and stomps down with both front hooves, then returns to the start pose'),
 'bison': ('the blue bison spirit with golden horns and a golden harness', 'its shaggy fur ripples softly',
           'walks forward in place on four heavy hooves', 'lowers its head, charges forward and rams hard with its golden horns, then steps back to the start pose',
           'paws the ground and shakes its shaggy head, snorting, then returns to the start pose'),
 'crow': ('the black crow spirit with a golden crown and gold-trimmed wings', 'its wings shift slightly',
          'hops forward in place on its two clawed feet, wings flapping a little', 'flaps its wings, lunges forward and pecks hard with its beak, then returns to the start pose',
          'spreads its wings wide, raises its head and caws with its beak wide open, then folds its wings back to the start pose'),
 'dog': ('the black three-headed dog spirit in golden armor', 'its three heads look around a little',
         'walks forward in place on four paws, its three heads bobbing', 'lunges forward and bites with all three heads, then steps back to the start pose',
         'raises all three heads and howls with mouths open, then returns to the start pose'),
 'eagle': ('the golden eagle spirit with raised wings, holding a golden lightning bolt in its talons', 'its feathers ruffle softly',
           'beats its wings and hops forward in place', 'beats its wings hard, lunges forward and strikes down with its talons, then returns to the start pose',
           'raises both wings high and lifts its head proudly, then returns to the start pose'),
 'frog': ('the big green toad king with a golden crown, a purple cape and a jewel necklace', 'its throat puffs in and out',
          'hops forward in place with small heavy hops', 'lunges forward and slaps forward with its long pink tongue, then pulls it back to the start pose',
          'puffs its throat up into a big round bubble and croaks, then deflates back to the start pose'),
 'grasshopper': ('the green grasshopper spirit with clear wings, long antennae and gold ornaments', 'its antennae and wings quiver',
                 'walks forward in place on its legs, antennae bobbing', 'crouches on its long hind legs, leaps forward and kicks hard, then lands back in the start pose',
                 'raises its wings and rubs its hind legs against them as if singing, swaying happily, then returns to the start pose'),
 'monkey': ('the monkey king in red golden armor and a red cape, holding a long red staff', 'its cape and tail sway',
            'walks forward in place on two legs, holding the staff', 'steps forward and swings the long red staff in a big overhead strike, then returns to the start pose',
            'spins the long red staff around overhead with one hand, then returns to the start pose'),
 'rabbit': ('the white moon rabbit standing upright with flowing ribbons, holding a wooden mallet', 'its ears and ribbons sway',
            'hops forward in place on its two hind feet', 'jumps forward and swings the wooden mallet down hard, then hops back to the start pose',
            'raises the wooden mallet high and pounds it down twice like pounding rice cakes, then returns to the start pose'),
 'rooster': ('the golden rooster spirit with a red comb and long golden tail feathers', 'its tail feathers sway',
             'struts forward in place on its two clawed feet', 'flaps its wings, jumps and kicks forward with both clawed feet, then lands back in the start pose',
             'puffs out its chest, spreads its wings and crows loudly with its beak wide open, then returns to the start pose'),
 'wolf': ('the dark grey wolf spirit in golden armor with glowing purple eyes', 'its fur and tail sway softly',
          'walks forward in place on four paws', 'lunges forward and bites hard, then steps back to the start pose',
          'raises its head and howls with its mouth open, then returns to the start pose'),
}
def actions(sp):
    who, sway, walk, atk, sk = S[sp]
    return {
     'idle': (f'{who} stands still and breathes slowly and calmly, its chest rising and falling gently, {sway}. The feet do not move. ' + COMMON, True),
     'walk': (f'{who} {walk}. ' + COMMON, True),
     'attack': (f'{who} {atk}. ' + COMMON, False),
     'skill': (f'{who} {sk}. ' + COMMON, True),
    }

# 2026-12-06 3판(s5103): 효과가 계속 붙던 동작은 '세게 때림' 말 대신 자세 순서로만 적음(부딪힘을 떠올리는 말이 효과를 부름)
SOFT = {
 ('ant', 'attack'): 'pulls the spear back, then pushes it forward to full arm length, then pulls it back to the start pose',
 ('bighorn', 'attack'): 'lowers its head with the horns pointing forward, takes two quick steps forward, then steps back to the start pose',
 ('bison', 'attack'): 'lowers its head with the horns pointing forward, takes two quick heavy steps forward, then steps back to the start pose',
 ('crow', 'attack'): 'leans forward and stretches its neck and beak forward, then pulls back to the start pose',
 ('dog', 'attack'): 'leans forward and stretches all three heads forward with mouths open, then pulls back to the start pose',
 ('eagle', 'attack'): 'raises its wings, leans forward and reaches forward with its talons, then settles back to the start pose',
 ('frog', 'idle'): 'stands still, breathing slowly, its throat moving in and out a little',
 ('frog', 'walk'): 'hops forward in place with small low hops, then lands',
 ('frog', 'attack'): 'leans forward, opens its mouth and stretches its long pink tongue forward, then pulls the tongue back and closes its mouth',
 ('frog', 'skill'): 'puffs up its whole body round and big, then shrinks back to the start pose',
 ('monkey', 'attack'): 'raises the red staff above its head with both hands, then brings it down in front of it, then returns to the start pose',
 ('monkey', 'skill'): 'twirls the red staff in front of its body with one hand, then returns to the start pose',
 ('rabbit', 'skill'): 'raises the wooden mallet high, then lowers it down in front of it twice, then returns to the start pose',
 ('rooster', 'walk'): 'walks forward in place on its two feet with its head bobbing',
}
def actions_soft(sp, m):
    who = S[sp][0]
    if m == 'idle': return (f'{who} {SOFT[(sp, m)]}. The feet do not move. ' + COMMON + ' The character is drawn alone.', True)
    return (f'{who} {SOFT[(sp, m)]}. ' + COMMON + ' The character is drawn alone.', m != 'attack')
# 2026-12-06 4·5판(s5104·s5105): 3판까지도 효과(볏→불꽃, 막대 끝→불, 왕관→빛)가 붙던 것만. 그 부위를 '그대로'라고 못박고 아주 작은 몸짓만
SOFT2 = {
 ('frog', 'skill'): ('the big green toad with a small gold crown, a purple cape and a necklace',
                     'slowly swells its round belly and cheeks bigger, holds it, then lets the air out and returns to the start pose. The crown stays plain gold and does not shine'),
 ('monkey', 'skill'): ('the monkey king in red armor and a red cape, holding a long plain red wooden stick',
                       'swings the plain wooden stick around once in front of its body with both hands, then returns to the start pose. The stick stays a plain red stick with no fire'),
 ('rooster', 'walk'): ('the golden rooster with a small red fleshy comb on its head and long tail feathers',
                       'walks forward in place, lifting one foot and then the other, its head bobbing a little. The red comb on its head stays the same small shape'),
 ('bighorn', 'attack'): ('the big tan ram with large curled horns and thick wool',
                         'lowers its head, then pushes its head and horns forward with its whole body, then returns to the start pose'),
}
def actions_soft2(sp, m):
    who, act = SOFT2[(sp, m)]
    return (f'{who} {act}. ' + COMMON + ' The character is drawn alone.', m != 'attack')
