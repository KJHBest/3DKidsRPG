// 입장 연출: 대관람차에서 뒤로 물러나 불꽃 사이로 꽃시계 광장과 별빛 거리를 지나, 무지개 성문을 빠져나와 내 등 뒤로
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';

const DUR = 5;
const SHOTS = [
  { pos: [15, 40, -14], look: [0, 38, -62] },
  { pos: [10, 27, 42], look: [0, 31, -62] },
  { pos: [-5, 13, 88], look: [0, 22, -62] },
  { pos: [0, 9.5, 128], look: [0, 14, 20] },
  { pos: [0, 5, 164], look: [0, 3, 140] },
];
/** [때(초), x, y, z] */
const FIRE = [
  [0.25, -20, 50, -40],
  [0.6, 24, 44, -30],
  [1.05, -26, 38, 6],
  [1.4, 25, 36, 14],
  [1.9, -20, 32, 40],
  [2.3, 21, 33, 48],
  [2.9, 0, 40, 40],
  [3.6, -15, 30, 92],
  [3.6, 15, 30, 92],
];
const COLORS = [0xff6f8f, 0xffd85e, 0x7fe0a0, 0x6fc8ff, 0xc49bff];
export const PITCH = 0.2;

/** 끝나면 카메라는 성문과 관람차가 겹쳐 보이는 정면(yaw 0)에 있다. 아무 키나 누르면 바로 시작 */
export function parkIntro(game) {
  const cam = game.camera;
  const yaw = game.level.def.spawn.yaw ?? 0;
  const curve = (key) => new THREE.CatmullRomCurve3(SHOTS.map((s) => new THREE.Vector3(...s[key])));
  const [P, L] = [curve('pos'), curve('look')];
  const pos = new THREE.Vector3(...SHOTS[0].pos);
  const look = new THREE.Vector3(...SHOTS[0].look);
  const end = new THREE.Vector3();
  const at = new THREE.Vector3();
  cam.cinematic({ pos, look, time: DUR + 1 });
  const cine = cam.cine;
  let t = 0;
  let next = 0;
  let done = false;
  // 공용 코드가 입장 직후 카메라를 옆으로 돌려 놓으므로, 연출이 끝날 때까지 제자리로 되돌린다
  const aim = () => {
    cam.yaw = yaw;
    cam.pitch = PITCH;
  };
  game.level.animated.push((dt) => {
    if (done) return;
    aim();
    if (cam.cine !== cine) {
      done = true;
      return;
    }
    t += dt;
    const inp = game.lastInput;
    if (t > 0.6 && inp && (inp.jumpPressed || inp.attack || inp.x || inp.y)) {
      cam.cine = null;
      done = true;
      return;
    }
    while (next < FIRE.length && t >= FIRE[next][0]) {
      const [, x, y, z] = FIRE[next];
      game.particles.burst({ pos: at.set(x, y, z), colors: [COLORS[next % 5], 0xffffff, COLORS[(next + 2) % 5]], count: 60, speed: 15, gravity: -5, glow: 2.4, size: 0.5, life: 1.7 });
      game.audio.sfx('firework');
      next++;
    }
    const k = Math.min(1, t / DUR);
    const e = k * k * (3 - 2 * k);
    P.getPoint(e, pos);
    L.getPoint(e, look);
    at.copy(game.player.pos);
    at.y += 1.15;
    end.set(Math.sin(yaw) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(yaw) * Math.cos(PITCH)).multiplyScalar(cam.dist).add(at);
    const m = LP.smooth(0.74, 1, k);
    pos.lerp(end, m);
    look.lerp(at, m);
    cine.from.copy(pos);
    cine.fromLook.copy(look);
    if (k >= 1) {
      cam.cine = null;
      done = true;
    }
  });
}
