// 월드 지도: 3D 섬(MapScene) 위에 이름표 버튼을 겹치고, 아래 카드에서 고른 세상의 기록과 출발 버튼을 보여준다.
import { el, $, btn, iconBtn, num, mmss, css, josa } from './dom.js';
import { icon, worldIcon } from './icons.js';
import { walletHtml } from './TitleScreen.js';
import { MapScene } from './MapScene.js';

const BLURB = {
  meadow: '봄바람 살랑, 모험이 시작되는 언덕', desert: '모래 언덕 너머 잠든 피라미드', snow: '오로라 아래 꽁꽁 언 고래의 바다', amazon: '속삭이는 숲과 슬라임 신전',
  volcano: '용암이 보글보글, 웃는 화산', castle: '심술 먹구름 대왕이 사는 성', sky: '무지개를 되찾을 마지막 하늘',
};
const stars = (list) => list.map((on) => icon(on ? 'star' : 'starEmpty')).join('');

export class MapScreen {
  constructor(ui) {
    this.ui = ui; const W = ui.game.WORLDS; this.sel = 0;
    this.el = el(`<section class="screen map" aria-label="월드 지도">
      <header class="bar">${iconBtn('처음 화면', icon('back'), { tone: 'coral', attr: 'data-act="title"' })}<h2 class="plaque">무지개 지도</h2><div class="w-slot"></div>${iconBtn('꾸미기', icon('outfit'), { tone: 'lilac', attr: 'data-act="shop"' })}${iconBtn('설정', icon('gear'), { tone: 'sky', attr: 'data-act="settings"' })}</header>
      <div class="nodes">${W.map((w, i) => `<button type="button" class="node" data-act="pick" data-i="${i}" data-sfx="none" style="--c:${css(w.color)}"><span class="here">다음은 여기!</span><span class="lockb">${icon('lock')}</span><span class="plate"><b>${i + 1}</b>${w.name}</span><span class="nstars"></span></button>`).join('')}</div>
      <div class="wcard"><i class="wicon"></i><div class="winfo"><h3></h3><p></p></div><div class="wstars"></div><dl><div><dt>최고 점수</dt><dd class="best"></dd></div><div><dt>빠른 기록</dt><dd class="time"></dd></div></dl>${btn('출발!', { tone: 'sun', cls: 'big go', icon: icon('play'), attr: 'data-act="go"' })}</div></section>`);
    this.nodes = [...this.el.querySelectorAll('.node')]; this.actions = { pick: (b) => this.pick(+b.dataset.i), go: () => this.go() };
    this.el.addEventListener('focusin', (e) => { const n = e.target.closest('.node'); if (n && this.ui.kbd) this.select(+n.dataset.i); });
    addEventListener('resize', () => { if (this.ui.current === this) this._layout(); });
  }
  show() {
    const g = this.ui.game, open = g.WORLDS.map((w) => g.isUnlocked(w.id)), next = g.WORLDS.findIndex((w, i) => open[i] && !g.save.world(w.id).cleared); this.next = next; this.open = open;
    $(this.el, '.w-slot').innerHTML = walletHtml(this.ui); if (this.keep == null) this.sel = Math.max(0, next); else if (this.keep !== next && this.wasNext !== next) this.sel = Math.max(0, next); this.keep = this.sel; this.wasNext = next;
    this.nodes.forEach((n, i) => { const w = g.WORLDS[i], s = g.save.world(w.id); n.classList.toggle('locked', !open[i]); n.classList.toggle('cleared', s.cleared); n.classList.toggle('next', i === next); n.toggleAttribute('data-focus', i === this.sel); $(n, '.nstars').innerHTML = open[i] ? stars(s.stars) : ''; n.setAttribute('aria-label', `${i + 1} ${w.name}${open[i] ? `, 별 ${s.stars.filter(Boolean).length}개${s.cleared ? ', 클리어' : ''}` : ', 잠김'}`); });
    this.ensureScene().show(this.sel); this.select(this.sel, true); this._layout();
    if (!g.save.data.seen.intro) { g.save.data.seen.intro = true; g.save.write(); this._intro(); }
  }
  /** 엔딩 화면도 같은 3D 지도를 쓴다 */
  ensureScene() { return (this.scene ??= new MapScene(this.ui.game)); }
  back() { this.ui.sfx('ui_click'); this.ui.game.toTitle(); }
  update(dt) { this.scene.update(dt); }
  /** 섬 자리(px). 가로: 물결치며 오른쪽으로 / 세로: 지그재그로 하늘까지 */
  _layout() {
    const W = innerWidth, H = innerHeight, rem = parseFloat(getComputedStyle(document.documentElement).fontSize), top = Math.max(...[...this.el.querySelectorAll('.bar > *')].map((n) => n.getBoundingClientRect().bottom)), bot = $(this.el, '.wcard').getBoundingClientRect().top, h = bot - top, n = this.nodes.length, wide = W > H * 0.95;
    const size = wide ? Math.min((W / n) * 1.28, h * 0.45) : Math.min(W * 0.38, (h / n) * 1.45), pad = size * 0.56, low = size * 0.29 + rem * 3.4 /* 이름표+별 자리 */, spots = this.nodes.map((_, i) => {
      const k = i / (n - 1); if (wide) { const yMid = (top + size * 0.5 + bot - low) / 2, amp = Math.min(size * 0.48, (bot - low - top - size * 0.5) / 2); return { x: pad + 8 + (W - pad * 2 - 16) * k, y: yMid + (i % 2 ? -amp : amp), size }; }
      const y0 = bot - low, y1 = top + size * 0.46; return { x: W * (i % 2 ? 0.725 : 0.275), y: y0 + (y1 - y0) * k, size };
    });
    this.nodes.forEach((b, i) => { const s = spots[i]; Object.assign(b.style, { left: s.x + 'px', top: s.y + 'px', width: s.size + 'px', height: s.size + 'px' }); }); this.scene.layout(spots);
  }
  select(i, quiet) {
    const g = this.ui.game, w = g.WORLDS[i], s = g.save.world(w.id), open = this.open[i], same = i === this.sel; this.sel = this.keep = i; if (!quiet && !same) { this.ui.sfx('ui_click'); this.scene.select(i); }
    this.nodes.forEach((n, k) => { n.classList.toggle('on', k === i); n.setAttribute('aria-pressed', k === i); });
    const c = $(this.el, '.wcard'); c.style.setProperty('--c', css(w.color)); c.classList.toggle('locked', !open); $(c, '.wicon').innerHTML = open ? worldIcon(w) : icon('lock'); $(c, 'h3').textContent = w.name;
    $(c, 'p').textContent = open ? BLURB[w.id] ?? '' : `${josa(g.WORLDS[i - 1].name, '을', '를')} 깨면 먹구름이 걷혀요`;
    $(c, '.wstars').innerHTML = stars(s.stars); $(c, '.best').textContent = s.bestScore ? num(s.bestScore) : '—'; $(c, '.time').textContent = s.bestTime ? mmss(s.bestTime) : '—';
    const b = $(c, '.go'); b.setAttribute('aria-disabled', !open); $(b, 'span').textContent = open ? '출발!' : '잠겼어요'; b.dataset.sfx = open ? 'ui_open' : 'none';
  }
  /** 이미 고른 섬을 한 번 더 누르면 바로 출발 */
  pick(i) { if (i === this.sel && this.armed === i) return this.go(); this.armed = i; if (i !== this.sel) this.select(i); else this.scene.select(i); }
  go() { if (this.open[this.sel]) return this.ui.play(this.ui.game.WORLDS[this.sel].id); this.ui.sfx('deny'); const c = $(this.el, '.wcard'); c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); }
  /** 처음 한 번만 보는 이야기 */
  _intro() {
    const pages = [['cloudKing', '심술 먹구름 대왕이<br>무지개를 와장창 깨뜨렸어!'], ['star', '반짝이는 별조각이<br>일곱 세상으로 흩어졌대.'], ['slime', '말랑 슬라임아, 별조각을 모아<br>무지개를 되찾아 줘!']]; let k = 0;
    const box = el(`<div class="panel story"><i></i><p></p><div class="dots">${pages.map(() => '<b></b>').join('')}</div>${btn('다음', { tone: 'mint', cls: 'big', attr: 'data-act="nextPage" data-focus' })}</div>`);
    const draw = () => { $(box, 'i').innerHTML = icon(pages[k][0]); $(box, 'p').innerHTML = pages[k][1]; box.querySelectorAll('.dots b').forEach((d, i) => d.classList.toggle('on', i === k)); $(box, 'button span').textContent = k < 2 ? '다음' : '좋아, 가자!'; }; draw();
    this.ui.openModal({ el: box, actions: { nextPage: () => (++k < pages.length ? draw() : this.ui.closeModal()) } });
  }
}
