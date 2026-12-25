// 난이도 옷(하드·하드코어)은 그림이 같고 색판만 다름 → PNG 하나를 내려받아 색판(PLTE)만 갈아 끼움(2026-12-25, 보스 도트를 잘게 하며 용량 1/3)
const TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc = (b, from, to) => { let c = 0xffffffff; for (let i = from; i < to; i++) c = TABLE[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
/** png(Uint8Array)의 색판을 colors(['#rrggbb'…], 색 번호 순)로 바꾼 새 Uint8Array. 색판 그림이 아니면 null */
export function repaletted(png, colors) {
  const b = new Uint8Array(png), v = new DataView(b.buffer);
  for (let p = 8; p + 12 <= b.length;) {
    const len = v.getUint32(p), type = String.fromCharCode(b[p + 4], b[p + 5], b[p + 6], b[p + 7]);
    if (type === 'PLTE') {
      colors.slice(0, len / 3).forEach((h, i) => { for (let k = 0; k < 3; k++) b[p + 8 + i * 3 + k] = parseInt(h.slice(1 + k * 2, 3 + k * 2), 16); });
      v.setUint32(p + 8 + len, crc(b, p + 4, p + 8 + len)); return b;
    }
    if (type === 'IDAT') return null;
    p += 12 + len;
  }
  return null;
}
