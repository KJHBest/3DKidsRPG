// 광장마다 다른 바닥 문양. 땅에 칠하는 대신 얇고 또렷한 판을 깔고, 밟은 조각은 빛나며 소리가 난다.
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { Steps } from '../castle/play/steps.js';
import { flatDisc, flatLine, flatRing, flatStar } from '../castle/model/inlay.js';

const { merge, extrude } = LP;
const TAU = Math.PI * 2;
const hyp = Math.hypot;
const T = 0.05;
/** 위에서 본 다각형 [[x,z],...] → 얇은 판(가운데가 원점) */
const slab = (pts, color) => extrude(pts.map(([x, z]) => [x, -z]), T, color, { jitter: 0.02 }).rotateX(-Math.PI / 2).translate(0, T / 2, 0);
const polar = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
/** 부채꼴 고리 조각 */
const sector = (r0, r1, a0, a1, color, n = 5) => {
  const pts = [];
  for (let i = 0; i <= n; i++) pts.push(polar(r1, a0 + ((a1 - a0) * i) / n));
  if (r0 < 0.05) pts.push([0, 0]);
  else for (let i = n; i >= 0; i--) pts.push(polar(r0, a0 + ((a1 - a0) * i) / n));
  return slab(pts, color);
};
/** 하트(뾰족한 끝이 원점, +x 쪽으로 벌어진다) */
const heart = (r, color, k = 1) => {
  const lobe = Array.from({ length: 9 }, (_, i) => {
    const t = -0.95 + (i / 8) * 2.9;
    return [(0.6 + Math.cos(t) * 0.38) * r, Math.max(0, 0.29 + Math.sin(t) * 0.33) * r * k];
  }).filter(([, z], i) => i === 0 || z > 0.02 * r);
  lobe[0][1] = 0;
  return slab([[0, 0], ...[...lobe].reverse(), ...lobe.slice(1).map(([x, z]) => [x, -z])], color);
};

/** 긴 삼각형을 반으로 거듭 잘라 땅의 굴곡을 따라갈 수 있게 한다 */
function dice(geo, max) {
  const src = geo.index ? geo.toNonIndexed() : geo;
  const [P, C] = [src.attributes.position, src.attributes.color];
  const out = [[], []];
  const at = (i) => [P.getX(i), P.getY(i), P.getZ(i), C.getX(i), C.getY(i), C.getZ(i)];
  const mid = (a, b) => a.map((v, k) => (v + b[k]) / 2);
  const far = (a, b) => hyp(a[0] - b[0], a[2] - b[2]);
  const cut = (a, b, c, n) => {
    const [ab, bc, ca] = [far(a, b), far(b, c), far(c, a)];
    const long = Math.max(ab, bc, ca);
    if (n > 9 || long < max) {
      for (const v of [a, b, c]) {
        out[0].push(v[0], v[1], v[2]);
        out[1].push(v[3], v[4], v[5]);
      }
      return;
    }
    const [p, q, r] = long === ab ? [a, b, c] : long === bc ? [b, c, a] : [c, a, b];
    const m = mid(p, q);
    cut(p, m, r, n + 1);
    cut(m, q, r, n + 1);
  };
  for (let i = 0; i < P.count; i += 3) {
    // 바닥을 보는 면과 얇은 옆면 중 바닥면은 보이지 않으니 버린다
    const [a, b, c] = [at(i), at(i + 1), at(i + 2)];
    const up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    if (up > -1e-6) cut(a, b, c, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out[0], 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(out[1], 3));
  g.computeVertexNormals();
  return g;
}

/** 판의 꼭짓점을 땅의 굴곡에 맞춘다. (x,z)는 판 가운데 */
function drape(b, raw, x, z, lift = 0.05) {
  const geo = dice(raw, 2);
  const y0 = b.heightAt(x, z);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + ((b.heightAt(x + p.getX(i), z + p.getZ(i)) ?? y0) - y0) + lift);
  geo.computeVertexNormals();
  return geo;
}

