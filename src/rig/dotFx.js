// 스킨 둘레의 작은 알갱이를 그래픽스에 도트로 찍는다(모양·움직임은 logic/skinFx.js).
import { FX_ART, fxDots } from '../logic/skinFx.js';

/** 알갱이 그리기: 도트 한 칸 = px */
export function drawFx(g, fx, t, w, h, px) {
  g.clear();
  const art = FX_ART[fx.kind]; if (!art) return;
  for (const d of fxDots(fx.kind, t, fx.n, w, h)) {
    if (d.alpha < 0.05) continue;
    const s = Math.max(1, px * d.scale), x0 = d.x - art.rows[0].length * s / 2, y0 = d.y - art.rows.length * s / 2;
    art.rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] !== '.') g.fillStyle(parseInt(art.pal[row[i]].slice(1), 16), d.alpha).fillRect(x0 + i * s, y0 + j * s, s, s); });
  }
}
