// 이미 놓은 미니게임을 아이에게 맞게 다듬는 도우미들. 공용 코드를 고치지 않고 이 월드의 것만 바꾼다
import { hopTo } from '../../../world/rides/base.js';
import { V } from '../../../world/toys/kit.js';

const TWO = 1.6; // 별 둘: 목표의 1.6배
const THREE = 2.3; // 별 셋. 셋을 다 받아도 시간이 끝날 때까지 계속 논다
const RUSH = 10; // 마지막 몇 초 동안 두 배로 신나게

/**
 * 목표를 채워도 끝내지 않고 시간이 다 될 때까지 계속 논다. 끝나면 점수만큼 별 1~3개.
 * o.rush(game, toy, dt): 마지막 10초 동안 매 스텝 불린다(더 빨리 튀어나오게 하는 등)
 */
export function encore(toy, o = {}) {
  const play = toy.play;
  const cheer = toy.cheer;
  let stars = 0;
  toy.play = function (dt, game) {
    const r = play.call(this, dt, game);
    if (r === 'quit' || r === 'lose') return r;
    const now = this.score >= this.need * THREE ? 3 : this.score >= this.need * TWO ? 2 : this.score >= this.need ? 1 : 0;
    if (this.t < 0.05) stars = this.rushed = 0;
    if (now > stars) {
      stars = now;
      game.toast(['', '별 하나! 더 해 보자!', '별 둘! 대단해!', '별 셋! 최고야!'][now]);
      this.kit.party(game.player.pos, 1);
      this.kit.note(6 + now * 2);
    }
    if (this.left != null && this.left < RUSH) {
      if (!this.rushed) {
        this.rushed = 1;
        game.toast('마지막 10초! 서두르자!');
        game.audio.sfx('whistle');
      }
      o.rush?.(game, this, dt);
    }
    if (this.left > 0) return false;
    if (this.score < this.need) return 'lose';
    this.kit.coins(game.player.pos, stars * 3 - 3);
    return 'win';
  };
  toy.cheer = function () {
    return '★'.repeat(stars) + '☆'.repeat(3 - stars) + ' ' + (stars === 3 ? '별 셋! 최고야!' : (cheer?.call(this) ?? '잘했어!'));
  };
  return toy;
}

/**
 * 순서 외우기 놀이: 정답 발판 위에 이미 서 있어도 제자리에서 폴짝 뛰거나 0.4초 머무르면 밟은 것으로 친다.
 * 5초 동안 가만히 있으면 정답 발판이 깜빡인다.
 */
export function kindMemory(toy) {
  const base = toy._step;
  let stay = 0;
  let mode = '';
  let idle = 0;
  toy._step = function (game) {
    const p = game.player;
    const turn = this.state === 'play' && this.mode === 'turn';
    if (this.mode !== mode) {
      mode = this.mode;
      stay = 0;
      idle = 0;
    }
    if (!p.onGround) this.on = -1; // 폴짝 뛰면 다시 밟은 것
    const was = this.on;
    const hit = base.call(this, game);
    if (!turn) return hit;
    // 한 번 밟은 발판은 떠났다 와야 다시 세므로 머무르기는 차례가 막 왔을 때만 본다
    if (this.on >= 0 && this.on === was && this.i === 0 && stay < 0.4) {
      stay += 1 / 60;
      if (stay >= 0.4 && this.on === this.seq[0]) return this.on;
    }
    if (hit >= 0) {
      stay = 1;
      idle = 0;
    } else if ((idle += 1 / 60) > 5) {
      idle = 3.8;
      this.pads[this.seq[this.i]].k = 0.8;
    }
    return hit;
  };
  return toy;
}

/**
 * 볼링: 묵직한 공은 살살, 조금씩 비뚤게 구르고 핀도 옆을 덜 넘어뜨려 두세 번에 나누어 쓰러뜨리는 맛이 난다.
 * 핀 쪽에서 돌아오다가 공을 뒤로 밀어 버리지 않도록, 한 번 굴리면 출발선으로 폴짝 데려다준다.
 */
export function kindBowling(lane) {
  const { ball, _knock, play } = lane;
  const { kick } = ball;
  ball.kick = function (x, y, z) {
    const a = Math.sin(this.level.time * 2.3) * 0.13;
    kick.call(this, (x * Math.cos(a) + z * Math.sin(a)) * 0.66, y * 0.3, (z * Math.cos(a) - x * Math.sin(a)) * 0.66);
  };
  lane._knock = function (pin, vx, vz) {
    _knock.call(this, pin, vx * 0.42, vz * 0.42);
  };
  lane.play = function (dt, game) {
    const rolls = this.thrown;
    const r = play.call(this, dt, game);
    const p = game.player;
    if (!r && this.thrown > rolls && this.toLocal(p.pos).z < -3.4) {
      const to = this.toWorld(0, 0, -0.6).clone();
      hopTo(p, V(to.x, to.y + p.radius + 0.1, to.z), () => {}, { h: 3 });
      game.camera.yaw = this.ry;
    }
    // 공은 출발선 뒤로 굴러가지 않는다
    const l = this.toLocal(ball.pos);
    if (l.z > -3.3) {
      const [x, y] = [l.x, l.y];
      const [s, c] = [Math.sin(this.ry), Math.cos(this.ry)];
      const back = ball.v.x * s + ball.v.z * c;
      if (back > 0) {
        ball.v.x -= back * 1.3 * s;
        ball.v.z -= back * 1.3 * c;
      }
      ball.pos.copy(this.toWorld(x, y, -3.3));
    }
    return r;
  };
  return lane;
}
