// 말풍선: 한 글자씩, 한 줄씩. 누르거나 Enter로 넘기고 가만두면 저절로 넘어간다. 게임은 멈추지 않는다.
// 음성이 있는 대사는 말이 끝날 때까지 기다린다.
import { el, $, esc, replay, forTouch } from './dom.js';
import { icon, slimeIcon } from './icons.js';

const PORTRAIT = ['#3fd9b6', '#ff8fc0', '#ffc93c', '#7cc4ff', '#a98bf5', '#ff9a6b', '#8fd95c'];
const CHARS_PER_SEC = 30;
/** 멀어져도 지금 읽던 줄은 이만큼 더 보여 준다 */
const KEEP_AFTER_LEAVE = 2.5;

function portrait(name = '') {
  if (name === '표지판') return icon('sign');
  if (/먹구름|대왕/.test(name)) return icon('cloudKing');
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return slimeIcon(PORTRAIT[h % PORTRAIT.length]);
}

export class Speech {
  constructor(hud) {
    this.hud = hud;
    this.src = null;
    this.lines = [];
    this.leaving = false;
    this.el = el(
      `<button type="button" class="speech" hidden tabindex="-1" data-sfx="none" aria-live="polite"><i class="face"></i><b class="who"></b><p></p><span class="more">${icon('next')}</span></button>`,
    );
    this.el.addEventListener('click', () => this.next());
  }
  get open() {
    return !this.el.hidden;
  }

  /** lines가 없으면 끝내기. src가 다르면(다른 사람 말이면) 무시한다 */
  say(name, lines, src) {
    if (!lines) {
      if (src === undefined || src === this.src) this._leave();
      return;
    }
    const raw = lines.join();
    if (src != null && src === this.src && raw === this.raw && this.open) {
      this.leaving = false;
      return;
    }
    this.src = src;
    this.raw = raw;
    this.leaving = false;
    this.name = name ?? '';
    this.spoken = lines; // 음성은 바꾸기 전의 글로 찾는다
    this.lines = lines.map((l) => forTouch(l, this.hud.ui.touch.on));
    this.i = 0;
    $(this.el, '.face').innerHTML = portrait(name);
    $(this.el, '.who').textContent = name ?? '';
    this.el.hidden = false;
    replay(this.el, 'in');
    this._start();
  }
  _start() {
    this.shown = 0;
    this.hold = 0;
    this.text = this.lines[this.i] ?? '';
    const { voice } = this.hud.ui.app.audio;
    this.voice = voice.say(this.name, this.spoken[this.i]);
    voice.prepare(this.name, this.spoken[this.i + 1]);
    $(this.el, 'p').innerHTML = '';
    this.el.classList.toggle('last', this.i >= this.lines.length - 1);
    this.el.classList.remove('done');
  }
  _leave() {
    if (!this.open) return;
    this.leaving = true;
    this.el.classList.add('last');
  }

  /** 다음으로. 할 일이 없으면 false */
  next() {
    if (!this.open) return false;
    if (this.shown < this.text.length) {
      this.shown = this.text.length;
      this._draw();
    } else if (this.i < this.lines.length - 1 && !this.leaving) {
      this.i++;
      this._start();
      this.hud.ui.sfx('ui_click');
    } else this.close();
    return true;
  }
  /** 아직 안 나온 글자는 투명하게 자리만 잡아 줄바꿈이 흔들리지 않게 한다 */
  _draw() {
    const n = Math.floor(this.shown);
    $(this.el, 'p').innerHTML = `${esc(this.text.slice(0, n))}<s>${esc(this.text.slice(n))}</s>`;
    if (n >= this.text.length) this.el.classList.add('done');
  }
  update(dt) {
    if (!this.open) return;
    const n = this.text.length;
    if (this.shown < n) {
      const before = Math.floor(this.shown);
      this.shown = Math.min(n, this.shown + dt * this._pace(n));
      if (Math.floor(this.shown) !== before) this._draw();
      return;
    }
    if (this.voice?.busy) return;
    this.hold += dt;
    const said = this.voice?.said;
    if (this.leaving) {
      if (this.hold > (said ? 0.6 : KEEP_AFTER_LEAVE)) this.close();
      return;
    }
    const last = this.i >= this.lines.length - 1;
    if (!last && this.hold > (said ? 0.7 : 1.7 + n * 0.055)) {
      this.i++;
      this._start();
    } else if (last && this.hold > (said ? 3 : 6 + n * 0.06)) this.close();
  }
  /** 음성이 있으면 말하는 빠르기에 글자를 맞춘다 */
  _pace(n) {
    const v = this.voice;
    return v?.said ? Math.max(8, n / Math.max(0.3, v.time * 0.85)) : CHARS_PER_SEC;
  }
  close() {
    if (this.open) this.hud.ui.app.audio.voice.stop();
    this.el.hidden = true;
    this.leaving = false;
    this.src = null;
  }
}
