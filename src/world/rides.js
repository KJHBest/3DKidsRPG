// 놀이기구와 탈것 키트. b.ride.xxx({...}) 로 세운다. 옵션·크기·예시는 docs/RIDES.md
import { Coaster, Rail, Slide } from './rides/tracks.js';
import { FerrisWheel, Carousel, SwingRide, Teacups } from './rides/spinners.js';
import { PirateShip, DropTower, Swing, Seesaw, Cannon, Balloon } from './rides/thrills.js';
import { Vehicle, BumperArena, BoostPad, Ramp, VEHICLES } from './rides/vehicles.js';
import { CARS } from './rides/cars.js';
import { ANIMALS } from './rides/animals.js';

const KIT = {
  coaster: Coaster,
  rail: Rail,
  slide: Slide,
  ferrisWheel: FerrisWheel,
  carousel: Carousel,
  swingRide: SwingRide,
  teacups: Teacups,
  pirateShip: PirateShip,
  dropTower: DropTower,
  swing: Swing,
  seesaw: Seesaw,
  cannon: Cannon,
  balloon: Balloon,
  vehicle: Vehicle,
  bumperArena: BumperArena,
  boostPad: BoostPad,
  ramp: Ramp,
};
export function makeRides(b) {
  const ride = {};
  for (const [name, C] of Object.entries(KIT)) ride[name] = (o = {}) => b._e(new C(b, o));
  /** 모양 창고: 옵션으로 넘기기 전에 고쳐 쓰고 싶을 때 */
  ride.models = { cars: CARS, animals: ANIMALS, vehicles: VEHICLES };
  return ride;
}
