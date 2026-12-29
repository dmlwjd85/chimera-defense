"""우람멧돼지 — 뼈와 동작(2026-12-30 새 디자인). 네 엄니로 퍼 올리고 찢고 물어 던지고, 벌떡 일어서서 온 무게로 내려찍음. 몸틀은 quad.py"""
from quad import *; import boar_still as S
T = quad(S.S); SETS = sets(T)
FUR, MOSS, GOLD, EYE, BONE = (lambda L, C, h: (h < 62 or h > 340) and C > 5), (lambda L, C, h: 92 < h < 135 and C > 14), (lambda L, C, h: 62 <= h < 92 and C > 26 and not (L > 58 and C < 44)), (lambda L, C, h: 30 < h < 75 and C > 62), (lambda L, C, h: 70 < h < 105 and L > 60 and C < 30)
VAR = {'t1': ramps(S.S, eye=(EYE, ['#18a8d0', '#7cf0ff', '#e8ffff']), gold=(GOLD, ['#20242c', '#4c5868', '#96a4b6', '#e8f0f8']), moss=(MOSS, ['#1c1430', '#46307a', '#8258c8', '#c8a4f4']), fur=(FUR, ['#0c0e14', '#1e222c', '#363c4c', '#5a6276', '#8c94a8', '#ccd2de'])),      # 하드: 먹빛 털에 보랏빛 이끼, 푸른 눈
       't2': ramps(S.S, eye=(EYE, ['#ff2a10', '#ffa030', '#fff0a0']), gold=(GOLD, ['#4c0c10', '#a01c20', '#e85038', '#ffd0a0']), moss=(MOSS, ['#5c1404', '#c03c0c', '#ff8a20', '#ffe07c']), fur=(FUR, ['#3a2a30', '#86707a', '#baa6ac', '#ddd0d0', '#f4ecea', '#ffffff']))}      # 신계: 흰 털에 불붙은 이끼
if __name__ == '__main__': run_cli(SETS, T.K, 'boss_boar', '우람멧돼지', T.at(590, 0)[0], VAR, '새 디자인', 'gore', 'stomp', ('charge', 1, 7, 'scrape'), (0, 0, 430, 335))
