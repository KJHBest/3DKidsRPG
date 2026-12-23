// 음악 행성: 땅에 박힌 건반 고리. 밟으면 소리가 나고, 빛나는 건반을 따라가면 '작은 별'이 완성된다.
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { noteMark } from '../../world/toys/models.js';
import { Toy, V, TAU, wrap, damp } from '../../world/toys/kit.js';
import { ISLES, topOf } from './map.js';

const M = ISLES.music;
const KEYS = [0xff7a7a, 0xffa65c, 0xffe066, 0x8fe07a, 0x5fd0d8, 0x6fa4ff, 0xb48cff, 0xff8fd0];
/** 도도솔솔 라라솔 파파미미 레레도 */
const TWINKLE = [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0];
/** 건반 순서로 줄인 것: 같은 음은 한 번만 밟아도 두 번 울린다 */
const STEPS = [
  [0, 2],
  [4, 2],
  [5, 2],
  [4, 1],
  [3, 2],
  [2, 2],
  [1, 2],
  [0, 1],
];

/** 둥근 행성 위에 얹히는 부채꼴 건반 한 장 (가운데가 +X 방향) */
function keyGeo(r, w, arc) {
  const n = Math.max(3, Math.round(arc * 9));
  const ring = (rad) => topOf(M, M.x + rad, M.z) - M.y;
  const [yi, yo] = [ring(r - w / 2) + 0.16, ring(r + w / 2) + 0.16];
  const v = [];
  const at = (rad, a, y) => [Math.cos(a) * rad, y, Math.sin(a) * rad];
  for (let i = 0; i < n; i++) {
    const a0 = -arc / 2 + (arc * i) / n;
    const a1 = a0 + arc / n;
    const [p, q] = [at(r - w / 2, a0, yi), at(r - w / 2, a1, yi)];
    const [s, t] = [at(r + w / 2, a0, yo), at(r + w / 2, a1, yo)];
    v.push(...p, ...q, ...s, ...q, ...t, ...s);
    const low = ([x, y, z]) => [x, y - 0.4, z];
    v.push(...s, ...t, ...low(s), ...t, ...low(t), ...low(s), ...p, ...low(p), ...q, ...q, ...low(p), ...low(q));
  }
  return LP.paint(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)), 0xffffff, {
    jitter: 0.02,
  });
}

export class NoteRing extends Toy {
  /** o:{r, w, n, song(true면 작은 별 놀이, 아니면 한 바퀴 돌기), base(가장 낮은 음)} */
  constructor(kit, o) {
    super(kit, { x: M.x, y: M.y, z: M.z, ...o }, { size: o.r + 3 });
    this.wake = o.r + 30;
    this.n = o.n;
    this.arc = TAU / o.n;
    const geo = kit.geo(`ring-${o.r}-${o.n}`, () => keyGeo(o.r, o.w, this.arc * (o.song ? 0.93 : 0.86)));
    this.keys = Array.from({ length: o.n }, (_, i) => {
      const color = KEYS[(o.song ? i : Math.round((i / o.n) * 16)) % 8];
      const part = this.part(geo, 'std', { ry: -i * this.arc, color });
      return { part, color, k: 0 };
    });
    this.on = -1;
    this.i = 0;
    this.lap = new Set();
    this.demo = null;
    if (o.song)
      this.cue = this.part(
        kit.geo('notemark', () => noteMark(0xffe066)),
        'glow',
        { s: 2.6 },
      );
  }
  spot(i, y = 0) {
    const a = i * this.arc;
    return V(M.x + Math.cos(a) * this.o.r, topOf(M, M.x + this.o.r, M.z) + y, M.z + Math.sin(a) * this.o.r);
  }
  sim(dt, game) {
    this._play(dt, game);
    const p = game.player;
    const dx = p.pos.x - M.x;
    const dz = p.pos.z - M.z;
    const low = p.pos.y - p.radius - topOf(M, p.pos.x, p.pos.z);
    const inside = p.state === 'play' && low < 0.8 && Math.abs(Math.hypot(dx, dz) - this.o.r) < this.o.w / 2 + 0.2;
    const key = inside ? ((Math.round(Math.atan2(dz, dx) / this.arc) % this.n) + this.n) % this.n : -1;
    if (key === this.on) return;
    this.on = key;
    if (key >= 0) this._press(key, game);
  }
  _press(i, game) {
    if (this.demo?.party) return;
    this.demo = null; // 울리던 짧은 메아리는 끊고 새 건반을 바로 받는다
    this._ring(i);
    if (!this.o.song) return this._lap(i, game);
    const [want, twice] = STEPS[this.i];
    if (i !== want) return;
    if (twice === 2) this.demo = { list: [i], t: 0.26, k: 0 };
    this.i++;
    this.tip(game, 'song', "음표가 뜬 건반을 따라가면 '작은 별'이 돼!");
    if (this.i < STEPS.length) return;
    this.i = 0;
    this.demo = { list: TWINKLE, t: 0.7, k: 0, party: true };
    game.toast("'작은 별'을 연주했어! 잘했어!");
    game.player.model.emote('happy');
    this.finish(game, { coins: 15, again: 3, pos: game.player.pos });
  }
  _lap(i, game) {
    this.lap.add(i);
    if (this.lap.size < this.n) return;
    this.lap.clear();
    game.toast('한 바퀴 다 연주했어! 딩동댕!');
    this.finish(game, { coins: 8, again: 2, pos: game.player.pos });
  }
  _ring(i) {
    const k = this.keys[i];
    k.k = 1;
    const up = this.o.song ? i : Math.round((i / this.n) * 14);
    this.kit.note(up + (this.o.base ?? 0));
    this.kit.puff(this.spot(i, 0.6), [k.color, 0xffffff], 8, { speed: 4, up: 1, size: 0.16 });
  }
  /** 저절로 울리는 가락 */
  _play(dt) {
    const d = this.demo;
    if (!d || (d.t -= dt) > 0) return;
    this._ring(d.list[d.k++]);
    d.t = d.k % 7 === 0 ? 0.62 : 0.34;
    if (d.k < d.list.length) return;
    this.demo = null;
    if (d.party) this.kit.party(V(M.x, M.y + 9, M.z), 2);
  }
  draw(dt, t) {
    this.keys.forEach((k, i) => {
      const next = this.o.song && !this.demo && STEPS[this.i][0] === i;
      const glow = next ? 0.35 + Math.sin(t * 5) * 0.25 : 0;
      if (!k.k && !next && !k.dirty) return;
      k.k = Math.max(0, damp(k.k, 0, 3.4, dt) - dt * 0.05);
      k.dirty = k.k > 0 || next;
      k.part.p.y = -k.k * 0.14;
      k.part.tint(k.color, 1 + k.k * 0.9 + glow);
      k.part.sync();
    });
    if (!this.cue) return;
    this.cue.show(!this.demo);
    const at = this.spot(STEPS[this.i][0], 2.6 + Math.sin(t * 3) * 0.25);
    this.cue.p.set(at.x - this.pos.x, at.y - this.pos.y, at.z - this.pos.z);
    this.cue.r.y = wrap(t * 1.6);
    this.cue.sync();
  }
}
