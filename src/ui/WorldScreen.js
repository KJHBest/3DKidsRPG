// 큰 지도(모험 지도): 지금 있는 세상을 위에서 본 그림. 켜 둔 깃발을 누르면 슝 날아간다.
// 안 가 본 구역은 구름이 덮고 있고, 새로 찾은 구역은 열 때 구름이 걷힌다.
import { el, $, iconBtn, esc, replay, calm } from './dom.js';
import { icon, worldIcon, cloudShape } from './icons.js';
import { questRow } from './Quests.js';
import { KIND_NAME } from './MapMarks.js';

const ZOOM = 2.3;
/** 겹친 표시를 서로 밀어내는 거리(rem) */
const SPREAD = 1.9;
/** 지도 그림의 가장 좁은 폭(rem) */
const MIN_WIDTH = 15;
const pct = (v) => (v * 100).toFixed(2) + '%';

export class WorldScreen {
  constructor(ui) {
    this.ui = ui;
    this.mapKey = true; // M을 다시 누르면 닫힌다
    this.zoom = 1;
    this.shownZones = new WeakMap(); // 레벨 → 구름이 걷힌 것을 이미 보여 준 구역
    this.el = el(`<section class="screen worldmap" aria-label="모험 지도">
      <div class="panel wm-panel">
        <header class="goo"><h2></h2>${iconBtn('닫기', icon('close'), { tone: 'coral', cls: 'x', attr: 'data-act="back"' })}</header>
        <div class="wm-body">
          <div class="wm-map">
            <div class="wm-view"><div class="wm-sheet"><canvas></canvas><div class="wm-over"></div></div></div>
            ${iconBtn('크게 보기', icon('zoomIn'), { tone: 'sky', cls: 'wm-zoom', attr: 'data-act="zoom"' })}
            <p class="wm-tip"><i></i><span></span></p>
          </div>
          <aside class="wm-side">
            <div class="wm-stats"></div>
            <h3>${icon('todo')}<span>할 일</span><em></em></h3>
            <ul class="wm-quests"></ul>
          </aside>
        </div>
      </div></section>`);
    this.view = $(this.el, '.wm-view');
    this.sheet = $(this.el, '.wm-sheet');
    this.over = $(this.el, '.wm-over');
    this.actions = {
      back: () => this.back(),
      zoom: () => this._setZoom(this.zoom > 1 ? 1 : ZOOM),
      mark: (b) => this._pick(b),
    };
    this._bindDrag();
    addEventListener('resize', () => this.ui.current === this && this._layout(true));
  }

  show(o = {}) {
    this.from = o.back;
    const app = this.ui.app;
    const L = app.level;
    const w = app.WORLDS.find((q) => q.id === L.def.id);
    this.map = app.getMap();
    this.ui.marks.update(1);
    this.zoom = 1;
    $(this.el, '.goo h2').innerHTML = `${worldIcon(w)}${esc(L.def.name)}`;
    const cv = $(this.sheet, 'canvas');
    cv.width = this.map.canvas.width;
    cv.height = this.map.canvas.height;
    cv.getContext('2d').drawImage(this.map.canvas, 0, 0);
    this._quests(L);
    this._layout(true);
  }
  back() {
    this.ui.sfx('ui_click');
    if (this.from === 'pause') this.ui._go('pause');
    else this.ui.app.resume();
  }
  update() {}

