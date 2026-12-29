# 이야기 그림·보스 카드 주문 글 (제미나이, 2026-12-30)

새 보스 디자인에 맞춰 제목·오프닝 3·4·이야기 26장·보스 카드 14장을 다시 그릴 때 쓴 글. 앱의 '자동 모드'(Nano Banana 3)에 그림을 붙이고 글을 넣음. 한 장에 30초~1분.

## 순서

1. 새 대화에 그림 석 장을 붙임: **예전 장면**(구도), **새 보스 원화**(`art-src/card_art/boss/`), **지금 게임의 동물 한 장**(`art-src/card_art/young/` 15종을 5×3으로 모은 것, 분홍 바탕은 회색으로).
2. `{HEAD}` + 장면 글 + `{TAIL}`. 보스 생김새는 아래 「보스 생김새」의 글을 끼움.
3. 보스가 덜 닮았거나 다리 수·무기가 틀리면 **같은 대화에서** "나머지는 그대로 두고 ○○만" 하고 고침. 이번에는 이렇게만 해도 다른 곳이 바뀌지 않았음.
4. 예전 보스 모양이 끈질기게 남으면(7스테이지 끝 장) 예전 장면을 빼고, 새로 그린 앞 장면을 붙여 "같은 이야기의 다음 장면"으로 주문.
5. 카드는 첫 장(굶주린 왕)을 잘 만든 뒤 그 그림을 본보기로 붙이면 테·달·구름이 모두 같게 나옴. 본보기의 아래쪽을 반듯하게 지우면 구름도 반듯하게 잘려 나오니 지우지 말 것.
6. 받은 그림은 `tools/story_art/scenes.py`(장면)와 `boss_card.py`(카드)로 넣음.

제목 화면·오프닝 3·4장·13스테이지 끝 장은 제목 배경으로도 쓰여서 제목 글자 자리(가로 34~58%, 위쪽 1/3)와 메뉴 자리(오른쪽 아래)에 중요한 것이 안 오게 주문함.

## 되풀이되는 글

**{HEAD}** Create an image. Image 1 is a story illustration of my own 2D game. Image 2 is the NEW official design of the boss of this story. Image 3 is the official sheet of the animal heroes (row 1: ant, bear, bighorn sheep, bison, crow; row 2: black-and-tan puppy, eagle, fox, frog, grasshopper; row 3: monkey, rabbit, rooster, tiger, wolf). Repaint image 1 as a new and more spectacular version of the same story moment, in the same high-quality PIXEL ART illustration style as image 1 (fine crisp square pixels, clean dark outlines, rich cinematic light), wide 16:9. Keep the place, the time of day, the composition and the position of everybody.

**{TAIL}** Copy the design of the boss from image 2 detail by detail (same head, same face, same proportions, same equipment, same colors); only his pose and expression change; nothing of the old boss of image 1 remains. The animals have the species, colors and markings of image 3 and big lively expressions. Exactly one boss in the picture. Nothing important lies in the lowest fifth of the picture, it stays calm and dark for a subtitle. No text, no letters, no frame.

**{STY}** Same high-quality PIXEL ART illustration style as the other story pictures of the game (fine crisp square pixels, clean dark outlines, rich cinematic light), wide 16:9.

**{END}** Nothing important lies in the lowest fifth of the picture, it stays calm and dark for a subtitle. No text, no letters, no frame.

**{SHEET}** the official sheet of the animal heroes (row 1: ant, bear, bighorn sheep, bison, crow; row 2: black-and-tan puppy, eagle, fox, frog, grasshopper; row 3: monkey, rabbit, rooster, tiger, wolf)

## 보스 생김새

