# 그래픽 A급 실험판 (시안 전용, 배포 금지)

이 가지(`look-lab`)는 제안을 진짜 게임 위에서 보여 주려고 만든 것입니다. main에 합치지 않습니다. 고르면 하나씩 새로 다듬어 옮깁니다.

- 주소에 `?look=` 글자를 붙임: `s` 우리 동물 1.6배 · `l` 스테이지 빛과 맞는 순간 빛 · `h` 몸 모양 그림자 · `d` 앞뒤 깊이 · `u` 화면 비우기 · `c` 선·원 효과 숨기고 체력 막대 한 줄
- 빛이 있는 곳: forest-1, forest-2, stage-5, stage-7 (`src/scenes/lookLab.js`의 `LIGHT`)
- 그리는 코드: `src/rig/alive/AliveGL.js`의 `LIT`(주변빛 → 주광 테두리 → 둘째 빛 → 그늘 → 외곽선)
- 앞그림: `front.py`가 `tools/scenery`로 `public/assets/temp/lab-front-<배경>.png`를 구움
- 찍기: `multi.py <배경> <글자|-> <앞이름> <초,초>` · 영상 `filmab.py` · 덮은 넓이와 속도 `cover.py`, `cost.py` · 나란히 `pair.py`. 경로는 작업 컴퓨터 기준(`/tmp/look`, 저장된 판은 `runs/`)이라 옮겨 적어야 함
