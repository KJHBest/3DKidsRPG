// 의존성 없는 정적 서버: node tools/serve.mjs [port]
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
};
export function serve(port = 0) {
  return new Promise((ok) => {
    const s = http.createServer(async (q, r) => {
      try {
        let p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replaceAll('\\', '/'); // 윈도우에서는 /가 역슬래시로 바뀐다
        if (p.endsWith('/')) p += 'index.html';
        const f = join(root, p);
        if (!f.startsWith(root)) throw 0;
        const d = await readFile(f);
        r.writeHead(200, {
          'content-type': types[extname(f)] ?? 'application/octet-stream',
          'cache-control': 'no-store',
        });
        r.end(d);
      } catch {
        r.writeHead(404);
        r.end('404');
      }
    });
    s.listen(port, () => ok({ server: s, port: s.address().port }));
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  serve(+(process.argv[2] ?? 8080)).then(({ port }) => console.log(`http://localhost:${port}`));