- **{boar}** the Mighty Boar of image 2: a colossal war boar on FOUR legs with a thick shaggy coat of long black-brown fur with rust-red highlights, a tall bristling black mane along the whole back, big grey rocks with green moss growing on the shoulders and the back, a black iron plate with gold rims on the forehead, ember-red eyes, an iron nose ring, FOUR curved ivory tusks of which the two longest are enormous and carry dark iron bands, torn ears, ropes of thorny vines around neck and shoulders, a small golden bell at the chest, cracked black hooves, a short tufted tail, no cape
- **{bat}** the Bat King of image 2: a giant monstrous bat lord with a savage short-snouted bat face, wrinkled nose, blazing yellow eyes, a wide roaring mouth with long white fangs, enormous ripped ears with gold rings, a tall jagged golden crown with amethysts, a thick mane of black-violet fur, a broad barrel chest and a round lighter violet belly, a heavy golden collar with one glowing amethyst, two gigantic torn leathery wings with wine-red skin and magenta veins, two separate muscular furry arms with gigantic clawed hands, short legs with talons, a gold belt with a small wedge of cheese hanging from it; no cape
- **{shadow}** the Forest Shadow of image 2: a towering forest phantom with a big pale cracked STAG SKULL like a mask, blazing violet-white eyes, gigantic branching antlers with torn strips of dark moss, a mane of black and violet shadow flames, a body of twisted black roots, very long arms of black twisted wood with huge clawed hands and a violet glow in the joints; no legs, the body becomes a swirling tail of black-violet shadow
- **{bone}** the Skeleton General of image 2: a huge fierce skull with burning red eyes in a great helmet of black iron and bronze with two massive bull horns and a tall crimson horsehair crest, huge pauldrons made of beast skulls with gold rims, a broken black and bronze breastplate with visible ribs and a red glow inside, a torn crimson war cape with gold hem, a belt with a skull buckle and a big golden storehouse key, black iron greaves, a saw-toothed greatsword made of one giant bone
- **{frost}** the Frost Wraith of image 2: a colossal old GRANDFATHER ghost king with a gaunt old man's face of pale blue ice, blazing cyan eyes, a hooked nose, heavy frosted eyebrows, a gigantic long white beard and wild white hair, a crown of jagged blue ice crystals, a heavy torn deep-blue robe with a thick collar of snow, pauldrons of sharp ice crystals; no legs, the robe ends in a swirling tail of icy mist; a tall staff of frozen wood with a big ice crystal in its claw-shaped top
- **{lich}** the Raven Priest of image 2: a huge black RAVEN HEAD with a long heavy hooked beak, blazing poison-green eyes, a tall split priest crown of black iron and old gold with a glowing green gem, a gigantic ruff of long black feathers, a layered dark emerald robe with gold embroidery and a torn hem of feathers, small bones hanging from the sash, feathered arms like wings, black clawed hands, scaly bird legs with gigantic talons, a tall crooked staff with a rib-cage lantern burning with green soul fire at the top
- **{lava}** the Lava Rock Giant of image 2: a colossal hunched rock titan, wider than tall, whose back and shoulders are a broken volcano crater with flames bursting out, a brutal rock face set low between the shoulders, blazing yellow eyes, a gigantic lower jaw with basalt teeth, big dark red-brown basalt plates over glowing magma, gigantic fists with molten knuckles, very short thick legs, and a round furnace in the belly behind bars of rock
- **{witch}** the Witch of the Misty Swamp of image 2: a terrifying OLD swamp witch with sickly green skin, a long crooked nose, sharp cheekbones, a huge mouth with sharp teeth, blazing yellow eyes, a colossal crooked pointed hat of dark moss-green leather with a very wide torn brim, a gold band and orange-red mushrooms on it, long wild black-violet hair, a shawl of dark moss with mushroom caps on the shoulders, a robe of dark green and deep purple with gold trims, potion bottles on the belt, a hem of thick roots, a tall gnarled staff with a horned beast skull with green fire in its eyes and a small lantern hanging from it
- **{knight}** the Knight of the Dark Moon of image 2: a HEADLESS death knight; from the collar of his armor bursts a wild blue-white soul flame instead of a head; heavy blue-black steel armor with silver crescent moon ornaments, gigantic pauldrons with silver crescent blades, a black eclipse disc with a glowing ring on the breastplate, a torn midnight-blue cape with a violet inner side with small stars, a greatsword with a pale crescent blade; he carries his own head: a skull with blazing blue eyes in a horned black and silver helmet
- **{gate}** the Gatekeeper of the Demon Realm of image 2: ONE gigantic demon ogre with TWO savage heads side by side on ONE body, dark red-violet skin, glowing red eyes, underbite fangs, thick bull horns, spiked iron helmets, black iron fortress armor with gold trims, pauldrons like castle towers with small red windows, a torn wine-red cape, a giant padlock as belt buckle, a spiked iron ball on a chain in one fist, and as a shield a colossal arched castle GATE of dark wood with black iron bands, spikes and a snarling demon-face knocker with violet light
- **{mole}** the King of the Tunnels of image 2: a monstrous giant mole with a colossal maw full of jagged teeth, a wide pink snout, small blazing cyan eyes, a battered golden crown on a broken miner's iron helmet with a cracked lamp, thick dark brown fur, a lighter belly, dark rock plates with a row of gigantic glowing cyan crystals on his back, two gigantic digging arms with iron bracers and five colossal shovel claws of steel and cyan crystal on each hand, a necklace of big white garlic bulbs
- **{overlord}** the Hungry King of image 2: a demon king with a gaunt bone-pale skull-like face, hollow cheeks, blazing violet eyes, long fangs, two gigantic curled RAM HORNS with gold rings, a tall jagged crown of black iron and gold with amethysts, royal black steel armor with gold trims, in the middle of the torso a huge second MAW with big ivory teeth glowing violet from inside, huge pauldrons shaped like the heads of devouring beasts, a long blood-red cape with a dark fur collar, a crimson loincloth, a colossal black war scythe with a jagged blade like a row of teeth
- **{destroyer}** the King of Destruction of image 2: the most violent demon king, a black iron and basalt lion-like demon face with a blazing mane and beard of fire, burning orange eyes, long fangs in a roaring mouth, two colossal black horns with gold rings, a jagged black and gold crown with rubies, massive black armor with gold trims and glowing lava cracks, pauldrons of black crystal spikes, a glowing broken heart gem on the chest, a gauntlet with a cluster of spikes, a lion-head belt buckle, a purple loincloth, a torn purple cape whose edge burns
- **{mini}** the Thornbush Boar of image 2: a fierce young war boar on FOUR legs with rust-brown shaggy fur, an exploding bush of thorny brambles with big red-orange autumn leaves and long sharp wooden thorns along the whole back, blazing violet eyes, a glowing violet rune scar on the forehead under a cracked wooden mask plate, bark plates tied with vines on the shoulders, two very long sickle-shaped ivory tusks and two small ones, dark hooves, a red leaf tuft at the tail

## 장면

### 제목 화면 bg-title-c

붙인 그림: title · b_overlord  
Create an image. Image 1 is the title poster of my own 2D game. Image 2 is the NEW official design of the final boss. Repaint image 1 in the same high-quality PIXEL ART poster style (fine crisp square pixels, clean dark outlines, dramatic light), wide 16:9. KEEP the left half exactly as it is: the three guardians (the bear with the jade necklace, the tiger with the burning golden mane, the white fox with the blue flame) and the three cubs below them (fox cub, black bear cub, tiger cub), same places, same faces, same poses, all looking to the right. KEEP the dark gap with the lightning bolt in the upper middle between the tiger and the enemy completely free, the game logo will be placed there. CHANGE only the right side: the old skull king disappears completely. In his place is a gigantic CLOSE-UP of head and shoulders of {overlord}. He is seen in three-quarter profile facing LEFT, eye to eye with the tiger, snarling with bared fangs, terrifying and majestic; his head with the jagged crown fills the upper right part of the picture, the near ram horn curls beside his cheek, a beast-head pauldron with ivory fangs and glowing violet eyes below. He fills only the right 40 percent of the picture, neither his horns nor his crown reach into the free gap. Violet flames burn behind him. The lower right corner shows only dark armor and red cape. Copy his design from image 2 detail by detail. No text, no letters, no logo, no frame.

### 오프닝 3장 story-op-3

