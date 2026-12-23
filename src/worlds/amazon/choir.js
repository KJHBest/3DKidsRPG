// 개구리 합창단: 한 마리씩 깨울 때마다 노래에 소리가 하나씩 더해진다
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { P } from './shape.js';
import { lilyPad } from './blooms.js';
import { Thing, party, reward } from './kit.js';

/** 개구리 모양. 앞은 +Z. {body, throat} 목주머니는 따로 부풀린다 */
export function frogGeo(color, top, crown = false) {
  const s = LP.merge([
    LP.place(LP.ico(1, 1, color, { top, topMix: 0.8, jitter: 0.05 }), { y: 0.82, sx: 1.12, sy: 0.82 }),
    LP.place(LP.ico(0.72, 1, 0xfff3cf), { y: 0.62, z: 0.42, sx: 1.05, sy: 0.7 }),
    ...[-1, 1].flatMap((k) => [
      LP.place(LP.ico(0.36, 1, color, { top }), { x: k * 0.52, y: 1.55, z: 0.34 }),
      LP.place(LP.ico(0.27, 1, 0xffffff), { x: k * 0.55, y: 1.6, z: 0.55 }),
      LP.place(LP.ico(0.15, 1, 0x2a2440), { x: k * 0.54, y: 1.6, z: 0.76 }),
      LP.place(LP.ico(0.13, 0, 0xff9fb8), { x: k * 0.78, y: 1.02, z: 0.62, sz: 0.5 }),
      LP.place(LP.ico(0.5, 1, color, { top }), { x: k * 0.98, y: 0.42, z: -0.2, sy: 0.75, sz: 1.25 }),
      LP.place(LP.ico(0.28, 0, 0xffb84d), { x: k * 1.08, y: 0.1, z: 0.52, sy: 0.35, sz: 1.3 }),
      LP.place(LP.ico(0.2, 0, 0xffb84d), { x: k * 0.45, y: 0.1, z: 0.98, sy: 0.4 }),
    ]),
    LP.place(LP.box(0.72, 0.06, 0.08, 0x9a3f5a), { y: 1.08, z: 0.94 }),
    ...(crown
      ? [0, 1, 2, 3, 4].map((i) =>
          LP.place(LP.cone(0.16, 0.42, 4, P.gold, { top: 0xfff0a0 }), {
            x: Math.cos(i * 1.257) * 0.36,
            y: 1.72,
            z: Math.sin(i * 1.257) * 0.36,
          }),
        )
      : []),
    ...(crown ? [LP.cyl(0.46, 0.48, 0.2, 10, P.gold).translate(0, 1.6, 0)] : []),
  ]);
  return s;
}
const throatGeo = () => LP.ico(0.46, 1, 0xffd9a0, { top: 0xfff0c8 });

/** 파트마다 여덟 박자 중 언제 무슨 소리를 내나 */
const PARTS = [
  { c: 0x4fc46a, top: 0xc2f58a, sfx: 'drum', beats: { 0: 0, 4: 0, 6: 2 }, name: '쿵' },
  { c: 0xff9a4d, top: 0xffdc8a, sfx: 'note', beats: { 0: 0, 3: 4, 6: 2 }, name: '퐁' },
  { c: 0x4fb8e8, top: 0xb8f0ff, sfx: 'note', beats: { 2: 7, 5: 9 }, name: '핑' },
  { c: 0xf07ab8, top: 0xffd0e8, sfx: 'bell', beats: { 1: 2, 7: 4 }, name: '딩' },
  { c: 0xb58af0, top: 0xe4d0ff, sfx: 'note', beats: { 1: 11, 3: 12, 4: 9, 7: 11 }, name: '삐용' },
];
const BEAT = 0.24;

class Singer extends Thing {
  constructor(b, choir, i, at) {
    super(b, at[0], at[2] ?? null, at[1], 4);
    const part = PARTS[i];
    Object.assign(this, {
      choir,
      part,
      reacts: ['fire', 'water', 'ice', 'bump'],
      active: true,
      reach: 1.6,
      sing: false,
      pop: 0,
    });
    this.aim = this.pos.clone().setY(this.pos.y + 1);
    this.mark = { icon: 'music', label: '졸고 있는 개구리' };
    this.body = new THREE.Group();
    this.body.rotation.y = Math.atan2(choir.x - at[0], choir.z - at[1]);
    this.g.add(this.body);
    this.body.add(b.mesh(frogGeo(part.c, part.top)));
    this.throat = b.mesh(throatGeo(), 'std', false);
    this.throat.position.set(0, 0.78, 0.78);
    this.body.add(this.throat);
    b.level.physics.addDynamic(new THREE.CylinderGeometry(0.9, 1.2, 1.5, 10).translate(0, 0.75, 0), this.g, {
      entity: this,
    });
    b.entity(this);
  }
  onContact(p, n) {
    if (n.y > 0.5) {
      p.launch(13);
      p.game.audio.sfx('bounce');
    }
    this.hit('bump', p.game);
  }
  hit(el, game) {
    if (this.level.time < (this.cool ?? 0)) return;
    this.cool = this.level.time + 0.8;
    this.pop = 1;
    if (this.sing) {
      game.audio.sfx(this.part.sfx, { n: 4 });
      return;
    }
    this.sing = true;
    this.mark = null;
    this.choir.join(game, this);
  }
  update(dt, t, game) {
    this.pop = Math.max(0, this.pop - dt * 4.5);
    const k = this.pop * this.pop;
    this.throat.scale.setScalar(0.9 + k * 1.1);
    this.body.scale.set(
      1 + k * 0.12,
      1 - k * 0.16 + (this.sing ? 0 : Math.sin(t * 1.6 + this.pos.x) * 0.02),
      1 + k * 0.12,
    );
    if (!this.sing && this.near(game, 7)) game.hint('choir', '졸고 있는 개구리야. 톡 건드리면 같이 노래할 거야!');
  }
}
export class Choir {
  /** o:{x,z(지휘대), frogs:[[x,z,y]], onAll(game)} */
  constructor(b, o) {
    Object.assign(this, { level: b.level, x: o.x, z: o.z, o, n: 0, beat: -1 });
    this.frogs = o.frogs.map((at, i) => new Singer(b, this, i, at));
  }
  join(game, f) {
    this.n++;
    game.audio.sfx('pop');
    game.level.progress('choir');
    reward(game, 3, f.pos);
    party(game, f.aim, 24);
    if (this.n < 5) return void game.toast(`${f.part.name}! 개구리 ${this.n}마리가 노래해!`);
    game.toast('개구리 합창단 완성! 신난다!');
    game.audio.sfx('win');
    this.o.onAll?.(game);
  }
  /** 연못 가까이에서만 들린다. 멀수록 작게 */
  update(dt, t, game) {
    if (!this.n) return;
    const p = game.player.pos;
    const d = Math.hypot(p.x - this.x, p.z - this.z);
    const beat = Math.floor(t / BEAT);
    if (beat === this.beat) return;
    this.beat = beat;
    if (d > 58 || game.busy) return;
    const v = 0.55 * (1 - LP.smooth(18, 58, d));
    for (const f of this.frogs) {
      const n = f.sing ? f.part.beats[beat % 8] : undefined;
      if (n == null) continue;
      f.pop = 1;
      game.audio.sfx(f.part.sfx, { n, v });
    }
  }
}
export const seat = (r) => lilyPad({ r, seed: 5, flower: P.magenta });