/** 문양 하나: base(움직이지 않는 바탕), pieces(밟으면 빛나는 조각: {geo, at:[dx,dz], c, inside(dx,dz)}) */
function plaque(b, x, z, { base, pieces, ...o }) {
  if (base) b.add(drape(b, base, x, z, 0.035).translate(x, b.heightAt(x, z), z), { collide: false, cast: false, far: true });
  const kit = b.toy.kit;
  const spots = pieces.map((p) => {
    const [dx, dz] = p.at ?? [0, 0];
    return {
      x: x + dx,
      z: z + dz,
      y: b.heightAt(x + dx, z + dz),
      c: p.c,
      geo: drape(b, p.geo, x + dx, z + dz, 0.06),
      inside: p.inside && ((px, pz) => p.inside(px - x, pz - z)),
    };
  });
  return kit.add(new Steps(kit, kit.at({ x, z, spots, sink: 0.02, off: 0xffffff, on: 0xffffff, hold: 4, size: 16, glow: 0.16, ...o })));
}
const ringPart = (r0, r1, n, i, rot = 0) => (dx, dz) => {
  const d = hyp(dx, dz);
  if (d < r0 || d > r1) return false;
  const a = (Math.atan2(dz, dx) - rot + TAU * 3) % TAU;
  return Math.floor((a / TAU) * n) === i;
};
const chime = (game, c, s, y = 1) =>
  game.particles.burst({ pos: { x: s.x, y: s.y + y, z: s.z }, colors: [c, 0xffffff], count: 12, speed: 3.4, up: 1.3, size: 0.24, gravity: -2, life: 1.1, glow: 1.5 });

/** 구름 목장: 네잎클로버와, 울타리로 이어지는 양 발자국 */
function ranch(b) {
  const leaf = [0x63d69a, 0x4cc48a, 0x63d69a, 0x4cc48a];
  plaque(b, 1, 136, {
    base: merge([
      flatRing(5.5, 5.9, 0xffe9a8, 40),
      ...[0.4, 0.6].map((a, i) => flatLine([0, 0], [Math.sin(a) * (5 - i), Math.cos(a) * (5 - i)], 0.26, 0x3aa876)),
    ]),
    pieces: leaf.map((c, i) => {
      const a = (i / 4) * TAU + Math.PI / 4;
      return {
        geo: merge([heart(4.9, c), heart(3.1, 0xc4f5d4, 0.8).translate(0.7, 0.02, 0)]).rotateY(-a),
        c: [0xffffb0, 0xb8ffd8, 0xffd8f0, 0xc8f0ff][i],
        inside: ringPart(0.4, 5, 4, i, 0),
      };
    }),
    tune: (i) => i * 2,
    hold: 6,
    all: { msg: '네잎클로버 완성! 행운이 와르르!', coins: 4 },
    touch: (game, s) => chime(game, 0xa8ffc8, s),
  });
  const hoof = () => {
    const toe = (s) => LP.cyl(0.2, 0.2, T, 9, 0x5a63a8).scale(0.72, 1, 1.25).translate(s * 0.17, 0, 0);
    return merge([toe(-1), toe(1)]);
  };
  const path = [];
  for (let i = 0; i < 5; i++) {
    const t = i / 10;
    const x = 7.6 + t * 15.5;
    const z = 133 - Math.sin(t * Math.PI) * 2 + t * 1.4 + (i % 2 ? 0.45 : -0.45);
    path.push([x, z]);
  }
  plaque(b, 16, 132, {
    pieces: path.map(([x, z], i) => ({ geo: merge([hoof(), hoof().translate(0.9, 0, 0.12)]).rotateY(Math.PI / 2), at: [x - 16, z - 132], c: i % 2 ? 0xffe27a : 0xff9fd0 })),
    r: 0.7,
    hold: 3,
    size: 12,
    tune: (i) => i,
    tip: '양 발자국이야! 따라가면 울타리가 나와.',
    tipKey: 'hoof',
  });
}