붙인 그림: op-3 · foes · b_boar · b_bone  
Create an image. Image 1 is an illustration of the opening story of my own 2D game. Image 2 is the official sheet with the NEW designs of all minions of the demon army. Image 3 and image 4 are the NEW designs of two of their bosses, the Mighty Boar and the Skeleton General. Repaint image 1 as a new and more spectacular version of the same moment, in the same high-quality PIXEL ART illustration style (fine crisp square pixels, clean dark outlines, rich cinematic light), wide 16:9. Keep the place, the camera and the composition: a winter night at the South Pole, the endless ice plain has burst open, a gigantic glowing violet chasm full of lightning runs through the middle from the bottom to the horizon, aurora and dark storm clouds above. SCENE: out of the chasm the army of the underworld pours onto the ice on both sides. ALL old monsters of image 1 disappear. Instead a big wild horde made only of the creatures of image 2, painted exactly as they are designed there (skeletons, zombies, ghosts, imps, gargoyles, bats, pumpkin scarecrows, cactus outlaws, toads, scorpions, snowmen, salamanders and the others), climbs over the edge and storms to the left and to the right. On the left edge of the chasm the Mighty Boar of image 3 leads the charge to the left, on the right edge the Skeleton General of image 4 raises his bone sword. The leaders are much bigger than the minions, everybody is clearly readable, no crowding over each other. Nothing important lies in the lowest fifth of the picture. No text, no letters, no frame.

### 오프닝 4장 story-op-4 (서리 왕좌)

붙인 그림: op-4 · b_overlord  
Create an image. Image 1 is an illustration of the opening story of my own 2D game. Image 2 is the NEW official design of the final boss. Repaint image 1 as a new and more spectacular version of the same moment, in the same high-quality PIXEL ART illustration style (fine crisp square pixels, clean dark outlines, rich cinematic light), wide 16:9. Keep the place, the camera and the composition: a gigantic blue ice cavern deep under the South Pole with frozen waterfalls and icicles, a glowing crack in the ice ceiling, violet soul flames floating in the air, and in the middle a huge dark stone throne on an icy platform. SCENE: the demon king has just awoken. The old king disappears completely. On the throne sits {overlord}. HE sits enthroned and leans forward, facing slightly LEFT, one clawed hand on the scythe that stands upright beside him, the other hand raised with a violet soul flame above the palm, both his mouth and the maw in his belly glow hungrily, the long blood-red cape flows over the throne down the steps. He is bigger and more threatening than the old king. Copy his design from image 2 detail by detail; nothing of the old king remains. Exactly one king. {END}

고침: Magnificent. Now paint a second version of this picture with a different composition: the camera is closer and lower, so that the king looks overwhelming. The king and his throne are about 40 percent bigger and stand RIGHT of the centre (the middle of the throne is at two thirds of the picture width). The tips of his crown are at about 15 percent of the picture height from the top, his boots at about 75 percent. The lowest quarter of the picture shows only the dark icy steps of the platform with the end of the red cape (a subtitle will cover it). The upper middle of the picture shows only the ice cave and the glowing crack in the ice ceiling, nothing else. His scythe stands upright beside him on the left. His armor on legs and arms is plain black steel with gold trims exactly like in image 2, without any glowing violet runes, signs or lightning marks. He leans forward, one clawed hand raised with a violet soul flame, both his mouth and the maw in his belly glow hungrily. Same ice cavern, same violet soul flames in the air, same light, same fine pixel art style, wide 16:9. No text.

### forest-1-intro-3

붙인 그림: s_forest-1-intro-3 · b_boar · animals  
{HEAD} SCENE: night in a small thatched village in the forest, a gigantic full moon. On the left the rooster stands bravely with thorny vines tied around his beak, one wing raised, seen from behind at three quarters, looking up at the boss. In place of the old boar {boar}. HE leaps over the big rock in front of the moon toward the rooster, facing LEFT, gigantic, savage, roaring. Dust and stones fly around him, moonlight rims his mane. {TAIL}

고침: Very good picture. Keep the scene, the rooster, the moon, the composition and the pixel art style exactly as they are, and correct only the boar so that he matches image 2 much more closely: a thick SHAGGY coat of long black-brown fur with rust-red highlights covers his whole body and his legs; the TWO longest tusks are enormous, curve far outwards and upwards and carry bands of dark iron; big mossy grey rocks grow on his shoulders and along his back; no cape and no cloak behind him. More savage and more massive.

### forest-1-outro-1

붙인 그림: s_forest-1-outro-1 · b_boar · animals  
{HEAD} SCENE: sunrise over the thatched forest village, a golden orange sky with a big rising sun. On the left the rooster stands on the wooden fence and crows with one wing spread. Next to him in a row on the grass sit five happy cubs who all crow along with wide open mouths: the black-and-tan puppy, the white rabbit, the fox cub, the black crow chick and the young bighorn sheep. On the right, under a big tree, lies the defeated boss, {boar}. HE lies flat on his belly, dizzy, with a funny dazed and sulking face, tongue hanging out, small golden stars circle above his head, his vines are torn and lie on the ground; he is big but harmless now. {TAIL}

### forest-2-intro-3

붙인 그림: s_forest-2-intro-3 · b_bat · animals  
{HEAD} SCENE: a rainy night in a swamp with weeping willows, violet lightning in the clouds, a small stream. On the left the fox cub and the young crow sit back to back and glare angrily at each other over their shoulders, with sweat drops, a few cheese crumbs lie on the ground. Above them on the right attacks the boss, {bat}. HE swoops down from the stormy sky toward the two, facing LEFT, wings spread wide, claws stretched out, gigantic, lit by lightning. A swarm of small bats flies around him. {TAIL}

### forest-2-outro-1

붙인 그림: s_forest-2-outro-1 · b_bat · animals  
{HEAD} SCENE: a sunny swamp after the rain, blue sky and a big rainbow. On the left the fox cub and the young crow sit side by side on the bank and happily share one big wedge of yellow cheese that they broke into two halves. On the right stands an old stone hut with a thatched roof; from the beam under its eaves hangs the boss, {bat}. HE hangs UPSIDE DOWN by his feet like a sleeping bat, much smaller than before, wings folded around him like a blanket, his crown crooked, and stares at the cheese with big sad eyes, one big tear and a drop of drool; funny and harmless. {TAIL}

### forest-3-intro-3

