// DOM 도우미
/** HTML 문자열 → 요소 하나 */
export function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}
export const $ = (root, sel) => root.querySelector(sel);
export const esc = (s) =>
  String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const num = (n) => Math.round(n).toLocaleString('ko-KR');
export const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const css = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
export const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** CSS 애니메이션을 처음부터 다시 재생 */
export function replay(node, cls) {
  node.classList.remove(cls);
  void node.offsetWidth;
  node.classList.add(cls);
}
/** 0 → to 로 올라가는 숫자. onTick(값) */
export function countUp(to, sec, onTick) {
  if (calm() || to <= 0) {
    onTick(to);
    return Promise.resolve();
  }
  return new Promise((ok) => {
    const t0 = performance.now();
    const f = (t) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 1000 / sec));
      onTick(to * (1 - (1 - k) ** 3));
      k < 1 ? requestAnimationFrame(f) : ok();
    };
    requestAnimationFrame(f);
  });
}
/** 젤리 버튼 마크업. tone: mint|sun|coral|sky|lilac|cream */
export const btn = (label, { tone = 'cream', cls = '', icon = '', attr = '' } = {}) =>
  `<button type="button" class="jelly ${tone} ${cls}" ${attr}>${icon}<span>${label}</span></button>`;
export const iconBtn = (label, icon, { tone = 'cream', cls = '', attr = '' } = {}) =>
  `<button type="button" class="jelly round ${tone} ${cls}" aria-label="${label}" title="${label}" ${attr}>${icon}</button>`;
/** 받침에 맞는 조사: josa('사막', '을', '를') → '사막을' */
export function josa(word, withFinal, without) {
  const c = word.charCodeAt(word.length - 1) - 0xac00;
  return word + (c >= 0 && c % 28 ? withFinal : without);
}
/** 터치 기기에서는 키보드 안내를 버튼 안내로 바꾼다 */
export const forTouch = (msg, touch) =>
  touch
    ? msg
        .replace(/\s*\((?:F\/클릭|F키|F 키)[^)]*\)/g, ' 색깔 버튼을 눌러 발사!') // 변신하면 버튼이 그 색으로 바뀐다
        .replace(/방향키/g, '왼쪽 동그라미')
        .replace(/R키나 내리기 버튼/, '내리기 버튼')
    : msg;
/** 놀이공원처럼 언제나 열린 세상은 번호가 없다 */
export const pathWorlds = (worlds) => worlds.filter((w) => !w.free);
export const worldNo = (worlds, id) => pathWorlds(worlds).findIndex((w) => w.id === id) + 1;
