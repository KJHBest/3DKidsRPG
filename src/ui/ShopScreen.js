// 꾸미기 방: 누르면 바로 입어 보고(미리보기), 마음에 들면 사서 입는다. 슬라임은 드래그로 돌려 본다.
import {
  CATALOG,
  CATEGORIES,
  itemKey,
  isOwned,
  isLocked,
  unlockHint,
  findItem,
} from '../player/cosmetics.js';
import { el, $, btn, iconBtn, num, replay, countUp } from './dom.js';
import { icon, slimeIcon, worldIcon } from './icons.js';
import { Thumbs } from './Thumbs.js';

const TAB_ICON = {
  color: 'tabColor',
  hat: 'tabHat',
  wings: 'tabWings',
  face: 'tabFace',
  back: 'tabBack',
  trail: 'tabTrail',
};
const TAB_LABEL = { trail: '효과' };
export class ShopScreen {
  constructor(ui) {
    this.ui = ui;
    this.save = ui.app.save;
    this.tab = 'hat';
    this.thumbs = new Thumbs();
    this.el = el(`<section class="screen shop" aria-label="꾸미기 방">
      <div class="turntable" aria-hidden="true"></div>
      <header class="shop-top">${iconBtn('돌아가기', icon('back'), { tone: 'coral', attr: 'data-act="leave"' })}<div class="w-slot"><div class="wallet"><span aria-label="코인">${icon('coin')}<b class="w-coin"></b></span></div></div></header>
      <p class="spin-tip">${icon('hand')}<span>밀어서 돌려 봐!</span></p>
      <div class="panel shop-panel"><div class="tabs" role="tablist">${CATEGORIES.map(([id, name]) => `<button type="button" role="tab" class="tab" data-act="tab" data-tab="${id}">${icon(TAB_ICON[id])}<span>${TAB_LABEL[id] ?? name}</span></button>`).join('')}</div>
        <div class="grid" role="listbox"></div>
        <div class="buy"><div class="buy-text"><h3></h3><p></p></div><div class="buy-btn"></div></div></div></section>`);
    this.actions = {
      leave: () => this.ui.app.closeShop(),
      tab: (b) => this.openTab(b.dataset.tab),
      item: (b) => this.pick(b.dataset.id),
      wear: () => this.wear(),
      off: () => this.takeOff(),
      buy: () => this.buy(),
    };
    this._bindSpin();
  }
  get data() {
    return this.save.data;
  }
  show() {
    this.preview = { ...this.data.outfit };
    this._wallet();
    this.openTab(this.tab);
  }
  hide() {
    this.thumbs.clear();
  }
  update() {
    this.thumbs.step();
  }
  _bindSpin() {
    const t = $(this.el, '.turntable');
    let x = null;
    t.addEventListener('pointerdown', (e) => {
      x = e.clientX;
      t.setPointerCapture?.(e.pointerId);
      $(this.el, '.spin-tip').classList.add('gone');
    });
    t.addEventListener('pointermove', (e) => {
      if (x === null) return;
      this.ui.app.stage.rotate(e.clientX - x);
      x = e.clientX;
    });
    const end = () => {
      x = null;
    };
    t.addEventListener('pointerup', end);
    t.addEventListener('pointercancel', end);
  }