붙인 그림: s_forest-3-intro-3 · b_shadow · animals  
{HEAD} SCENE: a pitch-dark mountain path in a fir forest at night, the sky has NO moon, only a few faint stars. On the left the small white rabbit hugs his wooden rice mortar with the pestle, trembling, huge scared eyes, sweat drops. Behind and above him towers the boss, {shadow}. HE fills the right two thirds of the picture, gigantic, bends down over the rabbit, facing LEFT, both long arms reaching around the path; behind the ribs of black roots in his chest shines the swallowed silver-white full MOON and lights the scene from inside him. Violet sparks and shadow flames. {TAIL}

### forest-3-outro-1

붙인 그림: s_forest-3-outro-1 · b_shadow · animals  
{HEAD} SCENE: a starry night meadow in the mountains with a huge bright golden full moon in the sky. In the middle the white rabbit stands behind his wooden mortar and proudly pounds white rice cakes with the pestle. Around him sit his friends in a cosy half circle, each with a round white rice cake and a happy face: the grey wolf cub, the fox cub, the bear cub, the black-and-tan puppy, the brown monkey and the rooster. On the right, a little apart in the dark, sits the boss, now harmless, {shadow}. HE is much smaller than before, only as big as the bear cub, sits shyly with drooping antlers, holds one round white rice cake in both wooden hands and nibbles it with blissful happy eyes; his chest is empty and dark now, because the moon is back in the sky. {TAIL}

### stage-4-intro-3

붙인 그림: s_stage-4-intro-3 · b_bone · animals  
{HEAD} SCENE: a dry cracked red plateau with mesas at sunset, on the left a big wooden barn with open doors, it is empty inside. In front of it a group of six angry red ants with frowning faces points at the green grasshopper and chases him away; the poor grasshopper walks to the right with drooping antennae and a sad face, a small violin in his arms. On the right the boss walks away with the stolen harvest, {bone}. HE strides to the right through the dust, his greatsword on his back, a gigantic pile of tied grain sacks on his shoulder and one sack in his other hand, and looks back over his shoulder to the LEFT at the ants with a wicked laughing skull face. {TAIL}

### stage-4-outro-1

붙인 그림: s_stage-4-outro-1 · b_bone · animals  
{HEAD} SCENE: the same dry red plateau with the wooden barn on the left, the barn is full of grain sacks again and the first warm rain falls, rain drops and small puddles, golden evening light. In front of the barn the green grasshopper plays the violin with a big smile, five red ants dance and cheer around a low wooden table with bread, cheese and fruit. On the right the beaten boss stands alone, {bone}. HE tries to dance along but is completely out of step, clumsy and funny: one leg in the air, arms rattling, his helmet crooked over one eye socket, jaw hanging open, embarrassed; two grain sacks and his bone sword lie on the ground next to him. {TAIL}

고침: Very good picture. Keep everything exactly as it is and change only the pose and the expression of the Skeleton General: he tries to dance along to the violin but is completely out of step: one knee pulled up high, both arms flailing in different directions, his helmet has slipped crooked over one eye socket, his jaw hangs open in embarrassment, a few small motion lines show how his bones rattle. Funny and harmless. Same size, same place, same design.

### stage-5-intro-3

붙인 그림: s_stage-5-intro-3 · b_frost · animals  
{HEAD} SCENE: a snowstorm over a frozen white plain with ice rocks, cold grey-blue light. On the left the brown baby bison is buried in deep snow up to his neck, only his head with little horns looks out, sad and frightened, calling for help. On the right rises the boss, {frost}. HE is gigantic, floats over the snow, leans forward to the LEFT, howls with a wide open mouth and raises his staff, from whose ice crystal the blizzard whirls; beard, hair and robe blow in the wind. {TAIL}

### stage-5-outro-1

붙인 그림: s_stage-5-outro-1 · b_frost · animals  
{HEAD} SCENE: a sunny day in a snowy valley with firs and white mountains, bright blue sky, a few glittering snowflakes. On the left the white rabbit, the fox cub and the grey wolf cub, each with a small wooden shovel, stand around the baby bison whom they have just dug out; the baby bison has the shape of the bison of image 3 but his whole fur is now bright sky BLUE, he laughs proudly and shakes off the snow. On the right the beaten boss melts in the sun, {frost}. HE sits in a big puddle of melted ice water, exhausted and dizzy, with spiral eyes, dripping beard, crooked melting crown, his staff lies on the ground in front of him; funny and harmless. {TAIL}

고침: Very good picture. Keep everything exactly as it is and change only the staff that lies on the ground: it must be the staff of image 2, a long gnarled staff of frozen wood whose claw-shaped top holds one big pointed FACETED ice crystal. No round ball.

### stage-6-intro-3

붙인 그림: s_stage-6-intro-3 · b_lich · animals  
{HEAD} SCENE: a stormy night over a graveyard hill with crooked tombstones, dark violet and green clouds, lightning. On the left the GOLDEN RAM flies through the air: the bighorn sheep of image 3 with big curled horns and shining golden wool with a golden glow; on his back rides the small boy of image 1 with messy brown hair, white shirt and brown trousers, frightened, his hands are slipping. On the right on the hill stands the boss, {lich}. HE spreads his feathered arms, beak wide open in a curse, facing LEFT, raises his staff and whips up the storm with swirling green magic. {TAIL}

### stage-6-outro-1

붙인 그림: s_stage-6-outro-1 · b_lich · animals  
{HEAD} SCENE: the storm is over above the graveyard hill, golden sunbeams break through the clouds. Upper left: the GOLDEN RAM (the bighorn sheep of image 3 with shining golden wool) flies happily. In the middle the small boy of image 1 with messy brown hair, white shirt and brown trousers has fallen softly into a big basket made of green cabbage leaves and laughs with raised arms; the white rabbit, the fox cub and the black-and-tan puppy hold the basket and cheer. On the right the boss is trapped in his own whirlwind, {lich}. HE spins around, his emerald robe is blown inside out up over his crown, feathers fly around, his staff whirls away, only his surprised raven face with crossed eyes and his bird legs look out; funny and harmless. {TAIL}

### stage-7-intro-3

붙인 그림: s_stage-7-intro-3 · b_lava · animals  
{HEAD} SCENE: a volcano land with lava falls and red smoke, glowing red light. On the left the small brown monkey jumps up in panic, holds his red burning bottom with both hands, a little smoke rises from it, tears in his eyes. On the right stands the boss, {lava}. HE is gigantic, laughs roaring with lava dripping from his jaw, facing LEFT, one fist raised; behind the rock bars of the furnace in his belly the swallowed magic fan, a golden leaf-shaped fan, glows clearly visible. {TAIL}

