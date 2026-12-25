// 앱으로 설치해서 열었을 때, 게임 전체를 기기에 담아 인터넷 없이도 놀 수 있게 한다.
// 담는 쪽은 saver.js, 꺼내 주는 쪽은 sw.js. 브라우저 탭으로 놀 때는 아무것도 하지 않는다(데이터도 빠르기도 그대로).
const ROOT = new URL('./', location.href).href; // 담아 둔 화면은 baseURI가 '~상자이름/'이라 주소창 기준으로 잡는다
const RETRY = [30, 120, 600]; // 담다가 막히면 이만큼(초) 뒤에 다시
const WINDOW = matchMedia('(display-mode: standalone)');
const FULL = matchMedia('(display-mode: fullscreen)');
// 컴퓨터에서는 보통 탭을 F11로 키워도 fullscreen이 참이라, 휴대폰·태블릿에서만 믿는다
const HANDHELD = navigator.maxTouchPoints > 0 && !/Windows|Macintosh|CrOS/.test(navigator.userAgent);
const version = document.querySelector('meta[name=version]')?.content;

/** 홈 화면이나 바탕화면의 앱으로 열었는가 */
export const isApp = () => navigator.standalone === true || WINDOW.matches || (HANDHELD && FULL.matches);
/** 앱이 이미 화면을 가득 채웠는가 */
export const isFull = () => navigator.standalone === true || (HANDHELD && FULL.matches);

export class Offline {
  /** state: off(브라우저 탭이거나 못 하는 기기) | saving | ready | later(조금 뒤에 다시) */
  constructor(app) {
    this.app = app;
    this.state = 'off';
    this.done = 0;
    this.total = 0;
    this.onChange = null;
    this.worker = null;
    this.tries = 0;
    this.again = 0;
  }
  async start() {
    if (!isApp()) return WINDOW.addEventListener('change', () => this.start(), { once: true }); // 설치하면 이 탭이 앱 창이 된다
    if (!navigator.serviceWorker || !window.caches || !window.crypto?.subtle || !navigator.locks) return;
    const box = document.baseURI.match(/\/~(\w+)\/$/)?.[1];
    if (box) navigator.locks.request(`mallang-${box}`, () => new Promise(() => {})); // 쓰는 동안 지우지 못하게 쥐고 있는다
    navigator.serviceWorker.addEventListener('message', (e) => e.ports[0]?.postMessage(version));
    navigator.serviceWorker.startMessages?.();
    try {
      await navigator.serviceWorker.register(`${ROOT}sw.js`, { updateViaCache: 'none' });
    } catch {
      return;
    }
    this._set({ state: 'saving' });
    const retry = () => this.state === 'later' && !document.hidden && this._go();
    addEventListener('online', retry);
    document.addEventListener('visibilitychange', retry);
    setTimeout(() => this._go(), 4000); // 첫 화면부터 뜨고 나서
  }
  _go() {
    if (this.worker) return;
    clearTimeout(this.again);
    this._set({ state: 'saving' });
    const w = (this.worker = new Worker(`${ROOT}src/core/saver.js`));
    const tell = (go) => w.postMessage({ go, playing: this.app.state === 'play' });
    const watch = setInterval(tell, 1000, false);
    const end = (m) => {
      clearInterval(watch);
      w.terminate();
      this.worker = null;
      if (m.first) this._cheer();
      if (m.state === 'later') {
        console.info('담기를 조금 뒤로 미룬다:', m.why);
        this.again = setTimeout(() => this._go(), RETRY[Math.min(this.tries++, RETRY.length - 1)] * 1000);
      }
      this._set(m);
    };
    w.onmessage = ({ data }) => (data.state === 'saving' ? this._set(data) : end(data));
    w.onerror = () => end({ state: 'later', why: '일꾼을 부르지 못함' });
    tell(true);
  }
  _set({ state, done = this.done, total = this.total }) {
    Object.assign(this, { state, done, total });
    this.onChange?.();
  }
  _cheer() {
    navigator.storage?.persist?.().catch(() => {}); // 기기가 자리를 비울 때 지우지 말아 달라고 부탁
    if (this.app.state !== 'play') this.app.ui.toast('이제 인터넷이 없어도 놀 수 있어!');
  }
}
