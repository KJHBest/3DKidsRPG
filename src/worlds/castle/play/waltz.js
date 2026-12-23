// 달빛 왈츠: 움직이는 달빛 동그라미 안에서 함께 춤춘다. 쌍쌍이 도는 춤꾼들은 평소에도 빙글빙글
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import * as M from '../../../world/toys/models.js';
import { MiniGame } from '../../../world/toys/game.js';
import { TAU, V, damp } from '../../../world/toys/kit.js';
import { C } from '../model/masonry.js';

const BEAT = 0.52;
const TUNE = [0, 4, 7, 4, 7, 4, 2, 5, 9, 5, 9, 5, 4, 7, 11, 7, 9, 7, 5, 4, 2, 4, 2, 0];
const COUPLES = [
  [0xff8fc0, 0xe0568a],
  [0x7cc4ff, 0x4a6ae0],
  [0xffc45a, 0xe0803a],
  [0xa6e86a, 0x4aa86a],
  [0xd0a0ff, 0x8a5ad8],
];

/** 손을 맞잡은 슬라임 한 쌍: 왕자(왕관)와 공주(드레스) */
function couple([a, dress]) {
  const slime = (c, x) =>
    LP.merge([M.babyBody(c), M.babyFace()])
      .scale(1.7, 1.7, 1.7)
      .translate(0, 0.5, 0)
      .rotateY(x > 0 ? -1.57 : 1.57)
      .translate(x, 0, 0);
  const crown = [];
  for (let i = 0; i < 5; i++)
    crown.push(LP.cone(0.12, 0.34, 4, C.gold).translate(Math.cos(i * 1.257) * 0.24, 1.5, Math.sin(i * 1.257) * 0.24));
  return LP.merge([
    slime(0xc4dcff, -0.72),
    slime(a, 0.72),
    LP.cyl(0.62, 1.1, 0.75, 10, dress, { top: 0xffffff, topMix: 0.35 }).translate(0.72, 0, 0),
    LP.cyl(0.6, 0.62, 0.5, 9, 0x6f86f0).translate(-0.72, 0, 0),
    LP.merge(crown).translate(-0.72, 0, 0),
    LP.ico(0.2, 1, C.rose).translate(0.72, 1.55, 0.12),
    LP.box(0.7, 0.12, 0.14, 0xffffff).translate(0, 0.75, 0),
  ]);
}

export class Waltz extends MiniGame {
  constructor(kit, o) {
    super(kit, o, {
      icon: 'ring',
      title: '달빛 왈츠',
      how: '달빛 동그라미를 따라다니며 춤추자!',
      depth: o.depth ?? 13,
      area: 15,
      time: 30,
      need: 30,
      color: 0xffb3d6,
    });
    this.R = 2.7;
    const ring = LP.paint(new THREE.RingGeometry(0.86, 1, 30).rotateX(-Math.PI / 2), 0xffffff, { jitter: 0 });
    const disc = LP.paint(new THREE.CircleGeometry(0.84, 24).rotateX(-Math.PI / 2), 0x9a8ff0, { jitter: 0 });
    this.spot = this.part(
      kit.geo('waltz-spot', () => LP.merge([ring, disc])),
      'glow',
    );
    this.spot.world = true;
    this.spot.show(false);
    this.beam = this.halo(0xfff0b8, 9, 0, { y: 2 });
    this.pairs = COUPLES.map((c, i) => {
      const part = this.part(kit.geo('waltz-pair-' + i, () => couple(c)));
      part.world = true;
      return { part, i };
    });
    this.at = V();
    this.clock = 0;
    this.live = 0;
    this.wake = 60;
    this._path(0);
  }
  /** 달빛이 지나가는 길: 느린 꽃잎 곡선 */
  _path(s) {
    const a = s * 0.36;
    const r = 4.6 + Math.sin(s * 0.72) * 3;
    this.at.set(this.mid.x + Math.sin(a) * r, this.mid.y + 0.12, this.mid.z + Math.cos(a) * r);
  }
  begin() {
    this.clock = 0;
    this.beat = -1;
    this._path(0);
    this.spot.show(true);
  }
  play(dt, game) {
    this.clock += dt;
    this._path(this.clock);
    const p = game.player;
    const d = Math.hypot(p.pos.x - this.at.x, p.pos.z - this.at.z);
    this.inside = d < this.R;
    const n = Math.floor(this.clock / BEAT);
    if (n === this.beat) return null;
    this.beat = n;
    game.audio.sfx('note', { n: TUNE[n % TUNE.length], v: this.inside ? 1 : 0.35 });
    if (n % 3 === 0) game.audio.sfx('drum', { n: 0, v: 0.3 });
    if (!this.inside) return null;
    this.point(game);
    this.kit.puff(p.pos, [0xfff0b8, 0xffb3d6, 0xc8b0ff], 6, { speed: 3, up: 0.8, glow: 1.6 });
    if (n % 6 === 0) p.model.emote('love');
    return null;
  }
  end() {
    this.spot.show(false);
    this.inside = false;
  }
  cheer() {
    return '최고의 왈츠였어! 모두 박수!';
  }
  show(dt, t) {
    const on = this.state === 'play';
    this.live = damp(this.live, on ? 1 : 0, 2, dt);
    if (on) {
      this.spot.p.copy(this.at);
      this.spot.s.setScalar(this.R * (1 + Math.sin(t * 6) * 0.03));
      this.spot.tint(this.inside ? 0xffe9a0 : 0xffffff, this.inside ? 1.3 : 1).sync();
      this.beam.pos.copy(this.at).y += 1.6;
    }
    this.beam.a = this.live * 0.35;
    const w = t * (0.16 + this.live * 0.06);
    for (const { part, i } of this.pairs) {
      const a = w + (i / this.pairs.length) * TAU;
      const r = 10.6;
      const hop = Math.abs(Math.sin((t * Math.PI) / BEAT / 1.5 + i));
      part.p.set(
        this.mid.x + Math.sin(a) * r,
        this.mid.y + 0.08 + hop * (0.12 + this.live * 0.2),
        this.mid.z + Math.cos(a) * r,
      );
      part.r.y = -t * 1.5 + i;
      part.r.z = Math.sin(t * 2.4 + i) * 0.08;
      part.s.setScalar(1.5);
      part.sync();
    }
  }
}
