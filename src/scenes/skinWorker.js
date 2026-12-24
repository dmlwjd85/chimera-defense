// 화면 뒤 일꾼: 스킨 시트를 칠하는 동안 전투가 끊기지 않게 한다(한 시트 60~150장, 폰에서 1~3초).
import { paintAll } from '../logic/skinSheet.js';

self.onmessage = ({ data: job }) => {
  try {
    const r = paintAll(job);
    self.postMessage({ id: job.id, w: r.w, h: r.h, rects: r.rects, data: r.data }, [r.data.buffer]);
  } catch (e) { self.postMessage({ id: job.id, error: String(e?.message ?? e) }); }
};
