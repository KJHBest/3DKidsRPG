// 구역 파일들이 함께 쓰는 배치 도우미
import * as P from './props.js';
import { height } from './layout.js';
import { mesa, mesaBody } from './rocks.js';

const FAR = { far: true };

/** 대추야자: 줄기와 흔들리는 잎, 통과할 수 없는 가는 기둥 */
export function palms(b, list) {
  for (const [x, z, h = 7, ry = 0, y] of list) {
    const p = P.datePalm({ h, seed: Math.abs(Math.round(x * 3 + z)) % 40, fronds: 8 });
    const at = { x, z, ry, dy: -0.2, ...(y == null ? {} : { y: y - 0.2 }) };
    b.prop(p.trunk, at, { collide: false });
    b.prop(p.leaves, at, { mat: 'foliage' });
    b.wall(x, y ?? b.heightAt(x, z), z, 0.6, 5, 0.6);
  }
}
/** 천막 하나. 몸통은 둥근 벽으로 막는다 */
export function tent(b, x, z, ry, o) {
  b.prop(P.tent(o), { x, z, ry, dy: -0.1 });
}
/** 가게 하나 (천은 바람에 흔들린다) */
export function stall(b, x, z, ry, o) {
  const s = P.stall(o);
  b.prop(s.std, { x, z, ry });
  b.prop(s.cloth, { x, z, ry }, { mat: 'foliage' });
}
/** 장대에 매단 긴 깃발 */
export function flag(b, x, z, { h = 7, c = P.C.teal, trim = P.C.gold, ry = 0, y, len = 4 } = {}) {
  const at = { x, z, ry, ...(y == null ? {} : { y }) };
  const { LP } = b;
  b.prop(
    LP.merge([
      LP.cyl(0.11, 0.17, h, 6, P.C.wood),
      LP.ico(0.28, 0, P.C.goldHi).translate(0, h + 0.15, 0),
      LP.box(2, 0.12, 0.12, P.C.wood).translate(0.9, h - 0.4, 0),
    ]),
    at,
    { collide: false },
  );
  b.prop(P.banner(1.6, len, c, trim).translate(1, h - 0.4, 0.05), at, { mat: 'foliage' });
}
/** 두 점 사이에 처지는 삼각 깃발 줄 */
export function bunting(b, p, q, n = 12, colors = [P.C.ruby, P.C.gold, P.C.teal, P.C.cream, P.C.rubyHi]) {
  const { LP } = b;
  const parts = [];
  const len = Math.hypot(q[0] - p[0], q[2] - p[2]);
  const ry = Math.atan2(-(q[2] - p[2]), q[0] - p[0]);
  const at = (t) => [
    LP.lerp(p[0], q[0], t),
    LP.lerp(p[1], q[1], t) - Math.sin(t * Math.PI) * len * 0.1,
    LP.lerp(p[2], q[2], t),
  ];
  for (let i = 0; i < n; i++) {
    const [x0, y0, z0] = at(i / n);
    const [x1, y1, z1] = at((i + 1) / n);
    const x = (x0 + x1) / 2;
    const y = (y0 + y1) / 2;
    const z = (z0 + z1) / 2;
    const w = len / n;
    parts.push(LP.place(LP.box(w * 1.05, 0.05, 0.05, P.C.cream), { x, y, z, ry, rz: Math.atan2(y1 - y0, w) }));
    parts.push(
      LP.place(
        LP.extrude(
          [
            [-w * 0.36, 0],
            [0, -w * 0.9],
            [w * 0.36, 0],
          ],
          0.04,
          colors[i % colors.length],
        ),
        { x, y, z, ry },
      ),
    );
  }
  b.add(LP.merge(parts), { collide: false, cast: false });
}
/** 석조 상자. 멀리서도 보이는 큰 것은 far:true */
export function stone(b, x0, x1, z0, z1, y, h, o = {}, far = false) {
  b.add(P.block(x0, x1, z0, z1, y, h, o), far ? FAR : {});
}
/** 건드리면 반응하는 장식 여러 개 */
export function pokes(b, geo, list, o) {
  b.toy.many('poke', list, { geo, ...o });
}
/** 지층 바위 탑: 겉은 울퉁불퉁, 부딪히는 몸은 매끈하게. o:{x,z,r,h,seed,...} */
export function rockTower(b, o, far = false) {
  const { LP } = b;
  const at = { x: o.x, z: o.z, y: (o.y ?? b.heightAt(o.x, o.z)) - 0.4, ry: o.ry ?? 0 };
  b.add(LP.place(mesa(o), at), { collider: LP.place(mesaBody(o), at), far });
}
/** 바람 자국을 평평한 곳에만 깐다(비탈에서는 붕 떠 보인다) */
export function ripples(b, geo, pts, turn = 0.5) {
  const s = 2.4;
  const flat = (p) =>
    Math.hypot(height(p.x + s, p.z) - height(p.x - s, p.z), height(p.x, p.z + s) - height(p.x, p.z - s)) < 0.32;
  b.scatter(
    geo,
    pts.filter(flat).map((p) => ({ ...p, ry: turn + p.r * 0.3 })),
  );
}
