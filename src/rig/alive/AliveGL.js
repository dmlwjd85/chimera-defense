// 살아 있는 도트: 부위 그림(색 번호)을 관절 자세대로 옮긴 뒤 그 자리에서 다시 도트로 찍는 그래픽 칩 코드. Phaser를 모름(시험용 화면에서도 씀).
// 세 단계: ① 3배 크기로 부위를 차례로 그림(색 번호·부위·원화 자리) ② 칸마다 표를 세어 한 색으로 ③ 맞닿은 부위 뒤를 어둡게, 바깥에 외곽선.
// 자료는 tools/alive/bake.py가 만든 public/data/alive/<종>.json. 보스는 tools/dotpaint/boss/live.py(ms 8): 뼈마다 앞뒤 두께(z)가 있어 몸을 돌리면 앞으로 나온 데가 더 움직이고, 땅에 끌리는 천·앞뒤가 바뀌는 부위(var)·땅속으로 가라앉기·뒤에서 반 박자 늦게 따라 하는 쌍둥이(twin)가 더 있음
export const SS = 3;                 // 한 칸을 몇 화소로 나누어 셀지
export const MAX_BONES = 40;         // 모든 종이 같은 코드를 쓰게 뼈 자리를 넉넉히(예전에는 뼈 수마다 코드를 따로 만들어 전투가 시작될 때 열 벌 가까이 번역하느라 느린 기기가 멈췄음, 2026-12-26)
export const CELL_W = 480, CELL_H = 480;   // 처음 마련하는 그림판(화면 화소)
export const CELL_MAX = 1360;              // 한 장의 가장 큰 크기. 480보다 큰 장이 나오면 그때 그림판을 넓힘(2026-12-29 졸개와 보스를 촘촘히 다시 찍음)
export const COLORS = 64;                  // 색판 한 줄의 색 수(동물·졸개 32색까지, 보스 64색까지)
const bytes = (s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };

// ex = 부위 번호 · 일렁임 · 앞뒤 두께(128이 0, 한 칸이 반 단위) · 땅에 끌리는 천. head = 얼굴 옮김(x y) · 땅에서 딱 자르기 · 천이 쌓이는 땅
const VS = (nb) => `attribute vec2 p; attribute vec2 uv; attribute vec4 bi; attribute vec4 bw; attribute vec4 ex;
uniform vec4 B[${nb * 2}]; uniform vec4 view; uniform vec4 head; uniform vec4 fuv; uniform vec4 fx; uniform vec2 aw; varying vec2 vu; varying vec2 vp; varying float vl; varying float vd;
vec2 bone(float i, vec3 q){ vec4 a = B[int(i) * 2], b = B[int(i) * 2 + 1]; return vec2(dot(a.xyw, q), dot(b.xyw, q)) + vec2(a.z, b.z); }
void main(){
  vec3 o = vec3(p, (ex.z - 128.) * .5 * fx.w); vec2 q = bone(bi.x, o) * bw.x + bone(bi.y, o) * bw.y + bone(bi.z, o) * bw.z + bone(bi.w, o) * bw.w; vec2 t = uv; float ly = ex.x, fw = ex.y;
  if (ex.w > .5 && head.w > 0.) { float s = 12. * fx.w, e = q.y - head.w + s; if (e > 0.) { float k = exp(2. * min(e / s, 8.)); q.y = head.w - s + s * (k - 1.) / (k + 1.); q.x -= .35 * max(0., e - .6 * s); } }
  vd = fx.x >= 0. ? (q.y - fx.x) / fx.w + 1.2 * head.z : 0.;
  if (fx.x >= 0. && head.z < .5) { float g = fx.x - 6. * fx.w; if (q.y > g) { float e = exp(2. * (q.y - g) / (13. * fx.w)); q.y = g + 7. * fx.w * (e - 1.) / (e + 1.); } }
  if (fw > 0.) { float w = fw / 190.; vec2 r = p / fx.w; q += vec2(3.2 * sin(fx.y - r.y * .18 + p.x * .03), 2.2 * sin(fx.y * 2. + r.x * .32)) * w * fx.w * (1. + .6 * fx.z); }
  if (abs(ly - fuv.z) < .5) { t += fuv.xy; q += head.xy; }
  vu = t / aw; vp = p; vl = ly; vec2 c = (q - view.xy) / view.zw * 2. - 1.; gl_Position = vec4(c, 0., 1.);
}`;
const FS = `precision highp float; varying vec2 vu; varying vec2 vp; varying float vl; varying float vd; uniform sampler2D tex; uniform vec4 rp;
void main(){ float k = texture2D(tex, vu).r; if (k > .9 || vd > 1.2) discard; gl_FragColor = vec4(k, (vl + 1. + rp.w) / 255., floor((vp - rp.xy) * rp.z) / 255.); }`;
const QS = `attribute vec2 p; uniform vec4 o; void main(){ gl_Position = vec4(p * o.xy + o.zw, 0., 1.); }`;
// ② 표 세기: 아홉 점 가운데 가장 많은 색(가운데와 네 귀를 후보로)
const VOTE = `precision highp float; uniform sampler2D tex; uniform vec2 sz; uniform vec2 at;
vec4 c[9];
float n(float k){ float s = 0.; for (int i = 0; i < 9; i++) s += (c[i].g > 0. && abs(c[i].r - k) < .002) ? 1. : 0.; return k < .002 ? s * 1.15 : s; }
float m(float k){ float s = 0.; for (int i = 0; i < 9; i++) s += abs(c[i].g - k) < .002 ? 1. : 0.; return s; }
void main(){ vec2 b = floor(gl_FragCoord.xy - at) * ${SS}.; float f = 0.; int q = 0;
  c[0] = texture2D(tex, (b + vec2(.5, .5)) / sz); c[1] = texture2D(tex, (b + vec2(1.5, .5)) / sz); c[2] = texture2D(tex, (b + vec2(2.5, .5)) / sz);
  c[3] = texture2D(tex, (b + vec2(.5, 1.5)) / sz); c[4] = texture2D(tex, (b + vec2(1.5, 1.5)) / sz); c[5] = texture2D(tex, (b + vec2(2.5, 1.5)) / sz);
  c[6] = texture2D(tex, (b + vec2(.5, 2.5)) / sz); c[7] = texture2D(tex, (b + vec2(1.5, 2.5)) / sz); c[8] = texture2D(tex, (b + vec2(2.5, 2.5)) / sz);
  for (int i = 0; i < 9; i++) f += c[i].g > 0. ? 1. : 0.;
  if (f < 3.5) { gl_FragColor = vec4(0.); return; }
  // 몸에서 떨어진 부스러기(지름 여섯 칸 아래) 버리기: 둘레 두 바퀴에 아무것도 없으면 빈 칸으로
  float w = 0.; for (int i = 0; i < 16; i++) { float a = float(i) * .3927; vec2 o = vec2(cos(a), sin(a)); w += texture2D(tex, (b + 1.5 + floor(o * ${6 * SS}. + .5)) / sz).g; }
  if (w < .001) { gl_FragColor = vec4(0.); return; }
  vec4 z = c[4]; float bs = c[4].g > 0. ? n(c[4].r) + .1 : 0.;
  for (int i = 0; i < 9; i++) { if (i == 4 || c[i].g == 0.) continue; float s = n(c[i].r); if (s > bs) { bs = s; z = c[i]; } }
  float l = z.g, lb = m(l); for (int i = 0; i < 9; i += 2) if (c[i].g > 0.) { float s = m(c[i].g); if (s > lb) { lb = s; l = c[i].g; z.ba = c[i].ba; } }
  gl_FragColor = vec4(z.r, l, z.ba); }`;
