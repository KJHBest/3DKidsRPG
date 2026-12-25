// UI 허브: Game이 부르는 공개 API와 화면 전환, 메뉴 키보드/게임패드 조작, 장면 전환 커튼.
// 화면 하나 = 파일 하나. 각 화면은 { el, show(), hide?(), update?(dt), back?(), actions } 형태다.
// 주의: 게임 본체는 this.app 이다. this.game(...) 은 미니게임 표시를 켜는 공개 함수.
import { openInstall, paintInstall } from './Install.js';
import { el, $, wait, css } from './dom.js';
import { worldIcon, icon } from './icons.js';
import { Hud } from './Hud.js';
import { Notices } from './Notice.js';
import { MapMarks } from './MapMarks.js';
import { TouchPad } from './TouchPad.js';
import { TitleScreen } from './TitleScreen.js';
import { MapScreen } from './MapScreen.js';
import { WorldScreen } from './WorldScreen.js';
import { ShopScreen } from './ShopScreen.js';
import {
  PauseScreen,
  openSettings,
  openHelp,
  openConfirm,
  openRetry,
  toggleMute,
  toggleFull,
} from './Menus.js';
import { ClearScreen, EndingScreen } from './ClearScreen.js';
import { PerfectScreen, GiftScreen } from './Celebrate.js';
import { giftOf } from '../player/cosmetics.js';

const SCREENS = {
  title: TitleScreen,
  map: MapScreen,
  shop: ShopScreen,
  pause: PauseScreen,
  world: WorldScreen,
  clear: ClearScreen,
  ending: EndingScreen,
  perfect: PerfectScreen,
  gift: GiftScreen,
};
const ARROWS = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  KeyD: [1, 0],
  KeyW: [0, -1],
  KeyS: [0, 1],
};
/** 처음 이만큼은 지도로 나갈 때 묻지 않는다(초) */
const QUICK_LEAVE = 30;
/** 화면이 막 뜬 뒤 이만큼은 확인 키를 받지 않는다(ms) */
const GRACE = 250;

export class UI {
  constructor(app) {
    this.app = app;
    this.root = document.getElementById('ui');
    this.root.innerHTML = '';
    this.notices = new Notices();
    this.marks = new MapMarks(app);
    this.hud = new Hud(this);
    this.touch = new TouchPad(this);
    this.screens = {};
    this.current = null;
    this.modals = [];
    this.parties = [];
    this.kbd = false;
    this.padHeld = false;
    this.curtain = el(
      `<div class="curtain" aria-live="polite"><div class="curtain-in"><i class="curtain-ico"></i><b></b><p>말랑말랑 뛰어가는 중…</p></div></div>`,
    );
    this.layer = el('<div class="screens"></div>');
    this.root.append(this.hud.el, this.touch.el, this.layer, this.notices.el, this.curtain);
    this.applyTextSize();
    this._bindClicks();
    this._bindKeys();
    addEventListener('installable', () => paintInstall(this)); // index.html이 알려 준다
  }

  // ── 화면 전환 ─────────────────────────────────────────
  showTitle() {
    this._go('title');
  }
  showMap() {
    this._go('map');
  }
  showShop() {
    this._go('shop');
  }
  /** 게임이 멈출 때마다 불린다. 지도나 축하 화면이 예약돼 있으면 그것을 연다 */
  showPause() {
    const want = this.pauseAs ?? ['pause'];
    this.pauseAs = null;
    this._go(...want);
  }
  showClear(result) {
    this._go('clear', result);
  }
  showEnding() {
    this._go('ending');
  }
  showHud() {
    this._go(null);
  }
  /** 게임을 멈추고 pause 대신 다른 화면을 연다 */
  _pauseInto(name, arg) {
    if (this.app.state !== 'play') return false;
    this.pauseAs = [name, arg];
    this.app.pause();
    this.pauseAs = null;
    return this.current === this.screens[name];
  }
  /** 큰 지도 (M키, 미니맵, 일시정지 메뉴) */
  openWorldMap() {
    this.hud.coach.learned('map');
    if (this.app.state === 'pause') this._go('world', { back: 'pause' });
    else this._pauseInto('world', {});
  }

