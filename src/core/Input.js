// 키보드 / 마우스 / 터치 조이스틱 / 게임패드 → 통합 입력
export class Input {
  constructor(el) {
    this.keys = new Set();
    this.pressed = new Set();
    this.look = { x: 0, y: 0 };
    this.zoom = 0;
    this.touch = { x: 0, y: 0, jump: false, active: false };
    this.enabled = true;
    this.isTouch = matchMedia('(pointer: coarse)').matches;
    addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT') return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && this.enabled)
        e.preventDefault();
      if (!e.repeat) {
        this.keys.add(e.code);
        this.pressed.add(e.code);
      }
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => {
      this.keys.clear();
      this.touch.jump = false;
      this.touch.x = this.touch.y = 0;
    });
    const drags = new Map();
    el.addEventListener('pointerdown', (e) => {
      drags.set(e.pointerId, { x: e.clientX, y: e.clientY, m: 0 });
      el.setPointerCapture?.(e.pointerId);
    });
    el.addEventListener('pointermove', (e) => {
      const d = drags.get(e.pointerId);
      if (!d) return;
      const dx = e.clientX - d.x,
        dy = e.clientY - d.y;
      d.x = e.clientX;
      d.y = e.clientY;
      d.m += Math.abs(dx) + Math.abs(dy);
      this.look.x += dx;
      this.look.y += dy;
    });
    const up = (e) => {
      const d = drags.get(e.pointerId);
      drags.delete(e.pointerId);
      if (d && d.m < 6 && e.pointerType === 'mouse' && e.type === 'pointerup') this.pressed.add('Attack');
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener(
      'wheel',
      (e) => {
        this.zoom += Math.sign(e.deltaY);
        e.preventDefault();
      },
      { passive: false },
    );
    this.padPrev = [];
  }
  /** UI(터치 버튼 등)에서 호출: 'Space' | 'Attack' | 'KeyC' ... */
  press(code) {
    this.pressed.add(code);
  }
  _pad() {
    const p = navigator.getGamepads?.()?.find?.((g) => g);
    const out = { x: 0, y: 0, jump: false };
    if (!p) return out;
    const dz = (v) => (Math.abs(v) > 0.18 ? v : 0);
    out.x = dz(p.axes[0]);
    out.y = dz(p.axes[1]);
    this.look.x += dz(p.axes[2] ?? 0) * 14;
    this.look.y += dz(p.axes[3] ?? 0) * 9;
    const map = { 0: 'Space', 2: 'Attack', 3: 'KeyC', 9: 'Escape', 8: 'KeyM', 1: 'KeyR' };
    p.buttons.forEach((b, i) => {
      if (b.pressed && !this.padPrev[i] && map[i]) this.pressed.add(map[i]);
      this.padPrev[i] = b.pressed;
    });
    out.jump = p.buttons[0]?.pressed;
    return out;
  }
  /** 프레임당 1회. {x,y(앞=+), jump, jumpPressed, attack, lookX, lookY, zoom, pressed:Set} */
  poll() {
    const k = this.keys,
      pad = this._pad();
    let x =
      (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) -
      (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0) +
      this.touch.x +
      pad.x;
    let y =
      (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) -
      (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) -
      this.touch.y -
      pad.y;
    const l = Math.hypot(x, y);
    if (l > 1) {
      x /= l;
      y /= l;
    }
    const turn = (k.has('KeyE') ? 1 : 0) - (k.has('KeyQ') ? 1 : 0);
    const f = {
      x,
      y,
      jump: k.has('Space') || this.touch.jump || pad.jump,
      jumpPressed: this.pressed.has('Space'),
      attack:
        this.pressed.has('Attack') || this.pressed.has('KeyF') || this.pressed.has('KeyJ') || this.pressed.has('KeyX'),
      leave: this.pressed.has('KeyR'),
      lookX: this.look.x + turn * 8,
      lookY: this.look.y,
      zoom: this.zoom,
      pressed: new Set(this.pressed),
    };
    this.pressed.clear();
    this.look.x = this.look.y = 0;
    this.zoom = 0;
    if (!this.enabled) {
      f.x = f.y = 0;
      f.jump = f.jumpPressed = f.attack = f.leave = false;
      f.lookX = f.lookY = 0;
    }
    return f;
  }
}
