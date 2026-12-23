// 기구마다 가장 신나 보이는 자리로 카메라를 옮긴다
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * 빙글빙글 도는 기구를 바깥에서 함께 돌며 바라본다. 내 자리가 늘 앞에 보인다.
 * k: 1이면 완전히 같이 돌고, 0.5면 반만 따라 돌아 주변 풍경이 천천히 흐른다
 */
export function orbitCam(b, ride, k = 1, lead = 0) {
  let yaw = null;
  let last = 0;
  b.animate((dt, t, game) => {
    if (!ride.riding) {
      yaw = null;
      return;
    }
    const p = game.player.pos;
    const a = Math.atan2(p.x - ride.pos.x, p.z - ride.pos.z);
    if (yaw == null) {
      yaw = a + lead;
      last = a;
    }
    yaw += wrap(a - last) * k;
    last = a;
    ride.view.yaw = yaw;
  });
  return ride;
}

/** 탄 동안 정해진 때에 한 번씩 일어나는 일. list: [[진행 0..1, fn(game)]], at: () => 진행 */
export function moments(b, ride, at, list) {
  let i = 0;
  b.animate((dt, t, game) => {
    if (!ride.riding) {
      i = 0;
      return;
    }
    if (ride.phase !== 'ride') return;
    while (i < list.length && at() >= list[i][0]) list[i++][1](game);
  });
  return ride;
}