  /** name이 null이면 메뉴를 모두 닫고 플레이 화면(HUD)으로 */
  _go(name, arg) {
    while (this.modals.length) this.closeModal();
    if (this.current) {
      this.current.hide?.();
      this.current.el.remove();
    }
    this.current = name ? (this.screens[name] ??= new SCREENS[name](this)) : null;
    this.openedAt = this.app.time;
    this.shownAt = performance.now();
    document.activeElement?.blur?.();
    if (name) this.notices.clear();
    this.hud.setVisible(!name);
    (name ? this.root : this.hud.midEl).append(this.notices.el);
    this.touch.setVisible(!name);
    if (!this.current) return;
    this.layer.append(this.current.el);
    this.current.show?.(arg);
    this._autoFocus();
  }
  /** 화면 위에 뜨는 작은 창. panel: {el, actions?, onClose?} */
  openModal(panel) {
    panel.from = document.activeElement;
    const wrap = el('<div class="modal" role="dialog" aria-modal="true"></div>');
    wrap.append(panel.el);
    panel.wrap = wrap;
    this.modals.push(panel);
    this.layer.append(wrap);
    this.sfx('ui_open');
    document.activeElement?.blur?.();
    this._autoFocus();
    return panel;
  }
  closeModal() {
    const m = this.modals.pop();
    if (!m) return;
    m.wrap.remove();
    m.onClose?.();
    if (this.kbd) m.from?.focus?.();
  }
  settings() {
    openSettings(this);
  }
  help() {
    openHelp(this);
  }
  confirm(o) {
    openConfirm(this, o);
  }
  /** 글씨 크기: 읽는 글만 커지고 버튼 자리는 그대로 */
  applyTextSize() {
    document.documentElement.style.setProperty('--ts', this.app.save.data.settings.textSize ?? 1);
  }
  /** 월드 입장 (중복 클릭/로딩 실패 방지) */
  async play(id) {
    if (this.busy) return;
    this.busy = true;
    try {
      await this.app.enterWorld(id);
    } catch (e) {
      console.error(e);
      this.app.toMap();
      await this.fade(false);
      this.toast('앗, 길이 막혔어! 다시 눌러 볼까?');
    } finally {
      this.busy = false;
    }
  }
  sfx(name) {
    this.app.audio?.sfx(name);
  }

  // ── HUD 공개 API ──────────────────────────────────────
  setWorld(def) {
    this.hud.setWorld(def);
  }
  setElement(e) {
    this.hud.setElement(e);
    this.touch.setElement(e);
  }
  setHearts(h, max) {
    this.hud.setHearts(h, max);
  }
  setScore(s, delta) {
    this.hud.setScore(s, delta);
  }
  setCoins(n, combo) {
    this.hud.setCoins(n, combo);
  }
  setStars(list, i) {
    this.hud.setStars(list, i);
  }
  setBoss(name, hp, max) {
    this.hud.setBoss(name, hp, max);
  }
  speech(name, lines, src) {
    this.hud.speech.say(name, lines, src);
  }
  toast(msg) {
    const urgent = this.hud.bossOn && !this.current;
    this.notices.add({ msg, level: urgent ? 2 : 0 });
  }
  hint(msg, key) {
    this.hud.hint(msg, key);
  }
  zone(z, first) {
    this.hud.zone(z, first);
  }
  setQuests(list) {
    this.hud.quests.set(list);
  }
  questProgress(q) {
    this.hud.quests.progress(q);
  }
  setRide(r) {
    this.hud.setRide(r);
  }
  /**
   * 미니게임 표시. 진행 중에는 바뀔 때마다 game({ title, icon?, time?(남은 초), score?, need? }),
   * 끝나면 game(null, 'win' | 'lose' | 'quit'(그만둠: 결과 카드 없음)) 또는 game({ result: 'win' | 'lose', msg? }). game(null)만 부르면 점수와 시간으로 결과를 짐작한다.
   */
  game(o, result) {
    this.hud.panel.set(o, result);
  }
  /** 월드의 할 일을 모두 끝냈다 */
  worldPerfect(def) {
    const key = giftOf(def.id)?.key;
    this.parties = this.parties.filter((p) => p.name !== 'gift' || p.arg !== key);
    this._party('perfect', def);
  }
  /** 꾸미기를 선물로 받았다. key: 'hat:conductor' */
  gotItem(key) {
    // 할 일을 다 끝낸 선물은 '완벽해!' 화면에서 함께 보여 준다
    if (this.parties.some((p) => p.name === 'perfect' && giftOf(p.arg.id)?.key === key)) return;
    this._party('gift', key);
  }
  /** 축하 화면은 놀이기구에서 내리고 숨을 돌린 뒤에 하나씩 */
  _party(name, arg) {
    if (this.app.debug || this.app.autopilot) return;
    if (!this.parties.some((p) => p.name === name && p.arg === arg)) this.parties.push({ name, arg, t: 1.1 });
  }
  _nextParty(dt) {
    const p = this.parties[0];
    if (!p) return;
    const a = this.app;
    const calm =
      a.state === 'play' &&
      !a.camera.cine &&
      !a.cutscene &&
      !a.player.mounted &&
      (a.player.onGround || p.late > 4) && // 튀는 북 위처럼 땅에 닿지 않는 곳에서도 언젠가는 띄운다
      !this.busy;
    if (a.state === 'play') p.late = (p.late ?? 0) + dt;
    if (!calm || this.hud.playing || this.hud.bossOn || this.hud.titleT > 0) return;
    if ((p.t -= dt) > 0) return;
    this.parties.shift();
    this._pauseInto(p.name, p.arg);
  }

