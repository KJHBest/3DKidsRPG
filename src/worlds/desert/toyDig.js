// 사막만의 놀이 ①: 모래 속 보물 파기 + 뼈를 모아 공룡 뼈대 완성하기
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { Spring, Toy, back, clamp } from '../../world/toys/kit.js';
import { at, limb } from './geo.js';

const SANDS = [0xffe3ae, 0xf3c27c, 0xe0a067];
const BONE = 0xfff1d6;
const BONE2 = 0xf0d9b2;

const moundGeo = () => {
  const heap = LP.roughen(new THREE.SphereGeometry(1.5, 11, 5, 0, 6.2832, 0, Math.PI / 2).scale(1, 0.55, 1), 0.07, 4);
  const cross = [-1, 1].map((s) => at(LP.bevelBox(1.7, 0.16, 0.36, 0.05, 0xe2445e), { y: 0.76, ry: s * 0.785 }));
  return LP.merge([LP.paint(heap, 0xf0b56e, { top: 0xffe0a4 }), ...cross]);
};
const holeGeo = () =>
  LP.merge([
    LP.cyl(1.15, 1.25, 0.06, 12, 0xa8683f),
    at(LP.torus(1.35, 0.3, 5, 13, 0xffdc9c), { rx: Math.PI / 2, y: 0.05 }),
  ]);
const boneGeo = () => {
  const ends = [-1, 1].flatMap((s) => [-1, 1].map((q) => LP.ico(0.24, 1, BONE).translate(s * 0.7, q * 0.17, 0)));
  return LP.merge([at(LP.cyl(0.16, 0.16, 1.4, 7, BONE2), { x: 0.7, rz: Math.PI / 2 }), ...ends]);
};
const vaseGeo = () =>
  LP.merge([
    LP.ico(0.5, 1, 0x2bada6).translate(0, 0.45, 0),
    LP.cyl(0.24, 0.18, 0.4, 8, 0xf5b52e).translate(0, 0.8, 0),
    at(LP.torus(0.5, 0.07, 5, 12, 0xffdc6b), { y: 0.5, rx: Math.PI / 2 }),
  ]);

