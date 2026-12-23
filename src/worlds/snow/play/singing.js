// 노래하는 수정: 수정들이 부른 가락을 차례로 따라 치면 수정 계단이 자라나 별까지 이어진다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { Toy, V, back, clamp } from '../../../world/toys/kit.js';
import { gem } from '../models/ice.js';

const COLORS = [
  [0xe06a9a, 0xffc4dc],
  [0xe0a04a, 0xffe6a0],
  [0x3fb89a, 0xb8ffe2],
  [0x4a94e6, 0xc0eaff],
  [0x8a66e0, 0xdcc8ff],
];
const NOTES = [0, 2, 4, 7, 9];
/** 판마다 부르는 가락 */
const SONGS = [
  [2, 3],
  [0, 2, 4],
  [4, 3, 2, 0],
];

export class SingingCrystals extends Toy {
  /** o: { x, z, ry, r(둥글게 선 반지름), steps:[[x,y,z(윗면)]...] 월드 좌표 } */
  constructor(kit, o) {
    super(kit, o, { size: o.r + 3, aimY: 2 });
    this.mark = { icon: 'game', label: '노래하는 수정' };
    this.gems = COLORS.map(([lo, hi], i) => {
      const a = (i / 4 - 0.5) * 1.9;
      const x = Math.sin(a) * o.r;
      const z = -Math.cos(a) * o.r;
      const h = 5 + (i % 2) * 1.2;
      const g = gem(h, i + 2, lo, hi, 6);
      const at = { x, z, y: -0.3, ry: -a };
      this.part(g.std, 'std', at);
      const lit = this.part(g.soft, 'glow', at);
      this.part(LP.cyl(1.9, 2.2, 0.26, 14, 0xf0e6ff, { top: hi }), 'std', { x, z });
      this.solid(new THREE.CylinderGeometry(0.9, 1.2, 3, 7).translate(0, 1.5, 0), { x, z });
      const halo = this.halo(hi, 9, 0.2, { x, y: 2.6, z });
      return { p: V(x, 0, z), lit, halo, k: 0, near: false };
    });
    this.steps = o.steps.map(([x, y, z], i) => {
      const part = this.part(stepGeo(i));
      part.world = true;
      part.p.set(x, y - 14, z);
      part.sync();
      const body = this.solid(new THREE.CylinderGeometry(1.75, 1.5, 12, 7).translate(0, -6, 0), {}, { moves: true });
      body.body.rotation.y = 0;
      body.body.position.set(x, y - 14, z);
      return { part, body, x, y, z, k: 0 };
    });
    this.round = 0;
    this.state = 'idle';
    this.t = 0;
    this.i = 0;
  }
  ring(i, game, k = 1) {
    this.gems[i].k = k;
    game.audio.sfx('note', { n: NOTES[i] });
    const g = this.gems[i].p;
    this.kit.puff(this.toWorld(g.x, 3, g.z), [COLORS[i][1], 0xffffff], 12, { speed: 4, glow: 1.6, gravity: -3 });
  }
  sing() {
    this.state = 'sing';
    this.t = -0.6;
    this.i = 0;
  }
  sim(dt, game) {
    const p = game.player;
    const l = this.toLocal(p.pos).clone();
    const d = Math.hypot(l.x, l.z);
    this._grow(dt, game);
    if (this.state === 'idle') {
      if (d < this.o.r + 2 && p.state === 'play') {
        game.toast('수정이 노래해! 잘 듣고 똑같이 콩콩!');
        this.sing();
      } else if (d < this.o.r + 9) game.hint('snow-sing', '반짝이는 수정들 가운데로 가 볼까?');
      return;
    }
    if (d > this.o.r + 9 && this.state !== 'free') {
      this.state = 'idle';
      return;
    }
    if (this.state === 'sing') {
      const song = SONGS[this.round];
      this.t += dt;
      if (this.t < 0) return;
      this.t -= 0.62;
      if (this.i < song.length) this.ring(song[this.i++], game);
      else {
        this.state = 'echo';
        this.i = 0;
        this.calm = 0;
      }
      return;
    }
    this._touch(l, game, dt);
  }
  /** 가까이 다가가거나 톡 치면 울린다 */
  _touch(l, game, dt) {
    this.calm = (this.calm ?? 0) + dt;
    this.gems.forEach((g, i) => {
      const near = Math.hypot(l.x - g.p.x, l.z - g.p.z) < 2.3 && l.y < 3;
      const now = near && !g.near;
      g.near = near;
      if (!now) return;
      this.ring(i, game);
      this.calm = 0;
      if (this.state === 'echo') this._answer(i, game);
    });
    if (this.state === 'echo' && this.calm > 9) this.sing(); // 잊었을까 봐 다시 불러 준다
  }
  _answer(i, game) {
    const song = SONGS[this.round];
    if (song[this.i] !== i) {
      game.toast('어라? 다시 들어 보자!');
      this.sing();
      return;
    }
    if (++this.i < song.length) return;
    this.round++;
    game.audio.sfx('solve');
    this.kit.party(this.toWorld(0, 2, 0), 1);
    if (this.round < SONGS.length) {
      game.toast(`딩동댕! 노래가 ${SONGS.length - this.round}개 남았어.`);
      this.state = 'wait';
      game.after(1.1, () => this.sing());
      return;
    }
    this.state = 'free';
    game.toast('수정 계단이 자라났어! 별까지 올라가 봐!');
    game.audio.sfx('grow');
    this.finish(game, { coins: 12, pos: game.player.pos });
  }
  _grow(dt, game) {
    if (this.state !== 'free') return;
    this.steps.forEach((s, i) => {
      if (s.k >= 1) return;
      const before = s.k;
      s.k = clamp(s.k + dt * (this.grown > i * 0.35 ? 1.3 : 0), 0, 1);
      if (!before && s.k) this.kit.note(i * 2);
      s.part.p.y = s.y - 14 + 14 * Math.min(1, back(s.k));
      s.body.body.position.y = s.part.p.y;
      s.body.body.updateMatrixWorld();
      s.part.sync();
    });
    this.grown = (this.grown ?? 0) + dt;
  }
  draw(dt, t) {
    this.gems.forEach((g, i) => {
      g.k = Math.max(0, g.k - dt * 1.7);
      g.lit.tint(0xffffff, 0.55 + g.k * 1.3 + Math.sin(t * 1.6 + i) * 0.07);
      g.halo.a = 0.14 + g.k * 0.55;
    });
  }
}
function stepGeo(i) {
  const [lo, hi] = COLORS[i % 5];
  return LP.merge([
    LP.cyl(1.75, 1.5, 0.7, 7, hi, { top: 0xffffff, jitter: 0.03 }).translate(0, -0.7, 0),
    LP.cyl(1.5, 0.9, 12, 7, lo, { top: hi, jitter: 0.08 }).translate(0, -12.7, 0),
  ]);
}
