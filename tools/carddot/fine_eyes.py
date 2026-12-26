"""촘촘한 도트용 손 도장: 이름 → [(x, y, [글자 그림…])]. 글자는 fine.py의 COL. MAG = 자주 배경 원화"""
MAG2 = set('auto_monkey_wolf auto_rooster_wolf auto_eagle_wolf auto_monkey_rooster auto_dog_fox auto_monkey_rabbit auto_crow_monkey auto_grasshopper_rabbit auto_grasshopper_wolf auto_grasshopper_tiger auto_bear_grasshopper'.split())      # 자주 배경이지만 풀빛이 아닌 짐승(2026-12-25 다시 받은 그림)
MAG2 |= {'auto_' + '_'.join(sorted((q, 'snake'))) for q in 'bear tiger fox rabbit bison wolf dog bighorn monkey rooster crow eagle frog grasshopper ant'.split()}      # 뱀 키메라 15종(2026-12-26)
MAG = set('auto_ant_frog auto_ant_grasshopper auto_bear_frog auto_bear_grasshopper auto_bighorn_frog auto_bighorn_grasshopper auto_bison_grasshopper auto_crow_frog auto_crow_grasshopper auto_dog_frog auto_dog_grasshopper auto_eagle_frog auto_eagle_grasshopper auto_fox_frog auto_frog_grasshopper auto_frog_monkey auto_frog_rabbit auto_frog_rooster auto_frog_tiger auto_frog_wolf auto_grasshopper_monkey auto_grasshopper_rabbit auto_grasshopper_rooster auto_grasshopper_tiger auto_grasshopper_wolf bullfrog'.split())
PAL = {'tiger_spirit': ((0x3a, 0xa0, 0xd0), (0x24, 0x60, 0xa8), (0x8a, 0x36, 0x2a), (0xc8, 0x66, 0x50))}
EYE2 = {
 'auto_bear_dog': [(236, 60, ['K', 'K', 'K', 'K', 'K'])],
 'tiger_spirit': [(165, 34, ['KKK..........', 'KKKKKK.......', '.KKKKKKKK....', '..KYhKKYKK...', '..KYYKKYYKK..', '...KYYYYoKK..', '....KKKKKK...', '..www....ww..']), (191, 35, ['....KK', '..KKKK', '.KKKKK', '.KYKYK', '.KYKYK', '.KYYK.', '..KK..']), (187, 43, ['.KKKKKKKKKK', 'KrpppprrrrK', 'KrrpprrrrrK', '.KKrrrrKKK.', '...KrrrK...', '....KKK....', '.....K.....']), (177, 24, ['..KKKKK.......', '.KgYYgKKK.....', '.KgYggggYKKK..', '.KgKbbKKggYgK.', '.KgKbhbbKgggK.', '..KgKBBbKggK..', '..KgggKKgggK..', '...KKKggggK...', '......KKKK....'])],
}

# 표정: mouth 윗입술 선(입꼬리→끝), depth 아래턱 두께, eyes (가운데x, y, 반너비, 반높이, 기울기)
FACES = {
 'wolf': dict(mouth=[(173, 61), (178, 64), (184, 67), (190, 68), (197, 66)], depth=8, eyes=[(176, 40, 5, 3.4, 12), (196, 40, 3.2, 3.8, 0)]),
 'tiger': dict(mouth=[(163, 41), (170, 40), (177, 40), (185, 40), (192, 38)], depth=13, eyes=[(165, 19, 6, 3.4, 12), (190, 19, 3.4, 3.8, 0)]),
 'fox_spirit': dict(mouth=[(176, 113), (183, 116), (190, 118), (196, 116)], depth=6, eyes=[(176, 103, 6, 3.4, 15), (193, 104, 3.4, 3.4, 0)]),
}