/** X 표시 모래 무더기. 콩콩 세 번 파면 보물이 튀어나온다. o:{x,z, find:'bone'|'vase', coins, quest, onDone} */
class DigSpot extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 1.8, aimY: 0.5 });
    this.reacts = ['bump', 'fire', 'water', 'ice'];
    this.active = true;
    this.reach = 1.7;
    this.mound = this.part(kit.geo('dig-mound', moundGeo));
    this.hole = this.part(kit.geo('dig-hole', holeGeo), 'std', { y: 0.02 });
    this.hole.show(false);
    const bone = o.find !== 'vase';
    this.find = this.part(kit.geo(bone ? 'dig-bone' : 'dig-vase', bone ? boneGeo : vaseGeo));
    this.find.show(false);
    this.depth = 0;
    this.cool = 0;
    this.pop = -1;
    this.back = 0;
    this.sq = new Spring(260, 10);
  }
  /** 이미 파낸 곳(지도가 읽는다) */
  get found() {
    return !this.first;
  }
  hit(el, game) {
    this.dig(game);
  }
  onBall() {
    this.dig(this.kit.game);
  }
  dig(game) {
    if (this.cool > 0 || !this.active) return;
    this.cool = 0.3;
    this.depth++;
    this.sq.v = -5;
    game.audio.sfx('rustle');
    this.kit.puff(this.aim, SANDS, 22, { speed: 6, up: 0.9, size: 0.2, gravity: -16, life: 0.8 });
    if (this.depth < 3) {
      game.audio.sfx('drum', { n: this.depth * 2, v: 0.6 });
      return;
    }
    this.active = false;
    this.mound.show(false);
    this.hole.show(true);
    this.back = 50;
    game.audio.sfx('pop');
    this.kit.party(this.aim);
    if (this.first) {
      this.find.show(true);
      this.pop = 0;
    }
    this.finish(game, { coins: this.o.coins ?? 5, again: 2 });
  }
  sim(dt, game) {
    this.cool -= dt;
    const p = game.player;
    const d = this.flat(p.pos);
    if (this.active) {
      const landed = p.onGround && this.air > 0.18;
      if (landed && d < 1.9 && this.level_(p, -0.6, 1.6)) this.dig(game);
      if (d < 4) this.tip(game, 'dig', '여기 뭔가 묻혀 있어! 위에서 콩콩 뛰어 봐!');
      if (d < 26 && Math.random() < dt * 1.5)
        this.kit.puff(this.aim, [0xfff3b0], 2, { speed: 1.2, gravity: 1, size: 0.1, glow: 1.6 });
    } else if ((this.back -= dt) <= 0 && d > 14) {
      this.depth = 0;
      this.active = true;
      this.mound.show(true);
      this.hole.show(false);
    }
    this.air = p.onGround ? 0 : (this.air ?? 0) + dt;
  }
  slept(sec) {
    this.back -= sec;
  }
  draw(dt) {
    if (this.sq.step(dt)) {
      const k = 1 - this.depth * 0.22;
      this.mound.s.set(k + 0.1 - this.sq.x * 0.4, k * (1 + this.sq.x), k + 0.1 - this.sq.x * 0.4);
      this.mound.sync();
    }
    if (this.pop < 0) return;
    this.pop += dt;
    const f = this.find;
    f.p.y = 0.6 + Math.sin(Math.min(1, this.pop / 0.9) * Math.PI * 0.6) * 3;
    f.r.y += dt * 5;
    f.r.z = Math.sin(this.pop * 6) * 0.25;
    f.s.setScalar(Math.max(0.001, back(clamp(this.pop * 3)) * clamp((2.1 - this.pop) * 3)));
    f.sync();
    if (this.pop > 2.1) {
      this.pop = -1;
      f.show(false);
    }
  }
}
export function digSpots(b, list) {
  const { kit } = b.toy;
  kit.boot();
  return list.map((o) => kit.add(new DigSpot(kit, kit.at(o))));
}

// ───────────────────────── 공룡 뼈대 ─────────────────────────
/** 목이 긴 공룡의 다섯 조각. +Z 가 앞, 등 높이 약 6m */
const PIECES = {
  body: () => {
    const spine = limb(
      [
        [0, 5.4, 3.4],
        [0, 6.3, 0.5],
        [0, 5.8, -3],
        [0, 5, -4.6],
      ],
      0.42,
      0.36,
      BONE,
      { n: 12 },
    );
    const parts = [spine];
    for (let i = 0; i < 6; i++) {
      const z = 2.6 - i * 1.05;
      const w = 2.1 - Math.abs(i - 2) * 0.24;
      for (const s of [-1, 1]) {
        parts.push(
          limb(
            [
              [0, 6.1, z],
              [s * w, 5.4, z],
              [s * w * 1.02, 3.9, z + 0.1],
              [s * w * 0.5, 2.9, z + 0.2],
            ],
            0.24,
            0.12,
            i % 2 ? BONE2 : BONE,
            { n: 7, seg: 5 },
          ),
        );
      }
      parts.push(at(LP.cone(0.24, 0.7, 5, BONE2), { y: 6.4, z: z - 0.2, rx: -0.4 }));
    }
    return LP.merge(parts);
  },
  front: () => legs(2.9, 5.2),
  hind: () => legs(-3.6, 5.1),
  tail: () => {
    const parts = [];
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      const y = 4.9 - t * 3.4 + t * t * 1.6;
      parts.push(LP.ico(0.55 - t * 0.36, 0, i % 2 ? BONE2 : BONE).translate(Math.sin(t * 3) * 0.7, y, -5 - i * 0.95));
    }
    return LP.merge(parts);
  },
  head: () => {
    const parts = [];
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      parts.push(
        at(LP.ico(0.5 - t * 0.12, 0, i % 2 ? BONE : BONE2), { y: 5.8 + t * 5, z: 4 + Math.sin(t * 1.5) * 3.4, ry: i }),
      );
    }
    const skull = LP.paint(LP.roughen(new THREE.IcosahedronGeometry(1.15, 2).scale(0.86, 0.72, 1.35), 0.05, 3), BONE);
    parts.push(skull.translate(0, 11.4, 8.2));
    parts.push(LP.paint(new THREE.IcosahedronGeometry(0.8, 1).scale(0.9, 0.3, 1.3), BONE2).translate(0, 10.5, 8.5));
    for (const s of [-1, 1]) {
      parts.push(LP.ico(0.32, 1, 0x5a3b52).translate(s * 0.72, 11.65, 8.75));
      parts.push(LP.ico(0.11, 0, 0xffffff).translate(s * 0.88, 11.78, 8.98));
      parts.push(LP.ico(0.12, 0, 0x5a3b52).translate(s * 0.25, 11.6, 9.62));
    }
    return LP.merge(parts);
  },
};
function legs(z, y) {
  const parts = [];
  for (const s of [-1, 1]) {
    parts.push(
      limb(
        [
          [s * 0.4, y, z],
          [s * 1.7, y - 0.4, z],
          [s * 1.8, 2.8, z + 0.5],
        ],
        0.36,
        0.3,
        BONE,
        { n: 6 },
      ),
    );
    parts.push(LP.ico(0.45, 0, BONE2).translate(s * 1.8, 2.8, z + 0.5));
    parts.push(
      limb(
        [
          [s * 1.8, 2.8, z + 0.5],
          [s * 1.75, 1.5, z + 0.1],
          [s * 1.75, 0.3, z + 0.2],
        ],
        0.3,
        0.26,
        BONE,
        { n: 5 },
      ),
    );
    for (let i = -1; i <= 1; i++) parts.push(LP.ico(0.24, 0, BONE2).translate(s * 1.75 + i * 0.32, 0.18, z + 0.62));
  }
  return LP.merge(parts);
}

