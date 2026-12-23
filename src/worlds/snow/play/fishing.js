// 얼음 낚시: 구멍 옆에 서면 찌가 뜬다. 찌가 쏙! 들어갈 때 점프하면 물고기가 튀어 올라온다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { Toy, V, damp, fx } from '../../../world/toys/kit.js';
import { fish as fishGeo } from '../../../world/toys/models.js';

const KINDS = [
  ['반짝 빙어', 0x8fd8ff, 0.8, 3],
  ['주황 송어', 0xff9a4a, 1, 4],
  ['분홍 도미', 0xff8fb8, 1.15, 5],
  ['황금 붕어', 0xffd34d, 1.4, 8],
];
function rimGeo() {
  // 구멍 둘레에 깔린 눈: 여기서는 미끄러지지 않고 서서 기다릴 수 있다
  const snow = Array.from({ length: 22 }, (_, i) => {
    const r = 3.7 + Math.sin(i * 2.3) * 0.32;
    return new THREE.Vector2(Math.cos((i / 22) * Math.PI * 2) * r, Math.sin((i / 22) * Math.PI * 2) * r);
  });
  const patch = new THREE.ShapeGeometry(new THREE.Shape(snow)).rotateX(-Math.PI / 2);
  const out = [
    LP.paint(patch, 0xeef4ff, { jitter: 0.02 }).translate(0, 0.03, 0),
    LP.paint(new THREE.CircleGeometry(1.15, 14).rotateX(-Math.PI / 2), 0x2f62b8, { jitter: 0.03 }).translate(
      0,
      0.05,
      0,
    ),
  ];
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2;
    const g = LP.rock(0.34 + (i % 3) * 0.07, 0xe9f4ff, { flat: 0.6, seed: i });
    out.push(g.translate(Math.cos(a) * 1.3, -0.06, Math.sin(a) * 1.3));
  }
  // 접는 의자와 낚싯대
  out.push(
    LP.bevelBox(0.9, 0.14, 0.7, 0.05, 0xff8f6a).translate(2.4, 0.55, 0),
    LP.box(0.1, 0.55, 0.6, 0x8a5a4a).translate(2.1, 0, 0),
    LP.box(0.1, 0.55, 0.6, 0x8a5a4a).translate(2.7, 0, 0),
    LP.cyl(0.4, 0.34, 0.5, 9, 0x5fb8e8).translate(2.1, 0, 1.3),
  );
  const rod = LP.cyl(0.03, 0.06, 3, 5, 0xc98a5a);
  out.push(LP.place(rod, { x: 2.1, y: 0.5, rz: 0.9 }));
  return LP.merge(out);
}
const bobGeo = () =>
  LP.merge([
    LP.ico(0.2, 1, 0xff5f6e),
    LP.place(LP.ico(0.205, 1, 0xffffff), { y: -0.05, sy: 0.75 }),
    LP.cyl(0.03, 0.03, 0.34, 4, 0xffffff).translate(0, 0.14, 0),
  ]);

export class IceFishing extends Toy {
  constructor(kit, o) {
    super(kit, o, { size: 3, aimY: 0.6 });
    this.part(kit.geo('fish-rim', rimGeo));
    this.bob = this.part(kit.geo('fish-bob', bobGeo), 'std', { y: 0.2 });
    this.catch = KINDS.map(([, c]) => this.part(kit.geo('fish-' + c, () => fishGeo(c))));
    this.catch.forEach((p) => p.show(false));
    this.mark = { icon: 'game', label: '얼음 낚시' };
    this.n = 0;
    this.dip = 0;
    this.want = 0;
    this._wait();
  }
  _wait() {
    this.state = 'idle';
    this.t = fx(1.4, 3.2);
  }
  sim(dt, game) {
    const p = game.player;
    if (this.fly) return;
    const near =
      this.flat(p.pos) < 3.4 && p.state === 'play' && !p.mounted && !p.vehicle && Math.abs(p.pos.y - this.pos.y) < 2.6;
    if (!near) {
      if (this.state !== 'idle') this._wait();
      this.want = 0;
      return;
    }
    this.tip(game, 'fishing', '찌가 쏙! 들어가면 재빨리 점프!');
    const press = p.vel.y > 6 && !this.was;
    this.was = p.vel.y > 6;
    this.t -= dt;
    if (this.state === 'idle') {
      this.want = 0;
      if (this.t > 0) return;
      this.state = fx() < 0.55 ? 'tease' : 'bite';
      this.t = this.state === 'bite' ? 1.25 : 0.35;
      this.want = this.state === 'bite' ? 1 : 0.3;
      this.kit.sfx(this.state === 'bite' ? 'splash' : 'tick');
      if (this.state === 'bite') {
        this.kit.puff(this.aim, [0xffffff, 0x9fe8ff], 16, { speed: 5, up: 0.8, gravity: -12 });
        game.toast('지금이야! 점프!');
      }
      return;
    }
    if (this.state === 'bite' && press) return this._catch(game);
    if (this.t > 0) return;
    if (this.state === 'bite') game.toast('앗, 놓쳤다! 또 올 거야.');
    this._wait();
  }
  _catch(game) {
    const big = this.n % 4 === 3 ? 3 : (this.n + (this.o.first ?? 0)) % 3;
    const [name, , size, coins] = KINDS[big];
    this.n++;
    this.fly = {
      part: this.catch[big],
      t: 0,
      size,
      coins,
      from: V(0, 0, 0),
      to: this.toLocal(game.player.pos).clone(),
    };
    this.fly.part.show(true);
    this.kit.sfx('splash_big');
    this.kit.puff(this.aim, [0xffffff, 0x9fe8ff, 0xcff6ff], 30, { speed: 7, up: 0.9, gravity: -14 });
    game.toast(`${name}를 낚았다!`);
    game.player.model.emote?.('star');
    game.level.progress('fish');
    this.want = 0;
  }
  draw(dt, t, game) {
    this.dip = damp(this.dip, this.want, this.want ? 22 : 6, dt);
    this.bob.p.y = 0.2 - this.dip * 0.42 + Math.sin(t * 2.4 + this.pos.x) * 0.04;
    this.bob.r.z = Math.sin(t * 1.7) * 0.15;
    this.bob.sync();
    const f = this.fly;
    if (!f) return;
    f.t += dt / 0.95;
    const k = Math.min(1, f.t);
    f.part.p.lerpVectors(f.from, f.to, k * 0.7);
    f.part.p.y = Math.sin(k * Math.PI) * 4.2 + 0.4;
    f.part.r.set(k * 9, t * 3, 0);
    f.part.s.setScalar(f.size * 1.5 * Math.min(1, k * 5) * (k > 0.9 ? (1 - k) * 10 : 1) + 0.01);
    f.part.sync();
    if (k < 1) return;
    f.part.show(false);
    this.kit.coins(this.aim, f.coins);
    this.fly = null;
    this._wait();
  }
}
