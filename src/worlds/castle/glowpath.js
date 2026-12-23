// 길을 따라 켜지는 것들: 마법사 숲의 빛버섯 길·룬 돌·물약 웅덩이, 언덕의 은하수 별꽃, 미끄럼틀 옆 불빛
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import * as P from './parts.js';
import { GALAXY, HILL, STARSLIDE, TRAILS, galaxyR } from './layout.js';

const TAU = Math.PI * 2;

/** 길 양옆에 번갈아 선 빛버섯과 바닥 빛 웅덩이 */
export function shroomTrails(k) {
  const kinds = [P.glowShroom(0.8, 0x5fd0e0), P.glowShroom(0.62, 0xb07cf0), P.glowShroom(0.7, 0xf078b8)];
  const tone = [0x5fe0f0, 0xa880ff, 0xff8ad0];
  for (const pts of TRAILS) {
    const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const n = Math.round(c.getLength() / 2.7);
    for (let i = 0; i <= n; i++) {
      const p = c.getPointAt(i / n);
      const t = c.getTangentAt(i / n);
      const s = i % 2 ? 1 : -1;
      const x = p.x - t.z * s * 2.7;
      const z = p.z + t.x * s * 2.7;
      k.put(kinds[i % 3], { x, z, s: 1 + ((i * 7) % 4) * 0.12, ry: i }, { col: false });
      if (i % 3 === 1) k.pool(x, k.y(x, z) + 0.18, z, 3.2, tone[i % 3], 0.26);
    }
  }
}

/** 룬이 새겨진 둥근 돌 */
const RUNES = [
  [[-0.3, -0.4], [0, 0.4], [0.3, -0.4]],
  [[-0.3, 0.35], [0.3, 0.35], [-0.3, -0.35], [0.3, -0.35]],
  [[0, 0.45], [0.32, 0], [0, -0.45], [-0.32, 0], [0, 0.45]],
  [[-0.3, 0], [0, 0.4], [0.3, 0], [0, -0.4]],
];
const stone = (i) =>
  LP.merge([
    LP.cyl(0.95, 1.1, 0.28, 9, 0xb9aee8, { jitter: 0.05 }),
    P.flatRing(0.7, 0.84, 0xfff2c0, 18).translate(0, 0.3, 0),
    ...RUNES[i % 4].slice(1).map((q, j) => P.flatLine(RUNES[i % 4][j], q, 0.16, 0xfff2c0).translate(0, 0.31, 0)),
  ]);
export function runeRings(b, X) {
  const geos = RUNES.map((_, i) => stone(i));
  const rings = [
    [-121.5, -44.5, 0x7fe8ff, 6],
    [-141, -53.5, 0xffa8e8, 5],
    [-130.5, -80, 0xb8ff9a, 6],
  ];
  rings.forEach(([x, z, c, n], j) =>
    X.steps({
      x,
      z,
      hold: 0,
      off: 0xffffff,
      on: c,
      r: 0.95,
      sink: 0.12,
      tune: (i) => i * 2 + j,
      tip: '룬 돌을 밟으면 빛나! 한 바퀴 다 켜 보자.',
      tipKey: 'rune',
      spots: Array.from({ length: n }, (_, i) => {
        const a = (i / n) * TAU + j;
        const p = { x: x + Math.sin(a) * 3.1, z: z + Math.cos(a) * 3.1, ry: a, geo: geos[i % 4] };
        p.y = b.heightAt(p.x, p.z) + 0.02;
        return p;
      }),
      all: {
        msg: '룬 마법이 켜졌어! 반짝반짝!',
        coins: 6,
        fx: (game) => {
          for (let i = 0; i < 4; i++)
            game.after(i * 0.22, () =>
              game.particles.burst({ pos: { x, y: b.heightAt(x, z) + 1 + i * 1.5, z }, colors: [c, 0xffffff, 0xffe08a], count: 22, speed: 5, up: 1.4, size: 0.26, life: 1.2, glow: 1.8 }),
            );
        },
      },
    }),
  );
}