/** 뼈가 하나씩 붙는 뼈대. add(game) 를 다섯 번 부르면 완성되어 춤을 춘다 */
export function skeleton(b, { x, z, ry = 0, s = 1, onDone }) {
  const y = b.heightAt(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  g.scale.setScalar(s);
  const order = ['tail', 'hind', 'front', 'body', 'head'];
  const parts = order.map((key) => {
    const geo = PIECES[key]();
    const ghost = b.mesh(geo, 'ghost', false);
    const bone = b.mesh(geo, 'std');
    bone.visible = false;
    g.add(ghost, bone);
    return { ghost, bone, t: -1 };
  });
  let n = 0;
  let dance = 0;
  const center = new THREE.Vector3(x, y + 5, z);
  b.object(
    g,
    (dt, t) => {
      for (const p of parts) {
        if (p.t < 0 || p.t > 1) continue;
        p.t += dt * 1.6;
        p.bone.scale.setScalar(Math.max(0.01, back(clamp(p.t))));
      }
      if (dance <= 0) return;
      dance += dt;
      const k = Math.min(1, dance / 1.5);
      const [tail, , , body, head] = parts;
      tail.bone.rotation.y = Math.sin(t * 5) * 0.16 * k;
      head.bone.rotation.z = Math.sin(t * 2.5) * 0.06 * k;
      head.bone.rotation.y = Math.sin(t * 1.25) * 0.07 * k;
      body.bone.position.y = Math.abs(Math.sin(t * 5)) * 0.12 * k;
    },
    { cull: 170 },
  );
  return {
    pos: center,
    add(game) {
      const p = parts[n];
      if (!p) return;
      n++;
      game.after(1.4, () => {
        p.ghost.visible = false;
        p.bone.visible = true;
        p.t = 0;
        game.audio.sfx('note', { n: n * 2 });
        b.toy.kit.party(center);
      });
      if (n < parts.length) {
        game.toast(`뼈 조각 ${n}개! 뼈대에 철컥 붙었어. ${parts.length - n}개 더!`);
        return;
      }
      game.after(2.2, () => {
        dance = 0.01;
        game.toast('뼈대 완성! 공룡이 덩실덩실 춤을 춰!');
        game.audio.sfx('win');
        onDone?.(game);
      });
    },
  };
}
