// 월드 지도: 3D 섬(MapScene) 위에 이름표 버튼을 겹치고, 아래 카드에서 고른 세상의 기록과 출발 버튼을 보여준다.
import { el, $, btn, iconBtn, num, mmss, css, josa, pathWorlds, worldNo } from './dom.js';
import { icon, worldIcon } from './icons.js';
import { walletHtml } from './TitleScreen.js';
import { MapScene } from './MapScene.js';

const BLURB = {
  meadow: '봄바람 살랑, 모험이 시작되는 언덕',
  park: '관람차, 롤러코스터, 범퍼카… 마음껏 타자!',
  desert: '모래 언덕 너머 잠든 피라미드',
  snow: '오로라 아래 꽁꽁 언 고래의 바다',
  amazon: '속삭이는 숲과 슬라임 신전',
  volcano: '용암이 보글보글, 웃는 화산',
  castle: '심술 먹구름 대왕이 사는 성',
  sky: '무지개를 되찾을 마지막 하늘',
};
export const NARRATOR = '이야기';
export const STORY = [
  ['cloudKing', '심술 먹구름 대왕이<br>무지개를 와장창 깨뜨렸어!'],
  ['star', '반짝이는 별조각이<br>온 세상으로 흩어졌대.'],
  ['goal', '저 멀리 <b>무지개 문</b>을 찾아가자!<br>별조각은 가는 길에 줍줍!'],
];
const stars = (list) => list.map((on) => icon(on ? 'star' : 'starEmpty')).join('');

export class MapScreen {
  constructor(ui) {
    this.ui = ui;
    const W = ui.app.WORLDS;
    this.sel = 0;
    this.el = el(`<section class="screen map" aria-label="월드 지도">
      <header class="bar">${iconBtn('처음 화면', icon('back'), { tone: 'coral', attr: 'data-act="title"' })}<h2 class="plaque">무지개 지도</h2><div class="w-slot"></div>${iconBtn('꾸미기', icon('outfit'), { tone: 'lilac', attr: 'data-act="shop"' })}${iconBtn('설정', icon('gear'), { tone: 'sky', attr: 'data-act="settings"' })}</header>
      <div class="nodes">${W.map((w, i) => this._node(w, i, W)).join('')}</div>
      <div class="wcard"><i class="wicon"></i><div class="winfo"><h3></h3><p></p></div><div class="wstars"></div><dl><div><dt>최고 점수</dt><dd class="best"></dd></div><div><dt>빠른 기록</dt><dd class="time"></dd></div></dl>${btn('출발!', { tone: 'sun', cls: 'big go', icon: icon('play'), attr: 'data-act="go"' })}</div></section>`);
    this.nodes = [...this.el.querySelectorAll('.node')];
    this.actions = { pick: (b) => this.pick(+b.dataset.i), go: () => this.go() };
    this.el.addEventListener('focusin', (e) => {
      const n = e.target.closest('.node');
      if (n && this.ui.kbd) this.select(+n.dataset.i);
    });
    addEventListener('resize', () => this.ui.current === this && this._layout());
  }
  _node(w, i, W) {
    const tag = w.free
      ? `<span class="free-tag">언제나 열려 있어!</span>`
      : '<span class="here">다음<i>은 여기</i>!</span>';
    const no = w.free ? icon('ride') : worldNo(W, w.id);
    return `<button type="button" class="node ${w.free ? 'free' : ''}" data-act="pick" data-i="${i}" data-sfx="none" style="--c:${css(w.color)}">${tag}<span class="lockb">${icon('lock')}</span><span class="plate"><b>${no}</b>${w.name}</span><span class="nstars"></span></button>`;
  }

  show() {
    const { app } = this.ui;
    const W = app.WORLDS;
    this.open = W.map((w) => app.isUnlocked(w.id));
    // 다음에 갈 곳은 무지개 길 위에서만 고른다. 놀이공원은 늘 열려 있으니 순서에 넣지 않는다
    const next = W.findIndex((w, i) => !w.free && this.open[i] && !app.save.world(w.id).cleared);
    $(this.el, '.w-slot').innerHTML = walletHtml(this.ui);
    if (this.sel < 0 || this.lastNext !== next) this.sel = Math.max(0, next);
    this.lastNext = next;
    this.nodes.forEach((n, i) => {
      const w = W[i];
      const s = app.save.world(w.id);
      n.classList.toggle('locked', !this.open[i]);
      n.classList.toggle('cleared', s.cleared);
      n.classList.toggle('perfect', !!s.perfect);
      n.classList.toggle('next', i === next);
      n.toggleAttribute('data-focus', i === this.sel);
      $(n, '.nstars').innerHTML = this.open[i] ? stars(s.stars) + (s.perfect ? icon('medal') : '') : '';
      const state = this.open[i]
        ? `, 별 ${s.stars.filter(Boolean).length}개${s.cleared ? ', 클리어' : ''}`
        : ', 잠김';
      n.setAttribute('aria-label', `${w.name}${w.free ? ', 언제나 열려 있어' : ''}${state}`);
    });
    this.ensureScene().show(this.sel);
    this.select(this.sel, true);
    this._layout();
    if (!app.save.data.seen.intro) {
      app.save.data.seen.intro = true;
      app.save.write();
      this._intro();
    }
  }
  /** 엔딩 화면도 같은 3D 지도를 쓴다 */
  ensureScene() {
    return (this.scene ??= new MapScene(this.ui.app));
  }
  back() {
    this.ui.sfx('ui_click');
    this.ui.app.toTitle();
  }
  update(dt) {
    this.scene.update(dt);
  }

