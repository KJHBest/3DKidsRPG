// 할 일: HUD의 작은 쪽지(진행 중인 것 한두 개)와, 큰 지도·축하 화면에서 함께 쓰는 목록 마크업.
import { el, esc, replay } from './dom.js';
import { icon } from './icons.js';

const STAMP_TIME = 2.6;

/** 빨간 도장 "참 잘했어요" */
export const stamp = (cls = '') =>
  `<svg class="stamp ${cls}" viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="#e0406a"><path d="M32 4L41 9L51 10L55 19L61 27L58 36L58 46L49 51L42 58L32 57L22 58L15 51L6 46L6 36L3 27L9 19L13 10L23 9Z" stroke-width="4" stroke-linejoin="round"/><path d="M21 27L25 23L29 27M35 27L39 23L43 27" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M19 36Q32 52 45 36" stroke-width="4.6" stroke-linecap="round"/></g></svg>`;

const bar = (q) =>
  q.need > 1
    ? `<span class="q-bar"><i style="width:${Math.round((q.n / q.need) * 100)}%"></i><em>${q.n}/${q.need}</em></span>`
    : '';

export const questRow = (q, done) =>
  `<li class="quest ${done ? 'done' : ''}" data-q="${esc(q.id)}"><i class="q-ico">${icon(q.icon ?? 'todo')}</i><div><b>${esc(q.title)}</b>${done ? '' : bar(q)}</div>${done ? stamp() : `<span class="q-gift">${icon('coin')}${q.reward ?? 0}</span>`}</li>`;

export class QuestNote {
  constructor(ui) {
    this.ui = ui;
    this.list = [];
    this.recent = [];
    this.stamping = [];
    this.el = el('<div class="hud-quests" hidden aria-label="할 일"></div>');
  }
  /** 이미 저장된 할 일은 다시 시키지 않는다 */
  isDone(q) {
    const id = this.ui.app.level?.def.id;
    return q.done || !!(id && this.ui.app.save.world(id).quests?.[q.id]);
  }
  set(list) {
    this.list = list ?? [];
    this.recent = [];
    this.stamping = [];
    this._draw();
  }
  progress(q) {
    if (!this.list.includes(q)) this.list = [...this.list, q];
    this.recent = [q, ...this.recent.filter((r) => r !== q)];
    if (q.done) this.stamping.push({ q, t: STAMP_TIME });
    this._draw();
    const row = this.el.querySelector(`[data-q="${CSS.escape(String(q.id))}"]`);
    if (row) replay(row, q.done ? 'stamped' : 'bump');
  }

  /** 막 끝낸 것 → 하던 것 → 아직 시작 안 한 것 순서로 두 개까지 */
  _pick() {
    const open = this.list.filter((q) => !this.isDone(q));
    const doing = this.recent.filter((q) => open.includes(q));
    const started = open.filter((q) => q.n > 0 && !doing.includes(q));
    const rest = open.filter((q) => !doing.includes(q) && !started.includes(q));
    return [...this.stamping.map((s) => s.q), ...doing, ...started, ...rest].slice(0, 2);
  }
  _draw() {
    const rows = this._pick();
    this.el.hidden = !rows.length;
    this.el.innerHTML = rows
      .map((q) => {
        const done = this.stamping.some((s) => s.q === q);
        return `<p class="q-note ${done ? 'done' : ''}" data-q="${esc(q.id)}"><i>${icon(q.icon ?? 'todo')}</i><b>${esc(q.title)}</b>${done ? stamp() : q.need > 1 ? `<em>${q.n}/${q.need}</em>` : ''}</p>`;
      })
      .join('');
  }
  update(dt) {
    if (!this.stamping.length) return;
    for (const s of this.stamping) s.t -= dt;
    if (this.stamping.every((s) => s.t > 0)) return;
    this.stamping = this.stamping.filter((s) => s.t > 0);
    this._draw();
    for (const row of this.el.children) replay(row, 'in');
  }
  get counts() {
    return { done: this.list.filter((q) => this.isDone(q)).length, all: this.list.length };
  }
}
