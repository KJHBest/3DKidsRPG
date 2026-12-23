// 입장 연출(버튼을 누르면 건너뛴다)과 구역마다 다른 카메라 높이
import * as THREE from 'three';
import { MAZE } from './layout.js';

/** 큰 성에서 용 열차를 따라 해자를 넘어 슬라임 등 뒤로 */
const SHOTS = [
  { pos: [34, 34, -34], look: [0, 40, -110] },
  { pos: [-26, 38, 6], look: [0, 22, -80] },
  { pos: [-44, 26, 66], look: [6, 12, -10] },
  { pos: [-14, 20, 128], look: [0, 10, 40] },
];
const LONG = 6.5;
let seen = false;

export function intro(game) {
  const done = game.save?.data?.worlds?.castle;
  if (game.debug || seen || done?.cleared || done?.stars?.some(Boolean)) return;
  seen = true;
  const cam = game.camera;
  const yaw = game.level.def.spawn.yaw ?? 0;
  const path = (key, end) => new THREE.CatmullRomCurve3([...SHOTS.map((s) => new THREE.Vector3(...s[key])), end]);
  const pitch = 0.3;
  const eye = game.player.pos.clone();
  eye.y += 1.15;
  const back = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  const at = path('pos', eye.clone().addScaledVector(back, cam.dist));
  const to = path('look', eye);
  const pos = at.getPoint(0);
  const look = to.getPoint(0);
  const settle = () => {
    cam.yaw = yaw;
    cam.pitch = pitch;
  };
  cam.cinematic({ pos, look, time: LONG + 1, onEnd: settle });
  const { cine } = cam;
  let t = 0;
  game.level.b.animate((dt) => {
    if (cam.cine !== cine) return;
    t += dt;
    const inp = game.lastInput;
    const skip = t > 0.4 && inp && (inp.jumpPressed || inp.attack || inp.x || inp.y);
    const k = Math.min(1, t / LONG);
    const e = k * k * (3 - 2 * k);
    at.getPoint(e, pos);
    to.getPoint(e, look);
    cine.from.copy(pos);
    cine.fromLook.copy(look);
    if (!skip && k < 1) return;
    cam.cine = null;
    settle();
  });
}

/** 성이 잘 보이게 카메라를 낮추고, 미로에서는 울타리 너머가 보이게 높인다 */
export function framing(b) {
  b.animate((dt, t, game) => {
    const { camera: cam, player: p } = game;
    if (cam.manual > 0 || cam.cine || p.mounted || p.vehicle) return;
    const { x, y, z } = p.pos;
    const inMaze = Math.max(Math.abs(x - MAZE.x), Math.abs(z - MAZE.z)) < MAZE.half;
    if (z < -124 && Math.abs(x) < 30) return; // 달빛 무대의 카메라는 대왕이 맡는다
    const want = inMaze ? 0.66 : z > -96 && y < 60 ? 0.3 : 0.35;
    cam.pitch += (want - cam.pitch) * Math.min(1, dt * 1.2);
  });
}