고침: Very good picture. Keep the volcano land and the giant exactly as they are and change only the monkey: he jumps high into the air in panic, seen from the side, and holds his glowing red burning BOTTOM with both hands; the smoke rises from his bottom, not from his foot; mouth wide open, tears in his eyes; funny. Same size, same place, same style.

### stage-7-outro-1

붙인 그림: g_s7i2 · b_lava · animals  
Create an image. Image 1 is a story illustration of my own 2D game. Image 2 is the official design of its boss. Image 3 is {SHEET}. Paint the NEXT picture of the same story, a little later: the same place, the same camera, the same pixel art style, the same monkey, the same giant, the same sizes and positions, wide 16:9. WHAT HAS CHANGED: the fire is out. The volcano and the rocks are cold and blue-grey, the lava falls have become thin white waterfalls, white steam rises everywhere, the sky is bright blue with small white clouds, friendly daylight. THE GIANT on the right is exactly the giant of image 1 and image 2 (the volcano crater sits on his hunched back BEHIND the head, brutal ogre face with broad nose and pointed ears set low between the shoulders, big lower jaw with tusks, angular faceted basalt plates, the round furnace with the rock bars in his belly), but extinguished: cold dark grey-brown stone without any glow, only thin smoke rises from the crater, the furnace in his belly is dark and empty. He has just sneezed: he bends forward to the LEFT with eyes squeezed shut and a wide open mouth, a big cloud of grey smoke shoots out of his mouth, two big tears fly; funny and harmless. THE MONKEY on the left, seen half from behind, with a red bottom, laughs and triumphantly holds up the magic fan in one hand: a big golden leaf-shaped fan. {END}

### stage-8-intro-3

붙인 그림: s_stage-8-intro-3 · b_witch · animals  
{HEAD} SCENE: a misty dark swamp forest with green fog, violet ghost faces in the mist, twisted trees. On the left at the bottom sits the small green frog with a tiny golden prince crown and cries, big tears, he reaches out one hand. On the right on a mossy stump stands the boss, {witch}. HE bends forward to the LEFT with a triumphant wicked grin, holds the big shining GOLDEN BALL high up in one gigantic clawed hand out of his reach and her staff in the other hand, green magic smoke swirls around her. {TAIL}

### stage-8-outro-1

붙인 그림: s_stage-8-outro-1 · b_witch · animals  
{HEAD} SCENE: a calm swamp lake at sunset, orange sky, big trees, lily pads on the glittering water. On the left the small green frog with a tiny golden prince crown sits on a big lily pad and happily hugs the big shining GOLDEN BALL with closed eyes and a big smile. On the right the beaten boss wades knee-deep through the water, {witch}. HE is furious and stamps, gnashes her teeth, puffs of white steam shoot out of her ears and her nose, her hat is crooked with a little frog sitting on it; funny and harmless. {TAIL}

### stage-9-intro-3

붙인 그림: s_stage-9-intro-3 · b_knight · animals  
{HEAD} SCENE: a pitch-dark night in an old graveyard with bare trees and tombstones, the sky has NO moon and no stars. In the middle left stands the young grey wolf, alone, with lowered head, drooping ears and a sad tearful face, because nobody believes him. Behind him on the far left the green frog, the rooster and the black crow look at him with suspicious narrowed eyes. On the right towers the boss, {knight}. HE stands proud, his cape flying, the greatsword in one hand; with the other hand he holds his own helmeted skull head up in front of him, the skull laughs maliciously and looks down at the wolf; through the eye holes and gaps of the helmet leaks a secret silver moonlight, because the stolen moon is hidden inside. {TAIL}

### stage-9-outro-1

붙인 그림: s_stage-9-outro-1 · b_knight · animals  
{HEAD} SCENE: the same graveyard at night, but now a huge bright full moon shines in the starry sky and bathes everything in silver light. In the middle left the young grey wolf stands with raised head and howls full of joy at the moon, eyes closed. Behind him on the far left the green frog, the rooster and the black crow laugh and cheer. On the right kneels the beaten boss, {knight}. HE is down on one knee, the soul flame at his collar is only small and pale; in front of him his skull helmet lies open and upside down on the ground, and a ribbon of glittering silver light leads from it up to the moon that has just rolled out; the skull pouts grumpily; funny and harmless. {TAIL}

고침: Very good picture. Keep everything exactly as it is and change only the sword: it lies flat on the ground on the right side behind the knight, far away from the wolf, so that it touches nobody.

### stage-10-intro-3

붙인 그림: s_stage-10-intro-3 · b_gate · animals  
{HEAD} SCENE: the gate at the end of the world: a huge dark fortress wall with battlements and a big stone arch in the middle in which a violet swirling portal opens, violet lightning and sparks. On the left in the foreground sits the small black-and-tan puppy of image 3, seen from behind at three quarters, and looks up bravely. In front of the portal, blocking the way, stands the boss, {gate}. HE is gigantic, plants his gate shield on the ground, swings the spiked iron ball on its chain, and both heads look down at the little dog at the LEFT, one sneers, the other roars. {TAIL}

### stage-10-outro-1

붙인 그림: s_stage-10-outro-1 · b_gate · animals  
{HEAD} SCENE: the same dark fortress wall, but the big wooden gate in the stone arch is closed now, burning torches on both sides, calm violet night sky. On the left the small black-and-tan puppy of image 3 sits proudly in front of the gate, chest out, happy face, wagging his tail so fast that it blurs. On the right the boss runs away to the RIGHT, {gate}. HE is one body with two heads that quarrel with each other: the two heads are turned face to face, forehead against forehead, and shout at each other, each one blames the other; cape flying, his gate shield on his back, the iron ball drags behind him over the stones; very funny and harmless. {TAIL}

