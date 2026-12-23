// 클리어 가능성 자동 검증: node tools/route.mjs [world ...] [--tries=3]  (렌더링 없이 물리만 고속 시뮬레이션)
// 봇이 줄거리 경로를 끝까지 달려야 PASS. 실패하면 우연인지 진짜 막힘인지 알 수 있게 몇 번 더 해 본다.
import { open } from './browser.mjs';

const ALL = ['meadow', 'park', 'desert', 'snow', 'amazon', 'volcano', 'castle', 'sky'];
const args = process.argv.slice(2);
const tries = +(args.find((a) => a.startsWith('--tries='))?.slice(8) ?? 3);
const named = args.filter((a) => !a.startsWith('--'));
const ids = named.length ? named : ALL;

async function drive(id) {
  const b = await open({ w: 320, h: 180, q: 'low' });
  try {
    const r = await b.page.evaluate(async (id) => {
      const t = window.__game.test;
      const info = await t.load(id);
      return { info, run: t.route() };
    }, id);
    const ok = r.run.ok && r.run.cleared && r.info.stars === 3;
    return { ...r, ok, errors: [...new Set(b.errors)] };
  } catch (e) {
    return { ok: false, crash: e.message, errors: [...new Set(b.errors)] };
  } finally {
    await b.close();
  }
}
function report(id, r, n) {
  const again = n > 1 ? ` (${n}번째)` : '';
  if (r.crash) return console.log('FAIL', id + again, r.crash);
  const { info, run } = r;
  const line = `${run.time}초 코인 ${run.coins} 깃발 ${run.flags} 구역 ${run.zones} 할일 ${run.quests} 탑승 ${run.rides}`;
  console.log(
    r.ok ? 'PASS' : 'FAIL',
    id + again,
    line,
    `별 ${info.stars} 엔티티 ${info.entities} 생성 ${info.buildMs}ms`,
  );
  if (run.darkFlags.length) console.log('  안 켜진 깃발 [x,z]:', JSON.stringify(run.darkFlags));
  if (!r.ok) console.log(JSON.stringify(run, null, 1));
}

let bad = 0;
for (const id of ids) {
  const results = [];
  while (results.length < tries && !results.some((r) => r.ok)) {
    const r = await drive(id);
    results.push(r);
    report(id, r, results.length);
    if (r.errors.length) console.log('콘솔 에러:\n' + r.errors.join('\n'));
  }
  const last = results.at(-1);
  if (last.ok && results.length > 1) console.log(`  불안정: ${id} 는 ${results.length}번 만에 통과했다`);
  if (!last.ok || last.errors.length) bad++;
}
process.exit(bad ? 1 : 0);
