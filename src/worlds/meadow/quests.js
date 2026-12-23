// 할 일과 온 세상의 작은 생명
import * as FX from './fx.js';
import * as Things from './model/creatures.js';
import { LAKE } from './layout.js';

export function buildQuests(b) {
  b.quest({ id: 'ride', title: '놀이기구 5가지 타기', need: 5, reward: 40, icon: 'ride' });
  b.quest({ id: 'baby', title: '아기 슬라임 5마리 찾기', need: 5, reward: 40, icon: 'baby' });
  b.quest({ id: 'pollen', title: '꽃가루 5번 배달하기', need: 5, reward: 30, icon: 'flower' });
  b.quest({ id: 'sheep', title: '양 5마리 우리로 몰기', need: 5, reward: 30, icon: 'home' });
  b.quest({ id: 'carrot', title: '당근 8개 뽑기', need: 8, reward: 30, icon: 'leaf' });
  b.quest({ id: 'play', title: '미니게임 3가지 이기기', need: 3, reward: 40, icon: 'game' });
}

/** 하늘나무·폭포·꽃밭처럼 큰 것 앞에서 눕히는 카메라 각도 */
export function buildVistas(b) {
  FX.vistas(b, [
    [-16, 160, 16, 120, 0.24],
    [-12, 108, 12, 78, 0.28],
    [-124, 92, -52, 58, 0.3],
    [134, 60, 158, 10, 0.2],
    [-158, 46, -132, -20, 0.26],
    [24, 24, 76, -30, 0.28],
    [-30, -58, 34, -104, 0.3],
    [-80, -166, 80, -182, 0.24],
    [-40, -215, 40, -238, 0.14],
  ]);
}

export function buildLife(b) {
  const at = (x, z) => [x, b.heightAt(x, z), z];
  FX.butterflies(b, Things.butterfly(), [
    at(-6, 128),
    at(-12, 116),
    at(12, 84),
    at(-90, 66),
    at(-66, 74),
    at(-110, 76),
    at(60, 130),
    at(-40, 70),
    at(12, -100),
    at(-86, -90),
    at(-20, -170),
    at(8, -228),
  ]);
  FX.birds(b, Things.bird(), [10, 46, 60]);
  FX.birds(b, Things.bird(), [0, LAKE.y + 50, -220], 5);
}

/** 긴 레일은 온 세상에 걸쳐 있어 늘 그림자를 그린다. 가까이 있을 때만 그림자를 켠다 */
export function rideShadows(b) {
  const list = Object.values(b.level.rides ?? {}).map((ride) => {
    const casters = [];
    ride.g.traverse((o) => o.isMesh && o.castShadow && casters.push(o));
    const spots = ride.track?.P?.filter((_, i) => i % 6 === 0) ?? [ride.pos];
    return { casters, spots, on: true };
  });
  // 코인은 백 개도 넘게 보이니 그림자는 생략한다
  let coins = false;
  b.animate((dt, t, game) => {
    if (!coins && b.level.coins) {
      b.level.coins.mesh.castShadow = false;
      coins = true;
    }
    const p = game.player.pos;
    for (const r of list) {
      const on = r.spots.some((q) => (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < 34 * 34);
      if (on === r.on) continue;
      r.on = on;
      for (const m of r.casters) m.castShadow = on;
    }
  });
}