  // ── 목록 ─────────────────────────────────────────────
  openTab(cat) {
    this.tab = cat;
    this.thumbs.clear();
    this.el.querySelectorAll('.tab').forEach((b) => {
      const on = b.dataset.tab === cat;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on);
      b.toggleAttribute('data-focus', on);
    });
    this.sel = this.data.outfit[cat] ?? null;
    this.preview = { ...this.data.outfit };
    this.ui.app.stage.setOutfit(this.preview);
    const grid = $(this.el, '.grid');
    grid.innerHTML = CATALOG[cat]
      .map(
        (it) =>
          `<button type="button" class="item" role="option" data-act="item" data-id="${it.id}" data-sfx="none"><i class="thumb">${it.swatch ? slimeIcon(it.swatch[1]) : icon(TAB_ICON[cat], 'ghost')}</i><b>${it.name}</b><span class="tag"></span></button>`,
      )
      .join('');
    grid.scrollTop = 0;
    for (const it of CATALOG[cat])
      this.thumbs.get(cat, it, (url) => {
        const th = grid.querySelector(`[data-id="${it.id}"] .thumb`);
        if (th && this.tab === cat) th.innerHTML = `<img src="${url}" alt="" draggable="false">`;
      });
    this._refresh();
  }
  /** 보유/장착/잠금/가격 상태를 글자와 모양으로 표시 */
  _refresh() {
    const cat = this.tab,
      worn = this.data.outfit[cat];
    this.el.querySelectorAll('.item').forEach((b) => {
      const it = findItem(cat, b.dataset.id),
        own = isOwned(this.save, cat, it.id),
        locked = !own && isLocked(it, this.save),
        on = worn === it.id;
      b.className = `item${on ? ' worn' : own ? ' own' : locked ? ' locked' : this.data.coins < it.price ? ' poor' : ''}${this.sel === it.id ? ' sel' : ''}`;
      b.setAttribute('aria-selected', this.sel === it.id);
      const t = on
        ? `${icon('check')}입는 중`
        : own
          ? '내 것'
          : locked
            ? `${icon('lock')}${it.gift ? '선물' : '잠김'}`
            : `${icon('coin')}${num(it.price)}`;
      $(b, '.tag').innerHTML = t;
      b.setAttribute(
        'aria-label',
        `${it.name}, ${on ? '입는 중' : own ? '가지고 있음' : locked ? '잠김' : it.price + '코인'}`,
      );
    });
    this._detail(this.sel ? findItem(cat, this.sel) : null);
  }
  /** 아래 칸: 이름, 설명, 할 수 있는 일 하나 */
  _detail(it) {
    const h = $(this.el, '.buy h3'),
      p = $(this.el, '.buy p'),
      slot = $(this.el, '.buy-btn'),
      cat = this.tab;
    if (!it) {
      h.textContent = '무엇을 입어 볼까?';
      p.textContent = '누르면 바로 입어 볼 수 있어!';
      slot.innerHTML = '';
      return;
    }
    h.textContent = it.name;
    p.textContent = it.desc;
    const own = isOwned(this.save, cat, it.id),
      worn = this.data.outfit[cat] === it.id,
      names = (id) => this.ui.app.WORLDS.find((w) => w.id === id)?.name ?? id;
    if (worn)
      slot.innerHTML =
        cat === 'color'
          ? btn('입는 중', { tone: 'cream', icon: icon('check'), attr: 'disabled' })
          : btn('벗기', { tone: 'coral', icon: icon('close'), attr: 'data-act="off"' });
    else if (own)
      slot.innerHTML = btn('입기', {
        tone: 'mint',
        icon: icon('check'),
        attr: 'data-act="wear" data-sfx="none"',
      });
    else if (isLocked(it, this.save)) {
      p.textContent = unlockHint(it, names);
      slot.innerHTML = `<div class="need">${icon('lock')}${this._need(it.unlock)}</div>`;
    } else {
      const lack = it.price - this.data.coins;
      if (lack > 0) p.textContent = `코인 ${num(lack)}개만 더 모으면 돼!`;
      slot.innerHTML = btn(num(it.price) + ' 사기', {
        tone: lack > 0 ? 'cream' : 'sun',
        icon: icon('coin'),
        attr: `data-act="buy" data-sfx="none" ${lack > 0 ? 'aria-disabled="true"' : ''}`,
      });
    }
  }
  /** 잠긴 까닭을 그림과 숫자로: 별 3/9, 할 일 2/5, 그 세상 그림 */
  _need(u) {
    if (u.stars != null) return `${icon('star')}<b>${this.save.starCount}/${u.stars}</b>`;
    const w = this.ui.app.WORLDS.find((q) => q.id === (u.perfect ?? u.world));
    return `${w ? worldIcon(w) : ''}${icon(u.perfect ? 'medal' : 'goal')}`;
  }
  pick(id) {
    this.sel = id;
    this.preview = { ...this.data.outfit, [this.tab]: id };
    this.ui.app.stage.setOutfit(this.preview);
    this.ui.sfx('ui_click');
    this._refresh();
    replay(this.el.querySelector(`[data-id="${id}"]`), 'bump');
  }

  // ── 사기/입기/벗기 ─────────────────────────────────────
  _apply(id) {
    this.data.outfit[this.tab] = id;
    this.save.write();
    this.ui.app.applyOutfit();
    this.preview = { ...this.data.outfit };
    this._refresh();
  }
  wear() {
    this.ui.sfx('ui_open');
    this._apply(this.sel);
  }
  takeOff() {
    this._apply(null);
    this.sel = null;
    this._refresh();
  }
  buy() {
    const it = findItem(this.tab, this.sel);
    if (!it || isOwned(this.save, this.tab, it.id) || isLocked(it, this.save)) return;
    if (this.data.coins < it.price) {
      this.ui.sfx('deny');
      replay($(this.el, '.buy'), 'shake');
      replay($(this.el, '.shop-top .wallet'), 'shake');
      return;
    }
    const from = this.data.coins;
    this.data.coins -= it.price;
    this.data.owned.push(itemKey(this.tab, it.id));
    this.ui.sfx('buy');
    this._apply(it.id);
    countUp(it.price, 0.6, (v) => {
      $(this.el, '.w-coin').textContent = num(from - v);
    });
    replay($(this.el, '.buy'), 'yay');
    this.ui.app.stage.model.emote('star');
    if (this.ui.kbd) $(this.el, '.item.sel')?.focus();
  }
  _wallet() {
    this.shownCoins = this.data.coins;
    $(this.el, '.w-coin').textContent = num(this.data.coins);
  }
}
