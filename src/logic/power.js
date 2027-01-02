// 기기 힘에 맞추기(2026-12-26 "저사양에서는 전투 시작과 함께 먹통 … 매끄럽게 돌아가고 움직임이 부드러워야 해"). Phaser 없는 순수 코드.
// ① 그래픽 칩 없이 흉내만 내는 기기(소프트웨어 WebGL)는 캔버스 방식으로: 같은 컴퓨터에서 7장면 → 47장면
// ② 전투가 실제로 느리면 '가벼운 화면'으로 스스로 바꾸고 기억함. 규칙·속도는 그대로, 꾸밈만 줄임
export const LIGHT_KEY = 'chimera-light';
/** 그래픽 칩 이름이 소프트웨어 흉내인가 */
export const softwareGpu = (name) => /swiftshader|llvmpipe|softpipe|software|basic render|mesa offscreen/i.test(String(name ?? ''));
/** 가속 없는 브라우저는 첫 교전부터 장식을 줄인다. 자동 감지는 저장하지 않는다. */
export function renderDetail({ gpu, saved = false, requested = null, forceGL = false, memory, standard = false }) {
  const cpu = !gpu || softwareGpu(gpu);
  const light = requested == null ? saved || (cpu && !forceGL) : requested === '1';
  const density = standard || light || (memory && memory <= 3) ? 1 : 2;
  return { cpu, light, density };
}
/** 이 기기의 그래픽 칩 이름(모르면 '') */
export function gpuName(doc = globalThis.document) {
  try {
    const gl = doc.createElement('canvas').getContext('webgl'); if (!gl) return '';
    const x = gl.getExtension('WEBGL_debug_renderer_info'), n = gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    gl.getExtension('WEBGL_lose_context')?.loseContext(); return String(n ?? '');
  } catch { return ''; }
}
/** 선명도 배수: 폰·태블릿 1.5, 큰 화면 2. 힘이 약한 기기는 1. 그래픽 가속 없이 도는 큰 화면은 1.5(같은 컴퓨터 전투에서 2배 27장면 → 1.5배 57장면, 2026-12-28) */
export function sharpness({ fit, touch, light, memory, software }) {
  if (fit <= 1.15 || light || (memory && memory <= 3)) return 1;
  return touch || software ? 1.5 : 2;
}
// 잠깐 느렸던 기기가 영영 가벼운 화면에 머물지 않게 두 주 뒤에는 다시 재 봄
const KEEP = 14 * 864e5;
export const readLight = (st, now = Date.now()) => { try { const t = +st?.getItem(LIGHT_KEY); return t > 0 && now - t < KEEP; } catch { return false; } };
export const writeLight = (st, on, now = Date.now()) => { try { if (on) st?.setItem(LIGHT_KEY, String(now)); else st?.removeItem(LIGHT_KEY); } catch { /* 저장 못 하는 브라우저 */ } };

/**
 * 전투 장면 간격을 재서 느린 기기인지 판단. 첫 장면들(그림을 올리는 중)과 잠깐의 끊김은 세지 않음.
 * 아주 느린 기기는 장면 수를 다 못 채우므로 시간으로도 끊음. push(ms) → 'light' 를 딱 한 번 돌려줌
 */
export class FrameWatch {
  constructor({ skip = 45, skipMs = 2500, size = 90, sizeMs = 5000, least = 6, slow = 40, share = .6 } = {}) { Object.assign(this, { skip, skipMs, size, sizeMs, least, slow, share }); this.n = this.bad = this.ms = this.seen = this.seenMs = 0; this.long = this.done = false; }
  push(ms) {
    if (this.done || !(ms > 0)) return null;
    if (ms > 1500 && !this.long) { this.long = true; return null; }      // 한 번 길게 멈춘 것은 다른 앱에 다녀온 것. 잇달아 그러면 정말 느린 것
    if (ms <= 1500) this.long = false;
    if (this.seen < this.skip && this.seenMs < this.skipMs) { this.seen++; this.seenMs += ms; return null; }
    this.n++; this.ms += ms; if (ms > this.slow) this.bad++;
    if (this.n < this.size && !(this.ms >= this.sizeMs && this.n >= this.least)) return null;
    const slow = this.bad / this.n >= this.share; this.n = this.bad = this.ms = 0;
    if (!slow) return null; this.done = true; return 'light';
  }
}
