// 모든 구역을 한데 모은다. ctx = { b, k(소품 놓기), T(공용 장난감), X(이 월드만의 놀거리), ride }
import { play } from './play/index.js';
import { town, hilltop } from './zones/town.js';
import { maze } from './zones/maze.js';
import { drill } from './zones/drill.js';
import { stables } from './zones/stables.js';
import { lake } from './zones/lake.js';
import { courtyard } from './zones/courtyard.js';
import { wizard } from './zones/wizard.js';
import { painting } from './zones/painting.js';
import { ballroom } from './zones/ballroom.js';
import { rampart } from './zones/rampart.js';
import { hill } from './zones/hill.js';
import { roadCoins } from './coins.js';
import { dragon } from './zones/dragon.js';

const ZONES = [town, hilltop, maze, drill, stables, lake, courtyard, wizard, painting, ballroom, rampart, hill, dragon];

export function buildZones(b, k) {
  const ctx = { b, k, T: b.toy, X: play(b), ride: b.ride };
  b.quest({ id: 'ride', title: '놀이기구 4개 타기', need: 4, reward: 20, icon: 'ride' });
  b.quest({ id: 'baby', title: '아기 슬라임 5마리 찾기', need: 5, reward: 25, icon: 'baby' });
  b.quest({ id: 'rose', title: '잠자는 장미 5송이 깨우기', need: 5, reward: 15, icon: 'flower' });
  b.quest({ id: 'ball', title: '무도회 춤과 음악 2가지', need: 2, reward: 20, icon: 'music' });
  b.quest({ id: 'magic', title: '마법 배우기 3가지', need: 3, reward: 20, icon: 'sparkle' });
  b.quest({ id: 'cannon', title: '구름 대포와 불꽃놀이', need: 2, reward: 20, icon: 'target' });
  b.quest({ id: 'knight', title: '꼬마 기사 훈련 4가지', need: 4, reward: 20, icon: 'target' });
  for (const zone of ZONES) zone(ctx);
  roadCoins(b);
}
