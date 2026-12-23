// 처음 조작 안내. 한꺼번에 늘어놓지 않고, 필요한 순간에 하나씩, 해낼 때까지 보여 준다.
import { el } from './dom.js';
import { icon } from './icons.js';
import { LEVEL } from './Notice.js';

const key = (k) => `<kbd>${k}</kbd>`;
const STEPS = {
  move: { keys: 'WASD', text: '눌러서 움직여 봐!', touch: '손가락으로 밀어 봐!', pic: 'hand' },
  jump: { keys: ['Space'], text: '콩! 점프해 봐', touch: '여기를 눌러 점프!', at: 'jump' },
  jump2: {
    keys: ['Space', 'Space'],
    text: '한 번 더 누르면 더 높이!',
    touch: '두 번 콩콩! 더 높이!',
    at: 'jump',
  },
  attack: { keys: ['F'], text: '박치기! 변신하면 발사!', touch: '이 버튼을 눌러 봐!', at: 'atk' },
  look: { keys: ['마우스 끌기'], text: '주위를 둘러봐', touch: '빈 곳을 밀면 둘러볼 수 있어', pic: 'hand' },
  map: { keys: ['M'], text: '큰 지도를 열어 봐!', touch: '눌러서 큰 지도를 봐!', at: 'map' },
};

export class Coach {
  constructor(hud) {
    this.hud = hud;
    this.ui = hud.ui;
    this.el = el('<div class="coach" hidden aria-live="polite"></div>');
    this.step = null;
    this.done = {};
  }

  /** 월드에 들어올 때마다. 이미 배운 것은 다시 가르치지 않는다 */
  begin() {
    const seen = this.ui.app.save.data.seen;
    if (!seen.coach) seen.coach = seen.controls ? { move: 1, jump: 1 } : {};
    this.done = seen.coach;
    this.t = { move: 0, sinceMove: 0, sinceJump: 0, noLook: 0, look: 0 };
    this.active = true;
    this.pos = null;
    this._show(null);
  }
  stop() {
    this.active = false;
    this._show(null);
  }

  /** 할 수 있게 된 것 가운데 지금 가장 필요한 하나 */
  _pick(player) {
    const d = this.done;
    const t = this.t;
    if (!d.attack && player.element) return 'attack';
    if (!d.move) return 'move';
    if (!d.jump) return t.sinceMove > 1.5 ? 'jump' : null;
    if (!d.jump2) return 'jump2';
    if (!d.look && t.noLook > 10) return 'look';
    if (!d.attack && t.sinceJump > 14) return 'attack';
    if (!d.map && this.ui.marks.knownZones >= 2) return 'map';
    return null;
  }

  /** 다른 길로 스스로 해냈을 때(큰 지도 열기) */
  learned(id) {
    this.done = this.ui.app.save.data.seen.coach ?? this.done;
    this._finish(id);
  }
  _finish(id) {
    if (this.done[id]) return;
    const shown = this.step === id;
    this.done[id] = 1;
    this.ui.app.save.write();
    if (!shown) return;
    this._show(null);
    this.pause = 0.9;
    this.ui.sfx('pop');
    this.ui.notices.add({ msg: '잘했어!', level: LEVEL.act, t: 1.3, pics: icon('star') });
  }

  update(dt) {
    if (!this.active) return;
    const app = this.ui.app;
    const p = app.player;
    const f = app.lastInput;
    const t = this.t;
    if (!f || !p) return;
    if (app.camera.cine || app.cutscene || p.mounted || p.state !== 'play') {
      this._show(null);
      this.pos = null;
      return;
    }

    // 무엇을 해냈는지 살핀다
    const pushing = Math.hypot(f.x, f.y) > 0.3;
    if (pushing && this.pos) t.move += Math.min(1, Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z));
    this.pos = { x: p.pos.x, z: p.pos.z };
    if (this.done.move) t.sinceMove += dt;
    if (this.done.jump) t.sinceJump += dt;
    t.noLook += dt;
    t.look += Math.abs(f.lookX) + Math.abs(f.lookY);
    if (f.lookX || f.lookY) t.noLook = 0;
    if (t.move > 3) this._finish('move');
    if (f.jumpPressed && this.done.move) this._finish('jump');
    if (p.jumps === 2 && this.done.jump) this._finish('jump2');
    if (f.attack) this._finish('attack');
    if (t.look > 90) this._finish('look');

    if (this.pause > 0) {
      this.pause -= dt;
      return;
    }
    const busy =
      this.hud.titleT > 0 ||
      (this.ui.touch.on && this.hud.speech.open) ||
      this.hud.bossOn ||
      this.hud.playing;
    this._show(busy ? null : this._pick(p));
  }

  _show(id) {
    if (id === this.step) return;
    this.step = id;
    this.el.hidden = !id;
    const touch = this.ui.touch.on;
    const s = STEPS[id];
    this.ui.touch.teach(touch ? s?.at : null);
    this.hud.el.classList.toggle('teach-map', id === 'map');
    if (!s) return;
    this.el.dataset.step = id;
    this.el.classList.toggle('by-touch', touch);
    if (touch) this.el.innerHTML = `${s.pic ? icon(s.pic) : ''}<b>${s.touch}</b>`;
    else this.el.innerHTML = `<span class="keys">${[...s.keys].map(key).join('')}</span><b>${s.text}</b>`;
  }
}
