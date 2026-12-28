// 제목 화면 위 HTML 로그인 창(이메일·비밀번호 + 구글, 테스트 단계엔 아이디도).
// Phaser 글자 입력은 폰 키보드가 잘 안 열려서, 게임 위에 HTML을 얹는다.
const CSS_ID = 'chimera-login-css';
const ROOT_ID = 'chimera-login';

const CSS = `
#${ROOT_ID}{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;background:rgba(5,8,12,.72);font-family:"Noto Sans KR","Malgun Gothic",sans-serif;padding:16px;box-sizing:border-box;-webkit-tap-highlight-color:transparent}
#${ROOT_ID} .card{width:min(420px,100%);max-height:min(640px,92vh);overflow:auto;background:linear-gradient(#1a2636,#0d141d);border:2px solid #d4b06a;border-radius:14px;box-shadow:0 8px 28px #000a, inset 0 0 0 1px #fff1;padding:22px 22px 18px;color:#f6ead2}
#${ROOT_ID} h2{margin:0 0 6px;text-align:center;font-size:22px;color:#ffe2b8;text-shadow:0 2px 0 #2a1a08}
#${ROOT_ID} .sub{margin:0 0 16px;text-align:center;font-size:13px;color:#aabbcc;line-height:1.45}
#${ROOT_ID} label{display:block;font-size:12px;color:#c8d0d8;margin:0 0 4px}
#${ROOT_ID} .field{margin:0 0 10px}
#${ROOT_ID} input{width:100%;box-sizing:border-box;height:44px;padding:0 12px;border-radius:10px;border:1.5px solid #8a7044;background:#0b1016;color:#fff8e6;font-size:16px;font-family:inherit;outline:none}
#${ROOT_ID} input:focus{border-color:#ffe066;box-shadow:0 0 0 2px #ffe06644}
#${ROOT_ID} .row{display:flex;gap:8px;margin-top:12px}
#${ROOT_ID} button{flex:1;min-height:44px;border-radius:10px;border:1.5px solid #d4b06a;background:linear-gradient(#3a4a5c,#1c2a3a);color:#fff3d6;font-size:16px;font-family:inherit;font-weight:700;cursor:pointer;text-shadow:0 1px 0 #0b0f14}
#${ROOT_ID} button:hover{filter:brightness(1.12)}
#${ROOT_ID} button:disabled{opacity:.55;cursor:wait}
#${ROOT_ID} .go{border-color:#9cff6b;background:linear-gradient(#3a6b3a,#2a5a2a)}
#${ROOT_ID} .google{border-color:#b8f0a0;background:linear-gradient(#3a6b3a,#2a5a2a);margin-top:8px;width:100%}
#${ROOT_ID} .ghost{border-color:#8a9098;background:linear-gradient(#3a3f4a,#2a2f38);font-weight:600}
#${ROOT_ID} .links{display:flex;justify-content:space-between;gap:8px;margin:10px 2px 0;font-size:13px}
#${ROOT_ID} .links a{color:#ffe066;cursor:pointer;text-decoration:underline;text-underline-offset:3px}
#${ROOT_ID} .or{display:flex;align-items:center;gap:10px;margin:14px 0 6px;color:#8899aa;font-size:12px}
#${ROOT_ID} .or:before,#${ROOT_ID} .or:after{content:"";flex:1;height:1px;background:#3b4b5e}
#${ROOT_ID} .err{min-height:20px;margin:8px 0 0;text-align:center;font-size:14px;color:#ffb0a0;line-height:1.4}
#${ROOT_ID} .ok{color:#b8f0a0}
#${ROOT_ID} .hint{margin:-4px 0 10px;font-size:12px;color:#8899aa}
@media (max-width:480px){#${ROOT_ID} .card{padding:16px 14px 14px}#${ROOT_ID} h2{font-size:20px}}
`;

let root = null;
let onClosed = null;

