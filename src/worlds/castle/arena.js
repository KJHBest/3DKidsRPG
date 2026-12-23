// 달빛 무대의 겉모습: 달과 별자리를 박은 바닥, 부러진 기둥과 왕관 기둥, 구경하는 구름, 대왕을 따라다니는 빛
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { Toy, TAU, V, damp, wrap } from '../../world/toys/kit.js';
import * as P from './parts.js';
import { STAGE } from './layout.js';
import { HP, PHASES } from './boss/rules.js';
import { PEEP_TINTS, peep } from './model/peep.js';

const { C } = P;
const CREAM = [0xfaeccf, 0xf0dfc0];
const LILAC = [0xc3b4f0, 0xb3a2e6];
const NAVY = [0x434ca0, 0x3a4290];
const polar = (deg, r) => [Math.sin((deg * Math.PI) / 180) * r, Math.cos((deg * Math.PI) / 180) * r];
/** 진행 고리의 반지름: 한 번 맞힐 때마다 안쪽부터 하나씩 켜진다 */
export const RINGS = [8.05, 17.35, 23.6];

/** 바닥 무늬. 크림(가운데)·연보라(중간)·남색(바깥)의 세 톤 */
export function moonFloor(r) {
  const parts = [
    P.roundFloor([
      [0, 7.7, 24, ...CREAM],
      [7.7, 8.4, 48, C.gold, 0xe8bf5c],
      [8.4, 17, 24, ...LILAC],
      [17, 17.7, 48, C.gold, 0xe8bf5c],
      [17.7, 23.3, 32, ...NAVY],
      [23.3, 23.9, 48, 0xf4e2b0, 0xe6cf94],
      [23.9, r + 0.9, 32, 0x5a62b8, 0x515aac],
    ]),
    P.crownCrest(7),
  ];
  // 가운데 고리: 달이 차고 기우는 모습과 별을 번갈아
  for (let i = 0; i < 8; i++) {
    const [x, z] = polar(i * 45 + 22.5, 12.7);
    const turn = Math.atan2(x, z) + Math.PI;
    const g = i % 2 ? P.flatStar(1.9, 0xfff6dc) : P.flatMoon(1.9, 0x4a52a8);
    parts.push(LP.place(g, { x, z, ry: turn, y: 0.01 }));
    if (i % 2) parts.push(P.flatDisc(2.5, 0x8f7cd6, 28).translate(x, -0.02, z));
    else parts.push(P.flatDisc(2.5, 0xe6dcff, 28).translate(x, -0.02, z));
  }
  // 바깥 고리: 별자리 여섯
  const shapes = [
    [[-4, 0.6], [-1.6, -1.2], [0.8, 0.4], [3.6, -0.8]],
    [[-3, 1], [-1, -1], [1, 1], [3, -1]],
    [[-3.4, 0], [-1.4, 1.2], [0.4, -0.4], [2, 1], [3.8, -1]],
  ];
  for (let i = 0; i < 6; i++) {
    const [x, z] = polar(i * 60 + 30, 20.5);
    parts.push(LP.place(P.constellation(shapes[i % 3]), { x, z, ry: Math.atan2(x, z), y: 0.01 }));
  }
  return LP.merge(parts);
}

/** 가장자리: 부러진 기둥과 왕관을 쓴 기둥을 번갈아 */
function pillars(k) {
  const { x, y, z, r } = STAGE;
  const whole = P.column(6.4, 0.62);
  const crown = LP.merge([
    LP.cyl(0.95, 0.8, 0.5, 10, C.gold),
    ...Array.from({ length: 5 }, (_, i) =>
      LP.cone(0.28, 0.8, 4, C.goldLt).translate(Math.cos((i / 5) * TAU) * 0.76, 0.45, Math.sin((i / 5) * TAU) * 0.76),
    ),
    LP.ico(0.5, 1, C.rose, { top: C.roseLt }).translate(0, 0.7, 0),
  ]).translate(0, 6.4, 0);
  const stump = LP.merge([
    LP.bevelBox(1.9, 0.5, 1.9, 0.1, 0xf4e8f4),
    LP.cyl(0.6, 0.64, 1.6, 10, 0xfff4fa, { jitter: 0.04 }).translate(0, 0.5, 0),
    LP.cyl(0.2, 0.6, 0.5, 7, 0xf0d4ec, { jitter: 0.08 }).translate(0.12, 2.1, 0),
    LP.place(LP.cyl(0.6, 0.6, 2.4, 10, 0xfff4fa, { jitter: 0.04 }), { x: 1.3, y: 0.6, z: 0.9, rz: 1.57, ry: 0.5 }),
  ]);
  const col = LP.cyl(0.95, 0.95, 6.4, 8, 0);
  for (const [deg, i] of [
    [52, 0],
    [76, 1],
    [104, 0],
    [128, 1],
    [232, 1],
    [256, 0],
    [284, 1],
    [308, 0],
  ]) {
    const [dx, dz] = polar(deg, r - 1.7);
    const at = { x: x + dx, y, z: z + dz, ry: (deg * Math.PI) / 180 };
    if (i) k.put(stump, at, { col: LP.cyl(0.9, 1, 2.2, 8, 0) });
    else k.put(LP.merge([whole, crown]), at, { col, far: true });
  }
}

