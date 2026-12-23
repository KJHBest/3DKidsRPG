// 사원의 물: 돌판으로 잇는 물길과 시장 호수까지 가는 수로
import * as P from './props.js';
import * as S from './fx.js';
import { TEMPLE } from './layout.js';
import { waterway } from './toyWater.js';

const { C } = P;
const T = TEMPLE;

/** 돌판 셋. 다 이으면 분수가 깨어나고 수로를 따라 시장 호수까지 물이 흐른다 */
export function buildWaterway(b, geysers) {
  const y = T.court;
  const flow = buildAqueduct(b);
  waterway(b, {
    y,
    tiles: [
      { x: 0, z: -68, kind: 'corner', fit: 3, start: 1 },
      { x: -12, z: -68, kind: 'corner', fit: 1, start: 2 },
      { x: -12, z: -57, kind: 'corner', fit: 3, start: 1 },
    ],
    pipes: [
      [0, -75.6, 0, -70.2],
      [-2.2, -68, -9.8, -68],
      [-12, -65.8, -12, -59.2],
      [-14.2, -57, -24.4, -57],
    ],
    onDone(game) {
      geysers.forEach((g, i) => {
        game.after(0.5 + i * 0.35, () => {
          g.active = true;
          g.w.visible = true;
          game.audio.sfx('splash');
          game.particles.burst({ pos: g.aim, colors: [0xffffff, 0x9fe6ff], count: 30, speed: 8, up: 0.9, size: 0.2 });
        });
      });
      game.toast('물길이 이어졌다! 분수가 깨어났어!');
      game.after(2.6, () => game.toast('저 멀리 시장 호수에도 물이 흘러가!'));
      b.level.progress('water');
      flow.start(game);
    },
  });
}

/** 물레방아가 퍼 올린 물이 아치 수로를 타고 시장 호수로 떨어진다 */
function buildAqueduct(b) {
  const { LP } = b;
  const x = -27;
  const top = 10.6;
  const z0 = -57;
  const z1 = 16;
  // 물레방아
  const wheel = [];
  for (const s of [-1, 1]) wheel.push(LP.place(LP.torus(4, 0.22, 5, 20, C.wood), { x: s * 0.9, ry: Math.PI / 2 }));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    wheel.push(
      LP.place(LP.box(2, 0.5, 0.9, i % 2 ? C.teal : C.ruby).translate(0, -0.25, 0), {
        y: Math.cos(a) * 4,
        z: Math.sin(a) * 4,
        rx: a,
      }),
    );
    if (i % 2) wheel.push(LP.place(LP.box(0.16, 4, 0.2, C.woodLo), { rx: a }));
  }
  const m = b.mesh(LP.merge(wheel));
  m.position.set(x, b.heightAt(x, z0) + 3.9, z0);
  const flow = { on: 0 };
  b.object(
    m,
    (dt, t) => {
      m.rotation.x += dt * (flow.on ? 1.1 : 0.08 * Math.sin(t));
    },
    { cull: 130 },
  );
  b.wall(x, 3, z0, 2.6, 8, 8);
  for (const s of [-1, 1]) b.prop(LP.bevelBox(0.7, 5, 1.6, 0.15, C.stone), { x: x + s * 1.9, z: z0 });

  const trough = (za, zb) => {
    const len = za - zb;
    const z = (za + zb) / 2;
    b.add(
      LP.merge([
        LP.box(3, 0.7, len, C.stone).translate(x, top - 1.3, z),
        LP.box(0.5, 1.1, len, C.stoneHi).translate(x - 1.3, top - 1, z),
        LP.box(0.5, 1.1, len, C.stoneHi).translate(x + 1.3, top - 1, z),
        LP.box(3.2, 0.3, len, C.teal).translate(x, top - 1.45, z),
      ]),
      { far: true },
    );
  };
  trough(z1, -40);
  trough(-52, z0 - 1.5);
  // 담을 지나는 자리는 뚫린 수문처럼 보이게
  trough(-40, -52);
  for (const z of [10, -4, -18, -36]) {
    const h = top - 1.3 - b.heightAt(x, z);
    b.prop(P.block(-1.4, 1.4, 1.1, -1.1, 0, h, { cell: 1.6, row: 1.2, seed: z + 50 }), { x, z });
  }
  for (const [za, zb] of [
    [10, -4],
    [-4, -18],
  ]) {
    const ring = LP.place(LP.torus(6, 0.55, 4, 12, C.stoneLo), {
      x,
      y: top - 7.6,
      z: (za + zb) / 2,
      ry: Math.PI / 2,
      sy: 0.98,
    });
    b.add(ring, { collide: false });
  }
  const water = b.mesh(
    LP.box(2, 0.06, z1 - z0, 0x6fe6ee, { jitter: 0.04 }).translate(0, 0, (z0 - z1) / 2),
    'softglow',
    false,
  );
  water.position.set(x, top - 0.45, z1);
  water.visible = false;
  b.object(water, (dt) => {
    if (!flow.on) return;
    flow.t = Math.min(1, flow.t + dt / 2.5);
    water.scale.z = flow.t;
    water.position.z = b.LP.lerp(z0, z1, flow.t);
  });
  const fall = S.falls(b, [{ x, z: z1 - 0.4, y0: top - 0.4, y1: 1.1, w: 2.4, bow: 2 }], {
    a: 0xffffff,
    b: 0x66dbe8,
    speed: 2.4,
  });
  fall.visible = false;
  flow.start = (game) => {
    flow.on = 1;
    flow.t = 0;
    water.visible = true;
    game.after(2.6, () => {
      fall.visible = true;
      b.level.signal('oasis', game);
    });
  };
  return flow;
}
