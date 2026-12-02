# 기적 키메라(강이 다른 짝) 53종 주문서 — 2026-12-02 "키메라 기본 이미지 없으면 작업, 리코스 3시안 후 픽셀랩으로 확정".
# 사용자 결정: 53종은 한 장 그림만 먼저(동작은 나중). 같은 글로 리코스 시안·PixelLab 원화를 주문한다.
# 몸은 앞 동물(look) 한 몸 + 뒤 동물 부위 2~3개. 부모 색은 우리 게임 성체 그대로:
#  곰 검은 반달곰(가슴 흰 반달) · 호랑이 주황 줄무늬 · 여우 주황+흰 꼬리끝 · 토끼 흰색+분홍 귀 · 들소 갈색 갈기+짧은 검은 뿔
#  늑대 회색 · 개 시바 주황+말린 꼬리 · 큰뿔양 크림색+말린 뿔 · 원숭이 갈색+분홍 얼굴
#  수탉 빨간 볏·초록 꼬리깃 · 까마귀 윤기 나는 검정 · 독수리 흰 머리+갈색 몸+노란 부리 · 개구리 연두 · 베짱이 초록 더듬이·날개 · 개미 빨강
# key: (이름, 앞 동물, 몸 설명)
M = {
 'bear+rooster': ('곰수탉', 'bear', "a black moon bear with a big red rooster comb and wattle on its head and a fan of glossy green rooster tail feathers"),
 'bear+crow': ('곰까마귀', 'bear', "a black moon bear with a pair of glossy black crow wings folded on its back and a short black crow beak instead of a snout"),
 'bear+eagle': ('독수리곰', 'eagle', "a stocky bald eagle with a white feathered head, round black bear ears and thick furry black bear legs with big paws instead of talons"),
 'bear+frog': ('곰개구리', 'bear', "a black moon bear with a round pale green frog belly, big bulging frog eyes on top of its head and green webbed feet"),
 'bear+grasshopper': ('곰베짱이', 'bear', "a black moon bear with two long thin green grasshopper antennae and small translucent green grasshopper wings on its back"),
 'rooster+tiger': ('호랑이수탉', 'tiger', "an orange striped tiger with a red rooster comb and wattle and a fan of glossy green rooster tail feathers instead of a tail"),
 'eagle+tiger': ('호랑이독수리', 'tiger', "an orange striped tiger with a pair of big brown eagle wings on its back and a crest of white eagle feathers on its head"),
 'frog+tiger': ('호랑이개구리', 'tiger', "a round chubby tiger with green frog skin between its orange stripes, big bulging frog eyes on top of its head and green webbed paws"),
 'grasshopper+tiger': ('호랑이베짱이', 'tiger', "an orange striped tiger with two long thin green grasshopper antennae and small green grasshopper wings on its back"),
 'ant+tiger': ('호랑이개미', 'tiger', "an orange striped tiger with red ant antennae, small red ant mandibles at its mouth and a round shiny red ant abdomen instead of a tail"),
 'fox+rooster': ('여우수탉', 'fox', "an orange fox with a red rooster comb and wattle and a tail made of glossy green rooster feathers with a white tip"),
 'eagle+fox': ('독수리여우', 'eagle', "a bald eagle with orange fox fur on its body and wings, pointy orange fox ears on its white head and a fluffy white-tipped fox tail"),
 'fox+frog': ('개구리여우', 'frog', "a chubby green frog with pointy orange fox ears, orange fox paws and a fluffy orange white-tipped fox tail"),
 'ant+fox': ('개미여우', 'ant', "a red ant with an orange fox face, pointy orange fox ears and a fluffy white-tipped fox tail instead of an abdomen"),
 'rabbit+rooster': ('토끼수탉', 'rabbit', "a white rabbit with a red rooster comb between its long pink ears and a small fan of green rooster tail feathers instead of a cotton tail"),
 'crow+rabbit': ('까마귀토끼', 'crow', "a glossy black crow with long upright black rabbit ears with pink insides and a round white cotton tail"),
 'eagle+rabbit': ('독수리토끼', 'eagle', "a bald eagle with long upright white rabbit ears with pink insides and big fluffy white rabbit hind feet"),
 'frog+rabbit': ('개구리토끼', 'frog', "a green frog with long upright rabbit ears that are green outside and pink inside and a round white cotton tail"),
 'grasshopper+rabbit': ('토끼베짱이', 'rabbit', "a white rabbit with two long thin green grasshopper antennae between its ears and small green grasshopper wings on its back"),
 'ant+rabbit': ('개미토끼', 'ant', "a red ant with long upright red rabbit ears with pink insides and a round white cotton tail on its abdomen"),
 'rooster+wolf': ('늑대수탉', 'wolf', "a grey wolf with a red rooster comb and wattle and a tail made of glossy green rooster feathers"),
 'bighorn+rooster': ('큰뿔양수탉', 'bighorn', "a cream bighorn sheep with big curled horns, a red rooster comb between the horns and a fan of green rooster tail feathers"),
 'grasshopper+rooster': ('수탉베짱이', 'rooster', "a rooster with green grasshopper wings, two long thin green antennae above its red comb and long green grasshopper hind legs"),
 'ant+rooster': ('개미수탉', 'ant', "a red ant with a red rooster comb and wattle on its head and a small fan of green rooster tail feathers on its abdomen"),
 'dog+rooster': ('개수탉', 'dog', "an orange shiba dog with a red rooster comb and wattle and a curled tail made of glossy green rooster feathers"),
 'monkey+rooster': ('원숭이수탉', 'monkey', "a brown monkey with a red rooster comb on its head, a red wattle under its pink face and a long curly tail ending in green rooster feathers"),
 'bison+crow': ('들소까마귀', 'bison', "a brown bison with a pair of glossy black crow wings on its hump and a shaggy mane of black crow feathers"),
 'crow+wolf': ('늑대까마귀', 'wolf', "a grey wolf with a pair of glossy black crow wings on its back and black crow feathers mixed into its neck fur"),
 'bighorn+crow': ('까마귀큰뿔양', 'crow', "a glossy black crow with big curled cream ram horns and a fluffy cream wool collar"),
 'crow+frog': ('까마귀개구리', 'crow', "a glossy black crow with big bulging frog eyes and long green frog legs with webbed feet"),
 'crow+grasshopper': ('까마귀베짱이', 'crow', "a glossy black crow with two long thin green grasshopper antennae and long green grasshopper hind legs"),
 'ant+crow': ('까마귀개미', 'crow', "a glossy black crow with red ant antennae on its head and red ant legs, and a round shiny red ant abdomen as its tail"),
 'crow+monkey': ('까마귀원숭이', 'crow', "a glossy black crow with a pink monkey face, small round brown monkey ears and a long curly brown monkey tail"),
 'bison+grasshopper': ('들소베짱이', 'bison', "a brown bison with two long thin green grasshopper antennae between its short black horns and small green grasshopper wings on its hump"),
 'ant+bison': ('들소개미', 'bison', "a brown bison with red ant antennae, big red ant mandibles beside its short black horns and shiny red armored ant legs"),
 'eagle+wolf': ('독수리늑대', 'eagle', "a bald eagle with grey wolf fur on its body, pointy grey wolf ears on its white head and a bushy grey wolf tail"),
 'frog+wolf': ('늑대개구리', 'wolf', "a grey wolf with green frog skin patches, big bulging frog eyes on top of its head and green webbed paws"),
 'grasshopper+wolf': ('늑대베짱이', 'wolf', "a grey wolf with two long thin green grasshopper antennae and small green grasshopper wings on its back"),
 'ant+wolf': ('늑대개미', 'wolf', "a grey wolf with red ant antennae, small red ant mandibles at its mouth and a round shiny red ant abdomen instead of a tail"),
 'bighorn+eagle': ('독수리큰뿔양', 'eagle', "a bald eagle with big curled cream ram horns on its white head and fluffy cream wool on its chest"),
 'eagle+grasshopper': ('독수리베짱이', 'eagle', "a bald eagle with two long thin green grasshopper antennae and long green grasshopper hind legs"),
 'ant+eagle': ('독수리개미', 'eagle', "a bald eagle with red ant antennae on its white head and shiny red armored ant legs"),
 'dog+eagle': ('독수리개', 'eagle', "a bald eagle with orange shiba dog ears, an orange shiba muzzle with a black nose and a curled orange shiba tail"),
 'bighorn+frog': ('개구리큰뿔양', 'frog', "a green frog with big curled cream ram horns and a fluffy cream wool coat on its back"),
 'bighorn+grasshopper': ('큰뿔양베짱이', 'bighorn', "a cream bighorn sheep with big curled horns, two long thin green grasshopper antennae and long green grasshopper hind legs"),
 'ant+bighorn': ('큰뿔양개미', 'bighorn', "a cream bighorn sheep with big curled horns, red ant antennae and shiny red armored ant legs"),
 'frog+grasshopper': ('개구리베짱이', 'frog', "a green frog with two long thin grasshopper antennae, small green grasshopper wings and long green grasshopper hind legs"),
 'ant+frog': ('개구리개미', 'frog', "a green frog with red ant antennae, small red ant mandibles and shiny red ant shell plates on its back"),
 'dog+frog': ('개구리개', 'frog', "a green frog with orange shiba dog ears, an orange shiba muzzle and a curled orange shiba tail"),
 'frog+monkey': ('개구리원숭이', 'frog', "a green frog with a pink monkey face, small round brown monkey ears and a long curly brown monkey tail"),
 'dog+grasshopper': ('개베짱이', 'dog', "an orange shiba dog with two long thin green grasshopper antennae and small green grasshopper wings on its back"),
 'grasshopper+monkey': ('원숭이베짱이', 'monkey', "a brown monkey with two long thin green grasshopper antennae and small green grasshopper wings on its back"),
 'ant+dog': ('개개미', 'dog', "an orange shiba dog with red ant antennae, small red ant mandibles and a round shiny red ant abdomen instead of a tail"),
}
LYCOS = ("chmrpx, a cute chimera creature with one single body: {d}. Facing right, side view, full body, standing on four legs like an animal, "
         "pixel art, chibi game sprite, big head, big glossy eyes, thick dark brown outline, cel shading, vivid colors, plain flat light grey background")
LYCOS_NEG = ("text, letters, watermark, signature, logo, frame, border, two animals, two heads, extra heads, multiple creatures, human, humanoid, clothes, "
             "scenery, ground, shadow, blurry, photo, realistic, 3d render, deformed, cropped")
