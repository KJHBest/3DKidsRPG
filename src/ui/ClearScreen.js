// 월드 클리어 결과와 마지막 엔딩.
import * as THREE from 'three';
import { el, $, btn, num, mmss, countUp, wait, calm, pathWorlds } from './dom.js';
import { icon } from './icons.js';
import { MapScreen } from './MapScreen.js';
import { Confetti } from './Confetti.js';

const isWide = () => innerWidth > innerHeight * 0.95;
const _from = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _look = new THREE.Vector3();

/** 주인공을 앞에서 가까이 비추는 카메라. 좌우로 천천히 돌고, 슬라임은 카메라를 보며 콩콩 뛴다 */
class HeroCam {
  constructor(app) {
    this.app = app;
    this.t = 0;
    this.hop = 0.8;
    const p = app.player;
    this.base = this._openSide(p.facing + Math.PI);
    this.pos = app.camera.cam.position.clone();
    this.look = p.pos.clone();
  }
  get dist() {
    return isWide() ? 4.6 : 6.4;
  }
  /** 벽에 막히지 않은 쪽을 고른다. 되도록 슬라임이 걸어온 쪽 */
  _openSide(want) {
    const physics = this.app.level.physics;
    _from.copy(this.app.player.pos).setY(this.app.player.pos.y + 0.5);
    let best = want;
    let far = 0;
    for (const off of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, Math.PI]) {
      const a = want + off;
      _dir.set(Math.sin(a), 0.22, Math.cos(a)).normalize();
      const hit = physics.raycast(_from, _dir, this.dist + 1, { staticOnly: true });
      const d = hit ? hit.distance : 99;
      if (d > this.dist + 0.5) return a;
      if (d > far) {
        far = d;
        best = a;
      }
    }
    return best;
  }
  update(dt) {
    const p = this.app.player;
    this.t += dt;
    const a = this.base + Math.sin(this.t * 0.42) * 0.5;
    p.facing = a;
    if ((this.hop -= dt) <= 0 && p.onGround) {
      this.hop = 1.1;
      p.launch(7);
    }
    _from.set(p.pos.x, Math.min(p.pos.y, this.look.y + 0.6), p.pos.z);
    this.look.lerp(_from, Math.min(1, dt * 5));
    _dir.set(Math.sin(a), 0.26, Math.cos(a)).normalize();
    let d = this.dist;
    const hit = this.app.level.physics.raycast(_look.copy(this.look), _dir, d + 0.4, { staticOnly: true });
    if (hit) d = Math.max(2.4, hit.distance - 0.4);
    _from.copy(this.look).addScaledVector(_dir, d);
    this.pos.lerp(_from, Math.min(1, dt * 3.4));
    const cam = this.app.camera.cam;
    cam.position.copy(this.pos);
    cam.lookAt(_look.copy(this.look).setY(this.look.y + 0.25));
  }
}

const bigStar = (got, fresh) =>
  `<i class="${got ? (fresh ? 'got fresh' : 'got') : ''}">${icon('starEmpty')}${got ? icon('star') : ''}</i>`;
const wordArt = (text) => [...text].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('');

export class ClearScreen {
  constructor(ui) {
    this.ui = ui;
    this.el = el('<section class="screen clear" aria-label="클리어"></section>');
    this.party = new Confetti();
    this.actions = { next: () => this.ui.play(this.next.id) };
    addEventListener('resize', () => this.run && this._frame(true));
  }

  /** 결과를 화면에 맞게 정리한다. 예전에 찾은 별과 이번에 찾은 별을 나눈다 */
  _read(r) {
    this.stars = r.stars.map((got, k) => ({ got, fresh: got && r.newStars[k] }));
    this.free = !!this.ui.app.WORLDS.find((w) => w.id === r.def.id)?.free; // 놀이공원은 순서가 없다
    this.next = r.next;
    this.bonus = r.extraCoins + r.bonus.clear + r.bonus.stars;
    this.left = this.stars.filter((s) => !s.got).length;
  }
  _news(r) {
    if (r.first && this.next && !this.free) return `새로운 세상이 열렸어: ${this.next.name}!`;
    if (this.left) return `숨은 별조각이 ${this.left}개 남아 있어!`;
    return '별조각을 모두 찾았어, 최고야!';
  }

