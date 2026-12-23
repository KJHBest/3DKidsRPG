// 각진 색종이 꽃가루 (2D 캔버스). 축하 화면과 미니게임 성공에 쓴다.
import { el, calm } from './dom.js';

const PARTY = ['#ff5d7a', '#ffb93a', '#ffe27a', '#5fd67c', '#4fa8ff', '#a47bf5', '#ff9fd0'];
const LIFE = 12;

export class Confetti {
  constructor() {
    this.el = el('<canvas class="confetti" aria-hidden="true"></canvas>');
    this.list = [];
  }
  _resize() {
    if (this.el.width === innerWidth && this.el.height === innerHeight) return;
    this.el.width = innerWidth;
    this.el.height = innerHeight;
  }
  /** 양쪽에서 팡! */
  burst(n) {
    if (calm()) return;
    this._resize();
    for (let i = 0; i < n; i++) {
      const left = i % 2;
      this.list.push({
        x: left ? -10 : innerWidth + 10,
        y: innerHeight * (0.35 + Math.random() * 0.4),
        vx: (left ? 1 : -1) * (120 + Math.random() * innerWidth * 0.75),
        vy: -(260 + Math.random() * innerHeight * 0.9),
        r: 5 + Math.random() * 8,
        a: Math.random() * 6,
        w: (Math.random() - 0.5) * 12,
        c: PARTY[i % PARTY.length],
        s: 3 + (i % 3),
        t: 0,
      });
    }
  }
  /** 위에서 살랑살랑 내리는 꽃가루 */
  rain(dt) {
    if (calm() || this.list.length > 130 || Math.random() > dt * 26) return;
    this._resize();
    this.list.push({
      x: Math.random() * innerWidth,
      y: -20,
      vx: 0,
      vy: 40,
      r: 5 + Math.random() * 7,
      a: 0,
      w: (Math.random() - 0.5) * 8,
      c: PARTY[(Math.random() * PARTY.length) | 0],
      s: 3 + ((Math.random() * 3) | 0),
      t: 0,
    });
  }
  clear() {
    this.list.length = 0;
    this.el.getContext('2d').clearRect(0, 0, this.el.width, this.el.height);
  }
  update(dt) {
    if (!this.list.length) return;
    const c = this.el.getContext('2d');
    c.clearRect(0, 0, this.el.width, this.el.height);
    this.list = this.list.filter((p) => p.y < innerHeight + 30 && p.t < LIFE);
    const drag = Math.exp(-dt * 1.7);
    for (const p of this.list) {
      p.t += dt;
      p.vx = p.vx * drag + Math.sin(p.t * 3 + p.a) * 180 * dt;
      p.vy = Math.min(150, p.vy * drag + 520 * dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.a += p.w * dt;
      const squash = Math.abs(Math.cos(p.t * 4 + p.w));
      c.fillStyle = p.c;
      c.beginPath();
      for (let i = 0; i < p.s; i++) {
        const a = p.a + (i / p.s) * 6.283;
        c.lineTo(p.x + Math.cos(a) * p.r, p.y + Math.sin(a) * p.r * squash);
      }
      c.fill();
    }
  }
}
