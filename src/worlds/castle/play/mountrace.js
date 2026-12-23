// 탈것 고리 경주: 출발 발판을 밟으면 가장 가까운 탈것에 저절로 폴짝 올라타고, 자리에 앉은 다음에 "셋 둘 하나"를 센다.
// (걸어온 아이가 탈것 없이 출발해 버려 첫 고리도 못 지나던 문제를 없앤다)
import { RingRace } from '../../../world/toys/games.js';
import { hopTo } from '../../../world/rides/base.js';
import { V } from '../../../world/toys/kit.js';

const STRAY = 14; // 탈것이 발판에서 이보다 멀리 가 있으면 제자리로 불러온다

export class MountRace extends RingRace {
  /** o.mounts: ride.vehicle()이 돌려준 탈것 목록. 나머지는 RingRace 와 같다 */
  prepare(game) {
    this.wait = 0;
    if (game.player.vehicle) return;
    const free = this.o.mounts.filter((v) => !v.driver);
    const near = (v) => Math.hypot(v.pos.x - this.pos.x, v.pos.z - this.pos.z);
    const v = (this.steed = free.sort((a, b) => near(a) - near(b))[0]);
    if (!v) return;
    if (near(v) > STRAY) v._goHome(game);
    this._board(game, v);
  }
  _board(game, v) {
    const p = game.player;
    v.boarding = true;
    const seat = V(v.pos.x, v.pos.y + v.v.seatY + p.radius, v.pos.z);
    game.audio.sfx('ride_start');
    if (!hopTo(p, seat, () => v._drive(game), { h: 2, label: v.label })) v.boarding = false;
  }
  sim(dt, game) {
    // 자리에 앉을 때까지 숫자를 세지 않는다
    if (this.state === 'count' && !game.player.vehicle && this.wait < 3) {
      this.wait += dt;
      return;
    }
    super.sim(dt, game);
  }
}
