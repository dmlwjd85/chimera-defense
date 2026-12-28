// 범위는 기술 규칙에서 받고, 위치는 타격 순간 화면의 실제 대상에서 읽는다.
const palette = { lane: 0x55e9ff, column: 0xffbd51, all: 0xcb8aff, chain: 0x90fca4 };

export function areaFx(scene, area, views = scene.eViews) {
  if (!area || !palette[area.shape]) return;
  const points = [...new Set(area.ids)].map(id => views.get(id)?.c)
    .filter(c => c?.scene).map(c => ({ x: Math.round(c.x), y: Math.round(c.y - 12) }));
  if (!points.length) return;
  const { shape } = area, enemy = views === scene.uViews;
  const ink = enemy ? 0xff675b : palette[shape];
  const xs = points.map(p => p.x), ys = points.map(p => p.y);
  const x = (Math.min(...xs) + Math.max(...xs)) / 2;
  const y = (Math.min(...ys) + Math.max(...ys)) / 2;
  const calm = scene.calm?.();
  const life = calm ? 430 : 540;
  const layer = () => { const g = scene.add.graphics().setDepth(1190).setAlpha(calm ? 0.73 : 0.95); return scene.dotInk?.(g, 620) ?? g; };
  const fade = g => scene.tweens.add({ targets: g, alpha: 0, delay: life * 0.42,
    duration: life * 0.58, onComplete: () => g.destroy() });
  const g = layer();
  if (shape === 'all') {
    // 방사형 이중 고리와 여덟 방향의 마름모
    g.setPosition(x, y);
    const rx = Math.min(495, Math.max(178, Math.max(...xs) - x + 75));
    const ry = Math.min(200, Math.max(108, Math.max(...ys) - y + 56));
    g.fillStyle(ink, 0.12).fillEllipse(0, 0, rx*2, ry*2);
    g.lineStyle(7, ink, 0.76).strokeEllipse(0, 0, rx*2, ry*2, 48);
    g.lineStyle(2, 0xffffff, 0.9).strokeEllipse(0, 0, rx*1.83, ry*1.83, 48);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, dx = Math.cos(a)*rx, dy = Math.sin(a)*ry;
      g.fillStyle(ink).fillTriangle(dx-8,dy,dx,dy-12,dx+8,dy).fillTriangle(dx-8,dy,dx,dy+12,dx+8,dy);
      g.fillStyle(0xffffff).fillRect(dx-3,dy-3,6,6);
    }
    g.setScale(0.32);
    scene.tweens.add({ targets:g, scale:1, duration:life * 0.72, ease:'Cubic.out' });
  } else if (shape === 'chain') {
    g.lineStyle(4, ink, 0.85);
    for (let i=1; i<points.length; i++) g.lineBetween(points[i-1].x, points[i-1].y, points[i].x, points[i].y);
  } else {
    // 가로는 진행 방향으로, 세로는 위에서 아래로. 카메라를 흔들거나 화면을 덮지 않는다.
    const vertical = shape === 'column';
    const length = vertical ? Math.max(206, Math.max(...ys)-Math.min(...ys)+110)
      : Math.max(340, Math.max(...xs)-Math.min(...xs)+152);
    g.setPosition(x,y).setRotation(vertical ? Math.PI/2 : enemy ? Math.PI : 0);
    const start = -length/2;
    for (const [width, opacity] of [[52,0.11],[22,0.24],[8,0.8]]) {
      g.fillStyle(ink,opacity).fillRect(start,-width/2,length,width);
    }
    g.fillStyle(0xffffff,0.9).fillRect(start,-2,length,4);
    for (const sign of [-1,1]) {
      g.fillStyle(ink,0.9).fillRect(start,sign*20,length,3);
      for (let i=0; i<3; i++) {
        const dx = length/2 - i*18;
        g.fillTriangle(dx+12,0,dx-8,sign*16,dx-2,0);
      }
    }
    g.setScale(0.18,1);
    scene.tweens.add({targets:g,scaleX:1,duration:life*0.36,ease:'Quad.out'});
  }
  fade(g);
  // 제자리에서 벗어나 싸우는 동물도 실제로 맞은 개체만 표식이 남는다.
  const marks = layer();
  for (const p of points) {
    // 줄을 벗어난 대상과 광선을 이어서 다른 줄의 동물과 구별한다.
    if (shape === 'lane' || shape === 'column') {
      const tx = shape === 'lane' ? p.x : x, ty = shape === 'lane' ? y : p.y;
      marks.lineStyle(2, ink, 0.8).lineBetween(tx, ty, p.x, p.y + 40);
    }
    marks.fillStyle(ink, 0.3).fillEllipse(p.x,p.y+40,76,21);
    marks.lineStyle(4,ink).strokeEllipse(p.x,p.y+40,76,21);
    marks.lineStyle(2,0xffffff).strokeEllipse(p.x,p.y+40,63,14);
  }
  fade(marks);
}