/** 별 마을: 다섯 갈래 나침반 별 */
function village(b) {
  const cols = [0xffc83c, 0xff9f5a, 0xff8fa8, 0x9f9cf0, 0x5fc0e8];
  const pieces = cols.map((c, i) => {
    const a = (i / 5) * TAU - Math.PI / 2;
    const lite = new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.42).getHex();
    const [tip, l, r, il, ir] = [polar(17.2, a), polar(8.4, a - TAU / 10), polar(8.4, a + TAU / 10), polar(5, a - TAU / 10), polar(5, a + TAU / 10)];
    const m = polar(5, a);
    return {
      geo: merge([slab([m, tip, l, il], c), slab([m, ir, r, tip], lite)]),
      c: 0xffffff,
      inside: ringPart(5, 17.4, 5, 0, a - TAU / 10),
    };
  });
  const mid = cols.map((_, i) => {
    const a = ((i + 0.5) / 5) * TAU - Math.PI / 2;
    const [x, z] = polar(13.6, a);
    return { geo: merge([flatDisc(1.7, 0xffb64c, 20), flatStar(1.35, 0xfff0c0).translate(0, 0.03, 0)]).rotateY(-a - Math.PI / 2), at: [x, z], c: 0xffffff, inside: (dx, dz) => hyp(dx - x, dz - z) < 1.9 };
  });
  plaque(b, 0, 30, {
    base: merge([flatRing(17.9, 18.3, 0xffb64c, 60), flatRing(4.6, 5, 0xffb64c, 40)]),
    pieces: [...pieces, ...mid],
    size: 20,
    hold: 8,
    tune: (i) => (i < 5 ? i * 2 : i * 2 - 9),
    tip: '별 조각을 하나씩 밟아 봐! 큰 별이 반짝반짝!',
    tipKey: 'bigstar',
    all: { msg: '큰 별이 다 켜졌어! 반짝반짝!', coins: 8 },
    touch: (game, s) => chime(game, 0xffe27a, { ...s, x: s.x * 0.1 + game.player.pos.x * 0.9, z: s.z * 0.1 + game.player.pos.z * 0.9 }),
  });
}

/** 음악 행성: 빙글빙글 도는 음표 레코드 */
function music(b) {
  const note = (c) =>
    merge([
      LP.cyl(0.42, 0.42, T, 12, c).scale(1.25, 1, 0.9).translate(-0.3, 0, 0.7),
      slab([[0.05, -1.1], [0.22, -1.1], [0.22, 0.7], [0.05, 0.7]], c),
      slab([[0.22, -1.1], [0.9, -0.55], [0.75, -0.2], [0.22, -0.65]], c),
    ]);
  const cols = [0xff6f8c, 0xff9f45, 0xffd23c, 0x58cf80, 0x46b8ee, 0x7a86f4, 0xb676f0, 0xff7ac8];
  plaque(b, -122, 84, {
    base: merge([
      flatRing(4.6, 11, 0x6a5cc0, 64),
      ...[5.6, 6.4, 10.1].map((r) => flatRing(r, r + 0.16, 0x9c90e6, 60).translate(0, 0.015, 0)),
      flatRing(10.7, 11.1, 0xffcf5e, 64).translate(0, 0.02, 0),
    ]),
    pieces: cols.map((c, i) => {
      const a = (i / 8) * TAU;
      const [dx, dz] = polar(8.3, a);
      return { geo: merge([flatDisc(1.45, 0xfff0d8), note(c).scale(1.05, 1, 1.05).translate(-0.1, 0.03, 0.1)]).rotateY(-a - Math.PI / 2), at: [dx, dz], c: 0xffffff };
    }),
    r: 1.35,
    hold: 5,
    tune: (i) => i,
    touch: (game, s) => chime(game, cols[s.i], s),
    all: { msg: '도레미파솔라시도! 레코드가 노래해!', coins: 5 },
  });
}

