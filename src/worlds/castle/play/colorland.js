// 색칠 나라: 걸어간 자리마다 크레용 색이 칠해지고, 붓 발판 셋을 밟으면 꽃·나비·집이 색을 입고 살아난다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { Toy, TAU, V, back, damp, disc } from '../../../world/toys/kit.js';
import { groundTexture } from './crayons.js';

const INK = 0x4a3f8a;
const PAPER = 0xfffaf0;
const MASK = 256;

/** 면을 뒤집어 부풀린 껍질: 굵은 색연필 테두리 */
function outline(geo, grow) {
  const g = geo.clone();
  const p = g.attributes.position;
  g.computeBoundingBox();
  const c = g.boundingBox.getCenter(V());
  const size = g.boundingBox.getSize(V());
  const k = [size.x, size.y, size.z].map((v) => 1 + (2 * grow) / Math.max(0.2, v));
  for (let i = 0; i < p.count; i += 3) {
    const v = [0, 2, 1].map((j) => [p.getX(i + j), p.getY(i + j), p.getZ(i + j)]);
    v.forEach(([x, y, z], j) => p.setXYZ(i + j, c.x + (x - c.x) * k[0], c.y + (y - c.y) * k[1], c.z + (z - c.z) * k[2]));
  }
  return LP.paint(g, INK, { jitter: 0 });
}
/** 색칠한 모양과 선만 있는 모양 한 쌍. 조각마다 테두리를 두른다 */
export function sketch(parts, grow = 0.08) {
  const lines = parts.map((g) => outline(g, grow));
  const blank = parts.map((g) => LP.paint(g.clone(), PAPER, { jitter: 0 }));
  return { full: LP.merge([...parts, ...lines]), blank: LP.merge([...blank, ...lines]) };
}
const petals = (n, r, s, color) =>
  Array.from({ length: n }, (_, i) =>
    LP.ico(s, 1, color, { top: 0xffffff, topMix: 0.25 }).scale(1, 1, 0.4).translate(Math.cos((i / n) * TAU) * r, Math.sin((i / n) * TAU) * r, 0),
  );
const bloom = (color) =>
  sketch([
    LP.cyl(0.1, 0.14, 2, 6, 0x4fb86a),
    ...petals(6, 0.62, 0.42, color).map((g) => g.translate(0, 2.5, 0)),
    LP.ico(0.42, 1, 0xffe060).scale(1, 1, 0.6).translate(0, 2.5, 0.1),
    LP.ico(0.36, 1, 0x7fdc78).scale(1.4, 0.4, 0.6).translate(0.45, 0.8, 0),
  ]);
const wing = (color) =>
  sketch([
    LP.ico(0.6, 1, color, { top: 0xffffff, topMix: 0.3 }).scale(1, 0.16, 0.9).translate(0.62, 0, -0.3),
    LP.ico(0.42, 1, color).scale(1, 0.2, 0.9).translate(0.5, 0, 0.42),
  ], 0.07);
const home = () =>
  sketch([
    LP.box(3.4, 2.6, 2.8, 0xfff0c0),
    LP.extrude([[-2.2, 0], [2.2, 0], [0.15, 1.9]], 3.3, 0xff7a8a).translate(0, 2.6, 0),
    LP.box(0.6, 1.2, 0.6, 0xb48cff).translate(1.1, 3.4, 0),
    LP.box(1, 1.7, 0.2, 0x8a6ae0).translate(0, 0, 1.42),
    LP.cyl(0.42, 0.42, 0.2, 12, 0x8fd8ff).rotateX(Math.PI / 2).translate(1.12, 1.5, 1.4),
    LP.cyl(0.42, 0.42, 0.2, 12, 0x8fd8ff).rotateX(Math.PI / 2).translate(-1.12, 1.5, 1.4),
  ], 0.1);
const brush = (color) =>
  LP.merge([
    LP.cyl(1.25, 1.45, 0.16, 18, 0xffffff),
    LP.cyl(0.95, 0.95, 0.06, 18, color).translate(0, 0.14, 0),
  ]);
const pencil = (color) =>
  LP.merge([
    LP.cyl(0.24, 0.24, 1.3, 6, color).translate(0, 0.55, 0),
    LP.cone(0.24, 0.5, 6, 0xffe6c0).rotateX(Math.PI).translate(0, 0.55, 0),
    LP.cyl(0.25, 0.25, 0.22, 6, 0xff9ac0).translate(0, 1.85, 0),
  ]);

const MAGIC = [
  { at: [-9, 7], color: 0xff7a9a, say: '꽃이 활짝 피었어!' },
  { at: [10.5, 9], color: 0x5cbcff, say: '나비가 팔랑팔랑 날아올라!' },
  { at: [-12.6, -8], color: 0xffb040, say: '집에 불이 켜졌어. 똑똑!' },
];

