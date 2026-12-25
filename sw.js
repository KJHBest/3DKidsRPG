// 앱으로 설치했을 때만 쓰는 도우미(src/core/Offline.js가 등록한다). 담는 일은 src/core/saver.js가 한다.
// 화면을 열 때 인터넷이 되면 언제나 새것을 받는다. 안 되거나 너무 느리면 담아 둔 상자로 연다.
// 담아 둔 화면에는 <base href="~상자이름/">를 넣는다. 그러면 그 화면이 부르는 파일은 모두 그 상자에서만 나와서,
// 이 도우미가 중간에 꺼졌다 켜져도 새 버전과 옛 버전이 섞이지 않는다.
const SCOPE = self.registration.scope;
const LIST = SCOPE + 'files.json'; // 이 파일까지 들어 있으면 다 담긴 상자다
const BOX = 'mallang-';
const PATIENCE = 4000; // 담아 둔 것이 있는데 인터넷이 이보다 느리면(ms) 기다리지 않는다
const VERSION = /<meta name="version" content="(\w*)">/;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

/** 다 담긴 상자 가운데 가장 새것 */
async function newest() {
  let best = null;
  for (const name of (await caches.keys()).filter((k) => k.startsWith(BOX))) {
    const box = await caches.open(name);
    const list = await box.match(LIST);
    const at = +list?.headers.get('x-saved');
    if (list && !(best?.at > at)) best = { box, at, id: name.slice(BOX.length) };
  }
  return best;
}
const pageOf = async ({ box }) => (await box.match(SCOPE + 'index.html')).text();

async function openPage(req) {
  const have = await newest();
  if (!have) return fetch(req);
  const net = fetch(req).then(
    (res) => (res.status < 500 ? res : null),
    () => null,
  );
  const slow = new Promise((ok) => setTimeout(ok, PATIENCE, null));
  const res = await Promise.race([net, slow]);
  if (res) return res;
  const html = (await pageOf(have))
    .replace(/<link rel="manifest"[^>]*>/, '') // 앱 정보의 주소까지 바뀌면 안 된다
    .replace('<head>', `<head><base href="${SCOPE}~${have.id}/">`);
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } });
}
/** 창에게 버전을 물어본다. 아직 켜지는 중이면 답이 없다 */
async function versionOf(id) {
  const client = id && (await self.clients.get(id));
  if (!client) return null;
  return new Promise((ok) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = (e) => ok(e.data);
    setTimeout(ok, 1500, null);
    client.postMessage('version', [port2]);
  });
}
async function openFile(e) {
  const path = e.request.url.slice(SCOPE.length).replace(/[?#].*/, '');
  const [, id, rest] = path.match(/^~(\w+)\/(.*)$/) ?? [];
  if (id) return (await (await caches.open(BOX + id)).match(SCOPE + rest)) ?? fetch(SCOPE + rest);
  let res = null;
  let error = null;
  try {
    res = await fetch(e.request);
    if (res.status < 500) return res;
  } catch (err) {
    error = err;
  }
  // 놀다가 인터넷이 끊겼다. 담아 둔 것이 이 창과 똑같은 버전일 때만 꺼내 준다
  const have = await newest();
  if (have) {
    const mine = await versionOf(e.clientId);
    const hit = mine && (await pageOf(have)).match(VERSION)?.[1] === mine && (await have.box.match(SCOPE + path));
    if (hit) return hit;
  }
  if (res) return res;
  throw error;
}
self.addEventListener('fetch', (e) => {
  const { method, mode, url } = e.request;
  if (method !== 'GET' || !url.startsWith(SCOPE) || /[?&]v=/.test(url)) return; // v=는 saver.js가 담으려고 받는 것
  if (mode !== 'navigate') e.respondWith(openFile(e));
  else if (/^(index\.html)?([?#]|$)/.test(url.slice(SCOPE.length))) e.respondWith(openPage(e.request));
});
