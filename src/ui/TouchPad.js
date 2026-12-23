// 터치 조작: 왼쪽은 손 닿은 곳에 생기는 조이스틱, 오른쪽은 점프/공격. 나머지 드래그는 캔버스가 받아 카메라를 돌린다.
import { el, $, replay } from './dom.js';
import { icon } from './icons.js';

const LABEL = {
  none: ['bump', '박치기'],
  fire: ['fire', '불꽃 쏘기'],
  water: ['water', '물방울 쏘기'],
  ice: ['ice', '눈꽃 쏘기'],
};
const FACE =
  '<svg viewBox="0 0 48 48" aria-hidden="true"><g fill="#2a2c5e"><circle cx="15" cy="26" r="3.4"/><circle cx="33" cy="26" r="3.4"/></g><path d="M20 31Q24 35 28 31" fill="none" stroke="#2a2c5e" stroke-width="2.6" stroke-linecap="round"/></svg>';

export class TouchPad {
  constructor(ui) {
    this.ui = ui;
    this.input = ui.app.input;
    this.on = this.input.isTouch;
    this.id = null;
    this.el = el(
      `<div class="touch" hidden><div class="stick-zone"></div><div class="stick"><i>${FACE}</i></div><button type="button" class="tbtn atk" tabindex="-1" data-sfx="none" aria-label="박치기"></button><button type="button" class="tbtn jump" tabindex="-1" data-sfx="none" aria-label="점프">${icon('jump')}</button></div>`,
    );
    this.stick = $(this.el, '.stick');
    this.knob = $(this.stick, 'i');
    this.zone = $(this.el, '.stick-zone');
    this.atk = $(this.el, '.atk');
    this.jump = $(this.el, '.jump');
    this.setElement(null);
    this._bindStick();
    this._bindButtons();
    this.el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  /** 터치 화면이 달린 노트북처럼 나중에 손가락이 닿은 경우에도 켠다 */
  enable() {
    if (this.on) return;
    this.on = true;
    this.setVisible(this.visible);
  }
  setVisible(v) {
    this.visible = v;
    this.el.hidden = !(v && this.on);
    document.documentElement.classList.toggle('is-touch', this.on);
    if (!v) this.release();
  }
  release() {
    const t = this.input.touch;
    t.x = t.y = 0;
    t.jump = false;
    this.id = null;
    this.stick.classList.remove('live');
    this.stick.style.cssText = this.knob.style.cssText = '';
    this.el.querySelectorAll('.down').forEach((b) => b.classList.remove('down'));
  }
  setElement(e) {
    e ??= 'none';
    if (e === this.elem) return;
    this.elem = e;
    const [ic, name] = LABEL[e] ?? LABEL.none;
    this.atk.dataset.el = e;
    this.atk.innerHTML = icon(ic);
    this.atk.setAttribute('aria-label', name);
    replay(this.atk, 'pop');
  }
  /** 놀이기구에서는 점프가 곧 내리기라서, 점프 버튼 자리를 내리기 버튼에 내준다 */
  setRide(r) {
    this.jump.hidden = r?.kind === 'ride';
    this.input.touch.jump = false;
    this.jump.classList.remove('down');
  }
  /** 지금 배울 버튼을 커졌다 작아졌다 하게: 'jump' | 'atk' | null */
  teach(name) {
    this.jump.classList.toggle('teach', name === 'jump');
    this.atk.classList.toggle('teach', name === 'atk');
  }

  _bindStick() {
    const z = this.zone;
    const t = this.input.touch;
    let ox = 0;
    let oy = 0;
    const move = (e) => {
      if (e.pointerId !== this.id) return;
      const R = this.stick.offsetWidth * 0.36;
      const dx = e.clientX - ox;
      const dy = e.clientY - oy;
      const l = Math.hypot(dx, dy);
      if (l > R * 1.7) {
        // 멀리 밀면 조이스틱이 따라온다
        ox += dx * (1 - (R * 1.7) / l);
        oy += dy * (1 - (R * 1.7) / l);
        this._put(ox, oy);
      }
      const k = Math.min(1, l / R);
      const a = Math.atan2(dy, dx);
      const power = k < 0.16 ? 0 : Math.min(1, (k - 0.16) / 0.7);
      t.x = Math.cos(a) * power;
      t.y = Math.sin(a) * power;
      this.knob.style.transform = `translate(${Math.cos(a) * k * R}px, ${Math.sin(a) * k * R}px)`;
    };
    z.addEventListener('pointerdown', (e) => {
      if (this.id !== null) return;
      this.id = e.pointerId;
      z.setPointerCapture?.(e.pointerId);
      ox = e.clientX;
      oy = e.clientY;
      this.stick.classList.add('live');
      this._put(ox, oy);
      move(e);
      e.preventDefault();
    });
    z.addEventListener('pointermove', move);
    const end = (e) => {
      if (e.pointerId !== this.id) return;
      this.id = null;
      t.x = t.y = 0;
      this.stick.classList.remove('live');
      this.stick.style.cssText = this.knob.style.cssText = '';
    };
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) z.addEventListener(n, end);
  }
  _put(x, y) {
    this.stick.style.cssText = `left:${x}px;top:${y}px;bottom:auto`;
  }
  _bindButtons() {
    const hold = (b, down, up) => {
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        b.setPointerCapture?.(e.pointerId);
        b.classList.add('down');
        down();
      });
      const end = () => {
        b.classList.remove('down');
        up?.();
      };
      for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, end);
    };
    hold(
      this.jump,
      () => {
        this.input.touch.jump = true;
        this.input.press('Space');
      },
      () => (this.input.touch.jump = false),
    );
    hold(this.atk, () => this.input.press('Attack'));
  }
}