  // ── 오른쪽: 모은 것과 할 일 ───────────────────────────
  _quests(L) {
    const app = this.ui.app;
    const note = this.ui.hud.quests;
    const saved = app.save.world(L.def.id);
    const stars = L.starsGot.map((s, i) => s || !!saved.stars[i]);
    const list = this.ui.marks.list();
    const flags = list.filter((m) => m.kind === 'flag');
    const babies = L.b.toy.kit.babies;
    const stat = (ic, a, b) => `<span>${icon(ic)}<b>${a}</b>/${b}</span>`;
    $(this.el, '.wm-stats').innerHTML =
      `<span class="wm-stars">${stars.map((s) => icon(s ? 'star' : 'starEmpty')).join('')}</span>` +
      (L.zones.length ? stat('map', this.ui.marks.knownZones, L.zones.length) : '') +
      (flags.length ? stat('flag', flags.filter((m) => m.on).length, flags.length) : '') +
      (babies.length ? stat('baby', babies.filter((b) => b.found).length, babies.length) : '');
    const { done, all } = note.counts;
    $(this.el, '.wm-side h3 em').textContent = all ? `${done}/${all}` : '';
    const order = [...note.list].sort(
      (a, b) => note.isDone(a) - note.isDone(b) || b.n / b.need - a.n / a.need,
    );
    $(this.el, '.wm-quests').innerHTML = all
      ? order.map((q) => questRow(q, note.isDone(q))).join('')
      : `<li class="quest empty"><i class="q-ico">${icon('goal')}</i><div><b>무지개 문을 찾아가자!</b></div></li>`;
  }

  // ── 지도 ─────────────────────────────────────────────
  _layout(center) {
    const m = this.map;
    if (!m) return;
    const W = this.view.clientWidth;
    const H = this.view.clientHeight - parseFloat(getComputedStyle(this.view).paddingBottom);
    const aspect = (m.x1 - m.x0) / (m.z1 - m.z0);
    const fit = Math.min(W, H * aspect);
    // 아주 길쭉한 세상은 한눈에 담으면 깃발이 서로 겹치므로 조금 키우고 위아래로 밀어 보게 한다
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const base = Math.max(fit, Math.min(W * 0.62, MIN_WIDTH * rem));
    const w = base * this.zoom;
    this.sheet.style.width = w + 'px';
    this.sheet.style.height = w / aspect + 'px';
    this.scale = w / (m.x1 - m.x0);
    this._draw();
    if (center) this._center();
  }
  _setZoom(z) {
    this.zoom = z;
    $(this.el, '.wm-zoom').innerHTML = icon(z > 1 ? 'zoomOut' : 'zoomIn');
    $(this.el, '.wm-zoom').setAttribute('aria-label', z > 1 ? '작게 보기' : '크게 보기');
    this._layout(true);
  }
  _center() {
    const p = this.ui.app.player.pos;
    this.view.scrollLeft = (p.x - this.map.x0) * this.scale - this.view.clientWidth / 2;
    this.view.scrollTop = (p.z - this.map.z0) * this.scale - this.view.clientHeight / 2;
  }
  _at(x, z) {
    const m = this.map;
    return `left:${pct((x - m.x0) / (m.x1 - m.x0))};top:${pct((z - m.z0) / (m.z1 - m.z0))}`;
  }

