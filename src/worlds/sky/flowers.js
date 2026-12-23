// 별 민들레 꽃무리: 키 큰 줄기 끝에 달린 솜털 공. 길과 놀이 자리를 피해 섬마다 다른 색으로 무리 지어 핀다.
import * as LP from '../../gfx/lowpoly.js';
import { ISLES } from './map.js';
import { offRoad } from './paint.js';

const { merge, cyl, ico, place } = LP;

/** 한 포기: 줄기 셋(또는 넷)과 솜털 공, 밑동의 둥근 잎 */
function tuft({ stem, puffs, seed }) {
  const R = LP.rng(seed);
  const parts = [];
  for (let i = 0; i < 4; i++) {
    const h = i ? R.range(0.9, 1.8) : 2.1;
    const lean = R.range(0.1, 0.34);
    const stalk = merge([
      cyl(0.035, 0.06, h, 4, stem),
      ico(i ? R.range(0.26, 0.36) : 0.44, i ? 0 : 1, puffs[i % puffs.length], { top: 0xffffff, topMix: 0.45 }).translate(0, h, 0),
    ]);
    parts.push(place(stalk, { rx: lean }).rotateY(i * 1.6 + seed));
  }
  for (let i = 0; i < 3; i++) {
    parts.push(place(ico(0.42, 0, stem), { x: Math.cos(i * 2.1) * 0.32, z: Math.sin(i * 2.1) * 0.32, sy: 0.5 }));
  }
  return merge(parts);
}

/** 놀이기구에서는 넉넉히, 다른 물건에서는 조금 떨어진 자리인지 */
function isFree(b, x, z) {
  if (!offRoad(x, z, 1.3)) return false;
  const rides = Object.values(b.level.rides ?? {});
  if (rides.some((r) => r.pads.some((p) => Math.hypot(p.p.x - x, p.p.z - z) < 7))) return false;
  return b.level.entities.every((e) => !e.pos || Math.hypot(e.pos.x - x, e.pos.z - z) > 3);
}

/** 무리 n개. 무리마다 큰 포기 하나를 가운데 두고 작은 포기가 둘러싼다 */
function meadow(b, isle, { n, seed, ...look }) {
  const R = LP.rng(seed);
  const spots = [];
  for (let tries = 0; tries < n * 14 && spots.length < n; tries++) {
    const a = R.range(0, Math.PI * 2);
    const d = Math.sqrt(R.range(0.06, 0.8));
    const [x, z] = [isle.x + Math.cos(a) * d * isle.rx, isle.z + Math.sin(a) * d * isle.rz];
    const apart = spots.every((s) => Math.hypot(s[0] - x, s[1] - z) > isle.rx * 0.2);
    if (apart && isFree(b, x, z)) spots.push([x, z]);
  }
  const pts = [];
  for (const [x, z] of spots) {
    const count = R.int(4, 7);
    for (let i = 0; i < count; i++) {
      const d = i ? R.range(1.1, 3) : 0;
      const p = { x: x + Math.cos(i * 2.4) * d, z: z + Math.sin(i * 2.4) * d, ry: i * 1.3 };
      const y = b.heightAt(p.x, p.z);
      if (y == null || Math.abs(y - (b.heightAt(x, z) ?? y)) > 1.5 || !offRoad(p.x, p.z, 0.4)) continue;
      pts.push({ ...p, y, s: i ? R.range(0.6, 1.05) : R.range(1.2, 1.55) });
    }
  }
  b.scatter(tuft({ ...look, seed }), pts, { far: 84 });
}

export function buildFlowers(b) {
  meadow(b, ISLES.ranch, { n: 15, seed: 11, stem: 0x35b890, puffs: [0xfff0c8, 0xffc4d0, 0xffffff] });
  meadow(b, ISLES.village, { n: 10, seed: 12, stem: 0x1f9c8c, puffs: [0xffe08a, 0xffffff, 0xffb4a4] });
  meadow(b, ISLES.glass, { n: 12, seed: 13, stem: 0x1f7f92, puffs: [0x8ff0ff, 0xffa8dc, 0xd0b4ff] });
  meadow(b, ISLES.observatory, { n: 12, seed: 14, stem: 0x3a50b4, puffs: [0xffe48c, 0xb4c8ff, 0xffffff] });
  meadow(b, ISLES.wish, { n: 9, seed: 15, stem: 0x8fb890, puffs: [0xffffff, 0xffb0c4, 0xffe6a0] });
}
