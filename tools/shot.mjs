// 월드 스크린샷: node tools/shot.mjs <world> <outPrefix> '<JSON 배열: test.view 옵션들>' [w] [h] [quality]
// 예) node tools/shot.mjs meadow /tmp/m '[{"at":[0,20],"yaw":0},{"cam":[0,60,60],"look":[0,0,-20]}]'
import { open } from './browser.mjs';
const [, , world, out, json = '[{}]', w = 960, h = 540, q = 'medium'] = process.argv;
const b = await open({ w: +w, h: +h, q });
let code = 0;
try {
  const info = await b.page.evaluate((id) => window.__game.test.load(id), world);
  console.log('load', JSON.stringify(info));
  const views = JSON.parse(json);
  for (let i = 0; i < views.length; i++) {
    const r = await b.page.evaluate((v) => {
      const r = window.__game.test.view(v);
      return {
        ...r,
        img: window.__game.canvas.toDataURL('image/jpeg', 0.9),
        pos: window.__game.player.pos.toArray().map((x) => +x.toFixed(1)),
      };
    }, views[i]);
    const f = `${out}-${i}.jpg`;
    (await import('node:fs')).writeFileSync(f, Buffer.from(r.img.split(',')[1], 'base64'));
    console.log(f, 'calls', r.calls, 'tris', r.tris, 'player', r.pos.join(','));
  }
} catch (e) {
  console.error('실패:', e.message);
  code = 1;
}
if (b.errors.length) {
  console.log('콘솔 에러:\n' + [...new Set(b.errors)].join('\n'));
  code = 1;
}
await b.close();
process.exit(code);