  _draw() {
    const { app, marks } = this.ui;
    const L = app.level;
    const seenBefore = this.shownZones.get(L) ?? new Set();
    this.shownZones.set(L, seenBefore);
    const html = [];
    L.zones.forEach((z, i) => {
      const known = marks.zoneKnown(z);
      const size = `width:${z.r * 2.15 * this.scale}px`;
      if (known) html.push(`<b class="wm-zone" style="${this._at(z.x, z.z)}">${esc(z.name)}</b>`);
      if (known && (seenBefore.has(z.id) || calm())) return;
      if (known) seenBefore.add(z.id);
      html.push(
        `<span class="wm-cloud ${known ? 'part' : ''}" style="${this._at(z.x, z.z)};${size};--i:${i}">${cloudShape(i)}${known ? '' : '<b>?</b>'}</span>`,
      );
    });
    const list = marks.list().filter((m) => m.known);
    for (const m of this._spread(list)) {
      const flag = m.kind === 'flag';
      const cls = `wm-mark k-${m.kind} ${flag && m.on ? 'lit' : ''} ${m.done ? 'got' : ''}`;
      const attr = flag ? '' : 'data-skip tabindex="-1"';
      const label = esc(m.label);
      html.push(
        `<button type="button" class="${cls}" ${attr} data-act="mark" data-sfx="none" data-i="${m.i}" style="${this._at(m.sx, m.sz)}" aria-label="${label}${flag ? (m.on ? ', 날아가기' : ', 아직 안 켜짐') : ''}" title="${label}">${icon(m.icon)}</button>`,
      );
    }
    const p = app.player;
    const g = marks.guide();
    if (g) html.push(`<span class="wm-guide" style="${this._at(g.x, g.z)}">${icon('arrow')}</span>`);
    html.push(`<span class="wm-me" style="${this._at(p.pos.x, p.pos.z)}">${icon('slime')}</span>`);
    this.over.innerHTML = html.join('');
    this.list = list;

    const near = list.filter((m) => m.kind === 'flag' && m.on).sort((a, b) => this._far(a) - this._far(b))[0];
    if (near) this.over.querySelector(`[data-i="${near.i}"]`)?.setAttribute('data-focus', '');
    this._tip(
      near ? 'flag' : 'flagOff',
      near ? '초록 깃발을 누르면 슝! 날아가' : '깃발 옆을 지나면 초록으로 켜져!',
    );
  }
  _far(m) {
    const p = this.ui.app.player.pos;
    return Math.hypot(m.x - p.x, m.z - p.z);
  }
  /** 한곳에 몰린 표시를 조금씩 밀어 떼어 놓는다. 깃발은 제자리에 가깝게 */
  _spread(list) {
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const gap = (SPREAD * rem) / this.scale;
    list.forEach((m, i) => Object.assign(m, { i, sx: m.x, sz: m.z }));
    for (let pass = 0; pass < 6; pass++) {
      for (let a = 0; a < list.length; a++) {
        for (let b = a + 1; b < list.length; b++) {
          const A = list[a];
          const B = list[b];
          let dx = B.sx - A.sx;
          let dz = B.sz - A.sz;
          let d = Math.hypot(dx, dz);
          if (d >= gap) continue;
          if (d < 0.01) {
            dx = Math.cos(b * 2.4);
            dz = Math.sin(b * 2.4);
            d = 1;
          }
          const push = (gap - d) / 2 / d;
          const wa = A.kind === 'flag' ? 0.35 : 1;
          const wb = B.kind === 'flag' ? 0.35 : 1;
          A.sx -= dx * push * wa;
          A.sz -= dz * push * wa;
          B.sx += dx * push * wb;
          B.sz += dz * push * wb;
        }
      }
    }
    return list;
  }

  _tip(ic, text) {
    const t = $(this.el, '.wm-tip');
    $(t, 'i').innerHTML = icon(ic);
    $(t, 'span').textContent = text;
    replay(t, 'in');
  }
  _pick(b) {
    if (this.dragged) return;
    const m = this.list[+b.dataset.i];
    replay(b, 'bump');
    if (m.kind !== 'flag') {
      const kind = KIND_NAME[m.kind];
      this.ui.sfx('ui_click');
      this._tip(
        m.icon,
        m.done ? `${m.label} — 찾았어!` : !kind || m.label === kind ? m.label : `${m.label} (${kind})`,
      );
      return;
    }
    const app = this.ui.app;
    if (m.on && app.player.state === 'play' && app.warpTo(m.e)) return;
    this.ui.sfx('deny');
    this._tip(
      m.icon,
      m.on ? '지금은 못 날아가. 조금 있다 눌러 줘!' : '아직 안 켠 깃발이야. 옆을 지나가면 켜져!',
    );
  }

  /** 마우스로 끌어서 움직이기 (터치는 스크롤이 알아서 한다) */
  _bindDrag() {
    let from = null;
    this.view.addEventListener('pointerdown', (e) => {
      this.dragged = false;
      if (e.pointerType !== 'mouse') return;
      from = { x: e.clientX, y: e.clientY, l: this.view.scrollLeft, t: this.view.scrollTop };
    });
    addEventListener('pointermove', (e) => {
      if (!from) return;
      const dx = e.clientX - from.x;
      const dy = e.clientY - from.y;
      if (Math.hypot(dx, dy) > 6) this.dragged = true;
      this.view.scrollLeft = from.l - dx;
      this.view.scrollTop = from.t - dy;
    });
    addEventListener('pointerup', () => (from = null));
  }
}
