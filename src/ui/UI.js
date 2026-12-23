// UI 허브: Game이 부르는 공개 API와 화면 전환, 메뉴 키보드/게임패드 조작, 장면 전환 커튼.
// 화면 하나 = 파일 하나. 각 화면은 { el, show(), hide?(), update?(dt), back?(), actions } 형태다.
import { el, $, wait, css } from './dom.js';
import { worldIcon, icon } from './icons.js';
import { Hud, Toasts } from './Hud.js';
import { TouchPad } from './TouchPad.js';
import { TitleScreen } from './TitleScreen.js';
import { MapScreen } from './MapScreen.js';
import { ShopScreen } from './ShopScreen.js';
import { PauseScreen, openSettings, openHelp, openConfirm } from './Menus.js';
import { ClearScreen, EndingScreen } from './ClearScreen.js';

const SCREENS = { title: TitleScreen, map: MapScreen, shop: ShopScreen, pause: PauseScreen, clear: ClearScreen, ending: EndingScreen };
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };

export class UI {
  constructor(game) {
    this.game = game; this.root = document.getElementById('ui'); this.root.innerHTML = '';
    this.hud = new Hud(this); this.touch = new TouchPad(this); this.toasts = new Toasts(); this.screens = {}; this.current = null; this.modals = []; this.kbd = false; this.padHeld = false;
    this.curtain = el(`<div class="curtain" aria-live="polite"><div class="curtain-in"><i class="curtain-ico"></i><b></b><p>말랑말랑 뛰어가는 중…</p></div></div>`);
    this.layer = el('<div class="screens"></div>'); this.root.append(this.hud.el, this.touch.el, this.layer, this.toasts.el, this.curtain);
    this._bindClicks(); this._bindKeys();
  }

  // ── 화면 전환 ─────────────────────────────────────────
  showTitle() { this._go('title'); }
  showMap() { this._go('map'); }
  showShop() { this._go('shop'); }
  showPause() { this._go('pause'); }
  showClear(result) { this._go('clear', result); }
  showEnding() { this._go('ending'); }
  showHud() { this._go(null); }
  /** name이 null이면 메뉴를 모두 닫고 플레이 화면(HUD)으로 */
  _go(name, arg) {
    while (this.modals.length) this.closeModal();
    if (this.current) { this.current.hide?.(); this.current.el.remove(); }
    this.current = name ? (this.screens[name] ??= new SCREENS[name](this)) : null; document.activeElement?.blur?.();
    if (name) this.toasts.clear(); this.hud.setVisible(!name); (name ? this.root : this.hud.midEl).append(this.toasts.el); this.touch.setVisible(!name); if (!this.current) return;
    this.layer.append(this.current.el); this.current.show?.(arg); this._autoFocus();
  }
  /** 화면 위에 뜨는 작은 창. panel: {el, actions?, onClose?} */
  openModal(panel) { panel.from = document.activeElement; const wrap = el('<div class="modal" role="dialog" aria-modal="true"></div>'); wrap.append(panel.el); panel.wrap = wrap; this.modals.push(panel); this.layer.append(wrap); this.sfx('ui_open'); document.activeElement?.blur?.(); this._autoFocus(); return panel; }
  closeModal() { const m = this.modals.pop(); if (!m) return; m.wrap.remove(); m.onClose?.(); if (this.kbd) m.from?.focus?.(); }
  settings() { openSettings(this); }
  help() { openHelp(this); }
  confirm(o) { openConfirm(this, o); }
  /** 월드 입장 (중복 클릭/로딩 실패 방지) */
  async play(id) {
    if (this.busy) return; this.busy = true;
    try { await this.game.enterWorld(id); } catch (e) { console.error(e); this.game.toMap(); await this.fade(false); this.toast('앗, 길이 막혔어! 다시 눌러 볼까?'); } finally { this.busy = false; }
  }
  sfx(name) { this.game.audio?.sfx(name); }

  // ── HUD 공개 API (그대로 전달) ─────────────────────────
  setWorld(def) { this.hud.setWorld(def); }
  setElement(e) { this.hud.setElement(e); this.touch.setElement(e); }
  setHearts(h, max) { this.hud.setHearts(h, max); }
  setScore(s, delta) { this.hud.setScore(s, delta); }
  setCoins(n, combo) { this.hud.setCoins(n, combo); }
  setStars(list, i) { this.hud.setStars(list, i); }
  setBoss(name, hp, max) { this.hud.setBoss(name, hp, max); }
  speech(name, lines, src) { this.hud.speech.say(name, lines, src); }
  toast(msg) { this.toasts.add(msg); }
  hint(msg, key) { this.hud.hint(msg, key); }