고침: The boss must run AWAY from the dog, out of the picture to the RIGHT. Keep the fortress, the torches, the closed gate and the happy puppy exactly as they are. Repaint only the ogre: he is seen from the side, running to the RIGHT: his body, his belly, his knees and his boots point to the right edge of the picture, his back with the torn red cape and the gate shield tied on it is turned to the dog on the left, the spiked iron ball drags behind him on its chain over the stones. His two heads have turned to each other and quarrel while he runs: the left head looks to the right, the right head looks to the left, nose against nose, both shout angrily at each other, small puffs of steam. He flees in a hurry, dust behind his boots; very funny. Same design as in image 2, same pixel art style.

### stage-11-intro-3

붙인 그림: s_stage-11-intro-3 · b_mole · animals  
{HEAD} SCENE: a big earth cave with glowing blue crystals in the walls, stones fall from the ceiling. On the left the bear cub of image 3 stands on his hind legs and holds up a gigantic cracked rock with both arms, teeth clenched; next to him the tiger cub, impatient, ready to jump, growls to the right; on the ground lie bundles of green mugwort leaves and white garlic bulbs. On the right the boss breaks through the cave wall, {mole}. HE is gigantic, facing LEFT, stuffs a whole bundle of green mugwort and garlic into his huge maw with one claw hand and smashes the rock with the other. Five small black moles with pink noses crawl out of holes in the ground around him. {TAIL}

### stage-11-outro-1

붙인 그림: s_stage-11-outro-1 · b_mole · animals  
{HEAD} SCENE: the same earth cave with glowing blue crystals, golden daylight falls in through a big round cave exit at the right. On the left the bear cub of image 3 sits calm and patient on the ground with a gentle smile. In the middle the tiger cub stands victoriously with a proud grin on a pile of seven dizzy small black moles with spiral eyes and little stars. On the right the beaten boss is stuck HEAD DOWN in his own hole, {mole}. HE shows only his back half: the big furry bottom, the dark rock plates and the glowing cyan crystals on his back and his short hind legs with claws kicking helplessly in the air; his battered golden crown with the miner's helmet has fallen off and lies on the ground beside the hole; very funny. {TAIL}

### stage-12-intro-3

붙인 그림: s_stage-12-outro-1 · b_overlord · animals  
Create an image: a new story illustration for my own 2D game. {STY} Image 1 shows only the PLACE: a dark crystal cave deep under the earth with the golden light of the heart of the earth shining out of a crack in the floor (without the table, without the food, without the guests). Image 2 is the official design of the boss. Image 3 is {SHEET}. SCENE: the hungry king devours the endings of all stories. On the right towers the boss, {overlord}. HE is gigantic, leans greedily forward to the LEFT and sucks a whirling stream of torn, glowing old book pages into the huge maw in his belly; on the pages are only tiny pictures (a castle, a moon, little animals), never letters. On the left the bald eagle with a white head stands with spread wings protectively in front of his friends and holds the last shining golden page tightly against his chest, brave and determined. Behind him crouch his frightened friends, each only once: the white rabbit, the bear cub, the fox cub and the grey wolf cub. Copy the design of the boss from image 2 detail by detail. Exactly one boss. {END}

### stage-12-outro-1

붙인 그림: s_stage-12-outro-1 · b_overlord · animals  
{HEAD} SCENE: a big crystal cave deep under the earth, warm golden light shines up from a glowing crack in the floor in the foreground: the heart of the earth. Behind it stands a long wooden table with a feast: a big roast, bread, pies, fruit, vegetables, soup bowls and cups. All friends of image 3 sit side by side behind and beside the table and look happily at the guest at the right end: the rooster, the tiger cub, the grey wolf cub, the bear cub, the black-and-tan puppy, the green frog, the bighorn sheep, the monkey, the crow; in front of the table the white rabbit, the brown bison calf, the green grasshopper and the red ant; the eagle with spread wings above the table tells a story. At the right end of the table sits the boss as a guest, {overlord}. HE sits on a big chair, calm and satisfied for the first time, a big spoon in one hand and an empty bowl in the other, a napkin at his collar; his face smiles with closed happy eyes and the maw in his belly smiles too; his scythe leans against the wall behind him. {TAIL}

고침: Good composition. Keep the cave, the long table, the food, the glowing hole and the places of everybody, but correct these things. 1. THE KING at the right end must be exactly the king of image 2: the gaunt skull face with long fangs, two gigantic CURLED RAM HORNS with gold rings that curl around beside his cheeks, the tall jagged black and gold crown with amethysts, the beast-head pauldrons, the dark fur collar, the red cape, and the big maw with ivory teeth in his belly that smiles too; he smiles blissfully with closed happy eyes, holds a big wooden spoon and an empty bowl. 2. His scythe that leans behind him is the one of image 2: a colossal black jagged blade like a row of teeth with a gold neck; no purple crystal. 3. Remove the orange Shiba dog: there is only ONE dog, the black-and-tan puppy. 4. The red ant looks exactly like the ant of image 3 (round shiny head, big eyes, mandibles, six legs) and the green grasshopper exactly like the grasshopper of image 3. 5. No wine glasses: wooden cups with fruit juice instead. Same pixel art style with fine pixels.

### stage-13-intro-3

붙인 그림: bg13 · b_destroyer · a_imugi · animals  
Create an image: a new story illustration for my own 2D game. {STY} Image 1 shows the place: the volcanic heart chamber deep under the earth, dark cracked rock floor, glowing lava cracks, orange light (paint the place without the castle and without the portal). Image 2 is the official design of the boss. Image 3 is the official design of the big green serpent. Image 4 is {SHEET}. SCENE: in the middle floats the HEART OF THE EARTH, a big blazing golden-orange crystal heart. The brave green serpent of image 3, very long and as thick as a tree, has wound his body in protective coils around it and has wrapped the heart in his big translucent shining BLUE DRAGON PEARL like a protective bubble; his head rises beside the pearl, he clenches his teeth bravely. On the right towers the boss, {destroyer}. HE is gigantic, facing LEFT, roars and smashes his spiked gauntlet fist against the blue pearl; white cracks spread over the pearl, blue splinters and orange sparks fly. On the left the tiger cub, the fox cub and the white rabbit of image 4, each only once, run to help with determined faces. Dramatic light: the blue glow of the pearl against the red fire of the king. Copy the design of the boss from image 2 detail by detail. Exactly one boss, exactly one serpent. {END}

