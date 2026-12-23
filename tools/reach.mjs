// audit.mjs가 부르는 '끝까지 할 수 있는가' 검사. 페이지 안에서 돈다(evaluate로 넘기므로 바깥 것을 참조하지 않는다).

/**
 * 할 일마다 진행시켜 줄 것이 need만큼 있는가, 끝내면 선물과 축하까지 이어지는가.
 * 놀이·기구는 quest 옵션을 세고, 월드가 직접 level.progress('id')를 부르는 것은 소스에서 찾아 '직접'으로 적는다.
 */
export async function questCheck(id) {
  const game = window.__game;
  const L = game.level;
  const files = performance
    .getEntriesByType('resource')
    .map((r) => r.name)
    .filter((n) => n.includes('/src/worlds/' + id + '/') || n.endsWith('/src/worlds/' + id + '.js'));
  const source = (await Promise.all([...new Set(files)].map((f) => fetch(f).then((r) => r.text())))).join('\n');
  const things = new Set([...L.entities, ...(L.rideList ?? []), ...Object.values(L.vehicles ?? {})]);
  const rows = L.quests.map((q) => {
    let supply = 0;
    for (const e of things) {
      const o = e.o ?? {};
      const ids = [o.quest, o.flyQuest, e.quest].filter((v) => typeof v === 'string');
      // 아기 슬라임은 적지 않아도 'baby'를 진행시킨다
      if (ids.includes(q.id) || (q.id === 'baby' && e.constructor.name === 'Baby' && !ids.length)) supply += o.questEach ? q.need : 1;
    }
    const direct = new RegExp(`progress\\(\\s*['"\`]${q.id}['"\`]`).test(source);
    return { id: q.id, title: q.title, need: q.need, supply, direct, ok: supply >= q.need || direct };
  });
  const saved = game.save.world(L.def.id);
  let party = 0;
  const show = game.ui.worldPerfect;
  game.ui.worldPerfect = () => party++;
  for (const q of L.quests) L.progress(q.id, q.need);
  game.test.sim(3);
  game.ui.worldPerfect = show;
  return { rows, finished: L.quests.every((q) => q.done) && saved.perfect === true && party === 1 };
}

/**
 * 코인마다 바로 아래(또는 옆) 디딜 곳에 슬라임을 세우고 실제로 걷기·점프·2단 점프로 주워 본다.
 * 못 주운 것은 둘레에 태워 주거나 띄워 주는 것이 있으면 '놀이기구 길', 없으면 '못 닿음'으로 나눈다.
 */