/** 보글보글 물약 웅덩이: 들어가면 퐁! 하고 높이 튀고 방울이 색색으로 난다 */
export function potions(b, k) {
  const spots = [
    [-131.4, -38.6, 2.6, 0x5fe8c0],
    [-114, -48, 1.9, 0xff9ae0],
    [-121, -91, 2.4, 0xffd86a],
    [-138.5, -82, 1.9, 0x8ab8ff],
  ];
  for (const [x, z, r, c] of spots) {
    const y = b.heightAt(x, z);
    const rim = Array.from({ length: 11 }, (_, i) => {
      const a = (i / 11) * TAU;
      return LP.rock(0.52, 0x8478c0, { seed: i, top: 0xc8bcf4 }).scale(1.1, 0.7, 1).translate(Math.sin(a) * r, 0.05, Math.cos(a) * r);
    });
    k.put(LP.merge(rim), { x, y, z }, { col: false });
    const top = b.mesh(LP.cyl(r, r, 0.12, 16, c, { jitter: 0.12 }), 'softglow', false);
    top.position.set(x, y + 0.14, z);
    b.object(top, (dt, t, g, o) => o.scale.set(1 + Math.sin(t * 2 + x) * 0.02, 1, 1 + Math.cos(t * 2 + x) * 0.02), { cull: 90 });
    k.pool(x, y + 0.24, z, r * 1.9, c, 0.2);
    let wait = 0;
    b.animate((dt, t, g) => {
      const p = g.player;
      const d = Math.hypot(p.pos.x - x, p.pos.z - z);
      if (d > 50) return;
      if (Math.random() < dt * 5) {
        const a = Math.random() * TAU;
        const q = Math.random() * r * 0.8;
        g.particles.burst({ pos: { x: x + Math.sin(a) * q, y: y + 0.3, z: z + Math.cos(a) * q }, colors: [c, 0xffffff], count: 1, speed: 0.4, up: 2.4, size: 0.42, gravity: 1.2, life: 1.4, glow: 1.2 });
      }
      wait -= dt;
      if (wait > 0 || d > r * 0.85 || !p.onGround || p.state !== 'play' || Math.abs(p.pos.y - y) > 1.6) return;
      wait = 0.6;
      p.launch(17);
      p.model.emote?.('happy');
      g.audio.sfx('bounce');
      g.particles.burst({ pos: { x, y: y + 0.6, z }, colors: [c, 0xffffff, 0xffe08a], count: 26, speed: 6, up: 1.5, size: 0.4, gravity: -5, life: 1.2, glow: 1.3 });
      g.hint?.('potion', '보글보글 물약! 밟으면 슝 튀어 올라!');
    });
  }
}

/** 은하수 꽃띠: 띠를 따라 촘촘히 핀 별꽃. 사이사이 불꽃 별꽃은 밟으면 작은 불꽃이 터진다 */
export function galaxyFlowers(b, X) {
  const R = LP.rng(63);
  const pale = [];
  const gold = [];
  const slope = (x, z) => Math.hypot(b.heightAt(x + 1, z) - b.heightAt(x - 1, z), b.heightAt(x, z + 1) - b.heightAt(x, z - 1)) / 2;
  const on = (r, a) => [HILL.x + Math.cos(a) * r, HILL.z + Math.sin(a) * r];
  GALAXY.forEach(([r, w], j) => {
    const n = 34 + j * 14;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + R.range(-0.05, 0.05);
      const [x, z] = on(galaxyR(r, a) + R.range(-w, w) * 0.8, a);
      const y = b.heightAt(x, z);
      if (z > -106 || y < 11 || slope(x, z) > 0.95) continue;
      (i % 3 ? pale : gold).push({ x, y, z, ry: R() * 6, s: R.range(1.3, 2.3) });
    }
  });
  b.scatter(LP.flower({ color: 0xffffff }), pale, { cast: false });
  b.scatter(LP.flower({ color: 0xffe68a }), gold, { cast: false });
  const pop = LP.merge([
    LP.cyl(0.75, 0.9, 0.16, 10, 0x5f86d8),
    ...Array.from({ length: 5 }, (_, i) =>
      LP.ico(0.4, 1, 0xffffff).scale(1.25, 0.35, 0.75).rotateY(-(i / 5) * TAU).translate(Math.cos((i / 5) * TAU) * 0.55, 0.24, Math.sin((i / 5) * TAU) * 0.55),
    ),
    LP.ico(0.3, 1, 0xffd84a).scale(1, 0.6, 1).translate(0, 0.34, 0),
  ]);
  const colors = [0xffd86a, 0xff9ad0, 0x8fe8ff, 0xd0b0ff];
  for (const [j, list] of [
    [0, [0.55, 1.5, 2.5, 3.6, 4.6, 5.5]],
    [1, [0.9, 1.75, 2.55, 3.3, 4.2, 5.2]],
    [2, [2.35, 2.75, 3.15, 3.55]],
  ]) {
    const [r] = GALAXY[j];
    const spots = list
      .map((a) => on(galaxyR(r, a), a))
      .filter(([x, z]) => slope(x, z) < 0.8 && z < -108)
      .map(([x, z]) => ({ x, z, y: b.heightAt(x, z) - 0.02 }));
    if (!spots.length) continue;
    const mid = spots.reduce((s, p) => ({ x: s.x + p.x / spots.length, z: s.z + p.z / spots.length }), { x: 0, z: 0 });
    X.steps({
      ...mid,
      spots,
      geo: pop,
      off: 0xe4ecff,
      on: colors,
      hold: 2.5,
      r: 0.95,
      sink: 0.1,
      tip: '별꽃을 밟으면 작은 불꽃이 펑!',
      tipKey: 'starpop',
      touch: (game, s) => {
        const y = s.y + 6.5;
        for (let i = 0; i < 3; i++) game.after(i * 0.09, () => game.particles.burst({ pos: { x: s.x, y: s.y + 1 + i * 2, z: s.z }, colors: [0xfff0c0], count: 4, speed: 0.8, size: 0.2, life: 0.5, glow: 2 }));
        game.after(0.34, () => {
          game.particles.burst({ pos: { x: s.x, y, z: s.z }, colors: [s.c, 0xffffff], count: 44, speed: 9, size: 0.3, gravity: -4, life: 1.2, glow: 2 });
          game.audio.sfx('firework');
        });
      },
    });
  }
}

