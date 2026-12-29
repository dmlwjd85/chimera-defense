"""보스 14종의 목소리 설명과 본보기로 읽힌 글(2026-12-30 "더빙도 퀜으로 해서 더 와일드하고 강한 느낌으로 해줘").
설명은 영어가 잘 들음. 본보기 글의 분위기가 목소리에 그대로 묻음: "!"가 많은 글을 읽히면 높은 고함(250~340Hz)이 되므로 낮게 으르렁거리는 글로.
고함은 녹음할 때 대사가 냄. 어떤 사람이나 회사의 목소리도 본보기로 쓰지 않고 글로만 디자인함"""
_G = "Extremely low, guttural, growling chest voice with heavy vocal fry and gravel, like a huge beast that has learned to speak. Enormous, thick, menacing, savage. He does not shout here: he growls slowly through his teeth, right next to the microphone. Never high-pitched, never thin, never young, never cute, never cheerful. Native Seoul Korean, clear pronunciation. Clean studio recording, no music, no background."
_R = "Rough, gravelly, animalistic, enormous chest resonance. Raw, wild, powerful and threatening, like a monster boss in a dark fantasy game. Never high-pitched, never squeaky, never cute, never calm. Professional Korean voice actor, native Seoul Korean, clear pronunciation. Clean studio recording, no music."
def D(who, hz, more): return f"{who}. Speaking pitch around {hz} Hz. {more} " + _G
V = {
 'boar': (D("A massive Korean man in his fifties voicing a colossal savage war boar warlord", 75, "Snorting, hoarse, brutal, dripping with violence."), "크르르르. 내 숲에 발을 들였구나. 뼈까지 짓밟아 주마. 밤은 끝나지 않는다."),
 'mini': (D("A burly Korean man in his thirties voicing a ferocious thorn-covered war boar", 95, "Snarling, hot-blooded, spitting every word, barely holding back his rage."), "크르릉. 거기 서라. 이 가시로 네놈들을 전부 꿰어 주마. 한 놈도 못 도망간다."),
 'bat': (D("A Korean man in his forties voicing a cruel monstrous bat king", 100, "Hissing, rasping, predatory, with a dark throaty chuckle between the words."), "크흐흐흐. 밤하늘은 전부 내 것이다. 이 날개 밑에 들어온 놈은 살아 나가지 못한다."),
 'bone': (D("A Korean man in his fifties voicing an undead skeleton general", 88, "Dry, cracked, commanding, merciless, like bones grinding on iron."), "산 자들의 숨통을 끊어라. 이 성은 이 장군의 것이다. 물러서는 놈은 뼈째로 부순다."),
 'lich': (D("A Korean man in his sixties voicing a raven high priest of a storm graveyard", 92, "Croaking, crow-like rasp in the throat, fanatical, venomous, chanting a curse."), "저주가 내린다. 무릎을 꿇어라. 너희의 무덤은 이미 파 두었다. 폭풍이 오고 있다."),
 'witch': ("A Korean woman in her seventies voicing a terrifying swamp witch. Very low, raspy, cracked, smoky old voice around 140 Hz with heavy vocal fry, a cruel throaty chuckle, every word dripping with malice, growling slowly right next to the microphone. Never young, never sweet, never high-pitched, never shouting. Native Seoul Korean, clear pronunciation. Clean studio recording, no music.", "흐흐흐흐. 제 발로 내 늪에 들어왔구나. 뼈까지 푹 고아 주마. 독안개가 네 숨통을 조인다."),
 'knight': (D("A Korean man in his forties voicing a headless death knight of the dark moon", 82, "Cold, proud, furious under control, resonating as if from inside steel armor."), "검을 들어라. 그믐의 이름으로 네 목을 치겠다. 달은 다시 뜨지 않는다."),
 'gate': (D("A gigantic Korean man in his forties voicing a two-headed demon ogre", 72, "Brutish, thick, heavy tongue, dangerously strong, every word lands like a hammer."), "누가 내 문을 두드리느냐. 한 놈도 못 지나간다. 머리를 뽑아 버리겠다."),
 'mole': (D("A fat massive Korean man in his fifties voicing a monstrous man-eating mole king", 80, "Wet, greedy, drooling, sniffing between the words, hungry for flesh."), "크흐흐. 고기 냄새가 난다. 땅속은 전부 내 배 속이다. 통째로 삼켜 주마."),
 'overlord': (D("A Korean man in his sixties voicing a demon king whose hunger devours the world", 68, "Majestic, crushing, endless dark power, slow as a falling mountain."), "작은 것들아. 무릎을 꿇어라. 지구의 심장은 내 것이다. 모든 것을 삼켜 주마."),
 'destroyer': (D("A Korean man in his forties voicing the King of Destruction, the most violent creature in the world", 65, "Lion-like growl vibrating under every word, pure rage about to explode."), "크르르르. 전부 부숴 버리겠다. 가질 수 없다면 산산조각을 내 주마. 세상이 무너진다."),
 'shadow': ("A Korean man in his forties playing an ancient forest demon made of darkness. A deep, breathy, whispering growl around 80 Hz, hollow and hungry, slow, then suddenly swelling with violence. " + _R, "달빛은 내가 삼켰다. 숨소리가 들리는구나. 도망쳐라. 어둠은 너보다 빠르다. 뼈째로 삼켜 주마."),
 'frost': ("A Korean man in his seventies playing an ancient grandfather ghost king of an ice cave. Deep, cracked, wheezing old bass around 90 Hz, wind-like breath, terrifying and majestic, slow at first, then roaring like a blizzard. " + _R, "겨울은 끝나지 않는다. 얼어붙은 천 년의 분노를 보여 주마. 뼛속까지 얼려 주겠다. 모두 부서져라!"),
 'lava': ("A Korean man in his fifties playing a colossal lava rock giant, a living volcano. The lowest possible rumbling bass around 70 Hz, huge, slow and heavy, grinding like boulders, erupting into a thunderous roar. " + _R, "쿠르르릉. 땅이 갈라진다. 작은 벌레들아, 전부 녹여 주마. 산이 무너진다. 모두 불타라!"),
}
# 크게 외치는 본보기(등장·필살기). 높은 고함을 골라 다듬을 때 한 옥타브 가까이 낮추면 거인의 포효가 됨. 여기 없는 보스는 위의 설명에서 크게 나온 것을 고름
LOUD = {
 'boar': ("A Korean man in his fifties playing a gigantic savage war boar warlord. Very deep, hoarse, growling bass around 85 Hz. Bellows like a charging beast, snorts, brutal and boastful, fast and explosive. " + _R, "크르르! 감히 내 숲에 발을 들여? 뼈까지 짓밟아 주마! 밤은 끝나지 않는다. 전부 박살을 내 주겠다!"),
 'bat': ("A Korean man in his thirties playing a mad bat king who hunts at night. Harsh, hissing, screeching rasp around 140 Hz with a cruel cackle, wild and unpredictable, sharp consonants, predatory. " + _R, "크하하! 밤하늘은 전부 내 것이다! 이 날개 밑에 들어온 놈은 살아 나가지 못한다. 자, 피 냄새가 나는구나!"),
 'knight': ("A Korean man in his forties playing a headless death knight of the dark moon. Deep, cold, furious baritone around 95 Hz echoing from inside steel armor, proud and violent, every sentence like a sword stroke. " + _R, "검을 들어라! 그믐의 이름으로 네 목을 치겠다. 달은 다시 뜨지 않는다. 결투다! 피할 곳은 없다!"),
}
