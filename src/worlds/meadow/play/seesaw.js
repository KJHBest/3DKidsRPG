// 꿀벌 시소를 더 오래, 더 신나게: 네 번 콩콩 튀며 점점 높아지고, 내려앉는 순간에 맞춰 뛰면 훨씬 높이 날아간다
const HOPS = 4;
const NEAR = 0.24; // 내려앉는 순간 앞뒤로 이만큼(초)은 맞춘 것으로 친다
const { cos, PI, max, min } = Math;

/** b.ride.seesaw 가 돌려준 기구에 콩콩 놀이를 입힌다 */
export function hoppy(ride) {
  const { o } = ride;
  const full = o.power;
  const s = { n: 0, t: 0, h: 1, hit: 0, air: 1, pressed: -9, clock: 0 };
  const base = { move: ride.move.bind(ride), seat: ride.seat.bind(ride), onRide: ride.onRide.bind(ride) };
  const airTime = (h) => 0.62 + h * 0.13;
  ride.duration = 9;
  ride.canJump = () => !ride.fly && ride.bouncing !== true;
  ride.onRide = (game) => {
    base.onRide(game);
    Object.assign(s, { n: 0, t: 0, h: 1.1, hit: 0, air: airTime(1.1), pressed: -9, clock: 0, up: 0 });
    ride.bouncing = true;
    game.hint('seesaw', '콩! 내려앉는 순간에 점프를 누르면 더 높이 튀어 올라!');
  };
  const land = (game) => {
    const good = s.clock - s.pressed < NEAR;
    s.n++;
    if (good) s.hit++;
    s.h = 1.1 + s.n * 0.75 + s.hit * 1.15;
    s.air = airTime(s.h);
    s.t = 0;
    s.pressed = -9;
    game.audio.sfx(good ? 'bounce' : 'land');
    game.audio.sfx('note', { n: s.n * 2 + (good ? 4 : 0) });
    game.camera.shake = 0.16 + s.hit * 0.06;
    game.particles.burst({
      pos: ride.seatP,
      colors: good ? [0xffe066, 0xffffff, 0xff9fd0] : [0xffffff, 0xffe9c8],
      count: good ? 26 : 10,
      speed: good ? 7 : 4,
      up: 0.5,
      size: 0.17,
      life: 0.7,
      glow: good ? 1.6 : 1,
    });
    if (good) game.toast(['딱 맞았어!', '콩! 좋아!', '우와, 더 높이!', '최고야!'][min(3, s.hit - 1)]);
  };
  ride.move = (dt, game) => {
    if (ride.phase !== 'ride' || !ride.bouncing) {
      if (ride.phase !== 'ride') ride.bouncing = false;
      return base.move(dt, game);
    }
    s.clock += dt;
    s.t += dt;
    const k = min(1, s.t / s.air);
    s.up = 4 * s.h * k * (1 - k);
    // 내가 뜨면 친구가 내려앉고, 내가 내려앉으면 친구가 뜬다
    ride.a = ride.lo * cos(k * PI * 2);
    ride.plank.rotation.x = ride.a;
    ride._weight(0.4 * s.h * max(0, cos(k * PI * 2)));
    // 내려앉은 뒤에 살짝 늦게 눌러도 받아 준다
    if (k < 1 || (s.t < s.air + 0.1 && s.clock - s.pressed > NEAR)) return;
    if (s.n < HOPS) return land(game);
    if (s.clock - s.pressed < NEAR) s.hit++;
    ride.bouncing = false;
    s.up = 0;
    o.power = full + s.hit * 1.6;
    ride.rt = 0;
    if (s.hit > 2) game.after(0.4, () => game.toast('하늘까지 슈우웅!'));
  };
  ride.seat = (dt) => {
    base.seat(dt);
    // 누른 순간은 이 스텝에만 참이라 여기서 바로 적어 둔다
    if (ride.inp?.jumpPressed) s.pressed = s.clock;
    if (ride.phase === 'ride' && ride.bouncing) ride.seatP.y += s.up;
  };
  return ride;
}
