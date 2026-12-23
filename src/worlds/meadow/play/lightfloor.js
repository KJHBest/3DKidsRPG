// 밟으면 켜지는 빛 바닥: 칸을 밟을 때마다 소리와 함께 물결처럼 번지고, 많이 켜면 잔치가 열린다
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { getMat } from '../../../gfx/materials.js';

const SCALE = [0, 2, 4, 7, 9, 12, 14];
const HOLD = 7; // 켜진 칸이 꺼지기까지(초)

/** 육각 칸 (납작하게 눕힌 별 모양도 된다) */
function hexTile(size) {
  return LP.merge([
    LP.place(LP.cyl(size * 0.8, size * 0.88, 0.1, 6, 0xb4b4c4, { jitter: 0 }), {}),
    LP.place(LP.cyl(size * 0.56, size * 0.56, 0.02, 6, 0xffffff, { jitter: 0 }), { y: 0.1 }),
  ]);
}

/**
 * o:{x,z,y?, r, size(칸 반지름 0.8), dark(꺼진 색), colors(켜진 색들), need(잔치까지 켤 칸 수), skip(x,z)=>bool, geo, coins, hint, onParty(game, first)}
 * 드로우콜 하나. 돌려주는 값의 lit() 은 지금 켜진 칸 수
 */
export function lightFloor(b, o) {
  const size = o.size ?? 0.8;
  const y = o.y ?? b.heightAt(o.x, o.z);
  const tiles = [];
  const dx = size * Math.sqrt(3);
  const dz = size * 1.5;
  const n = Math.ceil(o.r / dz);
  for (let j = -n; j <= n; j++) {
    for (let i = -n; i <= n; i++) {
      const x = (i + (j & 1) / 2) * dx;
      const z = j * dz;
      if (Math.hypot(x, z) > o.r || o.skip?.(o.x + x, o.z + z)) continue;
      tiles.push({ x: o.x + x, z: o.z + z, d: Math.hypot(x, z), lit: 0, wait: -1, hue: 0, pop: 0 });
    }
  }
  const im = new THREE.InstancedMesh(o.geo ?? hexTile(size), getMat('glow'), tiles.length);
  const m4 = new THREE.Matrix4();
  const at = new THREE.Vector3();
  const flat = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const color = new THREE.Color();
  const dark = new THREE.Color(o.dark ?? 0x4a52b8);
  const dim = new THREE.Color(o.dim ?? 0x7d86ea);
  const lamps = (o.colors ?? [0x5fe0ff, 0x8f8bff, 0xff8fd0, 0xffd86a, 0x7df0a8]).map((c) => new THREE.Color(c));
  im.position.set(o.x, y, o.z);
  tiles.forEach((t, i) => im.setMatrixAt(i, m4.makeTranslation(t.x - o.x, 0, t.z - o.z)));
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  let here = -1;
  let step = 0;
  let party = 0;
  let first = true;
  let away = 0;
  const count = () => tiles.reduce((a, t) => a + (t.lit > 0 ? 1 : 0), 0);

  const press = (game, i) => {
    const t = tiles[i];
    step++;
    t.lit = HOLD;
    t.pop = 1;
    t.hue = Math.floor(step / 3) % lamps.length;
    game.audio.sfx('note', { n: SCALE[step % SCALE.length], v: 0.55 });
    game.particles.burst({ pos: at.set(t.x, y + 0.2, t.z), color: lamps[t.hue].getHex(), count: 6, speed: 3, up: 0.9, size: 0.12, glow: 1.8, life: 0.7, gravity: -5 });
    // 옆 칸으로 번지는 물결
    for (const q of tiles) {
      const d = Math.hypot(q.x - t.x, q.z - t.z);
      if (d > 0.1 && d < size * 3.6 && q.lit < 1) {
        q.wait = d * 0.09;
        q.next = t.hue;
      }
    }
    if (o.hint && first) game.hint('lightfloor', o.hint);
    if (!party && count() >= o.need) {
      party = 6;
      game.audio.sfx('solve');
      for (let k = 0; k < 7; k++) {
        game.after(k * 0.35, () => {
          const q = tiles[(k * 23 + 5) % tiles.length];
          game.audio.sfx('note', { n: SCALE[k % SCALE.length] + 3 });
          game.particles.burst({ pos: at.set(q.x, y + 2 + (k % 3), q.z), colors: o.colors ?? [0x5fe0ff, 0xff8fd0, 0xffd86a], count: 26, speed: 7, size: 0.18, glow: 2, life: 1.2, gravity: -5 });
        });
      }
      if (first) {
        b.toy.kit.boot();
        b.toy.kit.coins(at.set(o.x, y + 1.5, o.z), o.coins ?? 8);
        game.toast(o.done ?? '반짝반짝! 빛 잔치가 열렸어!');
      }
      o.onParty?.(game, first);
      first = false;
    }
  };

  b.object(
    im,
    (dt, t, game) => {
      const p = game.player;
      const near = Math.hypot(p.pos.x - o.x, p.pos.z - o.z) < o.r + 1 && Math.abs(p.pos.y - p.radius - y) < 0.7;
      let on = -1;
      if (near && p.state === 'play' && !p.mounted) {
        let best = size * 1.05;
        tiles.forEach((q, i) => {
          const d = Math.hypot(q.x - p.pos.x, q.z - p.pos.z);
          if (d < best) {
            best = d;
            on = i;
          }
        });
      }
      if (on >= 0 && on !== here) press(game, on);
      here = on;
      party = Math.max(0, party - dt);
      // 아무도 없으면 가끔 저 혼자 물결이 퍼져 나가 눈길을 끈다
      away = near ? 0 : away + dt;
      tiles.forEach((q, i) => {
        if (q.wait >= 0 && (q.wait -= dt) < 0) {
          q.lit = Math.max(q.lit, HOLD * 0.55);
          q.hue = q.next;
          q.pop = 0.6;
          q.wait = -1;
        }
        q.lit = Math.max(0, q.lit - dt);
        q.pop *= Math.exp(-dt * 6);
        const wave = Math.max(0, Math.sin(t * 1.6 - q.d * 0.8)) ** 6;
        let k = Math.min(1, q.lit / 1.4);
        let hue = q.hue;
        if (party > 0) {
          k = 1;
          hue = (Math.floor(t * 5 + q.d * 0.7) % lamps.length + lamps.length) % lamps.length;
        }
        color.copy(dark).lerp(dim, wave).lerp(lamps[hue], Math.max(k * 0.9, away > 3 ? wave * 0.4 : 0));
        im.setColorAt(i, color);
        im.setMatrixAt(i, m4.compose(at.set(q.x - o.x, q.pop * 0.12 - 0.03, q.z - o.z), flat, s.setScalar(1 + q.pop * 0.08)));
      });
      im.instanceColor.needsUpdate = true;
      im.instanceMatrix.needsUpdate = true;
    },
    { cull: 95 },
  );
  return { lit: count, tiles };
}
