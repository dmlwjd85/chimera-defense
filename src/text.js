// Screen text lives in public/data/text.json (Korean). Code uses keys only.
// 글꼴은 tokens.js(FONT_BODY·FONT_TITLE). 예전 이름 FONT는 본문 글꼴로 이어 씀
export { FONT_BODY as FONT, FONT_TITLE } from './scenes/tokens.js';

import { josa } from './logic/josa.js';

export function makeT(dict) {
  return (key, vars = {}) =>
    josa(String(dict?.[key] ?? key).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)));
}
