// 설원 공용 도우미: 모델 묶음 놓기, 길 따라 코인, 땅 위 높이
import * as THREE from 'three';

/**
 * 모델 묶음({std, soft, glow, hull})을 배치한다. hull 이 있으면 그 단순한 형태로만 부딪힌다.
 * o: { collide(std 로 부딪힘), cast, far(멀리서도 보이는 랜드마크) }
 */
export function put(b, m, at, o = {}) {
  const p = { ...at, y: at.y ?? (b.heightAt(at.x, at.z) ?? 0) + (at.dy ?? 0) };
  const { far } = o;
  if (m.std) {
    const collider = m.hull ? b.LP.place(m.hull.clone(), p) : undefined;
    b.prop(m.std, p, { collide: !!m.hull || !!o.collide, collider, cast: o.cast ?? true, far });
  }
  if (m.soft) b.prop(m.soft, p, { mat: 'softglow', collide: false, far });
  if (m.glow) b.prop(m.glow, p, { mat: 'glow', collide: false, far });
  return p;
}
/** 부딪히지 않는 장식 지오메트리 */
export const deco = (b, geo, at, o = {}) => b.prop(geo, at, { collide: false, ...o });
/** 땅에서 dy 만큼 위 */
export const over = (b, x, z, dy) => (b.heightAt(x, z) ?? 0) + dy;
/** 꺾은선 [[x,z],...] 을 따라 같은 간격으로 코인 n개 */
export function coinPath(b, pts, n, dy = 0.9) {
  const seg = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    seg.push(d);
    total += d;
  }
  for (let k = 0; k < n; k++) {
    let s = (total * (k + 0.5)) / n;
    let i = 0;
    while (i < seg.length - 1 && s > seg[i]) s -= seg[i++];
    const t = s / seg[i];
    const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t;
    const z = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t;
    b.coin(x, over(b, x, z, dy), z);
  }
}
/** 보이지 않는 기둥 (나무 줄기 등) */
export function trunk(b, x, z, r = 0.4, h = 3) {
  const y = b.heightAt(x, z) ?? 0;
  b.level.physics.addWall(new THREE.CylinderGeometry(r, r, h, 5).translate(x, y + h / 2, z));
}
