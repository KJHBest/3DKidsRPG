// 크레용으로 그린 그림(캔버스): 그림 나라의 종이 하늘과 색칠 바닥. 외부 파일 없이 붓질로 그린다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';

const TAU = Math.PI * 2;
const INK = '#4a3f8a';

function sheet(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}
function texture(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** 손으로 그은 듯 살짝 떨리는 크레용 */
class Crayon {
  constructor(g, seed) {
    this.g = g;
    this.R = LP.rng(seed);
    g.lineCap = g.lineJoin = 'round';
  }
  /** 점들을 잇는 굵은 선. 두 번 겹쳐 그어 크레용 결을 낸다 */
  line(pts, w = 8, color = INK, close = false) {
    const { g, R } = this;
    for (let k = 0; k < 2; k++) {
      g.globalAlpha = k ? 0.55 : 1;
      g.strokeStyle = color;
      g.lineWidth = w * (k ? 0.6 : 1);
      g.beginPath();
      pts.forEach(([x, y], i) => {
        const j = w * 0.18 * (1 + k);
        g[i ? 'lineTo' : 'moveTo'](x + R.range(-j, j), y + R.range(-j, j));
      });
      if (close) g.closePath();
      g.stroke();
    }
    g.globalAlpha = 1;
    return this;
  }
  ring(x, y, r, w, color, a0 = 0, a1 = TAU, sy = 1) {
    const n = Math.max(10, Math.round((r * (a1 - a0)) / 9));
    return this.line(
      Array.from({ length: n + 1 }, (_, i) => {
        const a = a0 + ((a1 - a0) * i) / n;
        return [x + Math.cos(a) * r, y + Math.sin(a) * r * sy];
      }),
      w,
      color,
    );
  }
  /** 안을 빗금으로 칠한다(칠하는 테두리 밖으로 조금 삐져나온다) */
  fill(pts, color, light = 0.9) {
    const { g } = this;
    g.save();
    g.beginPath();
    pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y));
    g.closePath();
    g.globalAlpha = light;
    g.fillStyle = color;
    g.fill();
    g.clip();
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    g.globalAlpha = 0.2;
    g.strokeStyle = '#ffffff';
    g.lineWidth = 4;
    for (let x = x0 - (y1 - y0); x < x1; x += 11) {
      g.beginPath();
      g.moveTo(x, y1);
      g.lineTo(x + (y1 - y0), y0);
      g.stroke();
    }
    g.restore();
    return this;
  }
  blob(x, y, r, color, sy = 1) {
    return this.fill(circle(x, y, r, sy), color);
  }
}
const circle = (x, y, r, sy = 1, n = 22) =>
  Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * TAU) * r, y + Math.sin((i / n) * TAU) * r * sy]);

/** 막대 팔다리 슬라임 */
function stickSlime(c, x, y, s, color) {
  const body = [...circle(x, y, s, 0.8)];
  c.line([[x - s * 0.8, y + s * 0.2], [x - s * 1.6, y - s * 0.7]], 8, INK);
  c.line([[x + s * 0.8, y + s * 0.2], [x + s * 1.6, y - s * 0.7]], 8, INK);
  for (const d of [-1, 1]) c.line([[x + d * s * 0.35, y + s * 0.7], [x + d * s * 0.45, y + s * 1.5], [x + d * s * 0.8, y + s * 1.5]], 8, INK);
  c.fill(body, color, 1).line(body, 9, INK, true);
  for (const d of [-1, 1]) c.blob(x + d * s * 0.3, y - s * 0.1, s * 0.1, INK).blob(x + d * s * 0.6, y + s * 0.18, s * 0.12, '#ff8fa8');
  c.ring(x, y + s * 0.1, s * 0.26, 7, INK, 0.3, 2.84);
}
function house(c, x, y, s) {
  const wall = [[x - s, y], [x + s, y - 6], [x + s * 0.95, y - s * 1.2], [x - s * 0.95, y - s * 1.15]];
  const roof = [[x - s * 1.3, y - s * 1.1], [x + s * 0.1, y - s * 2.1], [x + s * 1.3, y - s * 1.15]];
  c.fill(wall, '#fff0c0', 1).line(wall, 9, INK, true).fill(roof, '#ff7a8a', 1).line(roof, 9, INK, true);
  const door = [[x - s * 0.25, y], [x + s * 0.25, y], [x + s * 0.24, y - s * 0.7], [x - s * 0.22, y - s * 0.7]];
  c.fill(door, '#b48cff', 1).line(door, 7, INK, true);
  c.blob(x + s * 0.6, y - s * 0.7, s * 0.2, '#8fd8ff').ring(x + s * 0.6, y - s * 0.7, s * 0.2, 6, INK);
}
function cloud(c, x, y, s) {
  const p = [[0, 0, 1], [1, 0.1, 0.8], [-1, 0.12, 0.8], [0.5, -0.4, 0.7], [-0.45, -0.35, 0.75]];
  for (const [a, b, r] of p) c.ring(x + a * s, y + b * s, r * s * 0.8, 16, '#8fb8ec');
  for (const [a, b, r] of p) c.blob(x + a * s, y + b * s, r * s * 0.8, '#ffffff');
}

