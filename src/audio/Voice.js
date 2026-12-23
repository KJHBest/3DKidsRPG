// 대사 음성: assets/voice/<이름>.mp3 를 필요할 때 받아 튼다. 음성이 없는 대사는 조용히 글만 나온다.
// 음성 만들기는 tools/voice/README.md
import { voiceKey } from './voiceKey.js';

const DIR = new URL('./assets/voice/', document.baseURI);
const KEEP = 12; // 풀어 둔 소리를 이만큼만 기억한다
const PATIENCE = 4000; // 느린 인터넷에서 말풍선이 이보다 오래 기다리지 않게(ms)

export class Voice {
  constructor(audio) {
    this.audio = audio;
    this.cache = new Map();
    this.now = null;
  }
  /** 만들어 둔 음성의 목록. 첫 대사 때 한 번만 받는다 */
  _list() {
    this.list ??= fetch(new URL('index.json', DIR))
      .then((r) => (r.ok ? r.json() : {}))
      .then((d) => new Set(d.keys ?? []))
      .catch(() => {
        this.list = null; // 잠깐 끊긴 것이면 다음 대사 때 다시
        return new Set();
      });
    return this.list;
  }
  get on() {
    return (this.audio.settings.voice ?? 1) > 0;
  }
  async _get(key) {
    if (!(await this._list()).has(key)) return null;
    let p = this.cache.get(key);
    if (!p) {
      p = fetch(new URL(`${key}.mp3`, DIR))
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status))))
        .then((d) => this.audio.ctx.decodeAudioData(d))
        .catch(() => {
          this.cache.delete(key);
          return null;
        });
    } else this.cache.delete(key);
    this.cache.set(key, p); // 방금 쓴 것이 맨 뒤로
    if (this.cache.size > KEEP) this.cache.delete(this.cache.keys().next().value);
    return p;
  }
  /** 곧 할 말을 미리 받아 둔다 */
  prepare(who, line) {
    if (line && this.on && this.audio.ctx) this._get(voiceKey(who, line));
  }
  /**
   * 말한다. 하던 말은 끊는다. 돌려주는 것: {busy(받는 중이거나 말하는 중), said(말이 나왔는가), time(말 길이, 초)}
   */
  say(who, line) {
    this.stop();
    const v = { busy: false, said: false, time: 0, src: null };
    const { ctx } = this.audio;
    if (!this.on || !ctx || !line) return v;
    this.now = v;
    v.busy = true;
    const late = setTimeout(() => this._end(v), PATIENCE);
    this._get(voiceKey(who, line)).then((buf) => {
      clearTimeout(late);
      if (this.now !== v || !v.busy) return;
      if (!buf) return this._end(v);
      v.src = ctx.createBufferSource();
      v.src.buffer = buf;
      v.src.connect(this.audio.voiceBus);
      v.src.onended = () => this._end(v);
      v.time = buf.duration;
      v.said = true;
      v.src.start();
      this.audio.hush(true);
    });
    return v;
  }
  _end(v) {
    v.busy = false;
    if (this.now !== v) return;
    this.now = null;
    this.audio.hush(false);
  }
  stop() {
    const v = this.now;
    if (!v) return;
    this._end(v);
    if (v.src) {
      v.src.onended = null;
      v.src.stop();
    }
  }
}
