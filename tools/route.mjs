// 클리어 가능성 자동 검증: node tools/route.mjs [world ...]  (렌더링 없이 물리만 고속 시뮬레이션)
import { open } from './browser.mjs';
const all = ['meadow', 'park', 'desert', 'snow', 'amazon', 'volcano', 'castle', 'sky']; const ids = process.argv.slice(2).length ? process.argv.slice(2) : all; let bad = 0;
for (const id of ids) { const b = await open({ w: 320, h: 180, q: 'low' }); try { const r = await b.page.evaluate(async (id) => { const t = window.__game.test; const info = await t.load(id); return { info, r: t.route() }; }, id); const ok = r.r.ok && r.r.cleared && r.info.stars === 3; if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', id, JSON.stringify(r.info), JSON.stringify(r.r, null, ok ? 0 : 1)); } catch (e) { bad++; console.log('FAIL', id, e.message); } if (b.errors.length) { bad++; console.log('콘솔 에러:\n' + [...new Set(b.errors)].join('\n')); } await b.close(); }
process.exit(bad ? 1 : 0);