/** 바닥을 비추는 빛: 대왕 발밑의 단계 색 웅덩이 + 맞힐 때마다 켜지는 금빛 고리. 판 하나로 그린다 */
function lightSheet(r) {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(r, 48).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        k: { value: new THREE.Vector3() },
        ring: { value: new THREE.Vector3(...RINGS) },
        c: { value: new THREE.Color() },
        king: { value: new THREE.Vector4(0, 0, 0, 0) },
        t: { value: 0 },
      },
      vertexShader:
        'varying vec2 p; void main(){ p=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: /* glsl */ `
        varying vec2 p; uniform vec3 k, ring, c; uniform vec4 king; uniform float t;
        float band(float d, float w){ return exp(-d*d/(w*w)); }
        void main(){
          float r = length(p), a = atan(p.y, p.x);
          vec3 d = abs(vec3(r) - ring);
          float run = .75 + .25*sin(a*12. - t*3.);
          float g = k.x*(band(d.x,.42) + .3*band(d.x,1.5)) + k.y*(band(d.y,.42) + .3*band(d.y,1.5)) + k.z*(band(d.z,.42) + .3*band(d.z,1.5));
          vec3 o = vec3(1.,.74,.24)*g*run*.8;
          float q = length(p - king.xy);
          o += c*king.z*(.5*exp(-q*q/26.) + .35*band(q-4.6-.25*sin(t*3.),.22));
          gl_FragColor = vec4(o, 1.);
        }`,
    }),
  );
  m.renderOrder = 2;
  return m;
}

/** 대왕의 뒤와 발밑을 비추고, 맞힐 때마다 바닥 고리를 켠다. 구름에 앉은 구경꾼들은 신나면 폴짝폴짝 뛴다 */
export class Arena extends Toy {
  /** o.king: CloudKing */
  constructor(kit, o) {
    super(kit, o, { size: 34 });
    this.king = o.king;
    this.sheet = lightSheet(STAGE.r + 0.6);
    this.sheet.position.copy(this.pos).y += 0.13;
    kit.level.scene.add(this.sheet);
    kit.level.cullable(this.sheet, 110);
    this.back = [9, 15].map((s, i) => this.halo(0xffffff, s, i ? 0.4 : 0.6));
    this.glow = 0;
    this.lit = [0, 0, 0];
    this.hp = HP;
    this.joy = 0;
    this._crowd(kit);
    for (const deg of [40, 90, 140, 220, 270, 320]) this._brazier(kit, deg);
  }
  _crowd(kit) {
    const cloud = kit.geo('arena-cloud', () => LP.cloud({ s: 1.5, seed: 4, n: 3, color: 0xe4deff, bottom: 0x8a80d0 }));
    const body = kit.geo('peep', peep);
    this.fans = [];
    this.seats = [58, 82, 110, 134, 226, 250, 278, 302].map((deg, i) => {
      const [x, z] = polar(deg, STAGE.r + 4.6);
      const part = this.part(cloud, 'std', { x, y: 0.2, z, ry: i });
      for (let j = 0; j < 2; j++) {
        const [fx, fz] = polar(deg + (j - 0.5) * 4.4, STAGE.r + 4);
        this.fans.push({
          part: this.part(body, 'std', { x: fx, y: 1.5, z: fz, ry: Math.atan2(-fx, -fz), color: PEEP_TINTS[(i * 2 + j) % 6] }),
          y: 1.5,
          i: i * 2 + j,
        });
      }
      return { part, i };
    });
  }
  _brazier(kit, deg) {
    const [x, z] = polar(deg, STAGE.r - 1.4);
    const geo = kit.geo('arena-fire', () =>
      LP.merge([
        LP.cyl(0.55, 0.7, 0.3, 8, C.stoneLt),
        LP.cyl(0.13, 0.18, 2.3, 6, 0x5a5490).translate(0, 0.3, 0),
        LP.cyl(0.72, 0.34, 0.6, 8, C.gold).translate(0, 2.5, 0),
        // 화로 뒤의 삼각 깃발
        LP.cyl(0.06, 0.08, 5.4, 5, C.goldLt).translate(0, 0.3, -0.5),
        LP.ico(0.18, 0, C.gold).translate(0, 5.8, -0.5),
        LP.extrude([[0, 0], [2.3, 0.75], [0, 1.5]], 0.08, C.rose).translate(0, 4.1, -0.5),
      ]),
    );
    this.part(geo, 'std', { x, z, ry: Math.atan2(-x, -z) });
    this.solid(new THREE.CylinderGeometry(0.6, 0.7, 3, 7).translate(0, 1.5, 0), { x, z });
    this.flame(1.15, 1.7, { x, y: 2.95, z });
    this.halo(0xffa850, 5, 0.34, { x, y: 3.5, z });
  }
  draw(dt, t, game) {
    const K = this.king;
    const { uniforms: u } = this.sheet.material;
    const awake = K.fighting || K.dizzy || K.state === 'hurt' || K.state === 'intro';
    this.glow = damp(this.glow, awake ? 1 : K.state === 'sleep' ? 0.45 : 0.3, 3, dt);
    if (K.hp < this.hp) this.joy = 3;
    this.hp = K.hp;
    this.joy = Math.max(0, this.joy - dt);
    const hue = awake ? PHASES[Math.min(2, K.phase)].light : 0xc8a8ff;
    u.c.value.lerp(_c.set(hue), Math.min(1, dt * 4));
    u.t.value = t;
    const won = K.state === 'sorry' || K.state === 'friend';
    for (let i = 0; i < 3; i++) this.lit[i] = damp(this.lit[i], HP - K.hp > i || won ? 1 : 0, 2.6, dt);
    u.k.value.set(...this.lit);
    u.king.value.set(K.pos.x - this.pos.x, K.pos.z - this.pos.z, this.glow);
    // 빛무리는 늘 카메라에서 볼 때 대왕의 뒤쪽에 선다
    const eye = game.camera.cam.position;
    _v.set(K.pos.x - eye.x, 0, K.pos.z - eye.z).normalize();
    this.back.forEach((h, i) => {
      h.color.copy(u.c.value);
      h.a = this.glow * (i ? 0.32 : 0.5) * (0.92 + 0.08 * Math.sin(t * 3));
      h.pos.copy(K.pos).addScaledVector(_v, 2.6 + i).y += K.air + 2 + i * 0.4;
    });
    for (const s of this.seats) {
      s.part.p.y = 0.2 + Math.sin(t * 0.8 + s.i * 1.3) * 0.2;
      s.part.sync();
    }
    const wild = this.joy > 0 || won;
    for (const f of this.fans) {
      const j = wild ? Math.abs(Math.sin(t * 7 + f.i * 1.1)) * 1.1 : Math.max(0, Math.sin(t * 2.2 + f.i * 1.9)) * 0.22;
      const p = f.part;
      p.p.y = f.y + j + Math.sin(t * 0.8 + (f.i >> 1) * 1.3) * 0.2;
      p.r.z = wild ? Math.sin(t * 9 + f.i) * 0.16 : 0;
      p.s.set(1 - j * 0.1, 1 + j * 0.16, 1 - j * 0.1);
      const want = Math.atan2(K.pos.x - this.pos.x - p.p.x, K.pos.z - this.pos.z - p.p.z);
      p.r.y += wrap(want - p.r.y) * Math.min(1, dt * 2);
      p.sync();
    }
  }
}
const _c = new THREE.Color();
const _v = V();

export function dressStage(b, k, king) {
  const { x, y, z, r } = STAGE;
  k.put(moonFloor(r), { x, y: y + 0.06, z }, { col: false });
  pillars(k);
  const { kit } = b.toy;
  kit.boot();
  kit.add(new Arena(kit, { x, y, z, king }));
}