고침(붙인 그림: imugi): Very good picture. Keep the whole picture exactly as it is: the cave, the light, the glowing heart in the cracked blue glass orb, the boss and his pose, the tiger cub, the fox cub and the rabbit, the composition and the pixel art style. Change only the big snake: she is the thousand-year-old IMUGI of my game, and the new attached image is her official design. Same place, same size, same coiled pose around the orb, same brave look at the boss with open mouth, but now with the design of the attached image: deep teal-green shiny scales in place of the bright green ones, no dark spots, cream belly plates, two small curved grey-brown horns on the head, a row of teal webbed fins on the cheeks and down the back of the neck, a stern brow and amber eyes. She has no legs, no mane and no gold jewelry. One single body with one head and one tail.

### stage-13-outro-1

붙인 그림: s_stage-13-outro-1 · a_dragon · animals  
Create an image. Image 1 is the last story illustration of my own 2D game. Image 2 is the NEW official design of the dragon. Image 3 is {SHEET}. Repaint image 1 as a new and more spectacular version of the same story moment. {STY} Keep the place and the composition: violet evening sky with golden sunbeams and light rain, old pine trees on both sides, floating mountains with waterfalls and in the middle the glowing golden heart of the earth, a dark meadow in front. SCENE: the faithful serpent has just become a dragon and rises into the sky toward the light. The old dragon in the robe disappears completely. In his place flies exactly the dragon of image 2: a very long slender serpent body with teal-green scales and cream belly scales, golden deer antlers, a cream-golden mane and beard, long whiskers, a blue jewel in gold on the forehead, a golden collar with blue gems, clawed front legs, a flame-shaped cream tail tuft, and NO clothes. His whole long body winds through the sky in big elegant curves from the left to the light at the upper right; in one claw he holds the shining blue dragon pearl, which has a fine crack. On the meadow at the lower right sit his friends, seen from behind, and wave and cheer up to him: the tiger cub, the black-and-tan puppy, the white rabbit and the rooster, each only once. Majestic, touching and happy. Exactly one dragon. {END}

고침: Magnificent. Now paint a second version of this picture with a slightly different composition: the dragon is a little bigger and further to the RIGHT. His head with the golden antlers and the claw with the blue pearl are in the upper RIGHT part of the picture (everything of the head is right of 62 percent of the picture width, below the light), his long body winds in big elegant curves from the lower left through the middle up to the right. The upper middle of the picture (between 33 and 60 percent of the width, the top third) shows only violet clouds, rain and golden light, no part of the dragon. The right pine tree is only a dark trunk at the very edge, so that it hides nothing of the dragon. The glowing golden heart of the earth stays in the middle below, the four friends (tiger cub, black-and-tan puppy, white rabbit, rooster) stay on the meadow at the lower right and cheer. Same design of the dragon, same light, same fine pixel art style, wide 16:9. No text.

고침: Wonderful composition. Keep everything exactly as it is and correct only one thing: the dragon has one pair of legs too many. Remove the two legs in the MIDDLE of his body (at half of the picture width, above the golden heart); there his body is only a smooth curve of teal scales and cream belly. He has exactly four legs: two front legs near the golden collar and two hind legs near the tail.

## 보스 카드

**{CARD}** (굶주린 왕 카드를 본보기로) Create an image, square 1:1. Image 1 is a collectible card picture of my own 2D game: plain dark navy background, one golden ring, a big moon, magic flames, tiny golden star sparkles, and thick soft swirling clouds at the bottom that roll in front of the legs and end below in an irregular, soft, curly edge that melts into the plain navy background. Image 2 is the NEW official design of another boss. Paint the card of this other boss with exactly the same layout (same ring, same size and place of the moon, same clouds with the soft curly lower edge) and in the same richly painted fantasy illustration style (smooth painterly shading, crisp dark outlines; NOT pixel art). The character is {보스}. {자세} The king of image 1 disappears completely, nothing of him remains. Copy the design from image 2 detail by detail: same head, same face, same proportions, same equipment, same colors. The character is big, stands in front of the golden ring and bursts a little out of it, fully inside the picture, nothing is cut off; only the feet disappear in the clouds. Behind the character {달과 불꽃}; the clouds are tinted by that light. The lowest part of the picture below the clouds is only plain dark navy (a name plate will be placed there later). No text, no letters, no name plate, no border.

### 굶주린 왕

붙인 그림: c_boss-overlord · b_overlord  
Create an image, square 1:1. Image 1 is a collectible card picture of my own 2D game: plain dark navy background, one thin golden ring, a big moon, magic flames, swirling clouds at the bottom, tiny golden star sparkles. Image 2 is the NEW official design of the boss. Paint a new card picture with exactly the same layout and the same richly painted fantasy illustration style as image 1 and image 2 (smooth painterly shading, crisp dark outlines; NOT pixel art), but the character is {overlord}. Three-quarter view facing right, legs apart, the scythe stands diagonal beside him on the left, the other hand raised with a violet soul flame. The character of image 1 disappears completely. Copy the design from image 2 detail by detail: same head, same face, same proportions, same equipment, same colors. He is big, stands in front of the golden ring and bursts a little out of it, fully inside the picture, nothing is cut off; only the feet disappear in the swirling clouds. Behind him a big violet full moon and blazing violet soul flames. The lowest fifth of the picture below the clouds is only plain dark navy (a name plate will be placed there later). No text, no letters, no name plate, no diamonds, no border.

고침: Very good. Keep the whole picture exactly as it is: the character, the moon, the flames, the golden ring and the sparkles. Repaint only the lower edge: the clouds are cut off there by a hard straight line. Let thick soft swirling clouds roll across the whole width in front of the lower legs, so that the feet disappear in them, and let the clouds end below in an irregular, soft, curly edge that melts into the plain dark navy background. No straight edge anywhere. The lowest part of the picture stays plain dark navy.

### 우람멧돼지

