// 큰 지도의 자리 잡기: 깃발·무지개 문 → 구역 이름 → 나머지 표시 순서로 빈자리에 놓는다.
// 서로 덮지 않게 조금씩 비켜 놓고, 한눈에 보기(all=false)에서 자리가 없는 표시는 숨긴다(크게 보면 나온다).
import { rank } from './MapMarks.js';

/** 표시의 반지름(rem) */
const RADIUS = { flag: 1.25, goal: 1.15, other: 0.86 };
const FIXED = 2; // rank가 이 이하인 것(문·깃발·별)은 언제나 보인다
const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => (hi < lo ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)));
const radius = (m, rem) => (RADIUS[m.kind] ?? RADIUS.other) * rem;
const box = (x, y, w, h) => ({ x0: x - w / 2, y0: y - h / 2, x1: x + w / 2, y1: y + h / 2 });
/** 두 네모가 겹친 넓이 */
function overlap(a, b) {
  const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
  const h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  return w > 0 && h > 0 ? w * h : 0;
}
const covered = (a, list) => list.reduce((sum, b) => sum + overlap(a, b), 0);

/** 언제나 보이는 표시끼리 서로 밀어낸다 */
function relax(list, rem, W, H) {
  for (let pass = 0; pass < 12; pass++) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const [a, b] = [list[i], list[j]];
        let dx = b.px - a.px;
        let dy = b.py - a.py;
        let d = Math.hypot(dx, dy);
        const gap = (radius(a, rem) + radius(b, rem)) * 0.94;
        if (d >= gap) continue;
        if (d < 0.5) [dx, dy, d] = [Math.cos(j * 2.4), Math.sin(j * 2.4), 1];
        const push = (gap - d) / 2 / d;
        a.px -= dx * push;
        a.py -= dy * push;
        b.px += dx * push;
        b.py += dy * push;
      }
    }
    for (const m of list) hold(m, rem, W, H);
  }
}
function hold(m, rem, W, H) {
  const r = radius(m, rem);
  m.px = clamp(m.px, r, W - r);
  m.py = clamp(m.py, r, H - r);
}

/** 이름표: 구역 가운데 둘레의 여러 자리 가운데 가장 덜 가리는 곳 */
function placeLabel(z, taken, names, rem, W, H) {
  let best = null;
  for (const dy of [-1.2, 0, 1.4, -2, -2.6, 2, 2.7, -3.4, 3.4]) {
    for (const dx of [0, -0.35, 0.35, -0.7, 0.7]) {
      const x = clamp(z.px + dx * z.w, z.w / 2 + 2, W - z.w / 2 - 2);
      const y = clamp(z.py + dy * rem, z.h / 2 + 2, H - z.h / 2 - 2);
      const b = box(x, y, z.w + 4, z.h + 2);
      const cost =
        covered(b, taken) * 5 +
        covered(b, names) * 40 + // 이름끼리 겹치면 둘 다 못 읽는다
        Math.hypot(x - z.px, (y - z.py) * 1.3) * rem * 0.7;
      if (!best || cost < best.cost) best = { x, y, b, cost };
    }
  }
  z.px = best.x;
  z.py = best.y;
  names.push(best.b);
}
/** 나머지 표시: 제자리 → 둘레 고리. 빈자리가 없으면 null */
function findSpot(m, taken, rem, W, H, far) {
  const s = radius(m, rem) * 1.8;
  let best = null;
  for (let r = 0; r <= far; r += 0.55) {
    const n = r ? 10 : 1;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + r;
      const x = clamp(m.px + Math.cos(a) * r * rem, s / 2, W - s / 2);
      const y = clamp(m.py + Math.sin(a) * r * rem, s / 2, H - s / 2);
      const b = box(x, y, s, s);
      const cost = covered(b, taken);
      if (cost < 1) return { x, y, b, free: true };
      if (!best || cost < best.cost) best = { x, y, b, cost, free: false };
    }
  }
  return best;
}

/**
 * marks: [{kind, px, py}] / labels: [{px, py, w, h}] / keep: [{x, y, r}] 비워 둘 자리(슬라임·화살표). 단위는 지도 왼쪽 위에서 잰 px.
 * px·py를 고쳐 쓰고, 숨길 표시에는 m.hidden = true를 남긴다. 반환: 숨긴 개수
 */
export function arrange({ marks, labels, keep, W, H, rem, all }) {
  const taken = keep.map((k) => box(k.x, k.y, k.r * 2, k.r * 2));
  const fixed = marks.filter((m) => rank(m) <= FIXED);
  relax(fixed, rem, W, H);
  for (const m of fixed) {
    const s = radius(m, rem) * 1.8;
    taken.push(box(m.px, m.py, s, s));
  }
  const names = [];
  for (const z of labels) placeLabel(z, taken, names, rem, W, H);
  taken.push(...names);
  let hidden = 0;
  const rest = marks.filter((m) => rank(m) > FIXED).sort((a, b) => rank(a) - rank(b));
  for (const m of rest) {
    const at = findSpot(m, taken, rem, W, H, all ? 3.3 : 1.7);
    if (!at.free && !all) {
      m.hidden = true;
      hidden++;
      continue;
    }
    m.px = at.x;
    m.py = at.y;
    taken.push(at.b);
  }
  return hidden;
}