  show(r) {
    this._read(r);
    const run = (this.run = {});
    let main = '';
    if (r.ending)
      main = btn('무지개 보러 가기', {
        tone: 'sun',
        cls: 'big',
        icon: icon('worldstar'),
        attr: 'data-act="ending" data-sfx="ui_open" data-focus',
      });
    else if (this.next)
      main = btn('다음 세상', {
        tone: 'sun',
        cls: 'big',
        icon: icon('next'),
        attr: 'data-act="next" data-sfx="ui_open" data-focus',
      });
    const found = this.stars.filter((s) => s.got).length;
    this.el.innerHTML = `<h1 class="clear-word" aria-label="클리어!">${wordArt('클리어!')}</h1>
      <div class="panel clear-card"><h2>${r.def.name}</h2>
      <div class="big-stars" aria-label="별조각 ${found}개">${this.stars.map((s) => bigStar(s.got, s.fresh)).join('')}</div>
      <dl><div>${icon('coin')}<dt>코인</dt><dd class="v-coin">0</dd></div><div>${icon('clock')}<dt>시간</dt><dd class="v-time">0:00</dd></div>
      <div class="total">${icon('crown')}<dt>점수</dt><dd class="v-score">0</dd><em class="record" hidden>신기록!</em></div></dl>
      <p class="news"></p>
      <div class="clear-btns">${main}<div class="pair">${btn('지도', { tone: main ? 'mint' : 'sun', icon: icon('map'), attr: `data-act="map" ${main ? '' : 'data-focus'}` })}${btn('다시', { tone: 'cream', icon: icon('retry'), attr: 'data-act="restart"' })}</div></div></div>`;
    this.el.prepend(this.party.el);
    this.party.burst(110);
    this._frame(true);
    this.cam = new HeroCam(this.ui.app);
    this._sequence(r, run);
  }
  hide() {
    this.run = this.cam = null;
    this.party.clear();
    this._frame(false);
  }
  update(dt) {
    if (this.ui.app.level) this.cam?.update(dt);
    this.party.update(dt);
  }
  /** 화면 중심을 옮겨 슬라임이 결과 카드에 가리지 않게 한다 */
  _frame(on) {
    const c = this.ui.app.camera.cam;
    const W = innerWidth;
    const H = innerHeight;
    if (!on) return c.clearViewOffset();
    if (isWide()) return c.setViewOffset(W, H, W * 0.23, -H * 0.06, W, H);
    // 세로 화면: '클리어!' 글자와 카드 사이 한가운데
    const word = $(this.el, '.clear-word');
    const gap = (word.offsetTop + word.offsetHeight + H - $(this.el, '.clear-card').offsetHeight) / 2;
    c.setViewOffset(W, H, 0, H / 2 - gap, W, H);
  }

  /** 별 → 코인 → 시간 → 점수 차례로 채운다. 화면을 떠나면 멈춘다 */
  async _sequence(r, run) {
    const alive = () => this.run === run;
    const q = (s) => $(this.el, s);
    const count = (to, sec, draw) => countUp(to, sec, (v) => alive() && draw(v));
    q('.news').textContent = this._news(r);
    await wait(calm() ? 0 : 1100);
    if (!alive()) return;
    for (const s of this.el.querySelectorAll('.big-stars .fresh')) {
      s.classList.add('pop');
      this.ui.sfx('checkpoint');
      await wait(380);
      if (!alive()) return;
    }
    const bonus = this.bonus ? `<small class="bonus">보너스 +${num(this.bonus)}</small>` : '';
    await count(
      r.coins,
      0.6,
      (v) => (q('.v-coin').innerHTML = `${bonus}${num(v)}<small> / ${num(r.coinsTotal)}</small>`),
    );
    await count(r.time, 0.45, (v) => (q('.v-time').textContent = mmss(v)));
    await count(r.score, 0.9, (v) => (q('.v-score').textContent = num(v)));
    if (!alive()) return;
    q('.total').classList.add('done');
    if (!r.best) return;
    q('.record').hidden = false;
    this.ui.sfx('solve');
    this.party.burst(40);
  }
}