// ③ 겹침 선과 외곽선
const INK = `precision highp float; uniform sampler2D tex; uniform sampler2D pal; uniform vec2 sz; uniform vec2 at; uniform vec2 rs; uniform float unit; uniform float seam; uniform float tw; uniform vec3 line;
vec4 g(vec2 q){ return q.x < 0. || q.y < 0. || q.x > rs.x || q.y > rs.y ? vec4(0.) : texture2D(tex, q / sz); }
void main(){ vec2 q = floor(gl_FragCoord.xy - at) + .5; vec4 z = g(q); vec4 a[4]; a[0] = g(q + vec2(0., 1.)); a[1] = g(q - vec2(0., 1.)); a[2] = g(q + vec2(1., 0.)); a[3] = g(q - vec2(1., 0.));
  if (z.g > 0.) { float d = z.g < tw ? 1. : 0.; for (int i = 0; i < 4; i++) if (a[i].g > z.g + .001 && distance(a[i].ba, z.ba) * 510. > seam) d = 1.; gl_FragColor = vec4(texture2D(pal, vec2((floor(z.r * 255. + .5) + .5) / ${COLORS}., d > 0. ? .75 : .25)).rgb, 1.); return; }
  float s = a[0].g + a[1].g + a[2].g + a[3].g; if (unit > 1.5) s += g(q + vec2(0., 2.)).g + g(q - vec2(0., 2.)).g + g(q + vec2(2., 0.)).g + g(q - vec2(2., 0.)).g + g(q + vec2(1., 1.)).g + g(q - vec2(1., 1.)).g + g(q + vec2(1., -1.)).g + g(q + vec2(-1., 1.)).g;
  gl_FragColor = s > 0. ? vec4(line, 1.) : vec4(0.); }`;

// ③-2 스테이지 빛을 받는 몸(2026-12-28 그래픽 A급 ③): 주변빛으로 물들이고, 빛 오는 쪽 가장자리를 밝히고, 반대쪽은 그늘지게. 색을 섞어 번지게 하지 않고 단계로 끊어 도트 느낌을 지킴.
// 폭은 화면 점 수. amb 주변빛(색 곱, 채도) · k1·c1 주광(오는 쪽, 폭, 세기 · 색) · k2·c2 둘째 빛(바닥·등불·타격) · sh 그늘(폭, 세기, 푸르기) · glow 타격 빛이 온몸에 번지는 만큼 · ink 외곽선에 빛 색이 드는 만큼
const LIT = `precision highp float; uniform sampler2D tex; uniform sampler2D pal; uniform vec2 sz; uniform vec2 at; uniform vec2 rs; uniform float unit; uniform float seam; uniform float tw; uniform vec3 line;
uniform vec4 amb; uniform vec4 k1; uniform vec3 c1; uniform vec4 k2; uniform vec3 c2; uniform vec3 sh; uniform vec2 gi;
vec4 g(vec2 q){ return q.x < 0. || q.y < 0. || q.x > rs.x || q.y > rs.y ? vec4(0.) : texture2D(tex, q / sz); }
float edge(vec2 q, vec2 d, float w){ for (int i = 1; i <= 9; i++) { float f = float(i); if (f > w + .5) break; if (g(q + d * f).g == 0.) return f <= max(1., w * .5) ? 1. : .5; } return 0.; }
void main(){ vec2 q = floor(gl_FragCoord.xy - at) + .5; vec4 z = g(q); vec4 a[4]; a[0] = g(q + vec2(0., 1.)); a[1] = g(q - vec2(0., 1.)); a[2] = g(q + vec2(1., 0.)); a[3] = g(q - vec2(1., 0.));
  if (z.g > 0.) { float d = z.g < tw ? 1. : 0.; for (int i = 0; i < 4; i++) if (a[i].g > z.g + .001 && distance(a[i].ba, z.ba) * 510. > seam) d = 1.; vec3 c = texture2D(pal, vec2((floor(z.r * 255. + .5) + .5) / ${COLORS}., d > 0. ? .75 : .25)).rgb;
    float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), l = dot(c, vec3(.3, .59, .11));
    if (mx - mn > .42 && c.b > .72 && c.r > .4) { gl_FragColor = vec4(c, 1.); return; }      // 스스로 빛나는 눈·보석은 그대로
    vec3 o = mix(vec3(l), c, amb.a) * amb.rgb; o += c2 * (.10 + .55 * l) * gi.x;
    float dk = edge(q, -k1.xy, sh.x) * (1. - gi.x); o *= 1. - sh.y * dk; o = mix(o, o * vec3(.78, .84, 1.12), sh.z * dk);
    float e2 = edge(q, k2.xy, k2.z) * k2.w; o = mix(o, c2 * (.42 + .95 * l), e2);
    float e1 = edge(q, k1.xy, k1.z) * k1.w; o = mix(o, c1 * (.50 + .85 * l), e1);
    gl_FragColor = vec4(min(o, 1.), 1.); return; }
  float s = a[0].g + a[1].g + a[2].g + a[3].g; if (unit > 1.5) s += g(q + vec2(0., 2.)).g + g(q - vec2(0., 2.)).g + g(q + vec2(2., 0.)).g + g(q - vec2(2., 0.)).g + g(q + vec2(1., 1.)).g + g(q - vec2(1., 1.)).g + g(q + vec2(1., -1.)).g + g(q + vec2(-1., 1.)).g;
  if (s <= 0.) { gl_FragColor = vec4(0.); return; }
  vec3 ln = line * amb.rgb * .86; float t = max(g(q - k1.xy * 1.6).g, g(q - k1.xy * 2.6).g) > 0. && g(q + k1.xy * 1.6).g == 0. ? 1. : 0.; ln = mix(ln, c1 * .5, t * k1.w * gi.y);
  float t2 = max(g(q - k2.xy * 1.6).g, g(q - k2.xy * 2.6).g) > 0. && g(q + k2.xy * 1.6).g == 0. ? 1. : 0.; ln = mix(ln, c2 * .42, t2 * k2.w * gi.y);
  gl_FragColor = vec4(ln, 1.); }`;

