// 축하 화면: 할 일을 모두 끝냈을 때(PerfectScreen), 꾸미기를 선물로 받았을 때(GiftScreen).
import { el, $, btn, esc, josa } from './dom.js';
import { icon, worldIcon } from './icons.js';
import { stamp } from './Quests.js';
import { Confetti } from './Confetti.js';
import { Thumbs } from './Thumbs.js';
import { itemKey, isOwned, findItem, giftOf } from '../player/cosmetics.js';

class PartyScreen {
  constructor(ui, label) {
    this.ui = ui;
    this.el = el(`<section class="screen celebrate" aria-label="${label}"></section>`);
    this.party = new Confetti();
    this.thumbs = new Thumbs();
    this.actions = { ok: () => this.back(), wear: () => this.wear() };
  }
  _open(html) {
    this.el.innerHTML = `<div class="rays" aria-hidden="true"></div>${html}`;
    this.el.append(this.party.el);
    this.party.burst(110);
    this.t = 0;
    this.ui.sfx('win');
    this.ui.app.player.model.emote?.('love');
  }
  /** 3D로 그린 옷 그림. 그리지 못하면 아이콘 */
  _picture(cat, it) {
    const box = $(this.el, '.gift-pic');
    if (!box) return;
    this.thumbs.get(cat, it, (url) => (box.innerHTML = `<img src="${url}" alt="">`));
  }
  back() {
    this.ui.app.resume();
  }
  /** 받은 선물을 바로 입는다 */
  wear() {
    const { app } = this.ui;
    const { cat, item } = this.gift;
    if (!isOwned(app.save, cat, item.id)) app.save.data.owned.push(itemKey(cat, item.id));
    app.save.data.outfit[cat] = item.id;
    app.save.write();
    app.applyOutfit();
    this.back();
    this.ui.toast('우아, 딱 어울려!');
  }
  hide() {
    this.party.clear();
    this.thumbs.clear();
    this.thumbs.close();
  }
  update(dt) {
    this.t += dt;
    this.thumbs.step();
    if (this.t > 1.5) this.party.rain(dt);
    this.party.update(dt);
  }
}

export class PerfectScreen extends PartyScreen {
  constructor(ui) {
    super(ui, '완벽해!');
  }
  show(def) {
    const { app, hud } = this.ui;
    const w = app.WORLDS.find((q) => q.id === def.id);
    const n = Math.min(8, hud.quests.list.length || 5);
    const r = (this.gift = giftOf(def.id));
    const prize = r
      ? `<div class="prize"><i class="gift-pic">${icon('gift')}</i><p>선물이야!<b>${esc(r.item.name)}</b></p></div>`
      : '';
    const wear = r ? btn('입어 볼래', { tone: 'mint', icon: icon('outfit'), attr: 'data-act="wear"' }) : '';
    this._open(`<div class="panel party-card">
      <div class="party-top"><i>${worldIcon(w)}</i><i class="medal">${icon('medal')}</i></div>
      <h1>완벽해!</h1><p class="party-text">${esc(def.name)}의 할 일을 모두 끝냈어!</p>
      <div class="stamps">${Array.from({ length: n }, (_, i) => `<i style="--i:${i}">${stamp()}</i>`).join('')}</div>${prize}
      <div class="pair">${wear}${btn('야호!', { tone: 'sun', cls: r ? '' : 'big', icon: icon('star'), attr: 'data-act="ok" data-focus' })}</div></div>`);
    if (r) this._picture(r.cat, r.item);
  }
}

export class GiftScreen extends PartyScreen {
  constructor(ui) {
    super(ui, '선물');
  }
  show(key) {
    const [cat, id] = String(key).split(':');
    const it = findItem(cat, id);
    this.gift = it && { cat, item: it };
    const name = it?.name ?? '새 옷';
    this._open(`<div class="panel party-card gift">
      <h1>선물이야!</h1><i class="gift-pic big">${icon('gift')}</i>
      <p class="party-text">${esc(josa(name, '을', '를'))} 받았어!</p>
      <div class="pair">${it ? btn('입어 볼래', { tone: 'sun', cls: 'big', icon: icon('outfit'), attr: 'data-act="wear" data-focus' }) : ''}${btn(it ? '나중에' : '야호!', { tone: 'cream', attr: 'data-act="ok"' })}</div></div>`);
    if (it) this._picture(cat, it);
  }
}
