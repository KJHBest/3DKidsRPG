// 큰 지도(모험 지도): 지금 있는 세상을 위에서 본 그림. 켜 둔 깃발을 누르면 슝 날아간다.
// 안 가 본 구역은 구름이 덮고 있고, 새로 찾은 구역은 열 때 구름이 걷힌다.
import { el, $, iconBtn, esc, replay, calm } from './dom.js';
import { icon, worldIcon, cloudShape } from './icons.js';
import { questRow } from './Quests.js';
import { KIND_NAME } from './MapMarks.js';
import { arrange } from './mapLayout.js';

const ZOOM = 2.3;
/** 지도 그림의 가장 좁은 폭(rem) */
const MIN_WIDTH = 20;
const at = (x, y) => `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px`;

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
    // 작은 화면에서는 한눈에 담으면 깃발이 서로 겹치므로 조금 키우고 위아래로 밀어 보게 한다
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const base = Math.max(fit, Math.min(W * (aspect > 1 ? 0.9 : 0.62), MIN_WIDTH * rem * Math.max(1, aspect)));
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
  /** 월드 좌표 → 지도 그림 위의 px */
  _px(p) {
    return [(p.x - this.map.x0) * this.scale, (p.z - this.map.z0) * this.scale];
  }
  /** 이름표의 크기(px). 글씨체와 크기는 CSS가 정하므로 화면에 실제로 놓아 보고 잰다 */
  _measure(names) {
    this.over.innerHTML = names.map((n) => `<b class="wm-zone">${esc(n)}</b>`).join('');
    return [...this.over.children].map((e) => ({ w: e.offsetWidth, h: e.offsetHeight }));
  }

  _draw() {
    const { app, marks } = this.ui;
    const L = app.level;
    const seenBefore = this.shownZones.get(L) ?? new Set();
    this.shownZones.set(L, seenBefore);
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const W = this.sheet.clientWidth;
    const H = this.sheet.clientHeight;
    const zoomed = this.zoom > 1;
    const known = L.zones.filter((z) => marks.zoneKnown(z));
    const sizes = this._measure(known.map((z) => z.name));
    const labels = known.map((z, i) => {
      const [px, py] = this._px(z);
      return { name: z.name, px, py, ...sizes[i] };
    });
    const list = marks.list().filter((m) => m.known);
    list.forEach((m, i) => {
      const [px, py] = this._px(m);
      Object.assign(m, { i, px, py });
    });
    const me = this._px(app.player.pos);
    const g = marks.guide();
    const go = g && this._px(g);
    const keep = [{ x: me[0], y: me[1], r: rem * 1.1 }];
    if (go) keep.push({ x: go[0], y: go[1] - rem * 2, r: rem * 0.9 });
    const hidden = arrange({ marks: list, labels, keep, W, H, rem, all: zoomed });

    const html = labels.map((z) => `<b class="wm-zone" style="${at(z.px, z.py)}">${esc(z.name)}</b>`);
    L.zones.forEach((z, i) => {
      const open = known.includes(z);
      if (open && (seenBefore.has(z.id) || calm())) return;
      if (open) seenBefore.add(z.id);
      const [x, y] = this._px(z);
      html.push(
        `<span class="wm-cloud ${open ? 'part' : ''}" style="${at(x, y)};width:${z.r * 2.15 * this.scale}px;--i:${i}">${cloudShape(i)}${open ? '' : '<b>?</b>'}</span>`,
      );
    });
    for (const m of list) {
      if (m.hidden) continue;
      const flag = m.kind === 'flag';
      const cls = `wm-mark k-${m.kind} ${flag && m.on ? 'lit' : ''} ${m.done ? 'got' : ''}`;
      const attr = flag ? '' : 'data-skip tabindex="-1"';
      const label = esc(m.label);
      html.push(
        `<button type="button" class="${cls}" ${attr} data-act="mark" data-sfx="none" data-i="${m.i}" style="${at(m.px, m.py)}" aria-label="${label}${flag ? (m.on ? ', 날아가기' : ', 아직 안 켜짐') : ''}" title="${label}">${icon(m.icon)}</button>`,
      );
    }
    if (go) html.push(`<span class="wm-guide" style="${at(...go)}">${icon('arrow')}</span>`);
    html.push(`<span class="wm-me" style="${at(...me)}">${icon('slime')}</span>`);
    this.over.innerHTML = html.join('');
    this.list = list;
    $(this.el, '.wm-zoom').classList.toggle('more', hidden > 0);

    const near = list.filter((m) => m.kind === 'flag' && m.on).sort((a, b) => this._far(a) - this._far(b))[0];
    if (near) this.over.querySelector(`[data-i="${near.i}"]`)?.setAttribute('data-focus', '');
    if (near) this._tip('flag', '초록 깃발을 누르면 슝! 날아가');
    else this._tip('flagOff', '깃발 옆을 지나면 초록으로 켜져!');
  }
  _far(m) {
    const p = this.ui.app.player.pos;
    return Math.hypot(m.x - p.x, m.z - p.z);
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
