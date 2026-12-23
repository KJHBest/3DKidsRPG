// WebAudio로 전부 합성하는 음악/효과음 (외부 음원 없음)
import { SONGS, SCALES } from './songs.js';

const hz = (m) => 440 * 2 ** ((m - 69) / 12);
/** 음색: [파형, 배음비율, 배음크기, 어택, 감쇠(초), 필터(Hz 배수)] */
const VOICES = {
  musicbox: { t: 'sine', h: [[1, 1], [4, 0.28], [6.8, 0.08]], a: 0.003, d: 1.3, v: 0.3 },
  bell: { t: 'sine', h: [[1, 1], [2.76, 0.3], [5.4, 0.12]], a: 0.003, d: 1.9, v: 0.24 },
  marimba: { t: 'sine', h: [[1, 1], [4, 0.35]], a: 0.002, d: 0.42, v: 0.42 },
  pluck: { t: 'triangle', h: [[1, 1], [2, 0.3]], a: 0.003, d: 0.38, v: 0.3 },
  oud: { t: 'sawtooth', h: [[1, 0.6], [2.005, 0.22]], a: 0.004, d: 0.55, v: 0.24, lp: 5 },
  harpsi: { t: 'sawtooth', h: [[1, 0.5], [2, 0.3], [4, 0.12]], a: 0.002, d: 0.7, v: 0.17, lp: 7 },
  flute: { t: 'triangle', h: [[1, 1], [2, 0.16]], a: 0.035, d: 0.3, v: 0.27, hold: true, vib: 5 },
  brass: { t: 'sawtooth', h: [[1, 0.55], [1.004, 0.45]], a: 0.025, d: 0.16, v: 0.17, hold: true, lp: 4 },
  soft: { t: 'sine', h: [[1, 1], [2, 0.2]], a: 0.02, d: 0.9, v: 0.45 },
  saw: { t: 'sawtooth', h: [[1, 0.6], [0.5, 0.4]], a: 0.005, d: 0.28, v: 0.3, lp: 3 },
};
// 드럼: 8분음표 칸별 [k 킥, s 스네어, h 하이햇, c 콩가, j 방울]
const KITS = {
  none: '', skip: 'k h s h k k s h', maqsum: 'k s h s k h s h', sleigh: 'j . j j j . j j', conga: 'k c . c k . c c', march: 'k h s h k h s s', waltz: 'k . h . h .', drive: 'k h s k k h s h',
};

