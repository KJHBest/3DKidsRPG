// 플레이 화면: 하트, 별조각, 코인/점수, 속성 배지, 보스 체력, 말풍선, 힌트/토스트, 월드 이름 카드
import { el, $, num, esc, iconBtn, replay } from './dom.js';
import { icon, slimeIcon, worldIcon } from './icons.js';

const ELEMENT = {
  none: { name: '말랑 슬라임', tip: '콩! 박치기', icon: 'bump' }, fire: { name: '불 슬라임', tip: '얼음을 녹여요', icon: 'fire' },
  water: { name: '물 슬라임', tip: '불을 꺼요', icon: 'water' }, ice: { name: '얼음 슬라임', tip: '물을 얼려 걸어요', icon: 'ice' },
};
/** 힌트 key → 아이콘 */
const HINT_ICON = [[/fire|lava|brazier|vines|iceWall/i, 'fire'], [/water|sprout|fireWall/i, 'water'], [/ice|geyser/i, 'ice'], [/door|bridge|lamp/i, 'lock'], [/boss/i, 'cloudKing']];
const PORTRAIT = ['#3fd9b6', '#ff8fc0', '#ffc93c', '#7cc4ff', '#a98bf5', '#ff9a6b', '#8fd95c'];
/** 터치 기기에서는 키보드 안내를 버튼 안내로 바꾼다 */
const forTouch = (msg, touch) => (touch ? msg.replace(/\s*\((?:F\/클릭|F키|F 키)[^)]*\)/g, ' 오른쪽 버튼으로 발사!') : msg);

