// 사막만의 놀이 ②: 홈 파인 돌판을 돌려 끊어진 물길을 잇기
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { Spring, Toy, damp } from '../../world/toys/kit.js';
import { C, at } from './geo.js';

const HALF = Math.PI / 2;
const R = 2.3;
const DRY = 0x8c5f4c;
const WET = 0x58d8e8;
const MARK = { icon: 'game', label: '물길 돌판' };

/** 돌판. kind 'corner' 는 북(-Z)과 동(+X)을, 'line' 은 북과 남을 잇는다 */
const plateGeo = () => {
  const parts = [LP.cyl(R, R + 0.25, 0.34, 14, C.stone, { up: C.stoneHi })];
  parts.push(at(LP.torus(R * 0.93, 0.1, 5, 20, C.teal), { rx: HALF, y: 0.34 }));
  for (let i = 0; i < 4; i++)
    parts.push(
      at(LP.bevelBox(0.42, 0.16, 0.42, 0.05, C.gold), {
        x: Math.cos(i * HALF + 0.785) * 1.72,
        z: Math.sin(i * HALF + 0.785) * 1.72,
        y: 0.3,
      }),
    );
  return LP.merge(parts);
};
function grooveGeo(kind, w, y, color) {
  const parts = [];
  const strip = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    parts.push(
      at(LP.box(w, 0.05, len + w * 0.5, color, { jitter: 0.02 }), {
        x: (x0 + x1) / 2,
        z: (z0 + z1) / 2,
        y,
        ry: Math.atan2(x1 - x0, z1 - z0),
      }),
    );
  };
  if (kind === 'line') strip(0, -R, 0, R);
  else {
    strip(0, -R, 0, 0);
    strip(0, 0, R, 0);
  }
  return LP.merge(parts);
}

class ChannelTile extends Toy {
  constructor(kit, o, line) {
    super(kit, { ...o, ry: 0 }, { size: 3, aimY: 0.5 });
    this.line = line;
    this.reacts = ['bump', 'fire', 'water', 'ice'];
    this.active = true;
    this.reach = 2.5;
    this.turn = o.start; // 0 이면 이어진 것
    this.base0 = o.fit * -HALF;
    this.a = this.base0 - this.turn * HALF;
    this.plate = this.part(kit.geo('ch-plate', plateGeo));
    this.dry = this.part(kit.geo('ch-dry-' + o.kind, () => grooveGeo(o.kind, 0.9, 0.34, DRY)));
    this.wet = this.part(
      kit.geo('ch-wet-' + o.kind, () => grooveGeo(o.kind, 0.74, 0.37, WET)),
      'glow',
    );
    this.wet.show(false);
    this.solid(new THREE.CylinderGeometry(R, R + 0.5, 0.34, 16).translate(0, 0.17, 0));
    this.sq = new Spring(200, 9);
    this.cool = 0;
    this.pose();
  }
  /** 지도에는 지금 돌려야 할 돌판만 보인다 */
  get mark() {
    const { done, tiles } = this.line;
    return !done && tiles.find((t) => !t.fits) === this ? MARK : null;
  }
  get fits() {
    return this.o.kind === 'line' ? this.turn % 2 === 0 : this.turn % 4 === 0;
  }
  pose() {
    for (const p of [this.plate, this.dry, this.wet]) {
      p.r.y = this.a;
      p.sync();
    }
  }
  hit(el, game) {
    this.spin(game);
  }
  spin(game) {
    if (this.cool > 0 || this.line.done) return;
    this.cool = 0.55;
    this.turn = (this.turn + 3) % 4;
    game.audio.sfx('clack');
    game.audio.sfx(this.fits ? 'note' : 'land', { n: 7, v: 0.6 });
    this.kit.puff(this.aim, [0xffe6b8, 0xffffff], 10);
    this.line.check(game);
  }
  sim(dt, game) {
    this.cool -= dt;
    const p = game.player;
    const d = this.flat(p.pos);
    if (!this.line.done && d < 5) this.tip(game, 'channel', '돌판을 콩 치거나 위에서 뛰면 빙글! 물길을 이어 보자.');
    const landed = p.onGround && (this.air ?? 0) > 0.18;
    if (landed && d < R && this.level_(p, -0.3, 1.4)) this.spin(game);
    this.air = p.onGround ? 0 : (this.air ?? 0) + dt;
  }
  draw(dt) {
    const to = this.base0 - this.turn * HALF;
    const gap = Math.atan2(Math.sin(to - this.a), Math.cos(to - this.a));
    if (Math.abs(gap) < 0.002) return;
    this.a = damp(this.a, this.a + gap, 11, dt);
    this.pose();
  }
}

/**
 * 물길 전체. tiles:[{x,z,kind,fit,start}] 를 물이 흐르는 차례로. pipes: 돌판 사이의 고정된 홈 [[x0,z0,x1,z1], ...]
 * pipes[i] 는 tiles[i] 앞에 온다. 모두 이으면 onDone(game)
 */
export function waterway(b, { tiles, pipes, y, onDone }) {
  const { kit } = b.toy;
  kit.boot();
  const strip = ([x0, z0, x1, z1], w, h, color, dy) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    return at(LP.box(w, h, len, color, { jitter: 0.03 }), {
      x: (x0 + x1) / 2,
      z: (z0 + z1) / 2,
      y: y + dy,
      ry: Math.atan2(x1 - x0, z1 - z0),
    });
  };
  const wets = pipes.map((p) => {
    b.add(LP.merge([strip(p, 2, 0.2, C.stone, -0.06), strip(p, 1.0, 0.03, DRY, 0.14)]), { collide: false });
    const m = b.mesh(strip(p, 0.84, 0.03, WET, 0.18), 'softglow', false);
    m.visible = false;
    b.object(m);
    return m;
  });
  const line = {
    done: false,
    tiles: [],
    /** 물은 처음으로 끊긴 돌판 앞까지만 흐른다 */
    flow() {
      let run = true;
      line.tiles.forEach((t, i) => {
        wets[i].visible = run;
        run = run && t.fits;
        t.wet.show(run);
      });
      wets.at(-1).visible = run;
      return run;
    },
    check(game) {
      if (!line.flow()) return;
      line.done = true;
      for (const t of line.tiles) t.active = false;
      game.audio.sfx('splash_big');
      kit.party(line.tiles.at(-1).aim, 2);
      onDone?.(game);
    },
  };
  line.tiles = tiles.map((t) => kit.add(new ChannelTile(kit, { ...t, y }, line)));
  line.flow();
  return line;
}