export class Audio {
  constructor(settings) {
    this.settings = settings; this.ctx = null; this.song = null; this.want = null; this.last = {};
    const go = () => this.unlock();
    for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, go, { passive: true });
  }
  /** 브라우저 정책상 첫 입력 이후에 소리를 켠다 */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !this.paused) this.ctx.resume(); return; }
    const AC = window.AudioContext ?? window.webkitAudioContext; if (!AC) return;
    const c = (this.ctx = new AC());
    this.master = c.createDynamicsCompressor(); this.master.threshold.value = -14; this.master.ratio.value = 5; this.master.connect(c.destination);
    this.sfxBus = c.createGain(); this.musBus = c.createGain(); this.duck = c.createGain(); this.sfxBus.connect(this.master); this.musBus.connect(this.duck); this.duck.connect(this.master);
    // 잔향: 감쇠 노이즈 임펄스
    const len = c.sampleRate * 1.8, ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2; }
    this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = 0.32; this.rev.connect(rg); rg.connect(this.master);
    this.musSend = c.createGain(); this.musSend.gain.value = 0.35; this.musBus.connect(this.musSend); this.musSend.connect(this.rev);
    this.sfxSend = c.createGain(); this.sfxSend.gain.value = 0.2; this.sfxBus.connect(this.sfxSend); this.sfxSend.connect(this.rev);
    const n = c.sampleRate, nb = (this.noise = c.createBuffer(1, n, n)), nd = nb.getChannelData(0); for (let i = 0; i < n; i++) nd[i] = Math.random() * 2 - 1;
    this.setVolumes(); if (this.want) this.music(this.want);
  }
  setVolumes() { if (!this.ctx) return; const t = this.ctx.currentTime; this.musBus.gain.setTargetAtTime(this.settings.music ** 1.4 * 0.55, t, 0.05); this.sfxBus.gain.setTargetAtTime(this.settings.sfx ** 1.4 * 0.9, t, 0.02); }
  /** 일시정지: 음악을 작고 먹먹하게 */
  pause(on) { this.paused = false; if (this.ctx) this.duck.gain.setTargetAtTime(on ? 0.3 : 1, this.ctx.currentTime, 0.15); }

  // ── 합성 기본기 ───────────────────────────────────────
  _note(voice, midi, t, dur, vel = 1, out = this.musBus) {
    const c = this.ctx, V = VOICES[voice], f = hz(midi), g = c.createGain(), end = V.hold ? t + dur + V.d : t + Math.max(V.d, 0.08);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(V.v * vel, t + V.a); if (V.hold) { g.gain.setValueAtTime(V.v * vel * 0.85, t + Math.max(V.a, dur * 0.85)); g.gain.exponentialRampToValueAtTime(0.0005, end); } else g.gain.exponentialRampToValueAtTime(0.0005, end);
    let node = g; if (V.lp) { const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(Math.min(9000, f * V.lp * 1.6), t); lp.frequency.exponentialRampToValueAtTime(Math.max(200, f * V.lp * 0.5), end); g.connect(lp); node = lp; } node.connect(out);
    for (const [m, a] of V.h) { const o = c.createOscillator(), og = c.createGain(); o.type = V.t; o.frequency.value = f * m; og.gain.value = a; if (V.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = V.vib; lg.gain.value = f * 0.006; l.connect(lg); lg.connect(o.frequency); l.start(t + 0.12); l.stop(end); } o.connect(og); og.connect(g); o.start(t); o.stop(end + 0.02); }
  }
  /** 주파수 슬라이드 톤 */
  _slide(f0, f1, dur, o = {}) {
    const c = this.ctx, t = c.currentTime + (o.at ?? 0), os = c.createOscillator(), g = c.createGain(); os.type = o.type ?? 'sine'; os.frequency.setValueAtTime(f0, t); os.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur * (o.bend ?? 1));
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v ?? 0.3, t + (o.a ?? 0.005)); g.gain.exponentialRampToValueAtTime(0.0005, t + dur); os.connect(g); g.connect(this.sfxBus); os.start(t); os.stop(t + dur + 0.02);
  }
  /** 필터 노이즈 (바람/물/불/얼음) */
  _hiss(f0, f1, dur, o = {}) {
    const c = this.ctx, t = c.currentTime + (o.at ?? 0), s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; b.type = o.type ?? 'bandpass'; b.Q.value = o.q ?? 1; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v ?? 0.3, t + (o.a ?? 0.01)); g.gain.exponentialRampToValueAtTime(0.0005, t + dur); s.connect(b); b.connect(g); g.connect(o.out ?? this.sfxBus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  _seq(voice, notes, gap, vel = 1) { const t = this.ctx.currentTime; notes.forEach((n, i) => n != null && this._note(voice, n, t + i * gap, gap, vel, this.sfxBus)); }

  sfx(name, o = {}) {
    if (!this.ctx || this.ctx.state !== 'running' || this.settings.sfx <= 0) return; const now = this.ctx.currentTime; if (now - (this.last[name] ?? -1) < 0.03) return; this.last[name] = now; SFX[name]?.(this, o);
  }

  // ── 음악 시퀀서 ───────────────────────────────────────
  music(id) {
    this.want = id; if (!this.ctx || this.song?.id === id) return; const S = SONGS[id] ?? SONGS.title; clearInterval(this.timer);
    this.song = { id, S, step: 0, t: this.ctx.currentTime + 0.35 }; this.timer = setInterval(() => this._schedule(), 60);
  }
  _schedule() {
    const c = this.ctx, m = this.song; if (c.state !== 'running' || !m) return; if (m.t < c.currentTime - 0.3) m.t = c.currentTime + 0.05; // 백그라운드 복귀
    while (m.t < c.currentTime + 0.22) { this._playStep(m); m.step++; m.t += 30 / m.S.bpm; }
  }
  _playStep({ S, step, t }) {
    const sc = SCALES[S.scale], N = S.melody.length, bar = Math.floor(step / S.beats), pos = step % S.beats, i = step % N, loop = Math.floor(step / N), d8 = 30 / S.bpm; const deg = (n) => S.key + 12 * Math.floor((n - 1) / 7) + sc[(((n - 1) % 7) + 7) % 7]; const root = S.chords[bar % S.chords.length];
    const tok = S.melody[i]; // 멜로디 (첫 바퀴는 도입부로 절반만)
    if (tok !== '.' && tok !== '-') { let len = 1; while (S.melody[i + len] === '-') len++; const oct = (tok.match(/'/g) ?? []).length - (tok.match(/,/g) ?? []).length, midi = deg(parseInt(tok, 10)) + 12 * oct + 12; this._note(S.lead, midi, t, len * d8, 0.85 + (pos === 0 ? 0.15 : 0)); if (loop % 3 === 2 && len > 1) this._note(S.arp, midi + 12, t + d8 * 0.5, d8, 0.25); }
    const hop = S.beats === 6 ? [0] : [0, 3, 4, 6]; if (hop.includes(pos)) this._note(S.bass, deg(root + (pos === 4 || pos === 6 ? 4 : 0)) - 12, t, d8 * 1.6, pos === 0 ? 0.9 : 0.55);
    const ar = [0, 2, 4, 7, 4, 2, 4, 2][pos]; if (loop % 2 === 1 || pos % 2 === 1) this._note(S.arp, deg(root + ar) + 12, t, d8, 0.3);
    if (pos === 0) this._pad([root, root + 2, root + 4].map(deg), t, S.beats * d8, S.pad);
    const k = KITS[S.kit]?.split(' ')[pos]; if (k && k !== '.') this._drum(k, t);
  }
  _pad(notes, t, dur, v) { const c = this.ctx, g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05 * v, t + dur * 0.35); g.gain.linearRampToValueAtTime(0, t + dur * 1.15); g.connect(lp); lp.connect(this.musBus); for (const n of notes) for (const d of [-6, 6]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(n + 12); o.detune.value = d; o.connect(g); o.start(t); o.stop(t + dur * 1.2); } }
  _drum(k, t) {
    const at = t - this.ctx.currentTime, out = this.musBus; if (k === 'k' || k === 'c') { const c = this.ctx, o = c.createOscillator(), g = c.createGain(), hi = k === 'c'; o.frequency.setValueAtTime(hi ? 330 : 130, t); o.frequency.exponentialRampToValueAtTime(hi ? 190 : 45, t + 0.1); g.gain.setValueAtTime(hi ? 0.22 : 0.42, t); g.gain.exponentialRampToValueAtTime(0.001, t + (hi ? 0.16 : 0.2)); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.22); }
    if (k === 's') this._hiss(1800, 1300, 0.12, { at, v: 0.13, q: 0.7, out }); if (k === 'h') this._hiss(8000, 7000, 0.045, { at, v: 0.07, type: 'highpass', out }); if (k === 'j') this._hiss(9500, 8800, 0.09, { at, v: 0.06, q: 6, out });
  }
}

const PENTA = [0, 2, 4, 7, 9];
const SFX = {
  coin: (a, { combo = 1 }) => { const i = Math.min(combo - 1, 14), n = 76 + PENTA[i % 5] + 12 * Math.floor(i / 5); a._seq('musicbox', [n, n + 7], 0.06, 0.9); },
  jump: (a) => a._slide(260, 620, 0.17, { v: 0.26, type: 'triangle' }),
  jump2: (a) => { a._slide(420, 980, 0.2, { v: 0.24, type: 'triangle' }); a._hiss(2500, 5200, 0.16, { v: 0.07 }); },
  land: (a, { v = 0.5 }) => { a._slide(210, 90, 0.12, { v: 0.12 + v * 0.22 }); a._hiss(700, 300, 0.1, { v: 0.08 * v }); },
  bounce: (a) => { a._slide(190, 880, 0.32, { v: 0.32, type: 'triangle', bend: 0.7 }); a._slide(380, 1500, 0.26, { v: 0.1, at: 0.04 }); },
  bump: (a) => { a._slide(320, 140, 0.13, { v: 0.25, type: 'square' }); a._hiss(1200, 500, 0.12, { v: 0.12 }); },
  stomp: (a) => { a._slide(520, 110, 0.2, { v: 0.32, type: 'triangle' }); a._seq('marimba', [79, 84], 0.06, 0.7); },
  hurt: (a) => { a._slide(620, 210, 0.3, { v: 0.24, type: 'square' }); },
  bubble: (a) => { for (let i = 0; i < 5; i++) a._slide(300 + i * 90, 620 + i * 130, 0.12, { v: 0.16, at: i * 0.08 }); },
  pop: (a) => { a._slide(900, 1700, 0.06, { v: 0.3 }); a._hiss(3500, 1500, 0.05, { v: 0.15 }); },
  fall: (a) => a._slide(760, 130, 0.6, { v: 0.2, type: 'triangle' }),
  splash: (a) => { a._hiss(1600, 400, 0.5, { v: 0.4, q: 0.6 }); a._slide(500, 160, 0.25, { v: 0.16 }); },
  sizzle: (a) => { a._hiss(5200, 2400, 0.7, { v: 0.26, q: 0.8 }); },
  element_fire: (a) => { a._hiss(400, 2600, 0.55, { v: 0.4, q: 0.7 }); a._seq('brass', [60, 64, 67, 72], 0.08, 0.9); },
  element_water: (a) => { for (let i = 0; i < 6; i++) a._slide(420 + i * 110, 820 + i * 160, 0.13, { v: 0.14, at: i * 0.05 }); a._seq('bell', [67, 71, 74, 79], 0.08, 0.9); },
  element_ice: (a) => { a._hiss(6000, 9500, 0.5, { v: 0.12, q: 4 }); a._seq('bell', [79, 83, 86, 91, 95], 0.06, 0.8); },
  shoot_fire: (a) => { a._hiss(900, 300, 0.25, { v: 0.3 }); a._slide(520, 200, 0.18, { v: 0.14, type: 'sawtooth' }); },
  shoot_water: (a) => a._slide(300, 900, 0.14, { v: 0.26 }),
  shoot_ice: (a) => { a._slide(1500, 2600, 0.14, { v: 0.12, type: 'triangle' }); a._hiss(7000, 9000, 0.12, { v: 0.1, q: 3 }); },
  gate_hit: (a) => { a._slide(300, 180, 0.14, { v: 0.25, type: 'triangle' }); a._hiss(2600, 1300, 0.14, { v: 0.16 }); },
  melt: (a) => { a._hiss(4200, 700, 1.1, { v: 0.26 }); for (let i = 0; i < 6; i++) a._slide(1500 - i * 140, 900 - i * 90, 0.16, { v: 0.09, at: i * 0.09 }); },
  extinguish: (a) => a._hiss(6500, 900, 1.2, { v: 0.36, q: 0.5 }),
  burn: (a) => { for (let i = 0; i < 8; i++) a._hiss(900 + Math.random() * 1500, 500, 0.12, { v: 0.2, at: i * 0.09 }); a._hiss(500, 1600, 0.9, { v: 0.2, q: 0.6 }); },
  ignite: (a) => { a._hiss(300, 2200, 0.45, { v: 0.34, q: 0.6 }); a._seq('marimba', [67, 74], 0.09, 0.9); },
  grow: (a) => { [60, 62, 64, 67, 69, 72, 76, 79].forEach((n, i) => a._note('marimba', n, a.ctx.currentTime + i * 0.075, 0.1, 0.8, a.sfxBus)); a._slide(180, 720, 0.7, { v: 0.12, type: 'triangle' }); },
  freeze: (a) => { a._hiss(9000, 5200, 0.4, { v: 0.16, q: 3 }); a._seq('bell', [95, 91, 86], 0.05, 0.7); },
  floe: (a) => a._seq('bell', [88 + PENTA[Math.floor(Math.random() * 5)]], 0.05, 0.28),
  door: (a) => { a._hiss(180, 110, 1.5, { v: 0.5, q: 0.8 }); a._seq('brass', [55, 62, 67], 0.16, 0.8); },
  solve: (a) => a._seq('musicbox', [72, 76, 79, 84], 0.09, 1),
  chest: (a) => { a._slide(150, 320, 0.25, { v: 0.16, type: 'triangle' }); a._seq('musicbox', [67, 71, 74, 79, 83], 0.07, 1); },
  checkpoint: (a) => a._seq('bell', [72, 79, 84], 0.11, 1),
  star: (a) => { a._seq('musicbox', [76, 79, 84, 88, 91, 96], 0.085, 1.2); a._hiss(7000, 10000, 0.8, { v: 0.06, q: 5 }); },
  heart: (a) => a._seq('bell', [76, 83], 0.1, 0.9),
  talk: (a) => { for (let i = 0; i < 4; i++) a._slide(420 + Math.random() * 320, 380 + Math.random() * 380, 0.07, { v: 0.14, at: i * 0.075, type: 'triangle' }); },
  clear: (a) => { a._seq('brass', [67, 67, 67, 72, null, 67, 72, 76, 79], 0.13, 1.1); a._seq('musicbox', [null, null, null, 84, 88, 91, 96, 100, 103], 0.13, 1); },
  ui_click: (a) => a._slide(520, 760, 0.07, { v: 0.2, type: 'triangle' }),
  ui_open: (a) => a._seq('marimba', [67, 72], 0.05, 0.7),
  buy: (a) => a._seq('musicbox', [79, 84, 88, 91], 0.07, 1.1),
  deny: (a) => a._slide(230, 170, 0.18, { v: 0.2, type: 'square' }),
  boss_hit: (a) => { a._slide(300, 60, 0.5, { v: 0.4, type: 'sawtooth' }); a._seq('brass', [60, 63, 66], 0.07, 1); },
  boss_slam: (a) => { a._slide(120, 32, 0.45, { v: 0.6 }); a._hiss(500, 120, 0.4, { v: 0.35 }); },
};
