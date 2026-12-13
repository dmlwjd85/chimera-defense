# 뱀(→이무기→용) 원화 주문서 — 2026-12-13 사용자 "뱀 추가해줘. 이무기로 성장하고 최종은 용이야 … 메두사쪽으로 가자 딜러로"
# 단계: baby 어린 뱀 · teen 성장기 뱀 · adult 이무기 · myth 용. 스타일 = 같은 단계의 호랑이 원화(외곽선·명암·세밀함만, 색은 글대로)
COMMON = ("Drawn in exactly the same chibi casual pixel-art style as the style image (our animal heroes): big head, big glossy eyes, thick dark brown outline, "
          "2-3 tone cel shading, same brightness and vividness, same pixel size. Facing right in three-quarter side view, full body visible. No background, no ground shadow, no text, no props unless described.")
S = {
 'baby': (60, 50, "A tiny cute baby snake: a small jade-green snake curled in one loose coil on the ground with its little head raised, huge round glossy golden eyes, a tiny red forked tongue sticking out, pale yellow belly. No legs, no arms."),
 'teen': (92, 68, "A young jade-green snake: body coiled in two loops on the ground with its head and neck raised in an S shape, pale yellow belly scales, a row of darker green diamond marks along its back, big alert golden eyes with slit pupils, red forked tongue out. No legs, no arms."),
 'adult': (112, 92, "An imugi, a great Korean serpent that has not yet become a dragon: a big thick dark teal-green serpent with a pale gold belly, heavy body coiled on the ground with its head and chest reared up high, two small stubby horn bumps on its head, a short teal fin-like mane behind the head, piercing glowing golden eyes with slit pupils and a hypnotic stare like Medusa, small fangs showing, red forked tongue. No legs, no arms, no wings."),
 'myth': (104, 110, "A wise Korean dragon spirit standing upright like a person (same anthropomorphic chibi body as the style image): a teal-green dragon head with two branching golden antler horns, long whiskers, a flowing teal mane and golden eyes, wearing a dark blue and gold Korean royal robe, a long scaled dragon tail curling behind, holding a glowing blue pearl orb in one clawed hand."),
}
STYLE = {'baby': 'baby', 'teen': 'teen', 'adult': 'adult', 'myth': 'myth'}
def desc(st): return S[st][2] + ' ' + COMMON
