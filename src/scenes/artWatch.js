// 옛 그림 지킴이(2026-12-26 "치즈도둑이 완전 옛날 시안으로 나왔어"): 새 그림이 있는데도 예전 그림을 꺼내 쓴 자리를 적어 둠.
// '늦게 받음'은 새 그림의 멈춘 모습으로 서 있다가 갈아입는 자리(예전 그림은 아님). 미리 부르는 목록에서 빠졌다는 뜻.
// 콘솔에 한 번씩 알리고 window.__oldArt 에 모음 → 검수(tools/old-art-crawl.py)가 화면마다 비어 있는지 확인.
export function noteOld(kind, id) {
  const seen = (globalThis.__oldArt ??= new Set()), key = kind + ':' + id;
  if (!seen.has(key)) { seen.add(key); console.warn('옛 그림', key); }
}
