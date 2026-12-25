// 월드 점검표: node tools/audit.mjs <world> [--q=high] [--points=20] [--no-render] [--no-reach]
// 크기 · 상호작용 개수와 종류 · 빈 곳 · 할 일을 끝낼 수 있는지 · 코인에 닿는지 · 드로우콜/삼각형 최대치(여러 지점 × 4방향) · 생성 시간을 한눈에 보여 주고,
// docs/ARCHITECTURE.md 의 기준에 못 미치는 항목을 '부족'으로 표시한다. 기준을 모두 채우면 종료 코드 0.
import { open } from './browser.mjs';
import { coinCheck, questCheck } from './reach.mjs';
import { preloadFresh } from './preload.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const id = args.find((a) => !a.startsWith('--'));
if (!id) {
  console.log('사용법: node tools/audit.mjs <world> [--q=high] [--points=20] [--no-render]');
  process.exit(2);
}
const LIMIT = { calls: 260, tris: 350000 };

/** 페이지 안에서 돈다: 렌더링 없이 알 수 있는 것 */
async function survey(id) {
  const game = window.__game;
  const info = await game.test.load(id);
  const L = game.level;
  const b = L.b;
  const inner = new Set(['Object', 'CoinFx', 'Debris', 'Shot', 'Floes', 'Streaks', 'Parade']); // 만질 수 없는 내부 엔티티
  const things = L.entities.filter((e) => e.pos?.isVector3 && !inner.has(e.constructor.name));
  const kinds = {};
  // 탈것과 레일은 클래스가 하나지만 노는 방법이 서로 다르므로 모양 이름까지 나눠 센다
  const kindOf = (e) => {
    const name = e.constructor.name;
    if (name === 'Vehicle') return `탈것:${typeof e.o.kind === 'string' ? e.o.kind : e.label}`;
    if (name === 'Rail') return `레일:${typeof e.o.car === 'string' ? e.o.car : e.label}`;
    return name;
  };
  for (const e of things) kinds[kindOf(e)] = (kinds[kindOf(e)] ?? 0) + 1;

  // 놀 수 있는 땅의 크기: 시작점·줄거리·구역에서 걸어서(한 칸에 3.4m 이하로 오르내리며, 투명 벽은 못 넘고) 번져 나가는 5m 칸
  const STEP = 5;
  const wet = (x, z, h) => L.physics.liquids.some((l) => l.contains(x, z) && h < l.y - 0.4);
  const ground = (x, z) => {
    const h = b.heightAt(x, z);
    return h == null || h < L.killY || wet(x, z, h) ? null : h;
  };
  const from = game.player.pos.clone();
  const to = from.clone();
  const walled = (i, j, h, u, v, k) =>
    L.physics.wallBetween(from.set(i * STEP, h + 1, j * STEP), to.set(u * STEP, k + 1, v * STEP));
  const seen = new Map();
  const queue = [];
  const visit = (i, j, was) => {
    const key = i + ',' + j;
    if (seen.has(key)) return;
    const h = ground(i * STEP, j * STEP);
    if (h == null || (was && (Math.abs(h - was[2]) > 3.4 || walled(...was, i, j, h)))) return;
    seen.set(key, h);
    queue.push([i, j, h]);
  };
  const seeds = [L.def.spawn, ...(L.def.route ?? []).map(({ to }) => ({ x: to[0], z: to.at(-1) })), ...L.zones];
  for (const p of seeds) visit(Math.round(p.x / STEP), Math.round(p.z / STEP));
  while (queue.length) {
    const [i, j, h] = queue.pop();
    for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) visit(i + u, j + v, [i, j, h]); // prettier-ignore
  }
  const box = { x0: Infinity, z0: Infinity, x1: -Infinity, z1: -Infinity };
  for (const key of seen.keys()) {
    const [x, z] = key.split(',').map((n) => n * STEP);
    box.x0 = Math.min(box.x0, x);
    box.x1 = Math.max(box.x1, x);
    box.z0 = Math.min(box.z0, z);
    box.z1 = Math.max(box.z1, z);
  }
  const area = seen.size * STEP * STEP;
  // 빈 곳: 큰 줄거리와 구역 안에서 25m 안에 만질 것이 없는 자리
  const spots = [];
  const route = (L.def.route ?? []).map(({ to }) => ({ x: to[0], z: to.at(-1) }));
  for (let i = 1; i < route.length; i++) {
    const [p, q] = [route[i - 1], route[i]];
    const n = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / 6));
    for (let k = 0; k < n; k++) {
      spots.push({ x: p.x + ((q.x - p.x) * k) / n, z: p.z + ((q.z - p.z) * k) / n, on: '줄거리' });
    }
  }
  for (const z of L.zones) {
    for (let x = -z.r; x <= z.r; x += 12) {
      for (let y = -z.r; y <= z.r; y += 12) {
        if (Math.hypot(x, y) > z.r * 0.9 || b.heightAt(z.x + x, z.z + y) == null) continue;
        spots.push({ x: z.x + x, z: z.z + y, on: z.name });
      }
    }
  }
  const empty = [];
  for (const s of spots) {
    let d = Infinity;
    for (const e of things) d = Math.min(d, Math.hypot(e.pos.x - s.x, e.pos.z - s.z) - (e.size > 6 ? e.size * 0.6 : 0));
    if (d <= 25 || empty.some((o) => Math.hypot(o.x - s.x, o.z - s.z) < 22)) continue;
    empty.push({ x: Math.round(s.x), z: Math.round(s.z), on: s.on, near: Math.round(d) });
  }
  // 화면을 재 볼 자리: 체크포인트, 구역 가운데, 줄거리 위
  const at = [...L.checkpoints.map((c) => c.pos), ...L.zones, ...route];
  const views = [];
  for (const p of [{ ...L.def.spawn }, ...at]) {
    if (!views.some((v) => Math.hypot(v[0] - p.x, v[1] - p.z) < 28)) views.push([p.x, p.z]);
  }
  return {
    info,
    box,
    area,
    kinds,
    things: things.length,
    empty,
    views,
    zones: L.zones.map((z) => `${z.name}(r${z.r})`),
    quests: L.quests.map((q) => `${q.title} x${q.need}`),
    counts: { flags: L.checkpoints.length, dynamics: L.physics.dynamics.length },
    marks: L.entities.filter((e) => e.mark).length,
    rides: [...new Set([...(L.rideList ?? []), ...Object.values(L.vehicles ?? {})])].map((r) => r.label),
  };
}
function measure([x, z]) {
  const T = window.__game.test;
  const out = [];
  for (let i = 0; i < 4; i++) {
    const yaw = (i * Math.PI) / 2;
    out.push({ x, z, yaw: +yaw.toFixed(2), ...T.view({ at: [x, z], yaw, pitch: 0.3, sim: 0.05 }) });
  }
  return out;
}
/** 한 바퀴 뛰어다니며 재는 게임 계산 시간(그리기 제외) */
function tickCost() {
  const g = window.__game;
  let a = 0;
  g.autopilot = () => {
    a += 0.01;
    return { x: Math.sin(a), z: Math.cos(a), jump: false, jumpPressed: false, attack: false };
  };
  const t = performance.now();
  g.test.sim(10);
  g.autopilot = null;
  return (performance.now() - t) / 600;
}