export class Hud {
  constructor(ui) {
    this.ui = ui; this.score = { to: 0, now: 0 }; this.hintT = 0; this.elem = undefined; this.pending = null; this.coach = null;
    this.el = el(`<div class="hud" hidden>
      <div class="hud-hearts" role="img"></div>
      <div class="hud-stars" role="img"></div>
      <div class="hud-btns">${iconBtn('꾸미기', icon('outfit'), { tone: 'lilac', attr: 'data-act="shop" tabindex="-1"' })}${iconBtn('잠깐 멈추기', icon('pause'), { tone: 'mint', attr: 'data-act="pause" data-sfx="ui_open" tabindex="-1"' })}</div>
      <div class="hud-elem"><i></i><div><b></b><small></small></div></div>
      <div class="hud-count"><div class="hud-coin">${icon('coin')}<b>0</b><em class="combo"></em></div><div class="hud-score">${icon('crown')}<b>0</b><em class="plus"></em></div></div>
      <div class="hud-mid"><div class="boss" hidden><div class="boss-name">${icon('cloudKing')}<b></b></div><div class="boss-bar"><i></i><span></span></div></div><div class="hint" hidden role="status"><i></i><p></p></div></div>
      <div class="world-title" hidden><i></i><div><small></small><h2></h2><p></p></div></div>
      <div class="hurt"></div>
    </div>`);
    for (const k of ['hearts', 'stars', 'elem', 'count', 'coin', 'score', 'mid']) this[k + 'El'] = $(this.el, '.hud-' + k);
    this.bossEl = $(this.el, '.boss'); this.hintEl = $(this.el, '.hint'); this.titleEl = $(this.el, '.world-title');
    this.speech = new Speech(this); this.el.append(this.speech.el); this.setElement(null); this.setHearts(3, 3); this.setStars([false, false, false]);
    this.el.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) e.preventDefault(); }); // 버튼에 포커스가 남아 Space로 눌리는 일 방지
  }
  setVisible(on) { this.el.hidden = !on; }

  // ── 상태 표시 ─────────────────────────────────────────
  setHearts(h, max = 3) {
    const old = this.h ?? h; this.h = h; const e = this.heartsEl; e.setAttribute('aria-label', `하트 ${h}개`); e.innerHTML = Array.from({ length: max }, (_, i) => `<i class="${i < h ? (i >= old ? 'gain' : '') : i < old ? 'lost' : ''}">${icon(i < h ? 'heart' : 'heartEmpty')}</i>`).join('');
    e.classList.toggle('low', h === 1); if (h < old) replay($(this.el, '.hurt'), 'go');
  }
  setStars(list, fresh) { this.starsEl.setAttribute('aria-label', `별조각 ${list.filter(Boolean).length}개`); this.starsEl.innerHTML = list.map((on, i) => `<i class="${i === fresh ? 'gain' : ''}">${icon(on ? 'star' : 'starEmpty')}</i>`).join(''); }
  setScore(s, delta) {
    this.score.to = s; if (s < this.score.now || delta == null) this.score.now = s; this._drawScore();
    if (delta >= 50) { const p = $(this.scoreEl, '.plus'); p.textContent = '+' + num(delta); replay(p, 'go'); }
  }
  _drawScore() { const t = num(this.score.now); if (t !== this.score.text) $(this.scoreEl, 'b').textContent = this.score.text = t; }
  setCoins(n, combo = 0) {
    $(this.coinEl, 'b').textContent = num(n); const c = $(this.coinEl, '.combo'), on = combo >= 3; if (combo) replay(this.coinEl, 'pop');
    if (on) { c.textContent = `콤보 ${combo}`; c.classList.add('on'); replay(c, 'pop'); } else c.classList.remove('on', 'pop');
  }
  setElement(e) {
    e ??= 'none'; if (e === this.elem) return; this.elem = e; const E = ELEMENT[e] ?? ELEMENT.none; this.elemEl.dataset.el = e; $(this.elemEl, 'i').innerHTML = icon(E.icon); $(this.elemEl, 'b').textContent = E.name; $(this.elemEl, 'small').textContent = E.tip; replay(this.elemEl, 'pop');
  }
  setBoss(name, hp, max) {
    const b = this.bossEl; b.hidden = name == null; if (b.hidden) { this.bossHp = null; return; } if (this.bossHp === hp && this.bossMax === max) return;
    $(b, 'b').textContent = name; const pct = Math.max(0, hp / max); $(b, '.boss-bar i').style.width = pct * 100 + '%'; $(b, 'span').textContent = `${Math.max(0, Math.ceil(hp))} / ${max}`; if (this.bossHp != null && hp < this.bossHp) replay(b, 'hit'); this.bossHp = hp; this.bossMax = max;
  }

  // ── 알림 ─────────────────────────────────────────────
  hint(msg, key = '') {
    const ic = key.startsWith('el_') ? key.slice(3) : HINT_ICON.find(([r]) => r.test(key))?.[1] ?? 'slime'; msg = forTouch(msg, this.ui.touch.on);
    $(this.hintEl, 'i').innerHTML = icon(ic); $(this.hintEl, 'p').textContent = msg; this.hintEl.hidden = false; this.hintT = 2.6 + msg.length * 0.075; replay(this.hintEl, 'in');
  }
  setWorld(def) { this.pending = def; }
  /** 이전 월드의 말풍선·알림 치우기 (새 월드의 onStart보다 먼저) */
  reset() { this.setBoss(null); this.speech.clear(); this.hintT = 0.01; this.ui.toasts.clear(); }
  /** 커튼이 걷힌 뒤 월드 이름 카드 + 처음이면 조작 안내 */
  announceWorld() {
    const def = this.pending; if (!def) return; this.pending = null; const i = this.ui.game.WORLDS.findIndex((w) => w.id === def.id), t = this.titleEl;
    $(t, 'i').innerHTML = worldIcon(this.ui.game.WORLDS[i]); $(t, 'small').textContent = i < 0 ? '시험장' : `${i + 1}번째 세상`; $(t, 'h2').textContent = def.name; $(t, 'p').textContent = def.subtitle ?? ''; t.hidden = false; replay(t, 'in'); this.titleT = 3.6;
    const save = this.ui.game.save; if (!save.data.seen.controls) { save.data.seen.controls = true; save.write(); this._showCoach(); }
  }
  _showCoach() {
    this.coach?.node.remove(); const touch = this.ui.touch.on, key = (k) => `<kbd>${k}</kbd>`;
    const node = el(touch ? `<div class="coach touch"><p class="c-move">${icon('hand')}여기를 밀면<br>움직여요</p><p class="c-jump">점프! 두 번 누르면<br>더 높이!</p></div>`
      : `<div class="coach"><p>${key('W')}${key('A')}${key('S')}${key('D')}<b>움직이기</b></p><p>${key('Space')}<b>점프 (두 번 누르면 2단!)</b></p><p>${key('F')}<b>박치기 · 발사</b></p><p>${key('마우스 끌기')}<b>둘러보기</b></p></div>`);
    this.el.append(node); this.coach = { node, t: 14, moved: 0, jumped: false };
  }

  // ── 매 프레임 ─────────────────────────────────────────
  update(dt) {
    const s = this.score; if (s.now !== s.to) { s.now += (s.to - s.now) * Math.min(1, dt * 9); if (Math.abs(s.to - s.now) < 1) s.now = s.to; this._drawScore(); }
    if (this.hintT > 0 && (this.hintT -= dt) <= 0) this.hintEl.hidden = true;
    if (this.titleT > 0 && (this.titleT -= dt) <= 0) this.titleEl.hidden = true;
    this.speech.update(dt); if (this.coach) this._updateCoach(dt);
  }
  /** 직접 움직이고 점프해 봤으면 안내를 치운다 */
  _updateCoach(dt) { const c = this.coach, f = this.ui.game.lastInput; c.t -= dt; if (f && Math.hypot(f.x, f.y) > 0.3) { c.moved += dt; c.node.classList.add('moved'); } if (f?.jumpPressed) c.jumped = true; if (c.t <= 0 || (c.moved > 1.5 && c.jumped && c.t < 10)) { c.node.remove(); this.coach = null; } }
}