  // ── 장면 전환: 젤리 방울이 화면을 덮었다가 터진다 ─────────
  async fade(on, text) {
    if (on) this.hud.reset();
    if (this.game.debug) { if (!on) this.hud.announceWorld(); return; }
    const c = this.curtain;
    if (on) {
      const w = this.game.WORLDS.find((q) => q.name === text); c.style.setProperty('--c', w ? css(w.color) : '#ffd45c'); $(c, '.curtain-ico').innerHTML = w ? worldIcon(w) : icon('slime'); $(c, 'b').textContent = text ?? '';
      c.classList.add('on'); this.coverAt = performance.now(); await wait(560); return;
    }
    await wait(Math.max(60, 1150 - (performance.now() - this.coverAt))); await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))); c.classList.remove('on'); this.hud.announceWorld(); await wait(450);
  }

  update(dt) { this.toasts.update(dt); if (this.current) { this.current.update?.(dt); this._pad(); } else this.hud.update(dt); }

  // ── 입력 ─────────────────────────────────────────────
  _bindClicks() {
    this.root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const top = this.modals.at(-1), name = b.dataset.act;
      if (b.dataset.sfx !== 'none') this.sfx(b.dataset.sfx ?? 'ui_click');
      const fn = (top?.wrap.contains(b) && top.actions?.[name]) || this.current?.actions?.[name] || this.actions[name]; fn?.(b, e);
    });
    addEventListener('pointerdown', (e) => { this.kbd = false; if (e.pointerType === 'touch') this.touch.enable(); }, true);
  }
  /** 여러 화면이 함께 쓰는 버튼 동작 */
  actions = {
    pause: () => this.game.pause(), resume: () => this.game.resume(), shop: () => this.game.toShop(), map: () => this.game.toMap(), title: () => this.game.toTitle(),
    retry: () => { const id = this.game.level?.def.id; if (id) this.play(id); }, settings: () => this.settings(), help: () => this.help(), close: () => this.closeModal(), ending: () => this.showEnding(),
  };
  /** 메뉴가 열려 있으면 키 입력을 여기서 처리하고 게임으로 흘려보내지 않는다 */
  _bindKeys() {
    addEventListener('keydown', (e) => {
      if (!this.current) { if (e.code === 'Enter' && this.hud.speech.next()) e.stopPropagation(); return; }
      this.game.audio.unlock(); this.kbd = true;
      if (e.code === 'Escape') { if (this.modals.length) this.closeModal(); else if (this.current.back) this.current.back(); else return; e.stopPropagation(); e.preventDefault(); return; }
      e.stopPropagation(); const dir = ARROWS[e.code]; if (!dir) return;
      if (document.activeElement?.type === 'range' && dir[0]) return; e.preventDefault(); this._nav(...dir);
    }, true);
  }
  _top() { return this.modals.at(-1)?.wrap ?? this.current?.el; }
  _autoFocus() { if (!this.kbd) return; ($(this._top(), '[data-focus]') ?? $(this._top(), 'button'))?.focus(); }
  /** 누른 방향에서 가장 가까운 버튼으로 이동 */
  _nav(dx, dy) {
    const top = this._top(); if (!top) return; const cur = top.contains(document.activeElement) ? document.activeElement : null; if (!cur || cur === top) return this._autoFocus();
    const mid = (n) => { const r = n.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, [cx, cy] = mid(cur); let best = null, score = Infinity;
    for (const n of top.querySelectorAll('button, input')) {
      if (n === cur || n.disabled || !n.getClientRects().length) continue; const [x, y] = mid(n), a = (x - cx) * dx + (y - cy) * dy, side = Math.abs((x - cx) * dy) + Math.abs((y - cy) * dx); if (a < 6) continue; const s = a + side * 2.4; if (s < score) { score = s; best = n; }
    }
    best?.focus(); best?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  /** 게임패드: 스틱/십자 이동, A 선택, 시작 버튼 뒤로 */
  _pad() {
    const f = this.game.lastInput; if (!f) return; const held = Math.hypot(f.x, f.y) > 0.6;
    if (held && !this.padHeld) { this.kbd = true; Math.abs(f.x) > Math.abs(f.y) ? this._nav(Math.sign(f.x), 0) : this._nav(0, -Math.sign(f.y)); } this.padHeld = held;
    if (f.pressed.has('Space')) { this.kbd = true; const a = document.activeElement; this._top()?.contains(a) ? a.click() : this._autoFocus(); }
    if (f.pressed.has('Escape') && !['pause', 'shop', 'play'].includes(this.game.state)) this.modals.length ? this.closeModal() : this.current?.back?.();
  }
}