let bad = 0;
const check = (ok, text, want) => {
  if (!ok) bad++;
  console.log(ok ? '  좋음 ' : '  부족 ', text, ok ? '' : `(기준: ${want})`);
};
const b = await open({ w: 640, h: 360, q: opt('q', 'medium') });
try {
  const s = await b.page.evaluate(survey, id);
  const w = s.box.x1 - s.box.x0;
  const d = s.box.z1 - s.box.z0;
  const kinds = Object.entries(s.kinds).sort((p, q) => q[1] - p[1]);
  console.log(`== ${id} ==`);
  check(w >= 280 && d >= 280, `놀 수 있는 땅 ${w} x ${d}m, 넓이 ${s.area}㎡`, '300 x 300m');
  check(s.zones.length >= 7, `구역 ${s.zones.length}: ${s.zones.join(', ')}`, '7~10개');
  check(s.things >= 60, `상호작용 ${s.things}개`, '60개 이상');
  check(kinds.length >= 14, `종류 ${kinds.length}: ${kinds.map(([k, n]) => `${k} ${n}`).join(', ')}`, '14종류 이상');
  check(s.rides.length >= 4, `놀이기구·탈것 ${s.rides.length}: ${s.rides.join(', ')}`, '기구 3 + 탈것 1 이상');
  check(s.quests.length >= 5, `할 일 ${s.quests.length}: ${s.quests.join(', ')}`, '5~7개');
  check(s.info.coins >= 300 && s.info.coins <= 450, `코인 ${s.info.coins}`, '300~450');
  check(s.info.stars === 3, `별 ${s.info.stars}`, '3');
  check(s.counts.flags >= 6, `체크포인트 ${s.counts.flags}`, '6~10');
  check(s.info.buildMs <= 3000, `생성 ${s.info.buildMs}ms`, '3초 이하');
  check(!s.empty.length, `25m 안에 만질 것이 없는 곳 ${s.empty.length}`, '0');
  for (const e of s.empty.slice(0, 30)) console.log(`        [${e.x}, ${e.z}] ${e.on}, 가장 가까운 것 ${e.near}m`);
  console.log('  참고 ', `지도 표시 ${s.marks}, 움직이는 충돌체 ${s.counts.dynamics}`);
  if (!args.includes('--no-render')) {
    const max = +opt('points', 20);
    const step = Math.max(1, s.views.length / max);
    const at = s.views.filter((_, i) => Math.floor(i / step) !== Math.floor((i - 1) / step));
    const rows = [];
    for (const v of at) rows.push(...(await b.page.evaluate(measure, v)));
    for (const [key, name] of [
      ['calls', '드로우콜'],
      ['tris', '삼각형'],
    ]) {
      const top = rows.sort((p, q) => q[key] - p[key]).slice(0, 3);
      const avg = Math.round(rows.reduce((a, r) => a + r[key], 0) / rows.length);
      const where = top.map((r) => `${r[key]} @[${Math.round(r.x)},${Math.round(r.z)}] yaw ${r.yaw}`).join(' | ');
      check(top[0][key] <= LIMIT[key], `${name} 최대 ${where} (평균 ${avg}, ${rows.length}장)`, `${LIMIT[key]} 이하`);
    }
  }
  if (!args.includes('--no-reach')) {
    await b.page.evaluate((id) => window.__game.test.load(id), id); // 화면을 재다가 무지개 문에 닿아 클리어됐을 수 있으니 새로 시작
    const c = await b.page.evaluate(coinCheck);
    check(!c.bad.length, `코인 닿기 ${c.total}개: 걸어서 ${c.walk}, 놀이기구 길 ${c.ride}, 못 닿음 ${c.bad.length}`, '못 닿음 0');
    for (const at of c.bad.slice(0, 20)) console.log(`        코인 [${at.join(', ')}]`);
    const q = await b.page.evaluate(questCheck, id);
    const short = q.rows.filter((r) => !r.ok);
    const list = q.rows.map((r) => `${r.id} ${r.supply}/${r.need}${r.direct ? '+직접' : ''}`).join(', ');
    check(!short.length, `할 일 거리 ${list}`, 'need 이상');
    check(q.finished, `모두 끝내면 완벽 축하 ${q.finished ? '한 번' : '안 나옴'}`, '한 번');
  }
  const ms = await b.page.evaluate(tickCost);
  check(ms < 2.5, `게임 계산 ${ms.toFixed(2)}ms/틱`, '2.5ms 이하');
} catch (e) {
  bad++;
  console.log('실패:', e.message);
}
check(preloadFresh(), 'index.html과 files.json의 목록이 지금 파일과 맞음', 'node tools/preload.mjs 실행');
if (b.errors.length) {
  bad++;
  console.log('콘솔 에러:\n' + [...new Set(b.errors)].join('\n'));
}
await b.close();
process.exit(bad ? 1 : 0);