  /** 섬 자리(px). 가로: 물결치며 오른쪽으로 / 세로: 지그재그로 하늘까지. 놀이공원은 위쪽 자리라 길이 아래로 지나간다 */
  _layout() {
    const W = innerWidth;
    const H = innerHeight;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const top = Math.max(
      ...[...this.el.querySelectorAll('.bar > *')].map((n) => n.getBoundingClientRect().bottom),
    );
    const bot = $(this.el, '.wcard').getBoundingClientRect().top;
    const h = bot - top;
    const n = this.nodes.length;
    const wide = W > H * 0.95;
    const size = wide ? Math.min((W / n) * 1.3, h * 0.45) : Math.min(W * 0.36, (h / n) * 1.5);
    const low = size * 0.29 + rem * 3.4; // 이름표와 별이 들어갈 자리
    const spots = this.nodes.map((_, i) => {
      const k = i / (n - 1);
      const big = this.ui.app.WORLDS[i].free ? 1.12 : 1;
      if (wide) {
        const pad = Math.max(size * 0.56, rem * 4.2); // 양 끝 이름표가 잘리지 않게
        const mid = (top + size * 0.5 + bot - low) / 2;
        const amp = Math.min(size * 0.48, (bot - low - top - size * 0.5) / 2);
        return { x: pad + 8 + (W - pad * 2 - 16) * k, y: mid + (i % 2 ? -amp : amp), size: size * big };
      }
      const y0 = bot - low;
      const y1 = top + size * 0.46;
      return { x: W * (i % 2 ? 0.725 : 0.275), y: y0 + (y1 - y0) * k, size: size * big };
    });
    this.nodes.forEach((b, i) => {
      const s = spots[i];
      Object.assign(b.style, {
        left: s.x + 'px',
        top: s.y + 'px',
        width: s.size + 'px',
        height: s.size + 'px',
      });
    });
    this.scene.layout(spots);
  }

  _lockText(i) {
    const W = this.ui.app.WORLDS;
    const before = pathWorlds(W.slice(0, i)).at(-1);
    return `${josa(before?.name ?? '앞 세상', '을', '를')} 깨면 먹구름이 걷혀!`;
  }
  select(i, quiet) {
    const { app } = this.ui;
    const w = app.WORLDS[i];
    const s = app.save.world(w.id);
    const open = this.open[i];
    const same = i === this.sel;
    this.sel = i;
    if (open) app.prepare(w.id);
    if (!quiet && !same) {
      this.ui.sfx('ui_click');
      this.scene.select(i);
    }
    this.nodes.forEach((n, k) => {
      n.classList.toggle('on', k === i);
      n.setAttribute('aria-pressed', k === i);
    });
    const c = $(this.el, '.wcard');
    c.style.setProperty('--c', css(w.color));
    c.classList.toggle('locked', !open);
    $(c, '.wicon').innerHTML = open ? worldIcon(w) : icon('lock');
    $(c, 'h3').textContent = w.name;
    $(c, 'p').textContent = open ? (BLURB[w.id] ?? '') : this._lockText(i);
    $(c, '.wstars').innerHTML = stars(s.stars);
    $(c, '.best').textContent = s.bestScore ? num(s.bestScore) : '—';
    $(c, '.time').textContent = s.bestTime ? mmss(s.bestTime) : '—';
    const b = $(c, '.go');
    b.setAttribute('aria-disabled', !open);
    $(b, 'span').textContent = !open ? '잠겼어' : w.free ? '놀러 가자!' : '출발!';
    b.dataset.sfx = open ? 'ui_open' : 'none';
  }
  /** 이미 고른 섬을 한 번 더 누르면 바로 출발. 키보드·패드는 옮겨 가는 것이 고르기라 한 번이면 된다 */
  pick(i) {
    if (i === this.sel && (this.armed === i || this.ui.kbd)) return this.go();
    this.armed = i;
    if (i !== this.sel) this.select(i);
    else this.scene.select(i);
  }
  go() {
    if (this.open[this.sel]) return this.ui.play(this.ui.app.WORLDS[this.sel].id);
    this.ui.sfx('deny');
    const c = $(this.el, '.wcard');
    c.classList.remove('shake');
    void c.offsetWidth;
    c.classList.add('shake');
  }

  /** 처음 한 번만 보는 이야기 */
  _intro() {
    let k = 0;
    const box = el(
      `<div class="panel story"><i></i><p></p><div class="dots">${STORY.map(() => '<b></b>').join('')}</div>${btn('다음', { tone: 'mint', cls: 'big', attr: 'data-act="nextPage" data-focus' })}</div>`,
    );
    const draw = () => {
      $(box, 'i').innerHTML = icon(STORY[k][0]);
      $(box, 'p').innerHTML = STORY[k][1];
      this.ui.app.audio.voice.say(NARRATOR, STORY[k][1].replace(/<br>/g, ' ').replace(/<[^>]+>/g, ''));
      box.querySelectorAll('.dots b').forEach((d, i) => d.classList.toggle('on', i === k));
      $(box, 'button span').textContent = k < STORY.length - 1 ? '다음' : '좋아, 가자!';
    };
    draw();
    const nextPage = () => (++k < STORY.length ? draw() : this.ui.closeModal());
    this.ui.openModal({ el: box, actions: { nextPage }, onClose: () => this.ui.app.audio.voice.stop() });
  }
}