/** 유리 정원: 색이 옆으로 번지는 스테인드글라스 꽃창 */
function glass(b) {
  const lead = 0x3a4f9a;
  const pale = 0xe2f2f4;
  const vivid = [0xff5f9c, 0xffa23c, 0xffe04a, 0x5fdc78, 0x3cc8f0, 0x5a78ff, 0xa65cff, 0xff62dc];
  const N = 8;
  const pieces = [{ geo: flatDisc(1.7, pale, 16), c: 0xfff0a0, inside: (x, z) => hyp(x, z) < 1.7 }];
  for (let i = 0; i < N; i++) {
    const [a0, a1] = [(i / N) * TAU + 0.035, ((i + 1) / N) * TAU - 0.035];
    pieces.push({ geo: sector(1.95, 5.1, a0, a1, pale), c: vivid[i], inside: ringPart(1.7, 5.2, N, i) });
  }
  for (let i = 0; i < N; i++) {
    const rot = TAU / 16;
    const mid = ((i + 0.5) / N) * TAU + rot;
    const w = TAU / 16 - 0.02;
    const pts = [];
    for (let k = 0; k <= 8; k++) {
      const u = k / 8;
      pts.push(polar(5.45 + Math.sin(u * Math.PI) ** 0.7 * 3.5, mid - w + 2 * w * u));
    }
    pieces.push({ geo: slab(pts, pale), c: vivid[(i * 3 + 1) % 8], inside: ringPart(5.2, 9.2, N, i, rot) });
  }
  const spread = (game, toy, i, n) => {
    const next = i === 0 ? [1, 3, 5, 7] : i <= N ? [((i - 1 + 1) % N) + 1, ((i - 1 + N - 1) % N) + 1, i + N] : [((i - N - 1 + 1) % N) + N + 1, ((i - N - 1 + N - 1) % N) + N + 1];
    for (const j of next)
      game.after(0.16, () => {
        const s = toy.spots[j];
        if (s.lit > 0.5) return;
        s.lit = 3.5 - n;
        if (n < 2) spread(game, toy, j, n + 1);
      });
  };
  plaque(b, -113, -40, {
    glow: 0.4,
    base: flatDisc(9.4, lead, 48),
    pieces,
    hold: 4.5,
    tune: (i) => i % 8,
    touch: (game, s, i, toy) => {
      chime(game, s.c, { x: game.player.pos.x, y: s.y, z: game.player.pos.z });
      spread(game, toy, i, 0);
    },
    tip: '유리 조각을 밟으면 색이 퍼져 나가!',
    tipKey: 'glassrose',
  });
}

/** 천문대: 진짜 밤하늘의 별자리(북두칠성과 카시오페이아) */
function observatory(b) {
  const dipper = [
    [-8.6, 6.6],
    [-6.2, 8.2],
    [-4, 7.4],
    [-1.6, 6.4],
    [-1.2, 3.6],
    [2.8, 3],
    [3.8, 6],
  ];
  const cassi = [
    [-6.2, -5.6],
    [-3.6, -8.4],
    [-0.2, -6.8],
    [3, -9.4],
    [6, -6.2],
  ];
  const links = (p, more = []) => [...p.slice(1).map((q, i) => [p[i], q]), ...more].map(([u, v]) => flatLine(u, v, 0.14, 0xa8b4ff).translate(0, 0.015, 0));
  const dots = [];
  const R = LP.rng(5);
  for (let i = 0; i < 46; i++) {
    const [x, z] = polar(Math.sqrt(R()) * 10.6, R() * TAU);
    dots.push(flatStar(0.12 + R() * 0.12, 0xdfe6ff, 0.4, 4).translate(x, 0.012, z));
  }
  const make = (list, big) => list.map(([x, z], i) => ({ geo: flatStar(big, i % 2 ? 0xffe9a8 : 0xffd45a, 0.46), at: [x, z], c: 0xffffff }));
  plaque(b, 0, -114, {
    base: merge([flatDisc(11.4, 0x29327e, 48), flatRing(10.9, 11.4, 0xffc24e, 60).translate(0, 0.02, 0), ...dots, ...links(dipper, [[dipper[6], dipper[3]]]), ...links(cassi)]),
    pieces: make(dipper, 0.85),
    r: 0.8,
    hold: 0,
    tune: (i) => i + 2,
    tip: '국자 모양 별 일곱 개! 북두칠성이야. 다 밟아 볼까?',
    tipKey: 'dipper',
    all: { msg: '북두칠성이 반짝! 하늘의 국자야!', coins: 6 },
    touch: (game, s) => chime(game, 0xffe27a, s),
  });
  plaque(b, 0, -114, { pieces: make(cassi, 0.8), r: 0.8, hold: 0, tune: (i) => i * 2 + 1, all: { msg: '카시오페이아도 켜졌어! 의자 모양 별자리야.', coins: 5 }, touch: (game, s) => chime(game, 0xbfd0ff, s) });
}

