// 안개 골짜기: 다리 아래 숨은 버섯 골짜기. 통통 버섯을 밟고 올라온다
import * as LP from '../../gfx/lowpoly.js';
import { bridge, groves } from './decor.js';
import { boulders } from './trees.js';
import { GULLY } from './layout.js';

const { merge, cyl, ico } = LP;
const wind = (x) => GULLY.z + Math.sin(x * 0.07) * 3;

const glowcap = (c, h = 1.4) => ({
  std: cyl(0.16 * h, 0.24 * h, h, 6, 0xe8dcff),
  glow: merge([
    ico(0.62 * h, 1, c)
      .scale(1, 0.55, 1)
      .translate(0, h, 0),
    ...[0, 2.1, 4.2].map((a) => ico(0.1 * h, 0, 0xffffff).translate(Math.sin(a) * 0.38 * h, h * 1.26, Math.cos(a) * 0.38 * h)),
  ]),
});

export function buildGully(b) {
  const T = b.toy;
  const at = bridge(b, [-100, -22], [-100, -52], { w: 6, h: 2.2, colors: [0xd8b8f0, 0xfff1de], rail: 0x5b4aa8 });
  for (let i = 1; i < 6; i++) b.coin(...at(i / 6));
  const R = LP.rng(23);
  for (const [k, c] of [0x8fffe0, 0xff9fe8, 0xa8c4ff].entries()) {
    const g = glowcap(c);
    const pts = [];
    for (let i = 0; i < 13; i++) {
      const x = -140 + i * 5.6 + R.range(-1.5, 1.5) + k * 1.7;
      const s = R() < 0.5 ? -1 : 1;
      if (Math.abs(x + 100) < 4.5) continue;
      pts.push({ x, z: wind(x) + s * R.range(4.6, 7.5), s: R.range(0.6, 1.9), ry: R() * 6 });
    }
    b.scatter(g.std, pts);
    b.scatter(g.glow, pts, { mat: 'softglow' });
  }
  b.scatter(
    boulders({ s: 1.4, color: 0x9c84cc, top: 0xd8b8ee, seed: 21 }),
    [-136, -124, -112, -90, -78].map((x, i) => ({ x, z: wind(x) + (i % 2 ? 6.4 : -6.4), ry: i * 2, s: 0.8 + (i % 3) * 0.3 })),
    { cast: true },
  );
  b.bounce({ x: -112, z: wind(-112) + 3, power: 19 });
  b.bounce({ x: -88, z: wind(-88) - 3, power: 19 });
  T.baby({ x: -137, z: wind(-137), color: 0x8ce8c4, hat: 0 });
  b.sign({ x: -95.4, z: -19.6, ry: -0.3, text: '다리 밑 골짜기에서 삐약 소리가 나!', icon: 'baby' });
  T.many(
    'critter',
    [
      [-120, wind(-120)],
      [-84, wind(-84)],
    ],
    { kind: 'frog', range: 5 },
  );
  T.many(
    'crate',
    [
      [-129, wind(-129) + 2],
      [-127.6, wind(-128) + 1],
    ],
    { look: 'crystal' },
  );
  b.enemy({ x: -106, z: wind(-106), range: 4 });
  b.chest({ x: -100, z: wind(-100), ry: 0.4, coins: 12 });
  for (let x = -134; x < -76; x += 6) b.coin(x, null, wind(x));
  b.updraft({ x: -118, z: wind(-118) - 1, r: 2.4, h: 11 });
  b.enemy({ x: 24, z: -98, range: 4 });
  b.enemy({ x: -60, z: -78, range: 4 });
  b.enemy({ x: 34, z: 96, range: 3 });
  groves(
    b,
    'flower2',
    [
      [-116, -26, 7, 7],
      [-84, -48, 7, 7],
    ],
    { gap: 1.6 },
  );
}
