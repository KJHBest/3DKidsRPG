// 동그란 미니맵. 언제나 북쪽이 위(큰 지도와 똑같은 방향)라서 아이가 헷갈리지 않는다.
// 1초에 10번만 그린다.
import { el, $ } from './dom.js';
import { icon, iconImage } from './icons.js';
import { rank } from './MapMarks.js';

const INTERVAL = 0.1;
/** 화면 반지름에 담는 거리(m) */
const RANGE = 46;
const RANGE_FAST = 72;
const TAU = Math.PI * 2;

export class MiniMap {
  constructor(ui) {
    this.ui = ui;
    this.el = el(
      `<button type="button" class="minimap" tabindex="-1" data-act="worldmap" data-sfx="none" aria-label="큰 지도 열기"><canvas></canvas><i class="mm-ico">${icon('map')}</i><kbd>M</kbd></button>`,
    );
    this.canvas = $(this.el, 'canvas');
    this.ctx = this.canvas.getContext('2d');
    this.t = 0;
    this.range = RANGE;
    addEventListener('resize', () => (this.size = 0));
  }

  /** 화면 크기가 바뀌었을 때만 캔버스를 다시 잡는다 */
  _fit() {
    const css = this.canvas.clientWidth;
    if (!css) return false;
    if (this.size === css) return true;
    this.size = css;
    this.dpr = Math.min(2, devicePixelRatio || 1);
    this.canvas.width = this.canvas.height = Math.round(css * this.dpr);
    return true;
  }

  update(dt) {
    if ((this.t -= dt) > 0) return;
    this.t = INTERVAL;
    const app = this.ui.app;
    const map = app.level?.map;
    this.el.classList.toggle('no-map', !map);
    if (!map || !this._fit()) return;
    const p = app.player;
    const fast = p.vehicle || p.mounted || Math.hypot(p.vel.x, p.vel.z) > 14;
    this.range += ((fast ? RANGE_FAST : RANGE) - this.range) * 0.12;
    this._draw(app, map);
  }

  _draw(app, map) {
    const c = this.ctx;
    const S = this.size;
    const R = S / 2;
    const p = app.player.pos;
    const k = R / this.range; // m → px
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.fillStyle = '#' + (this.ui.app.level.def.theme.fog.color >>> 0).toString(16).padStart(6, '0').slice(-6);
    c.fillRect(0, 0, S, S);
    c.imageSmoothingEnabled = true;
    c.drawImage(
      map.canvas,
      R + (map.x0 - p.x) * k,
      R + (map.z0 - p.z) * k,
      (map.x1 - map.x0) * k,
      (map.z1 - map.z0) * k,
    );

    // 보고 있는 쪽
    const yaw = app.camera.yaw;
    const look = Math.atan2(-Math.cos(yaw), -Math.sin(yaw));
    c.fillStyle = 'rgba(255,255,255,.34)';
    c.beginPath();
    c.moveTo(R, R);
    c.arc(R, R, R * 0.72, look - 0.48, look + 0.48);
    c.fill();

    const I = Math.max(17, S * 0.2);
    const marks = this.ui.marks
      .list()
      .filter((m) => m.known && !m.done)
      .sort((a, b) => rank(a) - rank(b));
    const drawn = [];
    for (const m of marks) {
      if (m.kind === 'goal') continue;
      const x = R + (m.x - p.x) * k;
      const y = R + (m.z - p.z) * k;
      if (Math.hypot(x - R, y - R) > R - I * 0.2) continue;
      // 몰린 곳에서는 중요한 것만: 겹치는 표시는 다가가면 저절로 벌어져 나온다
      if (drawn.some((q) => Math.hypot(q.x - x, q.y - y) < I * 0.75)) continue;
      drawn.push({ x, y });
      this._icon(m.icon, x, y, m.kind === 'npc' ? I * 0.72 : I);
    }
    const goal = marks.find((m) => m.kind === 'goal');
    const guide = this.ui.marks.guide();
    if (goal) this._pinned('goal', goal, p, k, R, I * 1.1, '#ffffff');
    if (guide) this._pinned('arrow', guide, p, k, R, I, '#ffc93c');
    this._player(app.player.facing, R, I);
  }

  _icon(name, x, y, size) {
    const img = iconImage(name);
    if (img) this.ctx.drawImage(img, x - size / 2, y - size / 2, size, size);
  }

  /** 멀리 있는 목표는 테두리에 붙여 방향을 알려 준다 */
  _pinned(name, at, p, k, R, size, color) {
    const c = this.ctx;
    const dx = (at.x - p.x) * k;
    const dy = (at.z - p.z) * k;
    const d = Math.hypot(dx, dy);
    const edge = R - size * 0.62;
    const far = d > edge;
    const x = R + (far ? (dx / d) * edge : dx);
    const y = R + (far ? (dy / d) * edge : dy);
    if (name === 'arrow') {
      const a = far ? Math.atan2(dy, dx) : Math.PI / 2;
      const bob = far ? 0 : Math.sin(this.ui.app.time * 5) * 2 - size * 0.5;
      this._triangle(x, y + bob, a, size * 0.62, color);
      return;
    }
    if (far)
      this._triangle(R + (dx / d) * (R - 3), R + (dy / d) * (R - 3), Math.atan2(dy, dx), size * 0.36, color);
    c.fillStyle = 'rgba(255,249,236,.92)';
    c.strokeStyle = '#2a2c5e';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(x, y, size * 0.56, 0, TAU);
    c.fill();
    c.stroke();
    this._icon(name, x, y, size * 0.86);
  }

  _triangle(x, y, a, r, color) {
    const c = this.ctx;
    c.beginPath();
    c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    c.lineTo(x + Math.cos(a + 2.4) * r, y + Math.sin(a + 2.4) * r);
    c.lineTo(x + Math.cos(a - 2.4) * r, y + Math.sin(a - 2.4) * r);
    c.closePath();
    c.lineJoin = 'round';
    c.lineWidth = 4;
    c.strokeStyle = '#2a2c5e';
    c.stroke();
    c.fillStyle = color;
    c.fill();
  }

  _player(facing, R, I) {
    const a = Math.atan2(Math.cos(facing), Math.sin(facing));
    this._triangle(R + Math.cos(a) * I * 0.62, R + Math.sin(a) * I * 0.62, a, I * 0.4, '#ffffff');
    this._icon('slime', R, R, I * 1.15);
  }
}
