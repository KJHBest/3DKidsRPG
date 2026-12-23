// 상호작용 소품·미니게임 키트. 월드의 build(b)에서 b.toy.xxx({x, z, ...}) 로 놓는다. 자세한 옵션: docs/TOYS.md
// y를 생략하면 땅 높이. 공통 옵션: ry, s(크기), coins, quest, link(신호 보낼 id), id(신호 받을 이름), onDone, hint, mark
import * as models from './toys/models.js';
import { Kit } from './toys/kit.js';
import { Breakable, Bush, IceBlock, Poke } from './toys/breakables.js';
import { Ball, GoalNet, Snowball } from './toys/balls.js';
import { Trampoline, Tiles, Drum, Bell } from './toys/music.js';
import { Button, Lever, SpinDisc, SpinBar, Fan, Pinwheel } from './toys/switches.js';
import { Lamp, Campfire, Firework, FlowerBed, FreezePond } from './toys/elements.js';
import { BubbleMaker, makeWarp, DanceFloor, PhotoSpot } from './toys/magic.js';
import { Critter, FishPond, Butterflies } from './toys/critters.js';
import { Baby, Nest } from './toys/babies.js';
import { RingRace, Targets, Whack, CatchFalling } from './toys/games.js';
import { Memory, HideSeek, Bowling, CoinRush } from './toys/games2.js';

export function makeToys(b) {
  const kit = new Kit(b);
  /** 클래스 → b.toy.xxx(옵션). fixed: 이 이름으로 부를 때 정해지는 옵션 */
  const of = (Cls, fixed) => (o) => {
    kit.boot();
    return kit.add(new Cls(kit, kit.at({ ...fixed, ...o })));
  };
  const toy = {
    kit,
    /** 코드로 만든 모양 모음(지오메트리 함수). 장식이나 geo 옵션에 쓴다 */
    models,
    // 부수고 건드리기
    crate: of(Breakable, { look: 'crate' }),
    pot: of(Breakable, { look: 'pot' }),
    bush: of(Bush),
    iceBlock: of(IceBlock),
    poke: of(Poke),
    // 굴리기
    ball: of(Ball),
    goalNet: of(GoalNet),
    snowball: of(Snowball),
    // 뛰고 두드리기
    trampoline: of(Trampoline),
    xylophone: of(Tiles, { look: 'xylophone' }),
    pianoTiles: of(Tiles, { look: 'piano' }),
    drum: of(Drum),
    bell: of(Bell),
    // 누르고 돌리기
    button: of(Button),
    plate: of(Button, { look: 'plate', hold: true }),
    lever: of(Lever),
    spinner: (o) => (o.kind === 'bar' ? of(SpinBar) : of(SpinDisc))(o),
    windmillFan: of(Fan),
    pinwheel: of(Pinwheel),
    // 불·물·얼음
    torch: of(Lamp, { look: 'torch' }),
    lantern: of(Lamp, { look: 'lantern' }),
    campfire: of(Campfire),
    firework: of(Firework),
    flowerBed: of(FlowerBed),
    freezePond: of(FreezePond),
    // 신기한 것
    bubbleMaker: of(BubbleMaker),
    warp: (o) => {
      kit.boot();
      return makeWarp(kit, o);
    },
    danceFloor: of(DanceFloor),
    photoSpot: of(PhotoSpot),
    // 살아 있는 것
    critter: of(Critter),
    fish: of(FishPond),
    butterflies: of(Butterflies),
    baby: of(Baby),
    nest: of(Nest),
    // 미니게임
    ringRace: of(RingRace),
    targets: of(Targets),
    whack: of(Whack),
    catchFalling: of(CatchFalling),
    memory: of(Memory),
    hideSeek: of(HideSeek),
    bowling: of(Bowling),
    coinRush: of(CoinRush),
    /** 여러 개를 한꺼번에: many('crate', [[x,z],{x,z,s}], {coins:2}) */
    many: (kind, pts, o = {}) =>
      pts.map((p) => {
        const q = Array.isArray(p) ? { x: p[0], z: p[1] } : p;
        return toy[kind]({ ...o, x: q.x, z: q.z, y: q.y, ry: q.ry ?? o.ry, s: q.s ?? o.s });
      }),
  };
  return toy;
}
