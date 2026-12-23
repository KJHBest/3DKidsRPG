// 미니게임에 얹는 덤: 섞인 덤불 모양, 박치기 시범
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';

/** 숨바꼭질 덤불 모양을 섞는다. looks 의 null 은 원래 덤불 */
export function mixBushes(game, looks) {
  game.bushes.forEach((q, i) => {
    const geo = looks[i % looks.length];
    if (!geo) return;
    q.part.show(false);
    q.part = game.part(geo);
    q.part.world = true;
  });
}

/** 시작 신호 동안 노란 꼬마 슬라임이 과녁으로 폴짝 뛰어가 콩! 부딪히는 시범을 보여 준다 */
export function headbuttDemo(b, game) {
  const body = LP.merge([
    LP.paint(new THREE.SphereGeometry(0.6, 10, 7).scale(1, 0.86, 1).translate(0, 0.5, 0), 0xffd23d, { top: 0xfff2a0, topMix: 0.6 }),
    ...[-0.2, 0.2].map((x) => LP.place(LP.ico(0.09, 1, 0x3a2f5c), { x, y: 0.62, z: 0.52 })),
  ]);
  const m = b.mesh(body);
  m.visible = false;
  b.scene.add(m);
  let t = -1;
  let hit = 0;
  const from = new THREE.Vector3();
  const to = new THREE.Vector3();
  const HOP = 0.95;
  const next = () => {
    const s = game.spots[hit % 2 ? 1 : 0];
    from.copy(hit ? m.position : game.pos);
    to.copy(s.aim).setY(s.aim.y - 0.5);
  };
  b.entity({
    cull: false,
    step(dt, g) {
      if (game.state === 'count' && t < 0) {
        t = 0;
        hit = 0;
        next();
        m.visible = true;
        g.hint('headbutt', '과녁에 몸을 콩! 부딪히면 1점이야!');
      }
      if (t < 0) return;
      t += dt / HOP;
      const k = Math.min(1, t);
      m.position.lerpVectors(from, to, k);
      m.position.y += Math.abs(Math.sin(k * Math.PI * 2)) * 1.2;
      m.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
      const sq = 1 + Math.sin(k * Math.PI * 4) * 0.14;
      m.scale.set(1 / sq, sq, 1 / sq);
      if (k < 1) return;
      g.audio.sfx('bump');
      g.particles.burst({ pos: to, colors: [0xffe066, 0xffffff, 0xff8a66], count: 14, speed: 6, size: 0.18, life: 0.5, glow: 1.5 });
      game.spots[hit % 2 ? 1 : 0].spin = 20;
      hit++;
      t = 0;
      if (hit < 3 && game.state !== 'idle') return next();
      t = -1;
      m.visible = false;
      g.particles.burst({ pos: m.position, colors: [0xfff2a0, 0xffffff], count: 16, speed: 4, size: 0.2, life: 0.6 });
    },
  });
}

/** 볼링을 세 판으로 늘린다. 한 판이라도 다 쓰러뜨렸으면 그다음에 놓쳐도 이긴 것으로 친다 */
export function threeFrames(game, rounds = 3) {
  const begin = game.begin;
  const play = game.play;
  let round = 1;
  game.begin = function (...a) {
    round = 1;
    return begin.apply(this, a);
  };
  game.play = function (dt, g) {
    const r = play.call(this, dt, g);
    if (!r) return r;
    if (r !== 'win') return round > 1 ? 'win' : r;
    if (round >= rounds) return r;
    round++;
    g.toast(round === rounds ? '우아! 마지막 판이야!' : '몽땅 쓰러졌다! 한 판 더!');
    g.audio.sfx('win');
    g.particles.burst({ pos: this.pos, colors: [0xffd23d, 0xff8fb0, 0x7ff0e0], count: 40, speed: 8, up: 0.8, size: 0.24, life: 1.1, glow: 1.3 });
    this._rack();
    this.ball.reset(true);
    this.thrown = 0;
    this.live = 0;
    this.score = 0;
    return null;
  };
}
