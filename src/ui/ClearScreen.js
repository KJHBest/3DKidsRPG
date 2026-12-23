// 월드 클리어 결과와 마지막 엔딩. 꽃가루는 2D 캔버스에 각진 색종이로 그린다.
import { el, $, btn, num, mmss, countUp, wait, calm } from './dom.js';
import { icon } from './icons.js';
import { MapScreen } from './MapScreen.js';

const PARTY = ['#ff5d7a', '#ffb93a', '#ffe27a', '#5fd67c', '#4fa8ff', '#a47bf5', '#ff9fd0'];
class Confetti {
  constructor() { this.el = el('<canvas class="confetti" aria-hidden="true"></canvas>'); this.list = []; }
  burst(n) { if (calm()) return; this.el.width = innerWidth; this.el.height = innerHeight; for (let i = 0; i < n; i++) { const left = i % 2; this.list.push({ x: left ? -10 : innerWidth + 10, y: innerHeight * (0.35 + Math.random() * 0.4), vx: (left ? 1 : -1) * (120 + Math.random() * innerWidth * 0.75), vy: -(260 + Math.random() * innerHeight * 0.9), r: 5 + Math.random() * 8, a: Math.random() * 6, w: (Math.random() - 0.5) * 12, c: PARTY[i % 7], s: 3 + (i % 3), t: 0 }); } }
  /** 위에서 살랑살랑 내리는 꽃가루 */
  rain(dt) { if (calm() || this.list.length > 130 || Math.random() > dt * 26) return; this.list.push({ x: Math.random() * innerWidth, y: -20, vx: 0, vy: 40, r: 5 + Math.random() * 7, a: 0, w: (Math.random() - 0.5) * 8, c: PARTY[(Math.random() * 7) | 0], s: 3 + ((Math.random() * 3) | 0), t: 0 }); if (this.el.width !== innerWidth) { this.el.width = innerWidth; this.el.height = innerHeight; } }
  update(dt) {
    if (!this.list.length) return; const c = this.el.getContext('2d'); c.clearRect(0, 0, this.el.width, this.el.height);
    this.list = this.list.filter((p) => p.y < innerHeight + 30 && p.t < 12);
    for (const p of this.list) { p.t += dt; const drag = Math.exp(-dt * 1.7); p.vx = p.vx * drag + Math.sin(p.t * 3 + p.a) * 30 * dt * 6; p.vy = Math.min(150, p.vy * drag + 520 * dt); p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt; c.fillStyle = p.c; c.beginPath(); for (let i = 0; i < p.s; i++) { const a = p.a + (i / p.s) * 6.283; c.lineTo(p.x + Math.cos(a) * p.r, p.y + Math.sin(a) * p.r * Math.abs(Math.cos(p.t * 4 + p.w))); } c.fill(); }
  }
}

export class ClearScreen {
  constructor(ui) { this.ui = ui; this.el = el('<section class="screen clear" aria-label="클리어"></section>'); this.party = new Confetti(); addEventListener('resize', () => { if (this.run) this._frame(true); }); this.actions = { next: () => this.ui.play(this.r.next.id) }; }
  show(r) {
    this.r = r; const run = (this.run = {}), last = r.ending || !r.next, word = [...'클리어!'].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('');
    this.el.innerHTML = `<h1 class="clear-word" aria-label="클리어!">${word}</h1><div class="panel clear-card"><h2>${r.def.name}</h2><div class="big-stars" aria-label="별조각 ${r.stars.filter(Boolean).length}개">${r.stars.map((s) => `<i class="${s ? 'got' : ''}">${icon('starEmpty')}${s ? icon('star') : ''}</i>`).join('')}</div>
      <dl><div>${icon('coin')}<dt>코인</dt><dd class="v-coin">0</dd></div><div>${icon('clock')}<dt>시간</dt><dd class="v-time">0:00</dd></div><div class="total">${icon('crown')}<dt>점수</dt><dd class="v-score">0</dd><em class="record" hidden>신기록!</em></div></dl><p class="news"></p>
      <div class="clear-btns">${last ? btn('무지개 보러 가기', { tone: 'sun', cls: 'big', icon: icon('worldstar'), attr: 'data-act="ending" data-sfx="ui_open" data-focus' }) : btn('다음 세상', { tone: 'sun', cls: 'big', icon: icon('next'), attr: 'data-act="next" data-sfx="ui_open" data-focus' })}<div class="pair">${btn('지도', { tone: 'mint', icon: icon('map'), attr: 'data-act="map"' })}${btn('다시', { tone: 'coral', icon: icon('retry'), attr: 'data-act="retry"' })}</div></div></div>`;
    this.el.prepend(this.party.el); this.party.burst(110); this._frame(true); this._sequence(r, run);
  }
  hide() { this.run = null; this.party.list.length = 0; this._frame(false); }
  update(dt) { this.party.update(dt); }
  /** 화면 중심을 옮겨 슬라임이 결과 카드에 가리지 않게 한다 */
  _frame(on) { const c = this.ui.game.camera.cam, W = innerWidth, H = innerHeight, wide = W > H * 0.95; if (on) c.setViewOffset(W, H, wide ? W * 0.23 : 0, wide ? 0 : H * 0.17, W, H); else c.clearViewOffset(); }
  /** 별 → 코인 → 시간 → 점수 차례로 채운다. 화면을 떠나면 멈춘다 */
  async _sequence(r, run) {
    const alive = () => this.run === run, q = (s) => $(this.el, s), left = r.stars.filter((s) => !s).length;
    q('.news').textContent = r.first && r.next ? `새로운 세상이 열렸어: ${r.next.name}!` : left ? `숨은 별조각이 ${left}개 남아 있어!` : '별조각을 모두 찾았어, 최고야!'; await wait(calm() ? 0 : 1100); if (!alive()) return;
    for (const s of this.el.querySelectorAll('.big-stars .got')) { s.classList.add('pop'); this.ui.sfx('checkpoint'); await wait(380); if (!alive()) return; }
    await countUp(r.coins, 0.6, (v) => alive() && (q('.v-coin').innerHTML = `${num(v)}<small> / ${num(r.coinsTotal)}</small>`)); if (!alive()) return; await countUp(r.time, 0.45, (v) => alive() && (q('.v-time').textContent = mmss(v))); if (!alive()) return; await countUp(r.score, 0.9, (v) => alive() && (q('.v-score').textContent = num(v))); if (!alive()) return;
    q('.total').classList.add('done'); if (r.best) { q('.record').hidden = false; this.ui.sfx('solve'); this.party.burst(40); }
  }
}

