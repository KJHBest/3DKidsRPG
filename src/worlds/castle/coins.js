// 길을 따라 무리 지어 놓은 코인. 다섯 개씩 모으고 사이는 비워 둔다
import { ROADS } from './layout.js';
import { MAZE_TOUR, walk } from './zones/maze.js';

/** 길 위 s미터 자리 */
function along(pts, s) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    if (s <= len) return [ax + ((bx - ax) * s) / len, az + ((bz - az) * s) / len, (bx - ax) / len, (bz - az) / len];
    s -= len;
  }
  return null;
}
const length = (pts) => pts.slice(1).reduce((n, [x, z], i) => n + Math.hypot(x - pts[i][0], z - pts[i][1]), 0);

function road(b, pts, turn) {
  const total = length(pts);
  let group = turn;
  for (let s = 6; s + 8 < total; s += 19) {
    const kind = group++ % 3;
    for (let i = 0; i < 5; i++) {
      const p = along(pts, s + i * 1.9);
      if (!p) break;
      const [x, z, dx, dz] = p;
      if (z > 148 && Math.abs(x) < 4) continue; // 출발 자리에서 코인이 주인공을 가리지 않게
      // 곧은 줄, 물결 줄, 폴짝 무지개 줄을 번갈아
      const side = kind === 1 ? Math.sin((i / 4) * 6.283) * 1.6 : 0;
      const up = kind === 2 ? Math.sin((i / 4) * Math.PI) * 2 : 0;
      const [cx, cz] = [x - dz * side, z + dx * side];
      b.coin(cx, (b.heightAt(cx, cz) ?? 0) + 0.95 + up, cz);
    }
  }
}
export function roadCoins(b) {
  Object.values(ROADS).forEach((pts, i) => road(b, pts, i));
  // 미로: 봉오리로 이어지는 길을 살짝 알려 준다
  MAZE_TOUR.buds.forEach((bud) => {
    const path = walk(MAZE_TOUR.door, bud).slice(-5, -1);
    for (const [x, z] of path) b.coin(x, null, z);
  });
}
