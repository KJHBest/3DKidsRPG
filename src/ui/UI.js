// (임시 구현 — UI 담당이 교체) 공개 API만 고정
export class UI {
  constructor(game) { this.game = game; this.el = document.getElementById('ui'); this.el.innerHTML = '<div id="h" style="position:fixed;top:8px;left:8px;font:16px sans-serif;color:#fff"></div>'; }
  t(s) { this.el.firstChild.textContent = s; }
  showTitle() { this.t('title'); } showMap() {} showShop() {} showPause() {} showHud() {} showClear() {} showEnding() {}
  setWorld() {} setElement() {} setHearts() {} setScore(s) { this.t('score ' + s); } setCoins() {} setStars() {} setBoss() {}
  speech(name, lines, src) {} toast(m) { this.t(m); } hint(m) { this.t(m); } async fade(on, text) {} update(dt) {}
}