/** 엔딩: 3D 지도의 섬들이 큰 아치로 늘어서고, 슬라임이 뛰어간 자리마다 무지개가 돌아온다 */
export class EndingScreen {
  constructor(ui) { this.ui = ui; this.el = el('<section class="screen ending" aria-label="엔딩"></section>'); this.party = new Confetti(); addEventListener('resize', () => { if (this.ui.current === this) this._layout(); }); }
  show() {
    const g = this.ui.game, s = g.save, worlds = g.WORLDS.map((w) => s.world(w.id)), sum = (k) => worlds.reduce((n, w) => n + w[k], 0), stars = s.starCount, all = worlds.length * 3, clothes = s.data.owned.filter((k) => k !== 'color:mint').length;
    const stat = (ic, name, v, unit = '') => `<div>${icon(ic)}<dt>${name}</dt><dd>${v}<small>${unit}</small></dd></div>`;
    this.el.innerHTML = `<div class="end-body"><h1>무지개가 돌아왔어!</h1><p class="tale"><span>일곱 빛깔이 하늘에 다시 걸리고,</span> <span>먹구름 대왕도 이제 말랑 슬라임의 친구.</span> <span>고마워, 꼬마 영웅!</span></p>
      <div class="panel end-card"><dl>${stat('star', '별조각', stars, ` / ${all}`)}${stat('crown', '점수', num(sum('bestScore')))}${stat('clock', '모험 시간', mmss(sum('bestTime')))}${stat('outfit', '모은 옷', clothes, '벌')}</dl><p class="news">${stars >= all ? '별조각을 모두 찾은 진짜 영웅이야!' : `아직 숨은 별조각이 ${all - stars}개! 다시 찾아볼까?`}</p>
      <div class="pair">${btn('지도로', { tone: 'sun', icon: icon('map'), attr: 'data-act="map" data-focus' })}${btn('처음으로', { tone: 'mint', icon: icon('home'), attr: 'data-act="title"' })}</div></div></div>`;
    this.el.prepend(this.party.el); this.ui.sfx('clear'); this.t = 0; this.scene = (this.ui.screens.map ??= new MapScreen(this.ui)).ensureScene(); this.scene.startParade(); this._layout();
  }
  /** 섬 일곱 개를 아치 모양으로. 글과 카드는 아치 안쪽에 들어간다 */
  _layout() {
    const W = innerWidth, H = innerHeight, wide = W > H * 0.95, size = wide ? Math.min(W * 0.14, H * 0.27) : W * 0.23, cx = W / 2, cy = wide ? H * 0.86 : H * 0.4, rx = wide ? Math.min(W * 0.42, H * 0.92) : W * 0.385, ry = cy - size * (wide ? 0.62 : 0.8);
    this.scene.layout(Array.from({ length: 7 }, (_, i) => { const a = Math.PI * (1 - i / 6); return { x: cx + Math.cos(a) * rx, y: cy - Math.sin(a) * ry, size }; }), { road: 0.3, sag: 0 });
  }
  hide() { this.party.list.length = 0; }
  update(dt) { this.t += dt; this.scene.update(dt); if (this.t > 5) this.party.rain(dt * 2); this.party.update(dt); }
}