  // ── 장면 전환: 젤리 방울이 화면을 덮었다가 터진다 ─────────
  async fade(on, text) {
    if (on) this.hud.reset();
    if (this.app.debug) {
      if (!on) this.hud.announceWorld();
      return;
    }
    const c = this.curtain;
    if (on) {
      const w = this.app.WORLDS.find((q) => q.name === text);
      c.style.setProperty('--c', w ? css(w.color) : '#ffd45c');
      $(c, '.curtain-ico').innerHTML = w ? worldIcon(w) : icon('slime');
      $(c, 'b').textContent = text ?? '';
      c.classList.add('on');
      this.coverAt = performance.now();
      await wait(560);
      return;
    }
    this._prepareMap();
    await wait(Math.max(60, 1150 - (performance.now() - this.coverAt)));
    await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
    c.classList.remove('on');
    this.hud.announceWorld();
    await wait(450);
  }
  /** 지도 그림은 장면을 한 번 더 그려야 하므로 커튼이 덮인 동안 미리 만든다 */
  _prepareMap() {
    try {
      this.app.getMap?.();
    } catch (e) {
      console.warn('지도 그림 생략:', e.message);
    }
  }

  update(dt) {
    this.notices.update(dt);
    if (this.current) {
      this.current.update?.(dt);
      this._pad();
      return;
    }
    this.marks.update(dt);
    this.hud.update(dt);
    this._nextParty(dt);
  }

