// 게임 전체를 기기에 담는 일꾼(Worker). Offline.js가 부른다. 화면 그리기와 따로 돌아 게임이 끊기지 않는다.
// 바뀐 파일만 받아 새 상자를 채우고, 다 차면 아무 창도 쓰지 않는 옛 상자를 버린다. 중간에 꺼져도 다음에 이어서 한다.
const SCOPE = new URL('../../', self.location.href);
const LIST = new URL('files.json', SCOPE).href; // 상자에 이것까지 들어 있으면 다 담긴 것이다(sw.js도 이것을 본다)
const BOX = 'mallang-';
const LANES = 6; // 한꺼번에 받는 개수
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
let playing = false; // 노는 동안에는 천천히

/** git이 파일에 매기는 이름표(sha1). tools/preload.mjs가 files.json에 적어 둔 것과 같아야 제대로 받은 것이다 */
async function nameOf(buf) {
  const head = new TextEncoder().encode(`blob ${buf.byteLength}\0`);
  const all = new Uint8Array(head.length + buf.byteLength);
  all.set(head);
  all.set(new Uint8Array(buf), head.length);
  const sum = new Uint8Array(await crypto.subtle.digest('SHA-1', all));
  return Array.from(sum.subarray(0, 6), (b) => b.toString(16).padStart(2, '0')).join('');
}
async function get(url) {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res;
}
async function receive(url, sum) {
  const res = await get(`${url}?v=${sum}`);
  const buf = await res.arrayBuffer();
  if ((await nameOf(buf)) !== sum) throw new Error(`목록과 다름: ${url}`);
  const type = res.headers.get('content-type') ?? 'application/octet-stream';
  return new Response(buf, { headers: { 'content-type': type } });
}
/** 파일 하나. 옛 상자에 있는 똑같은 파일은 다시 받지 않고, 잠깐 끊긴 것이면 몇 번 더 해 본다 */
async function keep(box, path, sum, old) {
  const url = new URL(path, SCOPE).href;
  for (const [from, list] of old) {
    const same = list[path] === sum && (await from.match(url));
    if (same) return box.put(url, same);
  }
  for (let n = 1; ; n++) {
    try {
      return await box.put(url, await receive(url, sum));
    } catch (e) {
      if (n === 3) throw e;
      await wait(n * 1500);
    }
  }
}
async function fill(box, files, names) {
  const old = [];
  for (const name of names) {
    const from = await caches.open(name);
    const list = await from.match(LIST);
    if (list) old.push([from, await list.json()]);
  }
  const have = new Set((await box.keys()).map((r) => r.url));
  const all = Object.entries(files);
  const todo = all.filter(([path]) => !have.has(new URL(path, SCOPE).href));
  let done = all.length - todo.length;
  let stop = null;
  const lane = async (no) => {
    for (let job; !stop && (job = todo.shift()); ) {
      while (playing && no > 0 && !stop) await wait(500); // 노는 동안에는 한 줄만
      if (playing) await wait(100);
      await keep(box, ...job, old).catch((e) => (stop = e));
      if (++done % 8 === 0) postMessage({ state: 'saving', done, total: all.length });
    }
  };
  await Promise.all(Array.from({ length: LANES }, (_, i) => lane(i)));
  if (stop) throw stop;
}
async function sync() {
  const text = await (await get(`${LIST}?v=${Date.now()}`)).text();
  const id = BOX + (await nameOf(new TextEncoder().encode(text).buffer));
  const names = (await caches.keys()).filter((k) => k.startsWith(BOX) && k !== id);
  const box = await caches.open(id);
  let first = false;
  if (!(await box.match(LIST))) {
    await fill(box, JSON.parse(text), names);
    const headers = { 'content-type': 'application/json', 'x-saved': String(Date.now()) };
    await box.put(LIST, new Response(text, { headers }));
    first = !names.length;
  }
  // 상자를 쓰는 창은 상자 이름의 자물쇠를 쥐고 있다(Offline.js)
  for (const name of names)
    await navigator.locks.request(name, { ifAvailable: true }, (free) => free && caches.delete(name));
  return { state: 'ready', first };
}
onmessage = async (e) => {
  playing = !!e.data.playing;
  if (!e.data.go) return;
  // 창이 여럿이어도 담는 일은 한 번에 하나만
  postMessage(await navigator.locks.request('mallang-saver', sync).catch((err) => ({ state: 'later', why: String(err) })));
};
