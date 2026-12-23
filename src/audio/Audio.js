// WebAudio로 전부 합성하는 음악/효과음. 대사 음성만 파일을 쓴다(Voice.js)
import { SONGS, SCALES } from './songs.js';
import { VOICES, KITS, SOFT_LEAD, MOODS } from './voices.js';
import { SFX, GAPS } from './sfx.js';
import { Voice } from './Voice.js';

const hz = (m) => 440 * 2 ** ((m - 69) / 12);
export class Audio {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null;
    this.song = null;
    this.want = null;
    this.last = {};
    this.intensity = 0;
    this.away = false;
    this.voice = new Voice(this);
    const go = () => this.unlock();
    for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, go, { passive: true });
  }
  /** 브라우저 정책상 첫 입력 이후에 소리를 켠다. 입력이 왔다면 화면을 보고 있는 것이므로 멈춤도 푼다 */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state !== 'running') this.suspend(false);
      return;
    }
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (!AC) return;
    this._build(new AC());
    if (this.want) this.music(this.want);
  }
  /** 화면을 벗어나면 소리를 통째로 멈추고(true), 돌아오면 이어서 튼다(false) */
  suspend(on) {
    this.away = on;
    clearInterval(this.timer);
    this.timer = null;
    const c = this.ctx;
    if (!c) return;
    if (on) {
      if (c.state === 'running') c.suspend().catch(() => {});
      return;
    }
    if (c.state !== 'running') c.resume().catch(() => {});
    if (this.song) this._startClock();
  }
  /** 신나는 정도 0..1 (놀이기구를 타는 동안 올린다): 밝은 소리, 살짝 빠르게, 꾸밈음 추가 */
  setIntensity(v) {
    this.intensity = Math.max(0, Math.min(1, v || 0));
    this._bright();
  }
  _bright() {
    if (this.ctx) this.tone.frequency.setTargetAtTime(6500 + 11500 * this.intensity, this.ctx.currentTime, 0.4);
  }
  /** 믹서 연결: 효과음·음악 → (잔향) → 압축기 → 출력 */
  _build(c) {
    this.ctx = c;
    this.master = c.createDynamicsCompressor();
    this.master.threshold.value = -14;
    this.master.ratio.value = 5;
    // 소리가 한꺼번에 몰려도 찢어지지 않게: 리미터 + 부드러운 천장
    const limit = c.createDynamicsCompressor(),
      trim = c.createGain(),
      ceil = c.createWaveShaper();
    limit.threshold.value = -5;
    limit.knee.value = 2;
    limit.ratio.value = 20;
    limit.attack.value = 0.001;
    limit.release.value = 0.12;
    trim.gain.value = 0.4; // 천장 곡선의 입력 범위(-1..1)에 맞춘다
    ceil.curve = Float32Array.from({ length: 2049 }, (_, i) => softCeil((i / 1024 - 1) / 0.4));
    this.master.connect(limit);
    limit.connect(trim);
    trim.connect(ceil);
    ceil.connect(c.destination);
    this.sfxBus = c.createGain();
    this.musBus = c.createGain();
    this.duck = c.createGain();
    this.quiet = c.createGain(); // 누가 말하는 동안 음악을 낮춘다
    this.voiceBus = c.createGain();
    this.voiceBus.connect(this.master);
    this.out = this.sfxBus;
    this.sfxBus.connect(this.master);
    this.tone = c.createBiquadFilter();
    this.tone.type = 'lowpass';
    this.tone.Q.value = 0.3;
    this.tone.frequency.value = 6500 + 11500 * this.intensity;
    this.musBus.connect(this.tone);
    this.tone.connect(this.quiet);
    this.quiet.connect(this.duck);
    this.duck.connect(this.master);
    // 잔향: 감쇠 노이즈 임펄스
    const len = c.sampleRate * 1.8,
      ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2;
    }
    this.rev = c.createConvolver();
    this.rev.buffer = ir;
    const rg = c.createGain();
    rg.gain.value = 0.32;
    this.rev.connect(rg);
    rg.connect(this.master);
    this.musSend = c.createGain();
    this.musSend.gain.value = 0.35;
    this.duck.connect(this.musSend); // 일시정지 때 잔향도 함께 작아지게 duck 뒤에서 보낸다
    this.musSend.connect(this.rev);
    this.sfxSend = c.createGain();
    this.sfxSend.gain.value = 0.2;
    this.sfxBus.connect(this.sfxSend);
    this.sfxSend.connect(this.rev);
    const n = c.sampleRate,
      nb = (this.noise = c.createBuffer(1, n, n)),
      nd = nb.getChannelData(0);
    for (let i = 0; i < n; i++) nd[i] = Math.random() * 2 - 1;
    this.setVolumes();
  }
  setVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.musBus.gain.setTargetAtTime(this.settings.music ** 1.4 * 0.55, t, 0.05);
    this.sfxBus.gain.setTargetAtTime(this.settings.sfx ** 1.4 * 0.9, t, 0.02);
    this.voiceBus.gain.setTargetAtTime((this.settings.voice ?? 1) ** 1.4 * 1.3, t, 0.02);
  }
  /** 말소리가 잘 들리게 음악을 잠깐 줄인다 */
  hush(on) {
    if (this.ctx) this.quiet.gain.setTargetAtTime(on ? 0.4 : 1, this.ctx.currentTime, on ? 0.08 : 0.35);
  }
  /** 일시정지: 음악을 작게 */
  pause(on) {
    if (this.ctx) this.duck.gain.setTargetAtTime(on ? 0.3 : 1, this.ctx.currentTime, 0.15);
  }

  // ── 합성 기본기 ───────────────────────────────────────
  _note(voice, midi, t, dur, vel = 1, out = this.musBus) {
    const c = this.ctx,
      V = VOICES[voice],
      f = hz(midi),
      g = c.createGain(),
      end = V.hold ? t + dur + V.d : t + Math.max(V.d, 0.08);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(V.v * vel, t + V.a);
    if (V.hold) {
      g.gain.setValueAtTime(V.v * vel * 0.85, t + Math.max(V.a, dur * 0.85));
      g.gain.exponentialRampToValueAtTime(0.0005, end);
    } else g.gain.exponentialRampToValueAtTime(0.0005, end);
    let node = g;
    if (V.lp) {
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.min(9000, f * V.lp * 1.6), t);
      lp.frequency.exponentialRampToValueAtTime(Math.max(200, f * V.lp * 0.5), end);
      g.connect(lp);
      node = lp;
    }
    node.connect(out);
    for (const [m, a] of V.h) {
      const o = c.createOscillator(),
        og = c.createGain();
      o.type = V.t;
      o.frequency.value = f * m;
      og.gain.value = a;
      if (V.vib) {
        const l = c.createOscillator(),
          lg = c.createGain();
        l.frequency.value = V.vib;
        lg.gain.value = f * 0.006;
        l.connect(lg);
        lg.connect(o.frequency);
        l.start(t + 0.12);
        l.stop(end);
      }
      o.connect(og);
      og.connect(g);
      o.start(t);
      o.stop(end + 0.02);
    }
  }
  /** 주파수 슬라이드 톤 */
  _slide(f0, f1, dur, o = {}) {
    const c = this.ctx,
      t = c.currentTime + (o.at ?? 0),
      os = c.createOscillator(),
      g = c.createGain();
    os.type = o.type ?? 'sine';
    os.frequency.setValueAtTime(f0, t);
    os.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur * (o.bend ?? 1));
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(o.v ?? 0.3, t + (o.a ?? 0.005));
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    let node = os;
    if (o.lp) {
      node = c.createBiquadFilter();
      node.type = 'lowpass';
      node.frequency.value = o.lp;
      os.connect(node);
    }
    node.connect(g);
    g.connect(this.out);
    os.start(t);
    os.stop(t + dur + 0.02);
  }
  /** 필터 노이즈 (바람/물/불/얼음) */
  _hiss(f0, f1, dur, o = {}) {
    const c = this.ctx,
      t = c.currentTime + (o.at ?? 0),
      s = c.createBufferSource(),
      b = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = this.noise;
    s.loop = true;
    b.type = o.type ?? 'bandpass';
    b.Q.value = o.q ?? 1;
    b.frequency.setValueAtTime(f0, t);
    if (o.back) {
      // 지나가는 소리: 올라갔다가 다시 내려온다
      b.frequency.exponentialRampToValueAtTime(f1, t + dur * o.back);
      b.frequency.exponentialRampToValueAtTime(f0, t + dur);
    } else b.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(o.v ?? 0.3, t + (o.a ?? 0.01));
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    s.connect(b);
    b.connect(g);
    g.connect(o.out ?? this.out);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.02);
  }
  _seq(voice, notes, gap, vel = 1) {
    const t = this.ctx.currentTime;
    notes.forEach((n, i) => n != null && this._note(voice, n, t + i * gap, gap, vel, this.out));
  }
  _drumAt(times) {
    for (const at of times) this._slide(200, 70, 0.2, { v: 0.3, at });
  }
  /** 1을 중심으로 ±k 만큼 흔들린 배율: 같은 소리가 반복돼도 기계처럼 들리지 않게 */
  vary(k) {
    return 1 + (Math.random() * 2 - 1) * k;
  }

  /** 효과음. o.v = 크기 배율(land 는 충격 세기), 나머지는 sfx.js 참고 */
  sfx(name, o = {}) {
    if (!this.ctx || this.ctx.state !== 'running' || this.settings.sfx <= 0) return;
    const now = this.ctx.currentTime,
      key = o.n == null ? name : name + o.n;
    if (now - (this.last[key] ?? -1) < (GAPS[name] ?? 0.03)) return;
    this.last[key] = now;
    this._sfx(name, o);
  }
  _sfx(name, o = {}) {
    const f = SFX[name];
    if (!f) return;
    if (o.v == null || name === 'land') return f(this, o);
    const g = this.ctx.createGain();
    g.gain.value = Math.max(0, Math.min(1.3, o.v));
    g.connect(this.sfxBus);
    this.out = g;
    f(this, o);
    this.out = this.sfxBus;
  }

  // ── 음악 시퀀서 ───────────────────────────────────────
  /** 배경음악 바꾸기. SONGS 의 이름(월드 id, 'title', 'boss', 'park', 'game') */
  music(id) {
    this.want = id;
    if (!this.ctx || this.song?.id === id) return;
    this.song = { id, S: SONGS[id] ?? SONGS.title, step: 0, t: this.ctx.currentTime + 0.35 };
    if (!this.away) this._startClock();
  }
  _startClock() {
    clearInterval(this.timer);
    this.timer = setInterval(() => this._schedule(), 60);
  }
  _schedule() {
    const c = this.ctx,
      m = this.song;
    if (c.state !== 'running' || !m) return;
    if (m.t < c.currentTime - 0.3) m.t = c.currentTime + 0.05; // 타이머가 밀렸을 때 몰아 치지 않게
    while (m.t < c.currentTime + 0.22) {
      this._playStep(m);
      m.step++;
      m.t += this._stepLen(m.S);
    }
  }
  /** 한 칸(8분음표) 길이: 신날수록 조금 빨라진다 */
  _stepLen(S) {
    return 30 / (S.bpm * (1 + 0.07 * this.intensity));
  }
  _playStep({ S, step, t }) {
    const N = S.melody.length,
      loop = Math.floor(step / N),
      hot = this.intensity > 0.5;
    // 타는 중에는 조용한 판 대신 신나는 판으로
    let M = MOODS[loop % MOODS.length];
    if (hot && M.drum < 0.9) M = { ...M, soft: false, lead: 1, arp: 2, drum: 1, bass: 1, fill: true };
    const sc = SCALES[S.scale],
      key = S.key + (M.up ?? 0),
      bar = Math.floor(step / S.beats),
      pos = step % S.beats,
      i = step % N,
      d8 = this._stepLen(S);
    const deg = (n) => key + 12 * Math.floor((n - 1) / 7) + sc[(((n - 1) % 7) + 7) % 7];
    const root = S.chords[bar % S.chords.length];
    const lead = M.soft ? (SOFT_LEAD[S.lead] ?? S.lead) : S.lead;
    const tok = S.melody[i];
    if (tok !== '.' && tok !== '-') {
      let len = 1;
      while (S.melody[i + len] === '-') len++;
      const oct = (tok.match(/'/g) ?? []).length - (tok.match(/,/g) ?? []).length,
        d = parseInt(tok, 10) + 7 * oct + 7,
        accent = 0.85 + (pos === 0 ? 0.15 : 0);
      this._note(lead, deg(d), t, len * d8, accent * M.lead);
      if (M.harmony) this._note(lead, deg(chordBelow(d, root)), t, len * d8, 0.4 * M.lead);
      if ((loop % 3 === 2 || hot) && len > 1) this._note(S.arp, deg(d) + 12, t + d8 * 0.5, d8, 0.25);
    }
    if (S.comp) this._comp(S, M, root, bar, pos, t, d8, deg);
    else {
      const hop = S.beats === 6 ? [0] : M.drum ? [0, 3, 4, 6] : [0, 4];
      if (hop.includes(pos))
        this._note(S.bass, deg(root + (pos === 4 || pos === 6 ? 4 : 0)) - 12, t, d8 * 1.6, (pos === 0 ? 0.9 : 0.55) * M.bass);
    }
    const ar = [0, 2, 4, 7, 4, 2, 4, 2][pos];
    if (M.arp === 2 || pos % 2 === 1) this._note(S.arp, deg(root + ar) + 12, t, d8, 0.3);
    if (pos === 0) this._pad([root, root + 2, root + 4].map(deg), t, S.beats * d8, S.pad * M.pad);
    if (!M.drum) return;
    const k = KITS[S.kit]?.split(' ')[pos];
    if (k && k !== '.') this._drum(k, t, M.drum);
    if (hot && S.kit !== 'none' && pos % 2 === 1) this._drum('j', t, 0.7);
    // 네 마디마다 다음으로 넘어가는 짧은 장식
    if (M.fill && S.kit !== 'none' && bar % 4 === 3 && pos >= S.beats - 2) {
      this._drum('c', t, 0.8);
      this._drum('c', t + d8 / 2, 0.6);
    }
  }
  /** 왈츠 반주: 쿵(베이스) 짝 짝(화음) */
  _comp(S, M, root, bar, pos, t, d8, deg) {
    if (pos === 0) this._note(S.bass, deg(root + (bar % 2 ? 4 : 0)) - 12, t, d8 * 2, M.bass);
    else if (pos % 2 === 0) for (const n of [2, 4, 7]) this._note(S.comp, deg(root + n), t, d8, 0.55 * M.bass);
  }
  _pad(notes, t, dur, v) {
    const c = this.ctx,
      g = c.createGain(),
      lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1100;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.05 * v, t + dur * 0.35);
    g.gain.linearRampToValueAtTime(0, t + dur * 1.15);
    g.connect(lp);
    lp.connect(this.musBus);
    for (const n of notes)
      for (const d of [-6, 6]) {
        const o = c.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = hz(n + 12);
        o.detune.value = d;
        o.connect(g);
        o.start(t);
        o.stop(t + dur * 1.2);
      }
  }
  _drum(k, t, v = 1) {
    const at = t - this.ctx.currentTime,
      out = this.musBus;
    if (k === 'k' || k === 'c') {
      const c = this.ctx,
        o = c.createOscillator(),
        g = c.createGain(),
        hi = k === 'c';
      o.frequency.setValueAtTime(hi ? 330 : 130, t);
      o.frequency.exponentialRampToValueAtTime(hi ? 190 : 45, t + 0.1);
      g.gain.setValueAtTime((hi ? 0.22 : 0.42) * v, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + (hi ? 0.16 : 0.2));
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + 0.22);
    }
    if (k === 's') this._hiss(1800, 1300, 0.12, { at, v: 0.13 * v, q: 0.7, out });
    if (k === 'h') this._hiss(8000, 7000, 0.045, { at, v: 0.07 * v, type: 'highpass', out });
    if (k === 'j') this._hiss(9500, 8800, 0.09, { at, v: 0.06 * v, q: 6, out });
    if (k === 't') this._hiss(3200, 2600, 0.07, { at, v: 0.09 * v, q: 1.2, out });
  }
}
/** 멜로디 음 바로 아래에서 지금 화음에 맞는 음(도수) */
function chordBelow(d, root) {
  for (let n = d - 2; n > d - 7; n--) if ([0, 2, 4].includes((((n - root) % 7) + 7) % 7)) return n;
  return d - 7;
}
/** 0.7 까지는 그대로, 그 위는 0.95 에 부드럽게 눌러 담는다 */
function softCeil(x) {
  const v = Math.abs(x);
  return v < 0.7 ? x : Math.sign(x) * (0.7 + 0.25 * Math.tanh((v - 0.7) / 0.25));
}