function ensureCss() {
  if (document.getElementById(CSS_ID)) return;
  const s = document.createElement('style');
  s.id = CSS_ID;
  s.textContent = CSS;
  document.head.appendChild(s);
}

export function closeLoginOverlay() {
  root?.remove();
  root = null;
  const fn = onClosed;
  onClosed = null;
  fn?.();
}

export function isLoginOverlayOpen() { return !!root; }

/**
 * 로그인 창을 연다. 이미 열려 있으면 다시 쓰지 않음.
 * onGoogle / onEmail / onSignUp / onReset 은 Promise를 돌려줘도 됨({ok, msg, why, code}).
 * google: false 면 '구글로 들어가기' 단추를 숨김(스토어 앱 — 앱 안 웹뷰에서는 구글 로그인 창이 막힘).
 */
export function openLoginOverlay({ onBichum, onGoogle, onEmail, onSignUp, onReset, onClose, idLogin = false, google = true } = {}) {
  if (root) return root;
  ensureCss();
  onClosed = onClose;
  root = document.createElement('div');
  root.id = ROOT_ID;
  root.innerHTML = `
    <form class="card" autocomplete="on" novalidate>
      <h2 data-role="title">로그인</h2>
      <p class="sub" data-role="sub">다른 기기에서도 이어서 하려면 들어가 주세요</p>
      <div class="field" data-role="nick-wrap" hidden>
        <label for="chimera-nick">별명</label>
        <input id="chimera-nick" name="nickname" maxlength="12" autocomplete="nickname" placeholder="지구본지기">
        <p class="hint">${idLogin ? '비우면 아이디(이메일 앞부분)를 써요' : '비우면 이메일 앞부분을 써요'}</p>
      </div>
      <div class="field">
        <label for="chimera-email">${idLogin ? '아이디 또는 이메일' : '이메일'}</label>
        <input id="chimera-email" name="email" type="${idLogin ? 'text' : 'email'}" inputmode="${idLogin ? 'text' : 'email'}" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="${idLogin ? '아이디 또는 you@example.com' : 'you@example.com'}" required>
        <p class="hint" data-role="id-hint" hidden>테스트용 아이디: 영어 소문자·숫자 3~20자</p>
      </div>
      <div class="field" data-role="pass-wrap">
        <label for="chimera-pass">비밀번호</label>
        <input id="chimera-pass" name="password" type="password" autocomplete="current-password" placeholder="6자 이상" minlength="6">
      </div>
      <div class="row" data-role="main-btns">
        <button type="submit" class="go" data-role="submit">들어가기</button>
        <button type="button" class="ghost" data-role="signup">계정 만들기</button>
      </div>
      <div class="links" data-role="links">
        <a data-role="to-reset">비밀번호 찾기</a>
        <a data-role="to-login" hidden>로그인으로</a>
      </div>
      <div class="or" data-role="or">또는</div>
      <button type="button" class="google" data-role="google">🔑 구글로 들어가기</button>
      <p class="err" data-role="msg"></p>
      <div class="row">
        <button type="button" class="ghost" data-role="close">닫기</button>
      </div>
    </form>`;
  document.body.appendChild(root);

  const $ = (sel) => root.querySelector(`[data-role="${sel}"]`);
  const form = root.querySelector('form');
  const email = root.querySelector('#chimera-email');
  const pass = root.querySelector('#chimera-pass');
  const nick = root.querySelector('#chimera-nick');
  const msg = $('msg');
  let primary;
  if (onBichum) {
    primary = document.createElement('button');
    primary.type = 'button';
    primary.className = 'go';
    primary.dataset.role = 'bichum';
    primary.textContent = '비춤넷으로 로그인 · 기본';
    primary.style.cssText = 'width:100%;margin-bottom:16px';
    primary.onclick = onBichum;
    $('sub').after(primary);
  }
  let mode = 'login'; // login | signup | reset
  let busy = false;

  const setMsg = (t, ok = false) => { msg.textContent = t || ''; msg.className = ok ? 'err ok' : 'err'; };
  const paint = () => {
    const login = mode === 'login', signup = mode === 'signup', reset = mode === 'reset';
    $('title').textContent = signup ? '계정 만들기' : reset ? '비밀번호 찾기' : '로그인';
    $('sub').textContent = signup ? (idLogin ? '별명과 아이디(또는 이메일)로 계정을 만들어요' : '별명과 이메일로 계정을 만들어요') : reset ? '비밀번호를 바꾸는 메일을 보내 드려요' : '다른 기기에서도 이어서 하려면 들어가 주세요';
    if (primary) {
      primary.hidden = !login;
      if (login) {
        $('sub').textContent = '비춤넷은 아이별로 이어져요. 키메라 아이디와 구글 기록은 따로 저장돼요.';
      }
    }
    $('nick-wrap').hidden = !signup;
    $('id-hint').hidden = !(idLogin && signup);
    $('pass-wrap').hidden = reset;
    pass.required = !reset;
    pass.autocomplete = signup ? 'new-password' : 'current-password';
    $('submit').textContent = signup ? '계정 만들기' : reset ? '메일 보내기' : primary ? '키메라 로그인' : '들어가기';
    $('signup').hidden = !login;
    $('or').hidden = reset || !google;
    $('google').hidden = reset || !google;   // 스토어 앱에서는 구글 창을 열 수 없어 숨김(google: false)
    $('to-reset').hidden = !login;
    $('to-login').hidden = login;
  };
  const lock = (on) => {
    busy = on;
    form.querySelectorAll('button,input').forEach((el) => { if (el.getAttribute('data-role') !== 'close') el.disabled = on; });
  };
  const close = () => closeLoginOverlay();

  // 게임(스페이스로 시작)이 키를 가로채지 않게
  root.addEventListener('keydown', (e) => e.stopPropagation());
  root.addEventListener('keyup', (e) => e.stopPropagation());
  root.addEventListener('pointerdown', (e) => { if (e.target === root) close(); e.stopPropagation(); });

  $('close').addEventListener('click', close);
  $('to-reset').addEventListener('click', (e) => { e.preventDefault(); if (busy) return; mode = 'reset'; setMsg(''); paint(); });
  $('to-login').addEventListener('click', (e) => { e.preventDefault(); if (busy) return; mode = 'login'; setMsg(''); paint(); });
  $('signup').addEventListener('click', () => { if (busy) return; mode = 'signup'; setMsg(''); paint(); nick.focus(); });
  $('google').addEventListener('click', async () => {
    if (busy) return;
    lock(true); setMsg('구글 창을 여는 중…');
    const r = await onGoogle?.();
    if (!root) return;
    if (r?.ok || r?.why === 'redirect') return; // 성공하면 watchUser가 창을 닫음
    lock(false);
    if (r?.why === 'cancel') setMsg('');
    else setMsg(r?.msg || '구글 로그인을 열지 못했어요');
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy) return;
    const mail = email.value.trim();
    const pw = pass.value;
    const name = nick.value.trim();
    lock(true); setMsg(mode === 'signup' ? '계정을 만드는 중…' : mode === 'reset' ? '메일을 보내는 중…' : '확인하는 중…', true);   // 누르자마자 반응(2026-12-04)
    let r;
    if (mode === 'reset') {
      r = await onReset?.(mail);
      if (!root) return;
      lock(false);
      if (r?.ok) { setMsg('메일을 보냈어요. 받은 편지함을 확인해 주세요.', true); mode = 'login'; paint(); }
      else setMsg(r?.msg || '메일을 보내지 못했어요');
      return;
    }
    if (mode === 'signup') r = await onSignUp?.(mail, pw, name);
    else r = await onEmail?.(mail, pw);
    if (!root) return;
    if (r?.ok) return;
    lock(false);
    setMsg(r?.msg || '로그인하지 못했어요');
  });

  paint();
  setTimeout(() => (primary ?? email).focus(), 50);
  return root;
}
