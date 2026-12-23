// 마지막 관문: 얼음 단상 위의 간헐천 둘. 얼리면 두 걸음에 2m씩, 꾹 누른 점프 한 번으로 오르는 계단이 된다
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { mesh } from '../../world/entities.js';
import * as P from './parts.js';
import { HIGH, STAGE } from './layout.js';

const TOP = HIGH + 2; // 단상 윗면
const W = 9; // 단상 너비
const FRONT = -116.4; // 단상 앞턱(남쪽)
const RAMP = 3;
/** 봇 경로와 함께 쓰는 자리: [x, 윗면 y, z] */
export const ICE_STEPS = { front: [0, TOP, FRONT - 0.4], a: [0, TOP + 2, -119.2], b: [0, TOP + 4, -122.9] };
const HELP_AT = 3; // 이만큼 미끄러지면 작은 얼음 디딤돌이 솟는다

/** 떨어진 횟수를 세어 두었다가, 어려워하면 사이사이에 낮은 디딤돌을 세워 준다 */
class IceHelp {
  constructor(level, geysers) {
    this.geysers = geysers;
    this.pos = new THREE.Vector3(0, TOP, -120);
    this.size = 8;
    this.falls = 0;
    this.high = false;
    this.k = 0;
    this.g = new THREE.Group();
    this.g.position.copy(this.pos);
    level.scene.add(this.g);
    this.steps = [
      [3, 1, 1.6, 1.15],
      [3.1, 3, -1.4, 1.05],
      [-3, 5, -2.6, 1.05],
    ].map(([x, h, z, r]) => {
      const m = mesh(LP.cyl(r, r * 1.12, h, 8, 0xa8e8ff, { top: 0xffffff, jitter: 0.06 }), 'ice');
      m.position.set(x, 0, z);
      m.visible = false;
      this.g.add(m);
      const col = level.physics.addDynamic(new THREE.CylinderGeometry(r, r * 1.1, h, 9).translate(0, h / 2, 0), m, { entity: this });
      col.enabled = false;
      return { m, col };
    });
  }
  step(dt, game) {
    const p = game.player;
    const foot = p.pos.y - p.radius;
    const near = Math.abs(p.pos.x) < 6 && p.pos.z < FRONT + 2 && p.pos.z > STAGE.z + STAGE.r - 5;
    if (!this.told && this.geysers.some((g) => !g.active)) {
      this.told = true;
      game.after(0.5, () => game.hint('iceJump', '점프를 꾹 눌러 높이! 모자라면 공중에서 한 번 더 점프!'));
    }
    if (!near) return void (this.high = false);
    if (foot > TOP + 1.6) this.high = true;
    if (!this.high || !p.onGround || foot > TOP + 0.5) return;
    this.high = false;
    if (++this.falls === HELP_AT) this.rise(game);
  }
  rise(game) {
    this.up = true;
    game.audio.sfx('freeze');
    game.toast('얼음 디딤돌이 솟아났어! 차례로 폴짝!');
    for (const { m, col } of this.steps) {
      m.visible = true;
      col.enabled = true;
    }
  }
  update(dt) {
    if (!this.up || this.k >= 1) return;
    this.k = Math.min(1, this.k + dt * 1.8);
    for (const { m } of this.steps) m.scale.set(1, 0.05 + 0.95 * (1 - (1 - this.k) ** 3), 1);
  }
}

export function iceGate(b, k) {
  const back = STAGE.z + STAGE.r + 0.4;
  const len = FRONT - back;
  const mid = (FRONT + back) / 2;
  const ice = { color: 0x8fa6dc, dark: 0x7c92cc, light: 0xc4d8ff, base: 0x5a6cb4 };
  k.put(P.brickWall(W, TOP - HIGH, len, { bw: 1.8, bh: 1, top: 0xd4e6ff, seed: 11, ...ice }), { x: 0, y: HIGH, z: mid }, { col: P.boxCol(W, TOP - HIGH, len) });
  k.put(
    LP.merge([
      P.flatRing(2.5, 2.8, 0x7fc8ff, 28).translate(0, 0, ICE_STEPS.a[2] - mid),
      P.flatStar(1, 0x9fdcff, 0.4, 6).translate(-3.1, 0, len / 2 - 1.2),
      P.flatStar(1, 0x9fdcff, 0.4, 6).translate(3.1, 0, len / 2 - 1.2),
      ...[-1, 1].map((s) => LP.box(0.3, 0.05, len, P.C.gold).translate(s * (W / 2 - 0.2), 0, 0)),
    ]),
    { x: 0, y: TOP + 0.02, z: mid },
    { col: false },
  );
  k.put(P.stairs(W, TOP - HIGH, RAMP, 7, 0xc8d6f4), { x: 0, y: HIGH - 0.02, z: FRONT + RAMP }, { col: false });
  // 계단은 보기만, 실제로는 매끈한 비탈을 걸어 오른다
  const slope = LP.place(P.boxCol(W, 0.5, Math.hypot(RAMP, TOP - HIGH) + 0.2, -0.5), {
    rx: Math.atan2(TOP - HIGH, RAMP),
    y: (TOP + HIGH) / 2,
    z: FRONT + RAMP / 2,
  });
  b.level.physics.addStatic(slope);
  for (const s of [-1, 1]) {
    k.put(P.balustrade(len - 0.6), { x: s * (W / 2 + 0.1), y: TOP - 0.1, z: mid, ry: Math.PI / 2 }, { col: P.boxCol(len, 1.2, 0.6) });
    // 얼지 않는 옆길: 무대에 한 번 오르면 쓸 일이 없도록 낮은 벽으로 감싼다
    b.wall(s * (W / 2 + 0.1), HIGH, mid - 1.4, 0.6, 40, len + 2.8);
    k.put(P.topiarySpiral(4.4), { x: s * 7, z: -121 }, { col: P.boxCol(1.4, 4, 1.4) });
    k.lamp(s * 8.6, -118, { h: 3.8 });
    b.elementCoin('ice', s * 3.2, TOP, FRONT - 0.9);
  }
  const a = b.geyser({ x: 0, y: TOP, z: ICE_STEPS.a[2], h: 2, r: 1.95 });
  const c = b.geyser({ x: 0, y: TOP, z: ICE_STEPS.b[2], h: 4, r: 1.95 });
  a.isStepA = true;
  c.isStepB = true;
  b.entity(new IceHelp(b.level, [a, c]));
}
