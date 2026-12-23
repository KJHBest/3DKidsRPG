// 플레이 화면. 자리 배치와 숫자 표시를 맡고, 말풍선·알림·할 일·미니맵·미니게임·안내는 각자의 파일에 있다.
import { el, $, num, esc, iconBtn, replay, forTouch, worldNo } from './dom.js';
import { icon, worldIcon } from './icons.js';
import { CAN, LEVEL, hintPicture } from './Notice.js';
import { Speech } from './Speech.js';
import { Coach } from './Coach.js';
import { QuestNote } from './Quests.js';
import { MiniMap } from './MiniMap.js';
import { GamePanel } from './GamePanel.js';
import { Confetti } from './Confetti.js';

const ELEMENT = {
  none: { name: '말랑 슬라임', icon: 'bump' },
  fire: { name: '불 슬라임', icon: 'fire' },
  water: { name: '물 슬라임', icon: 'water' },
  ice: { name: '얼음 슬라임', icon: 'ice' },
};
const TITLE_TIME = 3.8;
const ZONE_TIME = { first: 2.8, again: 1.7 };

export class Hud {
  constructor(ui) {
    this.ui = ui;
    this.score = { to: 0, now: 0 };
    this.elem = undefined;
    this.pending = null;
    this.titleT = 0;
    this.zoneT = 0;
    this.zoneNext = null;
    this.bossOn = false;
    this.el = el(`<div class="hud" hidden>
      <div class="hud-hearts" role="img"></div>
      <div class="hud-stars" role="img"></div>
      <div class="hud-btns">
        ${iconBtn('큰 지도', icon('map'), { tone: 'sun', cls: 'b-map', attr: 'data-act="worldmap" data-sfx="none" tabindex="-1"' })}
        ${iconBtn('꾸미기', icon('outfit'), { tone: 'lilac', cls: 'b-shop', attr: 'data-act="shop" tabindex="-1"' })}
        ${iconBtn('잠깐 멈추기', icon('pause'), { tone: 'mint', attr: 'data-act="pause" data-sfx="ui_open" tabindex="-1"' })}
      </div>
      <div class="hud-elem"><i></i><div><b></b><span class="can"></span></div></div>
      <div class="hud-count">
        <div class="hud-coin">${icon('coin')}<b>0</b><em class="combo"></em></div>
        <div class="hud-score">${icon('crown')}<b>0</b><em class="plus"></em></div>
      </div>
      <div class="hud-mid">
        <div class="boss" hidden><div class="boss-name">${icon('cloudKing')}<b></b></div><div class="boss-bar"><i></i><span></span></div></div>
        <div class="zone-chip" hidden></div>
      </div>
      <div class="world-title" hidden><i></i><div><small></small><h2></h2><p></p></div></div>
      <div class="zone-card" hidden><i></i><div><small>새로운 곳 발견!</small><h2></h2></div></div>
      <div class="ride" hidden><span class="ride-label"></span><button type="button" class="ride-exit" tabindex="-1" data-act="leaveRide" data-sfx="none">${icon('leave')}<b>내리기</b><kbd></kbd></button></div>
      <div class="hurt"></div>
    </div>`);
    for (const k of ['hearts', 'stars', 'elem', 'count', 'coin', 'score', 'mid'])
      this[k + 'El'] = $(this.el, '.hud-' + k);
    this.bossEl = $(this.el, '.boss');
    this.titleEl = $(this.el, '.world-title');
    this.zoneChip = $(this.el, '.zone-chip');
    this.zoneCard = $(this.el, '.zone-card');
    this.rideEl = $(this.el, '.ride');

    this.party = new Confetti();
    this.speech = new Speech(this);
    this.quests = new QuestNote(ui);
    this.minimap = new MiniMap(ui);
    this.panel = new GamePanel(this);
    this.coach = new Coach(this);
    this.midEl.prepend(this.panel.el);
    this.el.append(
      this.quests.el,
      this.minimap.el,
      this.panel.result,
      this.coach.el,
      this.speech.el,
      this.party.el,
    );

    this.setElement(null);
    this.setHearts(3, 3);
    this.setStars([false, false, false]);
    // 버튼에 포커스가 남아 Space로 눌리는 일 방지
    this.el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) e.preventDefault();
    });
  }
  setVisible(on) {
    this.el.hidden = !on;
  }
  get playing() {
    return this.panel.on;
  }

  // ── 상태 표시 ─────────────────────────────────────────
  setHearts(h, max = 3) {
    const old = this.h ?? h;
    this.h = h;
    const e = this.heartsEl;
    e.setAttribute('aria-label', `하트 ${h}개`);
    e.innerHTML = Array.from({ length: max }, (_, i) => {
      const full = i < h;
      const cls = full ? (i >= old ? 'gain' : '') : i < old ? 'lost' : '';
      return `<i class="${cls}">${icon(full ? 'heart' : 'heartEmpty')}</i>`;
    }).join('');
    e.classList.toggle('low', h === 1);
    if (h < old) replay($(this.el, '.hurt'), 'go');
  }
  /** 전에 찾은 별도 함께 보여 준다. 다시 왔다고 별이 사라지면 안 되니까 */
  setStars(list, fresh) {
    const id = this.ui.app?.level?.def.id;
    const saved = id ? this.ui.app.save.world(id).stars : [];
    const all = list.map((on, i) => on || !!saved[i]);
    this.starsEl.setAttribute('aria-label', `별조각 ${all.filter(Boolean).length}개`);
    this.starsEl.innerHTML = all
      .map((on, i) => `<i class="${i === fresh ? 'gain' : ''}">${icon(on ? 'star' : 'starEmpty')}</i>`)
      .join('');
  }
  setScore(s, delta) {
    this.score.to = s;
    if (s < this.score.now || delta == null) this.score.now = s;
    this._drawScore();
    if (delta >= 50) {
      const p = $(this.scoreEl, '.plus');
      p.textContent = '+' + num(delta);
      replay(p, 'go');
    }
  }
  _drawScore() {
    const t = num(this.score.now);
    if (t !== this.score.text) $(this.scoreEl, 'b').textContent = this.score.text = t;
  }
  setCoins(n, combo = 0) {
    $(this.coinEl, 'b').textContent = num(n);
    if (combo) replay(this.coinEl, 'pop');
    const c = $(this.coinEl, '.combo');
    if (combo >= 5) {
      c.textContent = `${combo}개 연속!`;
      c.classList.add('on');
      replay(c, 'pop');
    } else c.classList.remove('on', 'pop');
  }
  /** 속성 배지: 무엇을 할 수 있는지 그림으로 */
  setElement(e) {
    e ??= 'none';
    if (e !== 'none') this.ui.notices?.drop((n) => n.needs || n.key?.startsWith('el_'));
    if (e === this.elem) return;
    this.elem = e;
    const E = ELEMENT[e] ?? ELEMENT.none;
    this.elemEl.dataset.el = e;
    $(this.elemEl, 'i').innerHTML = icon(E.icon);
    $(this.elemEl, 'b').textContent = E.name;
    $(this.elemEl, '.can').innerHTML = CAN[e] ? CAN[e].map((n) => icon(n)).join('') : '콩! 박치기';
    replay(this.elemEl, 'pop');
  }
  setBoss(name, hp, max) {
    const b = this.bossEl;
    const on = name != null;
    if (on !== this.bossOn || hp !== this.bossHp) this.ui.notices?.drop((n) => n.key?.startsWith('boss'));
    this.bossOn = on;
    b.hidden = !on;
    this.el.classList.toggle('boss-on', on);
    if (!on) {
      this.bossHp = null;
      return;
    }
    if (this.bossHp === hp && this.bossMax === max) return;
    $(b, 'b').textContent = name;
    $(b, '.boss-bar i').style.width = Math.max(0, hp / max) * 100 + '%';
    $(b, 'span').textContent = `${Math.max(0, Math.ceil(hp))} / ${max}`;
    if (this.bossHp != null && hp < this.bossHp) replay(b, 'hit');
    this.bossHp = hp;
    this.bossMax = max;
  }

  // ── 알림 ─────────────────────────────────────────────
  hint(msg, key = '') {
    const text = forTouch(msg, this.ui.touch.on);
    const level = key.startsWith('boss') ? LEVEL.urgent : LEVEL.act;
    const { pics, needs } = hintPicture(key, text);
    if (needs?.includes(this.elem)) return; // 이미 해결한 안내
    this.ui.notices.add({ msg: text, key, level, pics, needs, t: 2.6 + text.length * 0.075 });
  }

  // ── 놀이기구 · 탈것 ───────────────────────────────────
  /** r: { label, kind: 'ride' | 'vehicle', canExit } | null */
  setRide(r) {
    this.ride = r;
    this.rideEl.hidden = !r;
    this.ui.touch.setRide(r);
    if (!r) return;
    this.rideEl.dataset.kind = r.kind;
    const name = r.label || (r.kind === 'vehicle' ? '탈것' : '놀이기구');
    $(this.rideEl, '.ride-label').innerHTML =
      `${icon(r.kind === 'vehicle' ? 'car' : 'ride')}<b>${esc(name)}</b>`;
    $(this.rideEl, '.ride-exit').hidden = r.canExit === false;
    $(this.rideEl, 'kbd').textContent = r.kind === 'vehicle' ? 'R' : 'Space';
    replay(this.rideEl, 'in');
  }
  /** 달리는 동안에는 못 내리는 기구도 있어서, 내릴 수 있을 때만 버튼을 보여 준다 */
  _rideExit() {
    const m = this.ride?.kind === 'ride' && this.ui.app.player.mounted;
    if (m) $(this.rideEl, '.ride-exit').hidden = m.canExit === false;
  }
  leaveRide() {
    if (this.ride) this.ui.app.input.press(this.ride.kind === 'vehicle' ? 'KeyR' : 'Space');
  }

  // ── 구역 이름 ─────────────────────────────────────────
  /** 처음 온 곳은 크게, 다음부터는 작게. 세상 이름 카드가 떠 있으면 기다린다 */
  zone(z, first) {
    const discovered = this.ui.marks.discover(z);
    this.zoneNext = { z, big: first && discovered };
    if (this.titleT <= 0 && !this.pending) this._showZone();
  }
  _showZone() {
    const n = this.zoneNext;
    this.zoneNext = null;
    if (!n) return;
    const ic = icon(n.z.icon ?? 'flag');
    this.zoneCard.hidden = !n.big;
    this.zoneChip.hidden = n.big;
    this.zoneT = n.big ? ZONE_TIME.first : ZONE_TIME.again;
    if (n.big) {
      $(this.zoneCard, 'i').innerHTML = ic;
      $(this.zoneCard, 'h2').textContent = n.z.name;
      replay(this.zoneCard, 'in');
    } else {
      this.zoneChip.innerHTML = `${ic}<b>${esc(n.z.name)}</b>`;
      replay(this.zoneChip, 'in');
    }
  }
  _hideZone() {
    this.zoneT = 0;
    this.zoneCard.hidden = this.zoneChip.hidden = true;
  }

  // ── 월드 입장 ─────────────────────────────────────────
  setWorld(def) {
    this.pending = def;
  }
  /** 이전 월드의 말풍선·알림 치우기 (새 월드의 onStart보다 먼저) */
  reset() {
    this.setBoss(null);
    this.setRide(null);
    this.speech.close();
    this.panel.clear();
    this.coach.stop();
    this.party.clear();
    this.ui.notices.clear();
    this.zoneNext = null;
    this._hideZone();
  }
  /** 커튼이 걷힌 뒤 월드 이름 카드 + 조작 안내 시작 */
  announceWorld() {
    const def = this.pending;
    if (!def) return;
    this.pending = null;
    const W = this.ui.app.WORLDS;
    const w = W.find((q) => q.id === def.id);
    const t = this.titleEl;
    $(t, 'i').innerHTML = worldIcon(w);
    $(t, 'small').textContent = !w
      ? '시험장'
      : w.free
        ? '언제나 열려 있어!'
        : `${worldNo(W, def.id)}번째 세상`;
    $(t, 'h2').textContent = def.name;
    const goal = w?.free ? '마음껏 놀자! 할 일도 찾아봐' : '무지개 문을 찾아가자!';
    $(t, 'p').innerHTML = `${esc(def.subtitle ?? '')}<span>${icon(w?.free ? 'ride' : 'goal')}${goal}</span>`;
    t.hidden = false;
    replay(t, 'in');
    this.titleT = TITLE_TIME;
    if (!this.ui.app.debug) this.coach.begin();
  }

  // ── 매 프레임 ─────────────────────────────────────────
  update(dt) {
    const s = this.score;
    if (s.now !== s.to) {
      s.now += (s.to - s.now) * Math.min(1, dt * 9);
      if (Math.abs(s.to - s.now) < 1) s.now = s.to;
      this._drawScore();
    }
    if (this.titleT > 0 && (this.titleT -= dt) <= 0) {
      this.titleEl.hidden = true;
      this._showZone();
    }
    if (this.zoneT > 0 && (this.zoneT -= dt) <= 0) this._hideZone();
    this.ui.notices.hold = !this.zoneCard.hidden || !this.titleEl.hidden;
    this.speech.update(dt);
    this.el.classList.toggle('talk', this.speech.open);
    this.quests.update(dt);
    this.panel.update(dt);
    this.minimap.update(dt);
    this._rideExit();
    this.coach.update(dt);
    this.party.update(dt);
  }
}
