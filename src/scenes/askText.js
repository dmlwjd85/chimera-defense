// 화면 위 입력 칸(2026-12-09): 폰·앱에서 막히는 window.prompt 대신. 붙여넣기·숫자 자판 됨.
/** askCode(scene, { title, placeholder, digits }) → 적은 글(앞뒤 빈칸 뺌) 또는 null(취소) */
export function askCode(scene, { title = '', placeholder = '', digits = 0 } = {}) {
  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55)';
    wrap.innerHTML = `<div style="background:#141a2e;border:2px solid #d4b06a;border-radius:16px;padding:18px 20px;width:min(88vw,380px);color:#fff;box-sizing:border-box;font-family:inherit">
      <div data-k="t" style="font-size:18px;font-weight:700;margin-bottom:10px;color:#ffe2b8"></div>
      <input data-k="v" autocomplete="off" spellcheck="false" style="width:100%;box-sizing:border-box;font-size:28px;padding:10px;border-radius:10px;border:1px solid #58b0ff;background:#0d1222;color:#9cff6b;letter-spacing:6px;text-align:center">
      <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:12px">
        <button data-k="no" style="font-size:16px;padding:9px 16px;border-radius:10px;border:0;background:#3a3f4a;color:#fff">취소</button>
        <button data-k="ok" style="font-size:16px;padding:9px 18px;border-radius:10px;border:0;background:#3a7bd5;color:#fff;font-weight:700">확인</button></div></div>`;
    document.body.appendChild(wrap);
    const q = (k) => wrap.querySelector(`[data-k="${k}"]`), inp = q('v');
    q('t').textContent = title; inp.placeholder = placeholder;
    if (digits) { inp.inputMode = 'numeric'; inp.maxLength = digits; inp.pattern = '[0-9]*'; }
    const kb = scene.input.keyboard; if (kb) kb.enabled = false;
    let done = false;
    const end = (v) => { if (done) return; done = true; wrap.remove(); if (kb) kb.enabled = true; resolve(v); };
    const ok = () => { const v = inp.value.trim(); if (digits && !new RegExp(`^\\d{${digits}}$`).test(v)) { inp.style.borderColor = '#ff8a7a'; return; } end(v || null); };
    q('ok').onclick = ok; q('no').onclick = () => end(null);
    wrap.addEventListener('pointerdown', (e) => { if (e.target === wrap) end(null); });
    wrap.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') ok(); if (e.key === 'Escape') end(null); });
    scene.events.once('shutdown', () => end(null));
    setTimeout(() => inp.focus(), 50);
  });
}
