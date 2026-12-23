// 미니게임 표시: 화면 위 가운데에 이름·남은 시간·점수. 끝나면 성공/아쉬움을 크게 보여 준다.
import { el, $, esc, num, replay } from './dom.js';
import { icon } from './icons.js';

const PIPS_MAX = 8;
const RESULT_TIME = 2.6;

export class GamePanel {
  constructor(hud) {
    this.hud = hud;
    this.now = null;
    this.resultT = 0;
    this.el = el(
      `<div class="gp" hidden role="status"><div class="gp-top"><i></i><b></b><span class="gp-time">${icon('clock')}<em></em></span></div><div class="gp-score"></div></div>`,
    );
    this.result = el('<div class="gp-result" hidden role="status"></div>');
  }

  /**
   * 진행: { title, icon?, time?(남은 초), score?, need? }
   * 끝: (null, 'win' | 'lose' | 'quit'), 또는 { result: 'win' | 'lose', msg? }. null만 와도 점수와 시간으로 결과를 짐작한다.
   */
  set(o, result) {
    const end = o?.result ?? (typeof result === 'object' ? result?.result : result);
    if (!o || end != null) {
      const last = this.now;
      this._hide();
      if (end === 'quit') return;
      const win = end != null ? end === 'win' || end === true : this._guess(last);
      if (win != null)
        this._showResult(win, { ...last, ...o, ...(typeof result === 'object' ? result : null) });
      return;
    }
    const fresh = !this.now || this.now.title !== o.title;
    const before = this.now?.score ?? 0;
    this.now = { ...(fresh ? null : this.now), ...o };
    if (fresh) this._open();
    this._draw(fresh, (this.now.score ?? 0) > before);
  }
  get on() {
    return !!this.now;
  }

  _guess(g) {
    if (!g) return null;
    if (g.need > 0 && g.score >= g.need) return true;
    if (g.need > 0 && g.time != null && g.time <= 0.2) return false;
    return null; // 그냥 그만둔 것
  }
  _open() {
    const g = this.now;
    this.resultT = 0;
    this.result.hidden = true;
    this.el.hidden = false;
    $(this.el, 'i').innerHTML = icon(g.icon ?? 'game');
    $(this.el, 'b').textContent = g.title ?? '';
    this.hud.el.classList.add('game-on');
    replay(this.el, 'in');
  }
  _hide() {
    this.now = null;
    this.el.hidden = true;
    this.secs = this.shape = null;
    this.hud.el.classList.remove('game-on');
  }
  _draw(fresh, scored) {
    const g = this.now;
    const time = $(this.el, '.gp-time');
    time.hidden = g.time == null;
    if (g.time != null) {
      const s = Math.max(0, Math.ceil(g.time));
      if (s !== this.secs) {
        this.secs = s;
        $(time, 'em').textContent = s;
        time.classList.toggle('hurry', s <= 5);
        if (s <= 5 && !fresh) replay(time, 'tick');
      }
    }
    const shape = `${g.score}|${g.need}`;
    if (shape === this.shape) return;
    this.shape = shape;
    const box = $(this.el, '.gp-score');
    box.hidden = g.score == null;
    if (g.score == null) return;
    const score = Math.floor(g.score);
    if (g.need > 0 && g.need <= PIPS_MAX) {
      box.innerHTML = Array.from(
        { length: g.need },
        (_, i) => `<i class="${i < score ? 'on' : ''}">${icon(i < score ? 'star' : 'starEmpty')}</i>`,
      ).join('');
    } else
      box.innerHTML = `<b>${num(score)}</b>${g.need ? `<small>/ ${num(g.need)}</small>` : '<small>점</small>'}`;
    if (scored) replay(box, 'pop');
  }

  _showResult(win, g) {
    const text = g.msg ?? (win ? '정말 잘했어!' : '한 번 더 해 볼까?');
    const score =
      g.score != null && !(g.need <= PIPS_MAX && win)
        ? `<small>${num(g.score)}${g.need ? ` / ${num(g.need)}` : '점'}</small>`
        : '';
    this.result.className = `gp-result ${win ? 'win' : 'lose'}`;
    this.result.innerHTML = `<i>${icon(win ? 'medal' : 'slime')}</i><div><h2>${win ? '성공!' : '아쉬워!'}</h2><p>${esc(text)}${score}</p></div>`;
    this.result.hidden = false;
    this.resultT = RESULT_TIME;
    replay(this.result, 'in');
    if (win) this.hud.party.burst(46);
  }
  update(dt) {
    if (this.resultT > 0 && (this.resultT -= dt) <= 0) this.result.hidden = true;
  }
  clear() {
    this._hide();
    this.resultT = 0;
    this.result.hidden = true;
  }
}