/** 사탕 비행장: 딸기 우유와 바닐라가 도는 막대사탕 소용돌이 */
function candy(b) {
  const N = 10;
  const cols = [0xff8fa8, 0xfbd9a4];
  const lite = [0xffe0ea, 0xfff0a8];
  const twist = (r) => ((r - 3) / 7.4) * 1.15;
  const arm = (i) => {
    const pts = [];
    for (let k = 0; k <= 7; k++) {
      const r = 3 + (k / 7) * 7.4;
      pts.push(polar(r, (i / N) * TAU + twist(r)));
    }
    for (let k = 7; k >= 0; k--) {
      const r = 3 + (k / 7) * 7.4;
      pts.push(polar(r, ((i + 1) / N) * TAU + twist(r)));
    }
    return slab(pts, cols[i % 2]);
  };
  const inside = (i) => (dx, dz) => {
    const r = hyp(dx, dz);
    if (r < 3 || r > 10.4) return false;
    const a = (Math.atan2(dz, dx) - twist(r) + TAU * 4) % TAU;
    return Math.floor((a / TAU) * N) === i;
  };
  const outer = Array.from({ length: 28 }, (_, i) => sector(11.2, 14.4, (i / 28) * TAU, ((i + 1) / 28) * TAU, i % 2 ? 0xffc4d0 : 0xf6d9a8, 2));
  const R = LP.rng(12);
  const sprinkle = Array.from({ length: 26 }, (_, i) => {
    const [x, z] = polar(1.7 + (i % 3) * 0.42, (i / 26) * TAU);
    return LP.box(0.12, 0.08, 0.36, [0xffffff, 0x8fd8ff, 0xffe27a, 0xa8ecc0][i % 4]).rotateY(R() * 3).translate(x, 0.02, z);
  });
  plaque(b, 95, -145, {
    base: merge([flatRing(10.4, 11.2, 0xf0708c, 60), ...outer, flatRing(1.2, 3, 0xf0708c, 40), ...sprinkle, flatRing(14.4, 14.8, 0xf0708c, 60)]),
    pieces: Array.from({ length: N }, (_, i) => ({ geo: arm(i), c: lite[i % 2], inside: inside(i) })),
    hold: 5,
    tune: (i) => i,
    tip: '빙글빙글 사탕 바닥! 밟으면 소리가 나.',
    tipKey: 'swirl',
    all: { msg: '사탕이 다 켜졌어! 달콤해!', coins: 5 },
    touch: (game, s) => chime(game, s.i % 2 ? 0xffe27a : 0xff9fb8, { x: game.player.pos.x, y: s.y, z: game.player.pos.z }),
  });
}

/** 소원의 나무: 다섯 장 하트 꽃잎 */
function wish(b) {
  const cols = [0xff9fb4, 0xffb48a, 0xffcf78, 0xf4a0d0, 0xc8a4f0];
  plaque(b, 0, -170, {
    base: merge([flatRing(8.3, 8.7, 0xff9f8a, 48), flatDisc(1.2, 0xffd45a, 14)]),
    pieces: cols.map((c, i) => {
      const a = (i / 5) * TAU - Math.PI / 2;
      return {
        geo: merge([heart(7.4, c, 0.8).translate(0.7, 0, 0), heart(4.4, 0xffe6c0, 0.8).translate(2.1, 0.02, 0)]).rotateY(-a),
        c: 0xffffff,
        inside: ringPart(1, 8.2, 5, i, a - TAU / 10),
      };
    }),
    hold: 7,
    tune: (i) => i * 2 + 1,
    all: { msg: '소원꽃이 활짝! 소원이 이루어질 거야!', coins: 5 },
    touch: (game, s) => {
      for (let k = 0; k < 3; k++)
        game.after(k * 0.12, () => game.particles.burst({ pos: { x: game.player.pos.x, y: s.y + 0.6, z: game.player.pos.z }, colors: [cols[s.i], 0xfff0e2], count: 9, speed: 3, up: 1.6, size: 0.3, gravity: -1.2, life: 1.8 }));
    },
  });
}

export function zonePlaques(b) {
  b.toy.kit.boot();
  for (const make of [ranch, village, music, glass, observatory, candy, wish]) make(b);
}