  // ── 입력 ─────────────────────────────────────────────
  _bindClicks() {
    this.root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (!b || b.disabled) return;
      const top = this.modals.at(-1);
      const name = b.dataset.act;
      if (b.dataset.sfx !== 'none') this.sfx(b.dataset.sfx ?? 'ui_click');
      const fn =
        (top?.wrap.contains(b) && top.actions?.[name]) || this.current?.actions?.[name] || this.actions[name];
      fn?.(b, e);
    });
    const down = (e) => {
      this.kbd = false;
      if (e.pointerType === 'touch') this.touch.enable();
    };
    addEventListener('pointerdown', down, true);
  }
  /** 여러 화면이 함께 쓰는 버튼 동작 */
  actions = {
    pause: () => this.app.pause(),
    resume: () => this.app.resume(),
    shop: () => this.app.toShop(),
    map: () => this.app.toMap(),
    title: () => this.app.toTitle(),
    settings: () => this.settings(),
    help: () => this.help(),
    close: () => this.closeModal(),
    ending: () => this.showEnding(),
    mute: () => toggleMute(this),
    full: () => toggleFull(),
    install: () => openInstall(this),
    leaveRide: () => this.hud.leaveRide(),
    worldmap: () => {
      this.sfx('ui_open');
      this.openWorldMap();
    },
    restart: () => this.app.level && this.play(this.app.level.def.id),
    retry: () => openRetry(this),
    toFlag: () => this.backToFlag(),
    leaveWorld: () => this.leaveWorld(),
  };
  /** 진행은 그대로 두고 마지막 깃발로 */
  backToFlag() {
    const p = this.app.player;
    this.app.resume();
    if (p.state !== 'play') return;
    if (p.toCheckpoint) p.toCheckpoint();
    else p.bubbleTo(p.checkpoint);
  }
  leaveWorld() {
    if ((this.app.level?.time ?? 0) < QUICK_LEAVE) return this.app.toMap();
    this.confirm({
      title: '지도로 갈까?',
      text: '모은 코인과 별조각은 그대로 있어.<br>다음에 오면 처음 자리에서 시작해!',
      yes: '응, 갈래',
      then: () => this.app.toMap(),
    });
  }

  /** 메뉴가 열려 있으면 키 입력을 여기서 처리하고 게임으로 흘려보내지 않는다 */
  _bindKeys() {
    const onKey = (e) => {
      if (!this.current) {
        this.kbd = true;
        if (e.code === 'Enter' && this.hud.speech.next()) e.stopPropagation();
        return;
      }
      this.app.audio.unlock();
      this.kbd = true;
      if (e.code === 'Escape' || (e.code === 'KeyM' && this.current.mapKey)) {
        if (this.modals.length) this.closeModal();
        else if (this.current.back) this.current.back();
        else return;
        e.stopPropagation();
        e.preventDefault();
        return;
      }
      e.stopPropagation();
      // 점프하려고 누르던 키가 방금 뜬 화면의 버튼까지 눌러 버리지 않게
      const early = performance.now() - this.shownAt < GRACE;
      if ((e.repeat || early) && (e.code === 'Space' || e.code === 'Enter')) return e.preventDefault();
      if (e.code === 'Space' || e.code === 'Enter') {
        if (this._top().contains(document.activeElement)) return; // 고른 버튼은 브라우저가 눌러 준다
        e.preventDefault();
        return this._pressMain();
      }
      const dir = ARROWS[e.code];
      if (!dir) return;
      if (document.activeElement?.type === 'range' && dir[0]) return;
      e.preventDefault();
      this._nav(...dir);
    };
    addEventListener('keydown', onKey, true);
  }
  _top() {
    return this.modals.at(-1)?.wrap ?? this.current?.el;
  }
  _autoFocus() {
    if (!this.kbd) return;
    ($(this._top(), '[data-focus]') ?? $(this._top(), 'button:not([data-skip])'))?.focus();
  }
  /** 아무것도 고르지 않은 채 확인 키를 눌렀다 → 가장 큰 버튼을 누른다(되묻는 창에서는 고르기만) */
  _pressMain() {
    const top = this._top();
    this._autoFocus();
    if (!$(top, '.confirm')) $(top, '[data-focus]')?.click();
  }
  /** 누른 방향에서 가장 가까운 버튼으로 이동 */
  _nav(dx, dy) {
    const top = this._top();
    if (!top) return;
    const cur = top.contains(document.activeElement) ? document.activeElement : null;
    if (!cur || cur === top) return this._autoFocus();
    const mid = (n) => {
      const r = n.getBoundingClientRect();
      return [r.x + r.width / 2, r.y + r.height / 2];
    };
    const [cx, cy] = mid(cur);
    let best = null;
    let score = Infinity;
    for (const n of top.querySelectorAll('button:not([data-skip]), input')) {
      if (n === cur || n.disabled || !n.getClientRects().length) continue;
      const [x, y] = mid(n);
      const ahead = (x - cx) * dx + (y - cy) * dy;
      const side = Math.abs((x - cx) * dy) + Math.abs((y - cy) * dx);
      if (ahead < 6) continue;
      const s = ahead + side * 2.4;
      if (s < score) {
        score = s;
        best = n;
      }
    }
    best?.focus();
    best?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  /** 게임패드: 스틱/십자 이동, A 선택, 시작 버튼·B 뒤로 */
  _pad() {
    const f = this.app.lastInput;
    if (!f || this.openedAt === this.app.time) return; // 화면을 연 바로 그 입력은 무시
    const held = Math.hypot(f.x, f.y) > 0.6;
    if (held && !this.padHeld) {
      this.kbd = true;
      if (Math.abs(f.x) > Math.abs(f.y)) this._nav(Math.sign(f.x), 0);
      else this._nav(0, -Math.sign(f.y));
    }
    this.padHeld = held;
    if (f.pressed.has('Space')) {
      this.kbd = true;
      const a = document.activeElement;
      this._top()?.contains(a) ? a.click() : this._pressMain();
      return;
    }
    const start = f.pressed.has('Escape') && !['pause', 'shop', 'play'].includes(this.app.state);
    const b = f.pressed.has('KeyR') || (f.pressed.has('KeyM') && this.current?.mapKey);
    if (!start && !b) return;
    if (this.modals.length) this.closeModal();
    else if (this.current?.back) this.current.back();
    else if (b && this.app.state === 'pause') this.app.resume();
  }
}
