// 초원에서만 되는 놀이 3: 양몰이. 뒤에서 살살 다가가면 앞으로 총총. 우리에 넣으면 한 마리 성공
import * as THREE from 'three';
import { Spring, Toy, clamp, wrap } from '../../../world/toys/kit.js';
import { sheep } from '../model/creatures.js';

const HOP = 0.42;

class Sheep extends Toy {
  constructor(kit, o, pen) {
    super(kit, o, { size: 1.6, aimY: 0.8 });
    this.pen = pen;
    this.home = this.pos.clone();
    this.aim = this.pos;
    this.body = this.part(kit.geo('sheep-' + (o.color ?? 'w'), () => sheep(o.color)));
    this.body.world = true;
    this.a = o.ry ?? 0;
    this.want = this.a;
    this.hop = 0;
    this.wait = 1 + (o.i % 3);
    this.penned = false;
    this.w = new Spring(190, 8);
    this.reacts = ['bump'];
    this.active = true;
    this.reach = 1.3;
    this.n = 0;
  }
  hit(el, game) {
    this.boing(game);
  }
  boing(game) {
    this.w.v = -7;
    game.audio.sfx('squeak');
    this.kit.puff(this.pos, [0xffffff, 0xffe6ee], 10, { speed: 3 });
  }
  /** 우리의 안쪽 좌표 */
  local(x, z) {
    const { x: px, z: pz, ry } = this.pen;
    const c = Math.cos(ry);
    const s = Math.sin(ry);
    return [(x - px) * c - (z - pz) * s, (x - px) * s + (z - pz) * c];
  }
  sim(dt, game) {
    const p = game.player;
    const dx = this.pos.x - p.pos.x;
    const dz = this.pos.z - p.pos.z;
    const d = Math.hypot(dx, dz);
    if (d < 1.25 && p.vel.y < -2 && p.pos.y > this.pos.y + 0.9 && p.pos.y < this.pos.y + 2.4) {
      p.launch(13.5);
      game.audio.sfx('bounce');
      this.boing(game);
    }
    this.wait -= dt;
    if (this.hop <= 0) {
      this.plan(game, dx, dz, d);
      if (this.hop <= 0) return;
    }
    this.hop -= dt;
    this.a += wrap(this.want - this.a) * Math.min(1, dt * 10);
    const sp = this.speed * dt;
    const x = this.pos.x + Math.sin(this.a) * sp;
    const z = this.pos.z + Math.cos(this.a) * sp;
    if (this.allowed(x, z)) {
      this.pos.x = x;
      this.pos.z = z;
      this.pos.y = this.kit.ground(x, z) ?? this.pos.y;
    } else this.want += 2;
    if (!this.penned && this.inside(this.pos.x, this.pos.z, 0.6)) this.done(game);
  }
  plan(game, dx, dz, d) {
    const scared = d < 6.5 && !this.penned && game.player.state === 'play';
    if (scared) {
      this.want = Math.atan2(dx, dz);
      this.speed = 5.6;
      // 문 가까이에서는 문 쪽으로 스스로 들어간다
      const g = this.pen.gate;
      const gd = Math.hypot(g.x - this.pos.x, g.z - this.pos.z);
      const to = gd < 1.4 ? this.pen : g;
      if (gd < 9) this.want = Math.atan2(to.x - this.pos.x, to.z - this.pos.z);
      this.hop = HOP;
      this.tip(game, 'sheep', '양 뒤로 살살 돌아가 봐. 우리 쪽으로 총총 갈 거야!');
      return;
    }
    if (this.wait > 0) return;
    this.n++;
    this.wait = 1.4 + ((this.n * 7 + this.o.i * 3) % 5) * 0.5;
    this.speed = 2;
    const c = this.penned ? this.pen : this.home;
    const far = Math.hypot(c.x - this.pos.x, c.z - this.pos.z) > (this.penned ? 2.6 : 5);
    this.want = far ? Math.atan2(c.x - this.pos.x, c.z - this.pos.z) : this.a + Math.sin(this.n * 2.3) * 1.8;
    this.hop = HOP;
  }
  inside(x, z, m = 0) {
    const [u, v] = this.local(x, z);
    return Math.abs(u) < this.pen.w / 2 - m && Math.abs(v) < this.pen.d / 2 - m;
  }
  allowed(x, z) {
    const h = this.kit.ground(x, z);
    if (h == null || Math.abs(h - this.pos.y) > 0.7) return false;
    if (Math.hypot(x - this.pen.field.x, z - this.pen.field.z) > this.pen.field.r) return false;
    const now = this.inside(this.pos.x, this.pos.z);
    const next = this.inside(x, z);
    if (now === next) return true;
    if (this.penned) return false;
    const [u, v] = this.local(x, z);
    return v > 0 && Math.abs(u) < 2.2;
  }
  done(game) {
    this.penned = true;
    this.wait = 0.4;
    game.audio.sfx('solve');
    this.kit.puff(this.pos, [0xff9db0, 0xffffff, 0xffe066], 24, { speed: 5, up: 0.8 });
    this.kit.coins(this.pos, 3);
    this.level.progress('sheep');
    game.toast('매애~ 양이 집에 왔어!');
  }
  draw(dt, t) {
    const k = clamp(this.hop / HOP);
    this.w.step(dt);
    this.body.p.set(this.pos.x, this.pos.y + Math.sin(k * Math.PI) * 0.5, this.pos.z);
    this.body.r.y = this.a;
    this.body.r.x = k > 0 ? Math.cos(k * Math.PI) * 0.2 : Math.max(0, Math.sin(t * 0.9 + this.o.i * 2)) * 0.14;
    this.body.s.set(1.2 - this.w.x * 0.5, 1.2 + this.w.x, 1.2 - this.w.x * 0.5);
    this.body.sync();
  }
}

/** pen: {x,z,ry,w,d, field:{x,z,r}} 문은 +Z 쪽 한가운데. list: [[x,z,색?]...] */
export function sheepHerd(b, pen, list) {
  const kit = b.toy.kit;
  kit.boot();
  const p = {
    ...pen,
    gate: { x: pen.x + Math.sin(pen.ry) * (pen.d / 2 + 0.8), z: pen.z + Math.cos(pen.ry) * (pen.d / 2 + 0.8) },
  };
  b.entity({ pos: new THREE.Vector3(pen.x, b.heightAt(pen.x, pen.z), pen.z), mark: { icon: 'home', label: '양 우리' }, update() {} });
  return list.map(([x, z, color], i) => kit.add(new Sheep(kit, kit.at({ x, z, color, i, ry: i * 1.4 }), p)));
}