/** 엔딩: 3D 지도의 섬들이 큰 아치로 늘어서고, 슬라임이 뛰어간 자리마다 무지개가 돌아온다 */
export class EndingScreen {
  constructor(ui) {
    this.ui = ui;
    this.el = el('<section class="screen ending" aria-label="엔딩"></section>');
    this.party = new Confetti();
    addEventListener('resize', () => this.ui.current === this && this._layout());
  }
  show() {
    const { app } = this.ui;
    const s = app.save;
    const worlds = app.WORLDS.map((w) => s.world(w.id));
    const sum = (k) => worlds.reduce((n, w) => n + (w[k] || 0), 0);
    const stars = s.starCount;
    const all = worlds.length * 3;
    const clothes = s.data.owned.filter((k) => k !== 'color:mint').length;
    const stat = (ic, name, v, unit = '') =>
      `<div>${icon(ic)}<dt>${name}</dt><dd>${v}<small>${unit}</small></dd></div>`;
    const news =
      stars >= all
        ? '별조각을 모두 찾은 진짜 영웅이야!'
        : `아직 숨은 별조각이 ${all - stars}개! 다시 찾아볼까?`;
    this.el.innerHTML = `<div class="end-body"><h1>무지개가 돌아왔어!</h1>
      <p class="tale"><span>일곱 빛깔이 하늘에 다시 걸리고,</span> <span>먹구름 대왕도 이제 말랑 슬라임의 친구.</span> <span>고마워, 꼬마 영웅!</span></p>
      <div class="panel end-card"><dl>${stat('star', '별조각', stars, ` / ${all}`)}${stat('crown', '점수', num(sum('bestScore')))}${stat('clock', '모험 시간', mmss(sum('bestTime')))}${stat('outfit', '모은 옷', clothes, '벌')}</dl><p class="news">${news}</p>
      <div class="pair">${btn('지도로', { tone: 'sun', icon: icon('map'), attr: 'data-act="map" data-focus' })}${btn('처음으로', { tone: 'mint', icon: icon('home'), attr: 'data-act="title"' })}</div></div></div>`;
    this.el.prepend(this.party.el);
    this.ui.sfx('clear');
    this.t = 0;
    this.scene = (this.ui.screens.map ??= new MapScreen(this.ui)).ensureScene();
    this.scene.startParade();
    this._layout();
  }
  /** 일곱 세상은 아치 모양으로, 놀이공원은 아치 옆에서 불꽃놀이. 글과 카드는 아치 안쪽에 들어간다 */
  _layout() {
    const W = innerWidth;
    const H = innerHeight;
    const wide = isWide();
    const size = wide ? Math.min(W * 0.14, H * 0.27) : W * 0.23;
    const cy = wide ? H * 0.86 : H * 0.4;
    const rx = wide ? Math.min(W * 0.42, H * 0.92) : W * 0.385;
    const ry = cy - size * (wide ? 0.62 : 0.8);
    const { WORLDS } = this.ui.app;
    const n = pathWorlds(WORLDS).length;
    let k = 0;
    const spots = WORLDS.map((w) => {
      if (w.free)
        return wide
          ? { x: Math.max(size * 0.55, W / 2 - rx * 1.02), y: H * 0.24, size: size * 0.82 }
          : { x: W / 2, y: cy * 0.78, size: size * 1.15 };
      const a = Math.PI * (1 - k++ / (n - 1));
      return { x: W / 2 + Math.cos(a) * rx, y: cy - Math.sin(a) * ry, size };
    });
    this.scene.layout(spots, { road: 0.3, sag: 0 });
  }
  hide() {
    this.party.clear();
  }
  update(dt) {
    this.t += dt;
    this.scene.update(dt);
    if (this.t > 5) this.party.rain(dt * 2);
    this.party.update(dt);
  }
}
