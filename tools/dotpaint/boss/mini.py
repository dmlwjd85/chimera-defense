"""덤불멧돼지 — 뼈와 동작(2026-12-30 새 디자인). 우람멧돼지의 사촌: 몸틀과 동작이 같고 원화만 다름. 몸틀은 quad.py"""
from quad import *; import mini_still as S
T = quad(S.S); SETS = sets(T, drop=('toss',))
FUR, LEAF, WOOD, RUNE = (lambda L, C, h: (h < 58 or h > 340) and C > 5), (lambda L, C, h: 28 < h < 70 and C > 38), (lambda L, C, h: 58 <= h < 95 and C > 14), (lambda L, C, h: 290 < h < 335 and C > 30)
VAR = {'t1': ramps(S.S, rune=(RUNE, ['#0c4a1c', '#24b04c', '#8cff8c', '#f0fff0']), leaf=(LEAF, ['#1c0a34', '#4c1c84', '#8c44d0', '#d8a0ff']), fur=(FUR, ['#0c0c10', '#1e1c24', '#363240', '#585064', '#8a8098', '#c8c0d0'])),      # 하드: 검은 털에 보랏빛 낙엽, 풀빛 무늬
       't2': ramps(S.S, rune=(RUNE, ['#8c3c04', '#ff9c14', '#ffe064', '#fffce0']), leaf=(LEAF, ['#0c3454', '#1c78b0', '#58c4ec', '#d4f6ff']), wood=(WOOD, ['#20303c', '#48606c', '#84a0ac', '#dceef4']), fur=(FUR, ['#28303c', '#505c6c', '#848f9e', '#b4bec8', '#dce2e8', '#ffffff']))}      # 신계: 흰 털에 서리 낙엽, 금빛 무늬
if __name__ == '__main__': run_cli(SETS, T.K, 'miniboss', '덤불멧돼지', T.at(590, 0)[0], VAR, '새 디자인', 'gore', 'stomp', ('charge', 1, 7, 'scrape'), (0, 0, 430, 335))
