// 이 월드에만 있는 놀거리. play(b).quintain({x,z}) 처럼 b.toy 와 똑같이 놓는다
import { Quintain } from './quintain.js';
import { Rosebud, RoseCage } from './roses.js';
import { BookStairs } from './books.js';
import { Painting } from './painting.js';
import { Waltz } from './waltz.js';
import { CloudCannon } from './cloudcannon.js';
import { MountRace } from './mountrace.js';
import { Steps } from './steps.js';
import { Keg } from './keg.js';
import { ColorLand } from './colorland.js';
import { Greeters } from './greeters.js';

const KINDS = {
  quintain: Quintain,
  rosebud: Rosebud,
  roseCage: RoseCage,
  bookStairs: BookStairs,
  painting: Painting,
  waltz: Waltz,
  cloudCannon: CloudCannon,
  mountRace: MountRace,
  steps: Steps,
  keg: Keg,
  colorLand: ColorLand,
  greeters: Greeters,
};
export function play(b) {
  const { kit } = b.toy;
  const out = {};
  for (const [name, Cls] of Object.entries(KINDS)) {
    out[name] = (o) => {
      kit.boot();
      return kit.add(new Cls(kit, kit.at(o)));
    };
  }
  return out;
}
