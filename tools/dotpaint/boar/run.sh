#!/bin/bash
# 우람멧돼지 새 도트(2026-12-25): 도감 카드 원화 → 멧돼지만 떼기 → 발굽 잇기 → 16색 도트 → 한 칸씩 손보기 → 난이도별 색
# 쓰는 법: bash tools/dotpaint/boar/run.sh   → art-src/dotpaint/boss_boar/boar_t{0,1,2}.png
set -e
H=$(cd "$(dirname "$0")" && pwd); R=$(cd "$H/../../.." && pwd); W=$(mktemp -d); cp "$H"/*.py "$W"; cd "$W"
python3 -c "from PIL import Image; Image.open('$R/public/assets/codex/card/boss-boss_boar.webp').convert('RGB').save('card.png')"
sed -i "s#/tmp/card.png#card.png#" seg.py paint.py
for f in seg paint still hand variants; do python3 $f.py; done
mkdir -p "$R/art-src/dotpaint/boss_boar"; cp boar_t?.png "$R/art-src/dotpaint/boss_boar/"; rm -r "$W"