/** 점마다 딸린 넷(부위 · 일렁임 · 두께 · 천). 보스 자료는 그대로 들어 있고, 동물·졸개는 부위와 일렁임만 */
export function extra(o) { if (o.ex) return bytes(o.ex); const ly = bytes(o.layer), fw = o.flame ? bytes(o.flame) : null, a = new Uint8Array(o.nv * 4); for (let i = 0; i < o.nv; i++) { a[i * 4] = ly[i]; a[i * 4 + 1] = fw ? fw[i] : 0; a[i * 4 + 2] = 128; } return a; }
/** 겹침 선을 그을 때 쓰는 '원화의 어느 자리인가'를 8비트에 담는 눈금: [왼쪽, 위, 칸마다 몇]. 510칸이 넘는 보스는 눈금을 넓힘 */
export function restBox(o, v = bytes(o.vert)) { if (o.w <= 510 && o.h <= 510) return [0, 0, .5]; const p = new Int16Array(v.buffer, v.byteOffset, v.length >> 1); let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0; for (let i = 0; i < o.nv; i++) { const x = p[i * 8], y = p[i * 8 + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } const n = Math.max(x1 - x0, y1 - y0); return [x0, y0, n <= 510 ? .5 : n <= 1020 ? .25 : .125]; }
/** 외곽선 색(#291a1f). 적 등급은 여기에 등급 색을 살짝 섞어 씀 */
export const LINE = [0x29, 0x1a, 0x1f];
export class AliveGL {
  constructor(gl, direct = false) { this.direct = direct; this.gl = gl; this.data = new Map(); if (gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS) < MAX_BONES * 2 + 8) throw new Error('alive 뼈 자리가 모자람');
    this.quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    this.a = direct ? this.target(1, 1) : this.target(CELL_W * SS, CELL_H * SS); this.b = this.target(CELL_W, CELL_H); this.vote = direct ? null : this.prog(QS, VOTE); this.ink = this.prog(QS, INK); this.skin = this.prog(VS(MAX_BONES), FS); this.warm(); }
  /** 그림판 넓히기: 큰 졸개가 크게 휘두르는 장을 화면이 촘촘한 기기에서 찍을 때만 */
  widen(w, h) { const gl = this.gl, up = (n, m) => Math.min(CELL_MAX, Math.max(m, Math.ceil(n / 80) * 80)), W = up(w, this.b.w), H = up(h, this.b.h); if (W === this.b.w && H === this.b.h) return; for (const q of this.direct ? [this.b] : [this.a, this.b]) { gl.deleteFramebuffer(q.f); gl.deleteTexture(q.tex); } if (!this.direct) this.a = this.target(W * SS, H * SS); this.b = this.target(W, H); }
  /** 스테이지 빛 코드: 빛이 있는 스테이지에 들어갈 때 한 번만 만들고 미리 한 점 그려 둠 */
  lightUp() { if (this.lit) return; const gl = this.gl; this.lit = this.prog(QS, LIT); gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, this.b.f); gl.viewport(0, 0, this.b.w, this.b.h); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.a.tex); gl.useProgram(this.lit.p); this.full(this.lit, 0, 0, 1, 1, this.b.w, this.b.h); }
  /** 코드를 만들어 두기만 하면 그래픽 칩은 처음 그릴 때 번역을 시작함(느린 기기에서 몇 초) → 아무것도 안 보이는 한 점을 미리 그려 로딩 중에 끝냄 */
  warm() {
    const gl = this.gl; gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, this.b.f); gl.viewport(0, 0, this.b.w, this.b.h); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.a.tex);
    for (const Q of this.direct ? [this.ink] : [this.vote, this.ink]) { gl.useProgram(Q.p); this.full(Q, 0, 0, 1, 1, this.b.w, this.b.h); }
    const vb = gl.createBuffer(), P = this.skin, on = []; gl.useProgram(P.p); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(60), gl.STATIC_DRAW); gl.uniform4f(P.u.view, 0, 0, 1, 1); gl.uniform2f(P.u.aw, 1, 1);
    for (const n of ['p', 'uv', 'bi', 'bw', 'ex']) if (P.a[n] != null) { gl.enableVertexAttribArray(P.a[n]); gl.vertexAttribPointer(P.a[n], 1, gl.UNSIGNED_BYTE, false, 20, 0); on.push(P.a[n]); }
    gl.uniform4f(P.u.rp, 0, 0, .5, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); for (const i of on) gl.disableVertexAttribArray(i); gl.deleteBuffer(vb);
  }
  prog(v, f) { const gl = this.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('alive ' + gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('alive ' + gl.getProgramInfoLog(p));
    const u = {}, a = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); } for (let i = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES) - 1; i >= 0; i--) { const n = gl.getActiveAttrib(p, i).name; a[n] = gl.getAttribLocation(p, n); } return { p, u, a }; }
  tex(w, h, data, fmt) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, fmt, w, h, 0, fmt, gl.UNSIGNED_BYTE, data); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t; }
  target(w, h, t = null) { const gl = this.gl, tex = t ?? this.tex(w, h, null, gl.RGBA), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); return { tex, f, w, h }; }
  /** 종 자료 올리기(한 번). o = bake.py의 json */
  add(o) {
    if (this.data.has(o.id)) return this.data.get(o.id);
    const bake = () => { const pal = new Uint8Array(2 * COLORS * 4); o.pal.forEach((c, i) => { pal.set([...c, 255], i * 4); pal.set([...o.pal[o.dark[i]], 255], (COLORS + i) * 4); }); return this.tex(COLORS, 2, pal, this.gl.RGBA); };
    if (o.from) { const d = { ...this.add(o.from), id: o.id, o, pal: bake(), of: o.from.id }; this.data.set(o.id, d); return d; }      // 변종(look.js): 색판만 새로, 나머지는 원래 졸개 것을 같이 씀
    const gl = this.gl, nb = Math.max(8, o.nb), v = bytes(o.vert), nv = o.nv, ex = extra(o), V = new Uint8Array(nv * 20);
    for (let i = 0; i < nv; i++) { V.set(v.subarray(i * 16, i * 16 + 16), i * 20); V.set(ex.subarray(i * 4, i * 4 + 4), i * 20 + 16); }
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, V, gl.STATIC_DRAW); const ib = gl.createBuffer(), ix = bytes(o.idx); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    const d = { id: o.id, o, nb, n: ix.length / 2, vb, ib, tex: this.tex(o.aw, o.ah, bytes(o.atlas), gl.LUMINANCE), pal: bake(), mat: o._mat ?? new Int16Array(bytes(o.mat).buffer), ext: o._ext ?? new Int16Array(bytes(o.ext).buffer), rect: o._rect ?? new Int16Array(bytes(o.rect).buffer), prog: this.skin, U: new Float32Array(nb * 8), rp: restBox(o, v), twin: o.twin ? new Int16Array(bytes(o.twin.f).buffer) : null };
    this.data.set(o.id, d); return d;
  }
  drop(id) { const d = this.data.get(id), gl = this.gl; if (!d) return; if (d.of) { gl.deleteTexture(d.pal); this.data.delete(id); return; } for (const [k, q] of [...this.data]) if (q.of === id) this.drop(k); gl.deleteBuffer(d.vb); gl.deleteBuffer(d.ib); gl.deleteTexture(d.tex); gl.deleteTexture(d.pal); this.data.delete(id); }
  full(P, ox, oy, w, h, W, H) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); gl.enableVertexAttribArray(P.a.p); gl.vertexAttribPointer(P.a.p, 2, gl.FLOAT, false, 0, 0); gl.uniform4f(P.u.o, 2 * w / W, 2 * h / H, 2 * ox / W - 1, 2 * oy / H - 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disableVertexAttribArray(P.a.p); }
  /**
   * 종 d의 k번째 자세를 out(target)의 (ox, oy) 자리에 그림. 그린 네모 [x, y, w, h](원화 칸 기준) 돌려줌.
   * s = 원화 한 칸에 쓸 출력 화소. 고해상도는 표를 세지 않고 최대 2배로 바로 찍음.
   * 예전에는 원화 크기로 찍은 그림을 줄여 보여서, 줄마다 점이 빠져 외곽선이 끊기고 눈이 뭉개졌음. 작게 찍는 만큼 일도 줄어듦
   * L = 받는 빛(logic/stageLight.js lightAt, 폭은 원화 점 단위). 없으면 예전 그대로
   */
  draw(d, k, out, ox, oy, line = LINE, s = 1, L = null) {
    const gl = this.gl, o = d.o, u = o.u, R = d.rect.subarray(k * 4, k * 4 + 4), w = Math.min(Math.ceil(R[2] * s), CELL_MAX), h = Math.min(Math.ceil(R[3] * s), CELL_MAX), M = d.mat, U = d.U, P = d.prog;
    if (w > this.b.w || h > this.b.h) this.widen(w, h);
    const ms = o.ms ?? 6, ts = o.ts ?? 16;
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.STENCIL_TEST); gl.disable(gl.CULL_FACE); gl.colorMask(true, true, true, true); gl.activeTexture(gl.TEXTURE0);
    // 2배 세부 묘사는 중간 결과를 축소하지 않고 바로 윤곽선·조명 단계에 넘긴다.
    const target = this.direct ? this.b : this.a, samples = this.direct ? 1 : SS;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.f); gl.viewport(0, 0, w * samples, h * samples); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, w * samples, h * samples); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST);
    gl.useProgram(P.p); gl.bindTexture(gl.TEXTURE_2D, d.tex); gl.uniform1i(P.u.tex, 0); gl.uniform2f(P.u.aw, o.aw, o.ah);
    gl.bindBuffer(gl.ARRAY_BUFFER, d.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, d.ib); const A = P.a, on = []; const at = (n, c, t, nz, of) => { if (A[n] == null) return; gl.enableVertexAttribArray(A[n]); gl.vertexAttribPointer(A[n], c, t, nz, 20, of); on.push(A[n]); };
    at('p', 2, gl.SHORT, false, 0); at('uv', 2, gl.SHORT, false, 4); at('bi', 4, gl.UNSIGNED_BYTE, false, 8); at('bw', 4, gl.UNSIGNED_BYTE, true, 12); at('ex', 4, gl.UNSIGNED_BYTE, false, 16);
    /** 자세 n을 (dx, dy)만큼 옮겨 그림. lift = 부위 번호에 더할 만큼(뒤에 선 쌍둥이보다 앞으로) */
    const pose = (n, dx, dy, lift) => {
      const E = d.ext.subarray(n * 8, n * 8 + 8), part = o.var?.[E[7]]; for (let i = 0, j = n * o.nb * ms; i < o.nb; i++, j += ms) { const q = i * 8; U[q] = M[j] / 8192; U[q + 1] = M[j + 1] / 8192; U[q + 2] = M[j + 4] / ts; U[q + 4] = M[j + 2] / 8192; U[q + 5] = M[j + 3] / 8192; U[q + 6] = M[j + 5] / ts; if (ms === 8) { U[q + 3] = M[j + 6] / 8192; U[q + 7] = M[j + 7] / 8192; } }
      gl.uniform4fv(P.u.B, U); gl.uniform4f(P.u.view, R[0] - dx, R[1] - dy, w / s, h / s); gl.uniform4f(P.u.head, E[0] / 1000, E[1] / 1000, ms === 8 ? E[2] : 0, o.drape ?? -1); gl.uniform4f(P.u.rp, d.rp[0], d.rp[1], d.rp[2], lift); gl.uniform4f(P.u.fuv, o.faces[E[3]][0], o.faces[E[3]][1], o.head, 0); gl.uniform4f(P.u.fx, E[4], E[5] / 1000, E[6] / 100, u);
      gl.drawElements(gl.TRIANGLES, part ? part[1] : d.n, gl.UNSIGNED_SHORT, part ? part[0] * 2 : 0);
    }, tw = o.twin; if (tw) pose(d.twin[k], tw.dx, tw.dy, 0); pose(k, 0, 0, tw ? tw.n : 0); for (const i of on) gl.disableVertexAttribArray(i);
    let Q = this.vote;
    if (!this.direct) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.b.f); gl.viewport(0, 0, this.b.w, this.b.h); gl.useProgram(Q.p); gl.bindTexture(gl.TEXTURE_2D, this.a.tex); gl.uniform1i(Q.u.tex, 0); gl.uniform2f(Q.u.sz, this.a.w, this.a.h); gl.uniform2f(Q.u.at, 0, 0); this.full(Q, 0, 0, w, h, this.b.w, this.b.h);
    }
    if (L) this.lightUp(); Q = L ? this.lit : this.ink; gl.bindFramebuffer(gl.FRAMEBUFFER, out.f); gl.viewport(0, 0, out.w, out.h); gl.useProgram(Q.p); gl.bindTexture(gl.TEXTURE_2D, this.b.tex); gl.uniform1i(Q.u.tex, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, d.pal); gl.uniform1i(Q.u.pal, 1); gl.activeTexture(gl.TEXTURE0); gl.uniform2f(Q.u.sz, this.b.w, this.b.h); gl.uniform2f(Q.u.at, ox, oy); gl.uniform2f(Q.u.rs, w, h); gl.uniform1f(Q.u.unit, Math.min(u, 2) * s); gl.uniform1f(Q.u.seam, 6.4 * d.rp[2] * Math.min(u, 2) / s); gl.uniform1f(Q.u.tw, tw ? (tw.n + .5) / 255 : 0); gl.uniform3f(Q.u.line, line[0] / 255, line[1] / 255, line[2] / 255);
    if (L) { const w1 = u * s; gl.uniform4f(Q.u.amb, ...L.amb); gl.uniform4f(Q.u.k1, L.k1[0], L.k1[1], L.k1[2] * w1, L.k1[3]); gl.uniform3f(Q.u.c1, ...L.c1); gl.uniform4f(Q.u.k2, L.k2[0], L.k2[1], L.k2[2] * w1, L.k2[3]); gl.uniform3f(Q.u.c2, ...L.c2); gl.uniform3f(Q.u.sh, L.sh[0] * w1, L.sh[1], L.sh[2]); gl.uniform2f(Q.u.gi, L.glow, L.ink); }
    this.full(Q, ox, oy, w, h, out.w, out.h);
    return R;
  }
}