/** 별빛 미끄럼틀 마지막 직선: 양옆 7.5m 밖에 낮은 등불, 별꽃, 불꽃 상자가 줄지어 빠르게 스쳐 간다 */
export function slideSide(b, k) {
  const c = new THREE.CatmullRomCurve3(STARSLIDE.map((p) => new THREE.Vector3(...p)));
  const flowers = [];
  const box = P.rocketPile();
  const n = 22;
  for (let i = 0; i < n; i++) {
    const u = 0.42 + (i / (n - 1)) * 0.56;
    const p = c.getPointAt(u);
    const t = c.getTangentAt(u).setY(0).normalize();
    for (const s of [-1, 1]) {
      const at = (q) => [p.x - t.z * s * q, p.z + t.x * s * q];
      const [x, z] = at(7.6);
      if (LP.distToPath(x, z, STARSLIDE.map((q) => [q[0], q[2]])).d < 7) continue;
      if (i % 2 === (s > 0 ? 0 : 1)) k.lamp(x, z, { h: 2.4 });
      else if (i % 4 === 1) k.put(box, { x, z, ry: i }, { col: false });
      for (let j = 0; j < 3; j++) {
        const [fx, fz] = at(7.2 + j * 0.9);
        flowers.push({ x: fx + j * 0.4, z: fz, y: b.heightAt(fx + j * 0.4, fz), ry: j + i, s: 1.8 + (j % 2) * 0.6 });
      }
    }
  }
  b.scatter(LP.flower({ color: 0xfff0a0 }), flowers, { cast: false });
}

