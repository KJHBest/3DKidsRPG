// 월드에 들어올 때 한 번 보여 주는 장면: 소원의 나무에서 출발해 별나라를 훑고 슬라임 뒤로 내려온다.
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';

const TIME = 7;
/** [카메라 자리, 바라보는 곳] */
const SHOTS = [
  [
    [30, 52, -150],
    [0, 42, -196],
  ],
  [
    [52, 54, -92],
    [0, 26, -120],
  ],
  [
    [72, 46, -10],
    [0, 12, 10],
  ],
  [
    [44, 30, 92],
    [0, 8, 40],
  ],
  [
    [10, 14, 172],
    [0, 4, 140],
  ],
];
const v3 = (p) => new THREE.Vector3(...p);

/** 스틱을 밀거나 점프하면 바로 건너뛴다 */
export function playIntro(game) {
  const cam = game.camera;
  const path = new THREE.CatmullRomCurve3(SHOTS.map((s) => v3(s[0])));
  const aim = new THREE.CatmullRomCurve3(SHOTS.map((s) => v3(s[1])));
  const pos = path.getPoint(0);
  const look = aim.getPoint(0);
  const homePos = new THREE.Vector3();
  const homeLook = new THREE.Vector3();
  let t = 0;
  cam.cinematic({ pos, look, time: TIME + 1 });
  const cine = cam.cine;

  const follow = () => {
    const flat = Math.cos(cam.pitch);
    homeLook.copy(game.player.pos).y += 1.15;
    homePos
      .set(Math.sin(cam.yaw) * flat, Math.sin(cam.pitch), Math.cos(cam.yaw) * flat)
      .multiplyScalar(cam.dist)
      .add(homeLook);
  };
  const skipped = () => {
    const input = game.lastInput;
    return t > 0.6 && input && (input.jumpPressed || input.attack || input.x || input.y);
  };
  game.level.animated.push((dt) => {
    if (cam.cine !== cine) return;
    t += dt;
    cam.yaw = game.level.def.spawn.yaw ?? 0;
    cam.pitch = 0.24;
    const k = Math.min(1, t / TIME);
    if (k >= 1 || skipped()) {
      cam.cine = null;
      return;
    }
    const e = k * k * (3 - 2 * k);
    path.getPoint(e, pos);
    aim.getPoint(e, look);
    follow();
    const home = LP.smooth(0.74, 1, k);
    pos.lerp(homePos, home);
    look.lerp(homeLook, home);
    cine.from.copy(pos);
    cine.fromLook.copy(look);
  });
}
