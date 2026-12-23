// index.html의 modulepreload 목록을 지금 코드에 맞춘다: node tools/preload.mjs [--check]
// 첫 화면에 필요한 모듈을 브라우저가 한꺼번에 받게 해서, import를 한 겹씩 따라가며 기다리지 않게 한다.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PAGE = join(root, 'index.html');
const START = '<!-- modulepreload: node tools/preload.mjs 가 채운다 -->';
const END = '<!-- /modulepreload -->';
const IMPORT = /^\s*(?:import|export)\b(?:[^'";]*?\bfrom\s*)?\s*['"]([^'"]+)['"]/gm;

/** 월드처럼 import()로 나중에 부르는 것은 넣지 않는다 */
function graph(entry, map) {
  const seen = new Set();
  const visit = (file) => {
    if (seen.has(file)) return;
    seen.add(file);
    if (/\.min\.js$/.test(file)) return; // 라이브러리는 서로만 부른다(목록에 이미 있다)
    for (const [, to] of readFileSync(file, 'utf8').matchAll(IMPORT)) {
      if (to.startsWith('.')) visit(join(dirname(file), to));
      else if (map[to]) visit(join(root, map[to]));
      else throw new Error(`${relative(root, file)}: 모르는 모듈 ${to}`);
    }
  };
  visit(join(root, entry));
  return [...seen].map((f) => './' + relative(root, f).split('\\').join('/'));
}
function build(html) {
  const map = JSON.parse(html.match(/<script type="importmap">(.*?)<\/script>/s)[1]).imports;
  const libs = Object.values(map);
  const own = graph('src/main.js', map).filter((f) => !libs.includes(f));
  const list = [...libs, ...own].map((f) => `<link rel="modulepreload" href="${f}">`).join('\n');
  const a = html.indexOf(START);
  const b = html.indexOf(END);
  if (a < 0 || b < a) throw new Error('index.html에 modulepreload 자리가 없다');
  return html.slice(0, a + START.length) + '\n' + list + '\n' + html.slice(b);
}
/** 목록이 코드와 맞는가 */
export function preloadFresh() {
  const html = readFileSync(PAGE, 'utf8');
  return build(html) === html;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const html = readFileSync(PAGE, 'utf8');
  const next = build(html);
  if (process.argv.includes('--check')) {
    console.log(next === html ? 'ok' : '낡음: node tools/preload.mjs 를 실행할 것');
    process.exit(next === html ? 0 : 1);
  }
  writeFileSync(PAGE, next);
  console.log(`modulepreload ${next.match(/rel="modulepreload"/g).length}개`);
}