/** 흘러내리는 물줄기 무늬(캔버스) */
function streams() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#7fc4ff';
  g.fillRect(0, 0, 64, 256);
  const R = LP.rng(4);
  for (let i = 0; i < 46; i++) {
    g.fillStyle = i % 3 ? '#d8f2ff' : '#a4d8ff';
    const [x, y, h] = [R() * 60, R() * 256, 40 + R() * 90];
    for (const dy of [0, -256]) g.fillRect(x, y + dy, 2 + (i % 4) * 1.6, h);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
/** 벼랑을 따라 떨어지는 작은 폭포들. 한 덩어리로 그린다 */
function falls(b, k, list, face) {
  const parts = [];
  const feet = [];
  for (const [x, top, z0, z1, w] of list) {
    const n = 8;
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const y = top + 0.1 - (i / n) * 8.4;
      const z = face(x, y, z0, z1);
      if (z == null) break;
      pts.push([y, Math.max(z + 0.55, (pts.at(-1)?.[1] ?? -1e9) + 0.02)]);
    }
    if (pts.length < 4) continue;
    const g = new THREE.PlaneGeometry(w, 1, 3, pts.length - 1);
    const p = g.attributes.position;
    for (let j = 0; j < pts.length; j++)
      for (let i = 0; i < 4; i++) {
        const q = j * 4 + i;
        p.setXYZ(q, x + p.getX(q) * (0.82 + 0.3 * (j / pts.length)), pts[j][0], pts[j][1] + (i % 3 ? 0.35 : 0));
      }
    parts.push(g.toNonIndexed());
    const [y, z] = pts.at(-1);
    feet.push([x, y, z, w]);
    for (const s of [-1, 1]) k.put(LP.rock(0.9, 0x6b67a8, { seed: s + 4, top: 0xb4b0ec }), { x: x + s * (w / 2 + 0.5), y: top - 0.1, z: pts[0][1] - 0.8 }, { col: false });
  }
  if (!parts.length) return;
  const map = streams();
  const m = new THREE.Mesh(LP.merge(parts), new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide }));
  m.material.color.setRGB(0.86, 0.9, 1);
  b.object(m, (dt, t) => map.offset.set(0, t * 0.55), { cull: 400 });
  b.animate((dt, t, g) => {
    for (const [x, y, z, w] of feet) {
      if (Math.random() > dt * 9 || Math.abs(g.player.pos.x - x) + Math.abs(g.player.pos.z - z) > 80) continue;
      g.particles.burst({ pos: { x: x + (Math.random() - 0.5) * w, y: y + 0.3, z: z + 0.5 }, colors: [0xffffff, 0xcfeaff], count: 3, speed: 1.6, up: 1, size: 0.5, gravity: -3, life: 0.9 });
    }
  });
}

/** 벼랑에 드리운 덩굴 꽃, 수정 띠, 작은 폭포 */
export function cliffDress(b, k) {
  const R = LP.rng(17);
  // 위는 넓게 우거지고 아래로 갈수록 가늘어지는 덩굴 다섯 가닥과 꽃송이
  const vine = (h, c, seed) => {
    const Q = LP.rng(seed);
    const parts = [];
    for (let j = -2; j <= 2; j++) {
      const len = h * (1 - Math.abs(j) * 0.2) * Q.range(0.7, 1.05);
      const n = Math.max(2, Math.round(len / 0.9));
      for (let i = 0; i < n; i++) {
        const w = 0.95 - (i / n) * 0.55;
        parts.push(LP.ico(w, 0, i % 2 ? 0x2f8f86 : 0x47ac96, { seed: i + j * 7, top: 0x9fe8c8 }).scale(1, 0.85, 0.42).translate(j * 1.05 + Math.sin(i * 1.3 + j) * 0.22, -i * 0.86 - Math.abs(j) * 0.3, 0.12));
        if (i > 0 && (i + j) % 3 === 0) parts.push(LP.ico(0.3, 0, c, { top: 0xffffff }).translate(j * 1.05 + 0.3, -i * 0.86, 0.5));
      }
    }
    return LP.merge(parts);
  };
  const vines = [vine(6.2, 0xff9ac8, 3), vine(4, 0xffe08a, 5), vine(5.2, 0xb8a0ff, 8)];
  /** 남쪽을 보는 벼랑에서 높이가 y 인 자리의 z */
  const face = (x, y, z0, z1) => {
    for (let z = z0; z < z1; z += 0.3) if (b.heightAt(x, z) < y) return z;
    return null;
  };
  const row = (x0, x1, step, top, z0, z1) => {
    for (let x = x0; x <= x1; x += step * R.range(0.75, 1.25)) {
      if (Math.abs(x) < 66) continue;
      const z = face(x, top, z0, z1);
      if (z == null) continue;
      const foot = face(x, top - 5.5, z0, z1);
      if (foot == null || foot - z > 5) continue;
      const i = Math.floor(R() * 4);
      if (i < 3) k.put(vines[i], { x, y: top + 0.3, z: z + 0.1, s: R.range(0.9, 1.35), ry: R.range(-0.2, 0.2), rx: -Math.atan2(foot - z, 5.5) }, { col: false, cast: false });
    }
  };
  falls(b, k, [[-122, MIDTOP, -30, 16, 4.2], [-84, MIDTOP, -30, 16, 2.6], [126, MIDTOP, -30, 16, 3.6], [148, HIGHTOP, -118, -84, 2.8]], face);
  row(-158, 158, 5.6, MIDTOP, -30, 16);
  row(-158, 158, 6.4, HIGHTOP, -118, -84);
}
const MIDTOP = 9.4;
const HIGHTOP = 17;
