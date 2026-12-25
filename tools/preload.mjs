// index.html의 modulepreload 목록과 files.json을 지금 파일에 맞춘다: node tools/preload.mjs [--check]
// 첫 화면에 필요한 모듈을 브라우저가 한꺼번에 받게 해서, import를 한 겹씩 따라가며 기다리지 않게 한다.
// files.json은 앱으로 설치했을 때 기기에 담을 파일과 그 이름표(git sha1) 목록이다(src/core/Offline.js).
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PAGE = join(root, 'index.html');
const FILES = join(root, 'files.json');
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
  // 버전은 index.html을 뺀 모든 파일의 이름표에서 나온다(sw.js가 서로 다른 버전을 섞지 않으려고 본다)
  const version = createHash('sha1').update(fileList(false)).digest('hex').slice(0, 12);
  return (html.slice(0, a + START.length) + '\n' + list + '\n' + html.slice(b)).replace(
    /(<meta name="version" content=")\w*/,
    `$1${version}`,
  );
}
/** 게임이 브라우저에서 읽는 파일 전부. 줄바꿈이 다른 윈도우에서도 같도록 이름표는 git에게 묻는다 */
function fileList(withPage = true) {
  const git = (args, input) => execFileSync('git', args, { cwd: root, input, encoding: 'utf8', maxBuffer: 1e8 });
  const dirs = ['index.html', 'manifest.webmanifest', 'assets', 'src', 'vendor'];
  const files = git(['-c', 'core.quotePath=false', 'ls-files', '-co', '--exclude-standard', '--', ...dirs])
    .split('\n')
    .filter((f) => /\.(html|webmanifest|js|css|json|mp3|png|svg|woff2)$/.test(f) && existsSync(join(root, f)) && (withPage || f !== 'index.html'));
  const list = [...new Set(files)].sort();
  const sums = git(['hash-object', '--stdin-paths'], list.join('\n') + '\n').trim().split('\n');
  return '{\n' + list.map((f, i) => `${JSON.stringify(f)}:"${sums[i].slice(0, 12)}"`).join(',\n') + '\n}\n';
}
const readList = () => (existsSync(FILES) ? readFileSync(FILES, 'utf8').replace(/\r/g, '') : '');
/** 두 목록이 지금 파일과 맞는가 */
export function preloadFresh() {
  const html = readFileSync(PAGE, 'utf8');
  return build(html) === html && fileList() === readList();
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.includes('--check')) {
    const ok = preloadFresh();
    console.log(ok ? 'ok' : '낡음: node tools/preload.mjs 를 실행할 것');
    process.exit(ok ? 0 : 1);
  }
  const next = build(readFileSync(PAGE, 'utf8'));
  writeFileSync(PAGE, next);
  const list = fileList(); // index.html을 고친 다음에
  writeFileSync(FILES, list);
  console.log(`modulepreload ${next.match(/rel="modulepreload"/g).length}개, 담을 파일 ${Object.keys(JSON.parse(list)).length}개`);
}
