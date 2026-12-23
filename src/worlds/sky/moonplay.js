// 달나라 놀이: 통통 튀는 구덩이 다섯, 소용돌이로 이어진 뜬 바위, 꼭대기의 달토끼 별집
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { Toy, Spring, disc, clamp } from '../../world/toys/kit.js';
import { flatRing, flatStar } from '../castle/model/inlay.js';
import { moonRock } from './moon.js';
import { rabbit } from './mochi.js';
import { starHouse } from './shapes.js';

const { merge, place, cyl, ico } = LP;
/** 통통 구덩이 [x, z, 반지름] (땅이 실제로 파인 자리) */
const BOUNCY = [
  [104, 48, 4.6, 0xffd45a],
  [150, 74, 5.5, 0xff9fd0],
  [98, 74, 3.4, 0x8fe0ff],
  [134, 100, 4.2, 0xb8f0a0],
  [146, 58, 3, 0xffb07a],
];
/** 탑 옆에 뜬 작은 바위 [x, 윗면, z, 반지름] */
const EXTRA = [
  [131, 24, 81, 1.7],
  [150, 32, 101, 1.7],
  [139, 37.5, 103.5, 1.8],
  [122, 40.5, 90, 1.9],
];
const HOME = { x: 125.5, y: 44.5, z: 80, r: 5.6 };

class BouncyCrater extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: o.r });
    const r = o.r * 0.56;
    this.r = r;
    this.skin = this.part(
      merge([
        cyl(r, r * 1.04, 0.16, 20, 0x6a5fb4),
        flatRing(r * 0.8, r * 0.96, o.color, 26).translate(0, 0.13, 0),
        flatStar(r * 0.62, o.color).translate(0, 0.14, 0),
      ]),
    );
    this.w = new Spring(190, 7);
    this.solid(disc(r, 0.16, 0.5, 14));
    this.combo = 0;
    this.since = 9;
  }
  sim(dt) {
    this.since += dt;
  }
  onContact(p, n) {
    if (n.y < 0.5 || p.vel.y > 0.5 || p.vehicle || this.flat(p.pos) > this.r) return;
    this.combo = this.since < 4 ? Math.min(6, this.combo + 1) : 0;
    this.since = 0;
    p.launch(13 + this.combo * 0.9);
    this.w.v = -4;
    const game = p.game;
    game.audio.sfx('bounce');
    this.kit.note(this.combo * 2);
    this.kit.puff(this.pos, [this.o.color, 0xffffff, 0xfff2b0], 18 + this.combo * 4, { speed: 5 + this.combo, up: 1.1, glow: 1.5 });
    this.tip(game, 'crater', '별 구덩이는 통통 튀어! 계속 뛰면 더 높이!');
    if (this.combo === 3) this.finish(game, { coins: 5, again: 1 });
  }
  draw(dt) {
    this.w.step(dt);
    const x = clamp(this.w.x, -0.4, 0.4);
    this.skin.p.y = x * 0.35;
    this.skin.s.set(1 - x * 0.12, 1, 1 - x * 0.12);
    this.skin.sync();
  }
}

/** 달토끼 별집. 떠 있는 것들은 heightAt에 넣지 않는다(아래 땅에 놓을 것들이 위로 올라오지 않게) */
function rabbitHome(b) {
  const { x, y, z, r } = HOME;
  b.add(moonRock(r, 21).translate(x, y, z), { far: true, cast: false });
  const house = starHouse({ wall: 0xfff3d6, roof: 0xb8a4f4, trim: 0xffcf5e, door: 0xff9f8a });
  const ears = [-1, 1].map((s) =>
    merge([place(ico(0.6, 1, 0xfff6ea), { x: s * 0.85, y: 6.2, sy: 2.9, rz: -s * 0.2 }), place(ico(0.36, 1, 0xffb0c4), { x: s * 0.87, y: 6.2, z: 0.38, sy: 2.8, rz: -s * 0.2 })]),
  );
  b.add(place(merge([house, ...ears]), { x: x - 1.6, y, z: z - 1.4, ry: 0.85, s: 0.78 }), { far: true });
  b.toy.poke({ x: x + 2.8, y, z: z - 1.6, ry: 1.2, geo: rabbit(0xffb0c4), react: 'hop', sfx: 'squeak', colors: [0xffffff, 0xffe27a] });
  b.toy.poke({ x: x - 0.6, y, z: z + 3.4, ry: 0.4, geo: rabbit(0x8fd0ff), react: 'hop', sfx: 'squeak', colors: [0xffffff, 0xffe27a] });
  b.chest({ x: x + 1.2, y, z: z + 1.6, ry: 0.8, coins: 12 });
}

export function moonPlay(b) {
  b.toy.kit.boot();
  const kit = b.toy.kit;
  for (const [x, z, r, color] of BOUNCY) kit.add(new BouncyCrater(kit, kit.at({ x, z, r, color, y: b.heightAt(x, z) + 0.05 })));
  EXTRA.forEach(([x, y, z, r], i) => {
    b.add(moonRock(r, i + 12).translate(x, y, z), { far: true, cast: false });
    b.coin(x, y + 1, z);
  });
  rabbitHome(b);
}
