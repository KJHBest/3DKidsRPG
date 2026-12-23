// 사막만의 놀이 ③: 거울을 돌려 햇빛을 창고 문의 태양 보석까지 보내기
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { Spring, Toy, damp } from '../../world/toys/kit.js';
import { C, at } from './geo.js';

const STEP = Math.PI / 4;
const EYE = 2.1; // 빛이 지나가는 높이
const MARK = { icon: 'game', label: '빛의 거울' };

const standGeo = () =>
  LP.merge([
    LP.cyl(0.95, 1.2, 0.45, 10, C.stoneLo, { up: C.stone }),
    LP.cyl(0.34, 0.5, 0.9, 8, C.stone).translate(0, 0.4, 0),
    at(LP.torus(0.6, 0.12, 5, 12, C.gold), { rx: Math.PI / 2, y: 0.5 }),
  ]);
const mirrorGeo = () => {
  const ring = LP.torus(1, 0.17, 6, 18, C.gold);
  const rays = Array.from({ length: 10 }, (_, i) =>
    at(LP.cone(0.15, 0.42, 4, i % 2 ? C.goldHi : C.ruby).translate(0, 1.1, 0), { rz: (i / 10) * 6.283 }),
  );
  const legs = [-1, 1].map((s) => at(LP.box(0.14, 1.3, 0.14, C.gold), { x: s * 0.55, y: -1.7, rz: s * 0.3 }));
  return LP.merge([
    ring,
    ...rays,
    ...legs,
    LP.cyl(0.98, 0.98, 0.1, 18, 0x8f6a86)
      .rotateX(Math.PI / 2)
      .translate(0, 0, -0.1),
  ]);
};
const glassGeo = () => LP.cyl(0.92, 0.92, 0.06, 18, 0xeaf8ff, { jitter: 0.01 }).rotateX(Math.PI / 2);

class Mirror extends Toy {
  constructor(kit, o, line) {
    super(kit, { ...o, ry: 0 }, { size: 2.4, aimY: 1.2 });
    this.line = line;
    this.reacts = ['bump', 'fire', 'water', 'ice'];
    this.active = true;
    this.reach = 1.9;
    this.k = o.start; // 남은 회전 수. 0 이면 다음 거울을 정확히 본다
    this.part(kit.geo('mir-stand', standGeo));
    this.solid(new THREE.CylinderGeometry(0.75, 1.1, 2.6, 9).translate(0, 1.3, 0));
    this.disc = this.part(kit.geo('mir-disc', mirrorGeo), 'std', { y: EYE });
    this.glass = this.part(kit.geo('mir-glass', glassGeo), 'glow', { y: EYE });
    this.a = this.angle;
    this.cool = 0;
    this.sq = new Spring(160, 6);
    this.pose();
  }
  /** 지도에는 지금 돌려야 할 거울만 보인다 */
  get mark() {
    const { done, list } = this.line;
    return !done && list.find((m) => m.k !== 0) === this ? MARK : null;
  }
  get angle() {
    return this.o.to - this.k * STEP;
  }
  pose() {
    this.disc.r.y = this.glass.r.y = this.a;
    this.disc.r.x = this.glass.r.x = this.sq.x * 0.4;
    this.disc.sync();
    this.glass.sync();
  }
  onContact(p) {
    if (this.kit.speed > 5) this.spin(p.game);
  }
  hit(el, game) {
    this.spin(game);
  }
  spin(game) {
    if (this.cool > 0 || this.line.done) return;
    this.cool = 0.6;
    this.k = (this.k + 7) % 8;
    this.sq.v = 3;
    game.audio.sfx('clack');
    this.kit.note(8 - this.k);
    this.kit.puff(this.aim, [0xfff3b0, 0xffffff], 8, { glow: 1.6 });
    this.line.check(game);
  }
  sim(dt, game) {
    this.cool -= dt;
    if (!this.line.done && this.flat(game.player.pos) < 5)
      this.tip(game, 'mirror', '거울을 콩 치면 돌아가! 빛을 다음 거울로 보내 봐.');
  }
  draw(dt) {
    const gap = Math.atan2(Math.sin(this.angle - this.a), Math.cos(this.angle - this.a));
    const move = Math.abs(gap) > 0.002;
    if (!this.sq.step(dt) && !move) return;
    this.a = damp(this.a, this.a + gap, 12, dt);
    this.pose();
    this.line.draw();
  }
}

/**
 * 빛의 길. source:[x,z] 빛나는 돌기둥, mirrors:[{x,z,start}], goal:[x,z] 태양 보석. 다 맞추면 onDone(game)
 */
export function lightPath(b, { source, mirrors, goal, onDone }) {
  const { kit } = b.toy;
  kit.boot();
  const y = (p) => b.heightAt(p[0], p[1]) + EYE;
  const spots = [source, ...mirrors.map((m) => [m.x, m.z]), goal];
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffd76a,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const geo = new THREE.CylinderGeometry(0.17, 0.17, 1, 8, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2);
  const beams = spots.slice(0, -1).map(() => {
    const m = new THREE.Mesh(geo, mat);
    m.renderOrder = 3;
    b.object(m, null, { cull: 130 });
    return m;
  });
  const line = {
    done: false,
    list: [],
    draw() {
      let lit = true;
      beams.forEach((m, i) => {
        m.visible = lit;
        if (!lit) return;
        const p = spots[i];
        const q = spots[i + 1];
        const node = i ? line.list[i - 1] : null;
        const full = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const hit = !node || node.k === 0;
        const a = node ? node.a : Math.atan2(q[0] - p[0], q[1] - p[1]);
        m.position.set(p[0], y(p), p[1]);
        m.rotation.set(hit ? -Math.atan2(y(q) - y(p), full) : 0, a, 0, 'YXZ');
        m.scale.z = hit ? full : 9;
        lit = hit;
      });
      return lit;
    },
    check(game) {
      if (!line.list.every((m) => m.k === 0)) return;
      line.done = true;
      for (const m of line.list) m.active = false;
      game.audio.sfx('star');
      onDone?.(game);
    },
  };
  line.list = mirrors.map((m, i) => {
    const next = spots[i + 2];
    const to = Math.atan2(next[0] - m.x, next[1] - m.z);
    return kit.add(new Mirror(kit, kit.at({ ...m, to }), line));
  });
  line.draw();
  return line;
}