export function coinCheck() {
  const game = window.__game;
  const L = game.level;
  const p = game.player;
  const pts = L.coins.pts;
  const V = p.pos.constructor;
  const down = new V(0, -1, 0);
  const from = new V();
  const lift =
    /Trampoline|Bounce|Fan|Seesaw|Launch|Whale|Stairs|Updraft|Geyser|Rail|Coaster|Slide|Swing|Cannon|Balloon|Wheel|Drop|Zip|Sprout|Floe|Lift|Elevator|Carousel|Ship|Bubble|Vine|Ride|Moving|Platform|Crane|Lotus|Pad/;
  const floor = (x, y, z) => {
    const hit = L.physics.raycast(from.set(x, y, z), down, 30, { staticOnly: true });
    return hit ? hit.point.y : null;
  };
  // 폭포 뒤 동굴처럼 머리 위로 물이 지나는 곳은 물속이 아니다
  const wet = (x, z, y) => L.physics.liquids.find((l) => l.contains(x, z) && y > l.y - 6);
  // 순간이동으로 관문을 건너뛰면 월드의 길 지킴이가 되돌려 보낸다. 여기서는 닿는지만 보므로 막고, 물에 빠진 것만 실패로 센다
  const { bubbleTo, hurt } = p;
  let sunk = false;
  p.bubbleTo = () => {
    const l = wet(p.pos.x, p.pos.z, p.pos.y);
    if (l && p.pos.y < l.y + 0.3) sunk = true;
  };
  p.hurt = () => {};
  const attempt = (c, x, z, y) => {
    sunk = false;
    game.test.place([x, y, z]);
    let t = 0;
    let jumps = 0;
    game.autopilot = () => {
      t += 1 / 60;
      const dx = c.home.x - p.pos.x;
      const dz = c.home.z - p.pos.z;
      const d = Math.hypot(dx, dz);
      const go = d > 0.3 ? 1 / Math.max(1, d) : 0;
      const first = jumps === 0 && t > 0.1 && p.onGround;
      const second = jumps === 1 && !p.onGround && p.vel.y < 1.5;
      if (first || second) jumps++;
      return { x: dx * go, z: dz * go, jump: true, jumpPressed: first || second, attack: false };
    };
    for (let i = 0; i < 100 && c.s === 0 && !sunk; i++) game.tick(1 / 60);
    return c.s !== 0;
  };
  // 레일·대포처럼 길이 정해진 것은 그 길 위의 점으로, 나머지는 놓인 자리로 본다
  const roads = [];
  const lifts = [];
  const flyers = []; // 날아다니는 탈것: 정해진 둘레 안에서는 어디든 간다
  for (const e of new Set([...L.entities, ...(L.rideList ?? [])])) {
    if (e.track?.P) roads.push(...e.track.P);
    if (e.path?.at && e.path.T) for (let i = 0; i <= 24; i++) roads.push(new V().copy(e.path.at((e.path.T * i) / 24, new V())));
    if (e.def?.fly && e.o?.zone) flyers.push(e);
    if (!e.track && e.pos?.isVector3 && lift.test(e.constructor.name)) lifts.push(e);
  }
  const out = { total: pts.length, walk: 0, ride: 0, bad: [] };
  // 지나가다 가까운 코인까지 끌려오므로 같은 자리의 줄은 금방 끝난다
  for (const c of pts) {
    if (c.s !== 0) continue;
    const { x, y, z } = c.home;
    let got = false;
    for (const [dx, dz] of [[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6], [4.5, 0], [-4.5, 0], [0, 4.5], [0, -4.5]]) { // prettier-ignore
      const h = floor(x + dx, y + 1, z + dz);
      if (h == null || y - h > 7) continue;
      const pool = wet(x + dx, z + dz, h);
      if (pool && h < pool.y - 0.4) {
        p.setElement('water', true); // 물 위의 코인은 물 슬라임으로 떠서 줍는다
        got = attempt(c, x + dx, z + dz, Math.max(h, pool.y));
        p.setElement(null, true);
      } else got = attempt(c, x + dx, z + dz, h);
      if (got) break;
    }
    if (got) continue;
    // 띄워 주는 것은 코인보다 아래에, 튀어 오를 만한 높이 안에 있어야 한다
    const near = lifts.some((e) => {
      const up = y - e.pos.y;
      const wide = /Launch/.test(e.constructor.name) ? 12 : Math.min(8, e.size ?? 0); // 도약대는 멀리 날려 보낸다
      return Math.hypot(e.pos.x - x, e.pos.z - z) < 10 + wide && up > -2 && up < (/Trampoline|Fan/.test(e.constructor.name) ? 40 : 13 + wide);
    });
    const rail = roads.some((q) => q.distanceTo(c.home) < 5);
    const flown = flyers.some(({ o, home }) => {
      return Math.hypot(o.zone.x - x, o.zone.z - z) < o.zone.r && y < home.y + (o.ceil ?? 20) + 2;
    });
    if (near || rail || flown) out.ride++;
    else out.bad.push([x, y, z].map((v) => +v.toFixed(1)));
  }
  game.autopilot = null;
  p.bubbleTo = bubbleTo;
  p.hurt = hurt;
  if (p.mounted) p.unmount();
  p.dismount();
  out.walk = pts.length - out.ride - out.bad.length;
  return out;
}