/** 말풍선: 한 글자씩, 한 줄씩. 탭/Enter로 넘기고 가만두면 저절로 넘어간다. 게임은 멈추지 않는다 */
class Speech {
  constructor(hud) {
    this.hud = hud; this.src = null; this.lines = []; this.el = el(`<button type="button" class="speech" hidden tabindex="-1" data-sfx="none" aria-live="polite"><i class="face"></i><b class="who"></b><p></p><span class="more">${icon('next')}</span></button>`); this.el.addEventListener('click', () => this.next());
  }
  say(name, lines, src) {
    if (!lines) { if (src === undefined || src === this.src) this.clear(); return; }
    this.src = src; this.lines = lines.map((l) => forTouch(l, this.hud.ui.touch.on)); this.i = 0; const sign = name === '표지판', boss = /먹구름|대왕/.test(name ?? ''); let h = 0; for (const ch of name ?? '') h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    $(this.el, '.face').innerHTML = sign ? icon('sign') : boss ? icon('cloudKing') : slimeIcon(PORTRAIT[h % PORTRAIT.length]); $(this.el, '.who').textContent = name ?? ''; this.el.hidden = false; replay(this.el, 'in'); this._start();
  }
  _start() { this.shown = 0; this.hold = 0; this.text = this.lines[this.i] ?? ''; $(this.el, 'p').innerHTML = ''; this.el.classList.toggle('last', this.i >= this.lines.length - 1); this.el.classList.remove('done'); }
  /** 다음으로. 할 일이 없으면 false */
  next() {
    if (this.el.hidden) return false; if (this.shown < this.text.length) { this.shown = this.text.length; this._draw(); return true; }
    if (this.i < this.lines.length - 1) { this.i++; this._start(); this.hud.ui.sfx('ui_click'); } else this.el.hidden = true; return true;
  }
  /** 아직 안 나온 글자는 투명하게 자리만 잡아 줄바꿈이 흔들리지 않게 한다 */
  _draw() { const n = Math.floor(this.shown); $(this.el, 'p').innerHTML = `${esc(this.text.slice(0, n))}<s>${esc(this.text.slice(n))}</s>`; if (n >= this.text.length) this.el.classList.add('done'); }
  update(dt) {
    if (this.el.hidden) return; const n = this.text.length; if (this.shown < n) { const a = Math.floor(this.shown); this.shown = Math.min(n, this.shown + dt * 30); if (Math.floor(this.shown) !== a) this._draw(); return; }
    this.hold += dt; if (this.hold < 1.7 + n * 0.055) return; if (this.i < this.lines.length - 1) { this.i++; this._start(); } else if (this.hold > 6 + n * 0.06) this.el.hidden = true;
  }
  clear() { this.src = null; this.el.hidden = true; }
}

/** 잠깐 떴다 사라지는 한 줄 알림. 메뉴 위에서도 보인다 */
export class Toasts {
  constructor() { this.el = el('<div class="toasts" role="status"></div>'); this.list = []; }
  add(msg) {
    const last = this.list.at(-1); if (last?.msg === msg) { last.t = 2.6; return; } if (this.list.length > 1) this.list.shift().node.remove();
    const node = el(`<div class="toast">${esc(msg)}</div>`); this.el.append(node); this.list.push({ msg, node, t: 2.8 });
  }
  clear() { this.list.forEach((t) => t.node.remove()); this.list.length = 0; }
  update(dt) { for (const t of this.list) { t.t -= dt; if (t.t < 0.3) t.node.classList.add('out'); if (t.t <= 0) t.node.remove(); } if (this.list[0]?.t <= 0) this.list = this.list.filter((t) => t.t > 0); }
}