붙인 그림: c_boss-boss_boar · b_boar  
Create an image, square 1:1. Image 1 is a collectible card picture of my own 2D game: plain dark navy background, one thin golden ring, a big moon, magic flames, swirling clouds at the bottom, tiny golden star sparkles. Image 2 is the NEW official design of the boss. Paint a new card picture with exactly the same layout and the same richly painted fantasy illustration style as image 1 and image 2 (smooth painterly shading, crisp dark outlines; NOT pixel art), but the character is {boar}. Three-quarter view facing right, front hoof raised, head lowered to charge, roaring. The character of image 1 disappears completely. Copy the design from image 2 detail by detail: same head, same face, same proportions, same equipment, same colors. He is big, stands in front of the golden ring and bursts a little out of it, fully inside the picture, nothing is cut off; only the feet disappear in the swirling clouds. Behind him a big pale violet full moon and violet flames with flying leaves and thorns. The lowest fifth of the picture below the clouds is only plain dark navy (a name plate will be placed there later). No text, no letters, no name plate, no diamonds, no border.

고침: Very good. Keep the whole picture exactly as it is: the character, the moon, the flames, the golden ring and the sparkles. Repaint only the lower edge: the clouds are cut off there by a hard straight line. Let thick soft swirling clouds roll across the whole width in front of the lower legs, so that the feet disappear in them, and let the clouds end below in an irregular, soft, curly edge that melts into the plain dark navy background. No straight edge anywhere. The lowest part of the picture stays plain dark navy.

### 박쥐왕

붙인 그림: c_boss-boss_bat · b_bat  
Create an image, square 1:1. Image 1 is a collectible card picture of my own 2D game: plain dark navy background, one thin golden ring, a big moon, magic flames, swirling clouds at the bottom, tiny golden star sparkles. Image 2 is the NEW official design of the boss. Paint a new card picture with exactly the same layout and the same richly painted fantasy illustration style as image 1 and image 2 (smooth painterly shading, crisp dark outlines; NOT pixel art), but the character is {bat}. Three-quarter view facing right, hovering, both wings spread wide in front of the ring, claws ready to grab, roaring. The character of image 1 disappears completely. Copy the design from image 2 detail by detail: same head, same face, same proportions, same equipment, same colors. He is big, stands in front of the golden ring and bursts a little out of it, fully inside the picture, nothing is cut off; only the feet disappear in the swirling clouds. Behind him a big pale violet full moon and violet flames and lightning. The lowest fifth of the picture below the clouds is only plain dark navy (a name plate will be placed there later). No text, no letters, no name plate, no diamonds, no border.

고침: Very good. Keep the whole picture exactly as it is: the character, the moon, the flames, the golden ring and the sparkles. Repaint only the lower edge: the clouds are cut off there by a hard straight line. Let thick soft swirling clouds roll across the whole width in front of the lower legs, so that the feet disappear in them, and let the clouds end below in an irregular, soft, curly edge that melts into the plain dark navy background. No straight edge anywhere. The lowest part of the picture stays plain dark navy.

### 숲의 그림자

붙인 그림: g_c_overlord2 · b_shadow  
{CARD} 보스 {shadow} · 자세: Three-quarter view facing right, long arms spread, claws open; behind the ribs of roots in his chest shines the swallowed silver-white full moon. · 뒤: only the thin bright rim of a dark eclipsed moon and black and violet shadow flames

### 해골 장군

붙인 그림: g_c_overlord2 · b_bone  
{CARD} 보스 {bone} · 자세: Three-quarter view facing right, legs apart, the bone greatsword in the near hand points down to the left, the other iron-clawed hand raised to command. · 뒤: a big blood-orange full moon and crimson war flames

### 서리 망령

붙인 그림: g_c_overlord2 · b_frost  
{CARD} 보스 {frost} · 자세: Three-quarter view facing right, howling, one icy clawed hand open, the staff upright in the other hand. · 뒤: a big pale icy-blue full moon and icy cyan flames and whirling snow

### 까막 사제

붙인 그림: g_c_overlord2 · b_lich  
{CARD} 보스 {lich} · 자세: Three-quarter view facing right, beak wide open in a curse, the staff with the rib-cage lantern in the near hand, the other clawed hand raised. · 뒤: a big pale green full moon and poison-green soul flames and flying black feathers

### 용암 바위 거인

붙인 그림: g_c_overlord2 · b_lava  
{CARD} 보스 {lava} · 자세: Three-quarter view facing right, roaring with lava on his jaw, one gigantic fist hanging, the other hand raised; a golden leaf-shaped fan glows inside the furnace in his belly. · 뒤: a big glowing orange full moon behind smoke and bright orange lava flames

### 안개 늪의 마녀

붙인 그림: g_c_overlord2 · b_witch  
{CARD} 보스 {witch} · 자세: Three-quarter view facing right, grinning wickedly, a big shining golden ball in one clawed hand, the staff in the other. · 뒤: a big pale green full moon and poison-green magic flames and swamp mist

### 그믐의 해골 기사

붙인 그림: g_c_overlord2 · b_knight  
{CARD} 보스 {knight} · 자세: Three-quarter view facing right, the crescent greatsword in the near hand points down to the left, the other hand holds up his own laughing skull head in the horned helmet. · 뒤: a big dark eclipsed moon with a bright silver-blue rim and blue-white soul flames

### 마계 문지기

붙인 그림: g_c_overlord2 · b_gate  
{CARD} 보스 {gate} · 자세: Front view, both heads snarl, the gate shield stands on the right side beside him, the spiked iron ball hangs on its chain on the left. · 뒤: a big blood-red full moon and violet portal light and red flames

### 땅굴 대왕

붙인 그림: g_c_overlord2 · b_mole  
{CARD} 보스 {mole} · 자세: Three-quarter view facing right, roaring with a wide open maw, one digging hand hanging forward, the other raised with spread claws. · 뒤: a big amber full moon and amber flames, glowing cyan crystals and flying stones

### 파괴의 왕

붙인 그림: g_c_overlord2 · b_destroyer  
{CARD} 보스 {destroyer} · 자세: Three-quarter view facing right, legs apart, roaring, one spiked gauntlet fist hanging, the other clawed hand raised with glowing fingertips. · 뒤: a big burning red cracked full moon and blazing orange and red fire

### 덤불멧돼지

붙인 그림: g_c_overlord2 · b_mini  
{CARD} 보스 {mini} · 자세: Three-quarter view facing right, front hoof raised, head lowered to charge, snorting. · 뒤: a big pale autumn-orange full moon and violet and orange flames with whirling red leaves