export class ColorLand extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 26 });
    this._floor(o.r ?? 20.6);
    this.magic = MAGIC.map((m, i) => {
      const [x, z] = m.at;
      this.part(kit.geo('brushpad-' + i, () => brush(m.color)), 'std', { x, z });
      this.solid(disc(1.25, 0.16, 0.4), { x, z });
      const pen = this.part(kit.geo('brushpen-' + i, () => pencil(m.color)), 'glow', { x, y: 1.5, z });
      return { ...m, x, z, pen, k: 0, on: false };
    });
    this._flowers(kit);
    this._butterflies(kit);
    this._home(kit);
    this.last = V(1e3, 0, 0);
    this.inked = 0;
  }
  /** 색칠공부 바닥: 하얀 종이 위에 색칠한 그림이 숨어 있고, 지나간 자리만 드러난다 */
  _floor(r) {
    const c = (this.canvas = document.createElement('canvas'));
    c.width = c.height = MASK;
    this.ink = c.getContext('2d');
    this.ink.fillStyle = '#000';
    this.ink.fillRect(0, 0, MASK, MASK);
    this.R = r;
    this.mask = new THREE.CanvasTexture(c);
    const mat = new THREE.MeshLambertMaterial({ map: groundTexture(false) });
    const full = groundTexture(true);
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.tFull = { value: full };
      sh.uniforms.tMask = { value: this.mask };
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform sampler2D tFull, tMask;')
        .replace(
          '#include <map_fragment>',
          /* glsl */ `#include <map_fragment>
          float grain = .5 + .28*sin(vMapUv.x*620. + vMapUv.y*540.) + .22*sin(vMapUv.x*190. - vMapUv.y*830.);
          float inked = smoothstep(.12 + .3*grain, .3 + .3*grain, texture2D(tMask, vMapUv).r);
          diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(tFull, vMapUv).rgb, inked);`,
        );
    };
    mat.customProgramCacheKey = () => 'colorland';
    const m = (this.floor = new THREE.Mesh(new THREE.CircleGeometry(r, 48).rotateX(-Math.PI / 2), mat));
    m.position.copy(this.pos).y += 0.05;
    m.receiveShadow = true;
    this.level.scene.add(m);
    this.level.cullable(m, 90);
  }
  stamp(x, z, r) {
    const k = MASK / (this.R * 2);
    const [px, py] = [(x + this.R) * k, (z + this.R) * k];
    const g = this.ink.createRadialGradient(px, py, 0, px, py, r * k);
    g.addColorStop(0, 'rgba(255,255,255,.95)');
    g.addColorStop(0.65, 'rgba(255,255,255,.7)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    this.ink.fillStyle = g;
    this.ink.fillRect(px - r * k, py - r * k, r * 2 * k, r * 2 * k);
    this.mask.needsUpdate = true;
  }
  /** 그림 한 벌: 처음엔 선만, 켜지면 색 */
  _art(kit, key, make, at) {
    const g = kit.geo('art-' + key, make);
    this.part(g.full).show(false); // 묶음에 미리 올려 둔다
    const part = this.part(g.blank, 'std', at);
    return { part, g, at };
  }
  _flowers(kit) {
    const list = [
      [-12.4, 9.6, 0xff7a9a, 1.5],
      [-9.8, 11.6, 0xffb040, 1.2],
      [-14.6, 6.4, 0xb48cff, 1.25],
      [-6.6, 12.4, 0x5cbcff, 1.05],
      [-15.6, 10.2, 0xffe060, 1],
    ];
    this.flowers = list.map(([x, z, c, s], i) => ({ ...this._art(kit, 'bloom' + c, () => bloom(c), { x, z, s, ry: 0.5 - i * 0.2 }), s, i }));
  }
  _butterflies(kit) {
    const list = [
      [13, 2.2, 5.4, 0xff8fc0],
      [15.4, 3.2, 8.4, 0x7fd0ff],
      [12.4, 3.8, 12, 0xffc850],
    ];
    this.flies = list.map(([x, y, z, c], i) => ({
      x,
      y,
      z,
      i,
      wings: [1, -1].map((s) => {
        const w = this._art(kit, 'wing' + c + s, () => {
          const g = wing(c);
          if (s > 0) return g;
          for (const k of ['full', 'blank']) g[k].rotateZ(Math.PI);
          return g;
        }, { x, y, z, s: 1.4 });
        w.s = s;
        return w;
      }),
      body: this.part(kit.geo('fly-body', () => LP.merge([LP.ico(0.16, 1, INK).scale(1, 1, 3.6), LP.ico(0.2, 1, 0xffe0c0).translate(0, 0.05, 0.6)])), 'std', { x, y, z, s: 1.4 }),
    }));
  }
  _home(kit) {
    this.house = this._art(kit, 'home', home, { x: -15, z: -11.6, ry: 0.75, s: 1.15 });
    this.solid(new THREE.BoxGeometry(3.9, 5, 3.3).translate(0, 2.5, 0), { x: -15, z: -11.6, ry: 0.75 });
    this.lamp = this.halo(0xffd070, 7, 0, { x: -13.6, y: 1.8, z: -10.2 });
  }
  sim(dt, game) {
    const p = game.player;
    const l = this.toLocal(p.pos);
    if (Math.abs(l.y) > 9 || Math.hypot(l.x, l.z) > this.R + 1) return;
    if (p.onGround && Math.hypot(l.x - this.last.x, l.z - this.last.z) > 0.6) {
      this.last.copy(l);
      this.stamp(l.x, l.z, 2.7);
      this.inked++;
      if (this.inked === 6) this.tip(game, 'colorland', '걸어간 자리가 색칠돼! 연필 발판 셋도 밟아 봐!');
    }
    for (const m of this.magic) {
      if (m.on || !p.onGround || Math.hypot(l.x - m.x, l.z - m.z) > 1.5) continue;
      this.wakeUp(game, m);
    }
  }
  wakeUp(game, m) {
    m.on = true;
    const i = this.magic.indexOf(m);
    const n = this.magic.filter((q) => q.on).length;
    const at = this.toWorld(m.x, 1.2, m.z);
    this.stamp(m.x * 1.2, m.z * 1.2, 8);
    this.kit.party(at, 1);
    this.kit.coins(at, 3);
    this.kit.note(n * 3);
    game.audio.sfx('solve');
    game.toast(`${m.say} (${n}/3)`);
    const arts = [this.flowers, this.flies.flatMap((f) => f.wings), [this.house]][i];
    for (const a of arts) a.part.swap(a.g.full);
    m.t = 0;
    if (n < 3) return;
    game.after(1, () => {
      for (let k = 0; k < 5; k++) this.stamp(Math.cos(k * 1.257) * 10, Math.sin(k * 1.257) * 10, 14);
      this.stamp(0, 0, 14);
      game.toast('그림이 다 살아났어! 우리는 꼬마 화가!');
      game.audio.sfx('win');
      this.kit.party(game.player.pos, 3);
      this.finish(game, { coins: 10, again: 0, pos: game.player.pos.clone() });
    });
  }
  draw(dt, t) {
    this.magic.forEach((m, i) => {
      if (m.on) m.t += dt;
      m.k = damp(m.k, m.on ? 1 : 0, 6, dt);
      m.pen.p.y = 1.5 + Math.sin(t * 2.4 + i) * 0.16 + m.k * 3;
      m.pen.r.y = t * 1.6;
      m.pen.r.z = 0.3;
      m.pen.s.setScalar(Math.max(0.01, 1 - m.k));
      m.pen.sync();
    });
    const [fl, bf, hm] = this.magic;
    for (const f of this.flowers) {
      const k = fl.on ? back(Math.min(1, Math.max(0, fl.t * 1.6 - f.i * 0.25))) : 0;
      f.part.s.setScalar(f.s * (0.72 + 0.28 * k));
      f.part.r.z = Math.sin(t * 1.8 + f.i) * (0.03 + 0.08 * k);
      f.part.sync();
    }
    for (const f of this.flies) {
      const a = bf.on ? bf.t * 0.7 + f.i * 2.1 : 0;
      const k = bf.on ? Math.min(1, bf.t) : 0;
      const [x, y, z] = [f.x * (1 - k) + Math.sin(a) * (9 + f.i * 2) * k, f.y + k * (1.6 + Math.sin(t * 2 + f.i) * 0.9), f.z * (1 - k) + Math.cos(a) * (8 + f.i) * k];
      const ry = k ? a + Math.PI / 2 : 0.4;
      const flap = 0.35 + (k ? Math.sin(t * 13 + f.i) * 0.8 : Math.sin(t * 1.5 + f.i) * 0.08);
      for (const w of f.wings) {
        w.part.p.set(x, y, z);
        w.part.r.set(0, ry, w.s * flap);
        w.part.sync();
      }
      f.body.p.set(x, y, z);
      f.body.r.y = ry;
      f.body.sync();
    }
    const h = hm.on ? Math.exp(-hm.t * 2) * Math.sin(hm.t * 14) * 0.16 : 0;
    this.house.part.s.set(1.15 * (1 - h), 1.15 * (1 + h), 1.15 * (1 - h));
    this.house.part.sync();
    this.lamp.a = damp(this.lamp.a, hm.on ? 0.5 : 0, 3, dt);
    if (hm.on && Math.random() < dt * 3) this.kit.puff(this.toWorld(-13.9, 5.6, -12), [0xffffff, 0xe8f4ff], 1, { speed: 0.6, gravity: 1.4, size: 0.5, life: 1.8 });
  }
}