/** 종이 하늘 병풍: 삐뚤빼뚤 해, 무지개, 막대 슬라임, 집, 구름 */
export function paperSkyTexture() {
  const W = 2048;
  const H = 512;
  const [cv, g] = sheet(W, H);
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#57b4f2');
  sky.addColorStop(0.55, '#a9e0fb');
  sky.addColorStop(0.8, '#fff0c8');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  const c = new Crayon(g, 5);
  // 하늘을 문지른 크레용 결
  for (let i = 0; i < 90; i++) {
    const [x, y] = [c.R() * W, c.R() * H * 0.62];
    g.globalAlpha = 0.16;
    g.strokeStyle = i % 2 ? '#ffffff' : '#3f97e0';
    g.lineWidth = 12;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 130, y - 34 + c.R() * 30);
    g.stroke();
  }
  g.globalAlpha = 1;
  ['#ff6b7a', '#ffa850', '#ffe060', '#7fdc78', '#5cbcff', '#b48cff'].forEach((k, i) => c.ring(980, 480, 330 - i * 27, 27, k, Math.PI * 1.02, Math.PI * 1.98));
  const hill = (y, a, f, color) => {
    const p = [];
    for (let x = -20; x <= W + 20; x += 32) p.push([x, y - Math.sin(x * f + a) * 26 - Math.sin(x * f * 2.3) * 12]);
    c.fill([...p, [W + 20, H], [-20, H]], color, 1).line(p, 10, INK);
  };
  hill(392, 1, 0.009, '#8fdc8a');
  hill(440, 4, 0.012, '#5cc47c');
  for (const [x, y, s] of [[250, 120, 56], [700, 90, 46], [1330, 110, 60], [1880, 150, 48], [1080, 60, 34]]) cloud(c, x, y, s);
  // 해: 눈이 짝짝이
  const [sx, sy] = [1640, 128];
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * TAU + 0.1;
    const r = i % 2 ? 122 : 142;
    c.line([[sx + Math.cos(a) * 88, sy + Math.sin(a) * 88], [sx + Math.cos(a) * r, sy + Math.sin(a) * r]], 15, '#ffa030');
  }
  c.blob(sx, sy, 74, '#ffe050').ring(sx, sy, 74, 11, '#ff9a30');
  c.blob(sx - 26, sy - 12, 8, INK).blob(sx + 26, sy - 18, 11, INK).ring(sx, sy + 6, 30, 8, INK, 0.25, 2.8);
  c.blob(sx - 46, sy + 14, 12, '#ff9a8a').blob(sx + 46, sy + 10, 12, '#ff9a8a');
  house(c, 470, 436, 58);
  house(c, 1440, 452, 48);
  stickSlime(c, 310, 366, 40, '#7de8b8');
  stickSlime(c, 610, 384, 30, '#ffa0c0');
  stickSlime(c, 1230, 372, 38, '#ffd860');
  stickSlime(c, 1800, 376, 42, '#a8b8ff');
  for (let i = 0; i < 15; i++) {
    const x = 60 + i * 138 + c.R() * 40;
    const y = 484 - c.R() * 24;
    c.line([[x, y + 26], [x + 3, y]], 7, '#2f9a5a');
    for (let k = 0; k < 5; k++) c.blob(x + Math.cos(k * 1.257) * 11, y - 5 + Math.sin(k * 1.257) * 11, 8, ['#ff7a9a', '#ffffff', '#ffb040'][i % 3]);
    c.blob(x, y - 5, 6, '#ffe060');
  }
  return texture(cv);
}

/** 바닥 그림 한 장. color=false 면 색칠공부처럼 선만 있는 하얀 종이 */
export function groundTexture(color) {
  const S = 1024;
  const [cv, g] = sheet(S, S);
  g.fillStyle = color ? '#8fe49a' : '#fdf6e6';
  g.fillRect(0, 0, S, S);
  const c = new Crayon(g, 11);
  const M = S / 2;
  const put = (pts, k, w = 8) => {
    if (color) c.fill(pts, k, 1);
    c.line(pts, w, INK, true);
  };
  if (color)
    for (let i = 0; i < 260; i++) {
      const [x, y] = [c.R() * S, c.R() * S];
      c.line([[x, y], [x + 26, y - 22]], 9, i % 2 ? '#7bd68a' : '#a6f0a8');
    }
  // 가운데를 도는 큰 길
  const road = (r) => circle(M, M - 20, r, 0.92, 60).map(([x, y], i) => [x + Math.sin(i * 0.7) * 9, y]);
  if (color) {
    g.strokeStyle = '#ffe6b0';
    g.lineWidth = 78;
    g.beginPath();
    road(262).forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y));
    g.closePath();
    g.stroke();
  }
  c.line(road(224), 8, INK, true).line(road(300), 8, INK, true);
  // 연못과 물고기
  put(circle(M + 20, M - 10, 128, 0.7), '#7fd4ff', 10);
  put(circle(M - 20, M - 8, 36, 0.6), '#ff9a5a');
  put([[M + 14, M - 8], [M + 50, M - 36], [M + 50, M + 20]], '#ff9a5a');
  c.blob(M - 34, M - 14, 5, INK);
  for (const [x, y, r, k] of [[230, 250, 58, '#ff8fb0'], [800, 260, 50, '#ffb040'], [190, 700, 52, '#b48cff'], [830, 730, 60, '#ff7a8a'], [520, 900, 46, '#ffe060'], [520, 110, 42, '#8fb8ff']]) {
    for (let i = 0; i < 6; i++) put(circle(x + Math.cos(i * 1.047) * r, y + Math.sin(i * 1.047) * r, r * 0.52), k, 7);
    put(circle(x, y, r * 0.5), '#ffe67a', 7);
  }
  for (const [x, y, r, k] of [[360, 160, 36, '#ffe060'], [690, 890, 38, '#ffe060'], [110, 470, 34, '#ff9ac0'], [915, 490, 36, '#8fe0ff'], [330, 850, 30, '#ff9ac0'], [680, 150, 32, '#ff9ac0']])
    put(
      Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * TAU - Math.PI / 2;
        return [x + Math.cos(a) * (i % 2 ? r * 0.5 : r), y + Math.sin(a) * (i % 2 ? r * 0.5 : r)];
      }),
      k,
      7,
    );
  return texture(cv);
}
