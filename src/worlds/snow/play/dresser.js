// 눈사람 꾸미기: 단추를 밟으면 집채만 한 눈사람의 모자·목도리·코가 바뀐다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { Spring, Toy } from '../../../world/toys/kit.js';
import { C } from '../models/base.js';
import { snowman, snowmanHat } from '../models/village.js';

const SCARVES = [0xf58a45, 0xe05a6a, 0x4fb6c8, 0x8f7fdc, 0x6cc46a];
const HATS = ['top', 'cone', 'bucket', 'crown', 'pot'];

const scarfGeo = (color) =>
  LP.merge([
    LP.place(LP.torus(0.42, 0.13, 5, 12, color), { y: 2.16, rx: Math.PI / 2 }),
    LP.place(LP.bevelBox(0.24, 0.8, 0.12, 0.04, color), { x: 0.28, y: 1.36, z: 0.52, rz: 0.15, rx: 0.1 }),
  ]);
function hatGeo(kind) {
  if (kind === 'crown') {
    const spikes = Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * Math.PI * 2;
      return LP.cone(0.13, 0.42, 4, 0xffd34d).translate(Math.cos(a) * 0.34, 3.1, Math.sin(a) * 0.34);
    });
    return LP.merge([LP.cyl(0.42, 0.38, 0.34, 10, 0xffc93c).translate(0, 2.82, 0), ...spikes]);
  }
  if (kind === 'pot') {
    const leaf = (r) => LP.place(LP.cone(0.16, 0.8, 4, 0x6cc46a), { y: 3.2, rz: r });
    return LP.merge([LP.cyl(0.42, 0.3, 0.46, 9, 0xd98a5a).translate(0, 2.8, 0), leaf(0), leaf(0.6), leaf(-0.6)]);
  }
  return snowmanHat(kind, C.red);
}

/** 큰 눈사람. o: { x, z, ry, s, buttons: [[x,z], [x,z]] (모자, 목도리) } */
export class BigSnowman extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 4, aimY: 1 });
    this.far = 320; // 멀리서도 보이는 랜드마크
    const body = snowman({ hat: 'none', scarf: null, seed: 7, tilt: 0 });
    this.part(body.std);
    this.solid(new THREE.CylinderGeometry(0.5, 0.86, 2.9, 10).translate(0, 1.45, 0));
    this.hats = HATS.map((h) => this.part(hatGeo(h)));
    this.scarves = SCARVES.map((c) => this.part(scarfGeo(c)));
    this.at = { hat: 0, scarf: 0 };
    this.w = new Spring(120, 7);
    this.changed = 0;
    this._pick();
    const { toy } = kit.b;
    const names = [['hat', 0xff8f6a, '모자 단추야! 꾹 밟아 봐.'], ['scarf', 0x5fb8c8, '목도리 단추야! 꾹 밟아 봐.']]; // prettier-ignore
    names.forEach(([what, color, hint], i) => {
      const [x, z] = o.buttons[i];
      toy.button({ x, z, r: 1.3, color, hint, onChange: (on, game) => on && this.next(what, game) });
    });
  }
  _pick() {
    this.hats.forEach((p, i) => p.show(i === this.at.hat));
    this.scarves.forEach((p, i) => p.show(i === this.at.scarf));
  }
  next(what, game) {
    this.at[what] = (this.at[what] + 1) % 5;
    this._pick();
    this.w.v = 5;
    game.audio.sfx('pop');
    const top = this.toWorld(0, what === 'hat' ? 3 : 2.1, 0);
    this.kit.puff(top, [0xffffff, 0xffe066, 0x9fe8ff], 30, { speed: 8, size: 0.3, radius: 2 });
    if (++this.changed === 3) {
      game.toast('눈사람이 마음에 쏙 든대!');
      this.finish(game, { coins: 8, pos: game.player.pos });
    }
  }
  draw(dt) {
    if (!this.w.step(dt)) return;
    for (const p of [...this.hats, ...this.scarves]) {
      p.p.y = Math.max(0, this.w.x) * 0.5;
      p.sync();
    }
  }
}
