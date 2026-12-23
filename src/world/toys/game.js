// 미니게임 공통 규칙. 시작 발판(x,z)을 밟으면 "하나 둘 셋" 뒤에 시작하고, 놀이 마당은 발판 뒤쪽(ry=0이면 -Z)에 있다.
//   - 아무 때나 그만둘 수 있다: 멀리 가거나 R키. 져도 벌이 없고, 질수록 조금씩 쉬워진다
//   - 화면 표시: game.ui.game({title, time, score, need}) / 끝나면 game.ui.game(null, 'win' | 'lose' | 'quit')
//   - 하는 동안 음악은 'game', 끝나면 하던 음악으로 돌아간다
import * as THREE from 'three';
import * as M from './models.js';
import * as LP from '../../gfx/lowpoly.js';
import { Toy, V, TAU, back, disc, damp } from './kit.js';

const _v = V();
const SKIRT = 1.45; // 비탈 받침이 내려오는 완만함(가로/세로). 걸어 올라갈 수 있는 기울기

export class MiniGame extends Toy {
  /** d: { icon, title, how(놀이 방법 한 줄), depth(발판에서 마당 가운데까지), area(이만큼 벗어나면 그만두기), color, time, need } */
  constructor(kit, o, d) {
    super(kit, o, { size: (d.depth ?? 0) + (d.area ?? 10), aimY: 1 });
    this.title = o.title ?? d.title;
    this.how = o.how ?? d.how;
    this.depth = d.depth ?? 0;
    this.mid = this.toWorld(0, 0, -this.depth);
    this.mid.y = o.fieldY ?? kit.ground(this.mid.x, this.mid.z) ?? this.pos.y;
    this.area = d.area ?? 14;
    this.time0 = o.time ?? d.time ?? null;
    this.need0 = o.need ?? d.need;
    this.mark ??= { icon: 'game', label: this.title };
    const c = o.color ?? d.color ?? 0xffc93c;
    this.pad = this.part(kit.geo('startpad-' + c, () => M.startPad(c)));
    this.icon = this.part(
      kit.geo('icon-' + d.icon, () => M.ICON[d.icon]()),
      'glow',
      { y: 2.1, s: 1.15 },
    );
    this.gl = this.halo(c, 4.5, 0.3, { y: 2.1 });
    this.solid(disc(1.45, 0.14, 0.4));
    this._skirt();
    this.state = 'idle';
    this.ready = true;
    this.cool = 0;
    this.easy = 0;
    this.k = 1;
    this.t = 0;
  }
  /** 비탈에 놓이면 아래쪽 가장자리가 턱이 된다 → 걸어 올라올 수 있게 받침을 깐다 */
  _skirt() {
    const R = 1.9; // 발판 충돌체의 아래 가장자리
    let lip = 0;
    for (let i = 0; i < 8; i++) {
      const p = this.toWorld(Math.sin((i / 8) * TAU) * R, 0, Math.cos((i / 8) * TAU) * R);
      lip = Math.max(lip, this.pos.y - (this.kit.ground(p.x, p.z) ?? this.pos.y));
    }
    if (lip < 0.1 || lip > 1) return; // 평지이거나, 낭떠러지·계단 옆
    const h = Math.ceil((lip * 1.7 + 0.2) * 5) / 5;
    const r = R + h * SKIRT;
    this.part(this.kit.geo('padskirt-' + h, () => LP.cyl(R - 0.1, r, h, 14, 0xf3e6d0, { jitter: 0.04 }).translate(0, -h, 0)));
    this.solid(new THREE.CylinderGeometry(R, r + 0.1, h, 14).translate(0, 0.02 - h / 2, 0));
  }
  // ── 놀이마다 채우는 부분 ──
  begin() {}
  /** 매 스텝. 'win' | 'lose' | undefined */
  play() {}
  end() {}
  idle() {}

  say(game) {
    const u = {
      title: this.title,
      time: this.left == null ? null : Math.ceil(Math.max(0, this.left)),
      score: this.score,
      need: this.need,
    };
    const key = u.time + '|' + u.score;
    if (key === this.shown) return;
    const scored = this.shown != null && !this.shown.endsWith('|' + u.score);
    this.shown = key;
    game.ui.game(u);
    if (u.time != null && u.time <= 5 && u.time > 0 && this.state === 'play' && !scored) game.audio.sfx('tick');
  }
  point(game, n = 1) {
    this.score += n;
    this.say(game);
  }
  signal(game) {
    if (this.state === 'idle') this.start(game);
  }
  start(game) {
    if (this.kit.playing) return;
    this.kit.playing = this;
    this.always = true;
    this.state = 'count';
    this.t = 0;
    this.n = -1;
    this.away = 0;
    this.score = 0;
    this.shown = null;
    this.song = game.audio.want;
    game.audio.music('game');
    this.need = Math.max(1, Math.ceil(this.need0 * (1 - 0.15 * Math.min(3, this.easy))));
    this.left = this.time0 == null ? null : this.time0 * (1 + 0.15 * Math.min(3, this.easy));
    game.ui?.hint?.(this.how, 'toy-game');
    this.prepare?.(game);
    this.say(game);
  }
  sim(dt, game) {
    const p = game.player;
    const d = this.flat(p.pos);
    if (this.state === 'idle') {
      this.cool -= dt;
      this.idle(dt, game);
      if (d > 3) this.ready = true;
      if (
        this.ready &&
        this.cool <= 0 &&
        p.state === 'play' &&
        !p.mounted &&
        p.onGround &&
        d < 1.35 &&
        this.level_(p, -0.3, 1.2)
      ) {
        this.ready = false;
        this.start(game);
      }
      return;
    }
    this.t += dt;
    if (this.state === 'over') {
      if (this.t > 1.4) {
        this.state = 'idle';
        this.always = false;
        this.cool = this.o.cool ?? 1.5;
        this.k = 0;
      }
      return;
    }
    if (this.state === 'count') {
      const n = Math.floor(this.t / 0.5);
      if (n !== this.n) {
        this.n = n;
        if (n < 3) {
          this.kit.note([4, 4, 4][n]);
          game.toast(['셋', '둘', '하나'][n] + '!');
        } else {
          game.audio.sfx('whistle');
          game.toast('시작!');
          this.state = 'play';
          this.t = 0;
          this.begin(game);
        }
      }
    } else {
      if (this.left != null) this.left -= dt;
      let r = this.play(dt, game); // false = 아직(승패를 스스로 정하는 놀이)
      if (r === undefined || r === null)
        r = this.score >= this.need ? 'win' : this.left != null && this.left <= 0 ? 'lose' : null;
      this.say(game);
      if (r) {
        this.over(game, r);
        return;
      }
    }
    // 그만두기: R키(탈것을 안 탔을 때) 또는 마당에서 멀어진 지 2.5초
    const out = d > 5 && this.isOut(p.pos);
    this.away = out ? this.away + dt : 0;
    if (this.away > 2.5 || (game.lastInput?.leave && !p.vehicle && !p.mounted && this.t > 0.3)) this.over(game, 'quit');
  }
  slept(sec) {
    this.cool -= sec;
  }
  /** 놀이 마당을 벗어났나 */
  isOut(p) {
    return Math.hypot(p.x - this.mid.x, p.z - this.mid.z) > this.area + 4;
  }
  over(game, how) {
    this.state = 'over';
    this.t = 0;
    this.kit.playing = null;
    game.audio.music(this.song);
    const p = game.player;
    const at = _v.copy(p.pos).clone();
    if (how === 'win') {
      this.easy = 0;
      game.audio.sfx('win');
      this.kit.party(at, 3);
      p.model.emote('star');
      game.ui.game({ result: 'win', msg: this.cheer?.() ?? '정말 대단해!' });
      this.finish(game, { coins: this.o.coins ?? 15, again: this.o.again ?? 5, pos: at });
    } else if (how === 'lose') {
      this.easy++;
      game.audio.sfx('lose');
      game.ui.game({ result: 'lose', msg: this.score ? '아깝다! 또 해 볼까?' : '괜찮아! 또 해 볼까?' });
      if (this.score) this.kit.coins(at, Math.min(3, this.score));
    } else {
      game.ui.game(null, 'quit');
      game.toast('그만할래? 언제든 다시 와!');
    }
    this.end(game, how);
    this.o.onEnd?.(game, how, this);
  }
  draw(dt, t, game) {
    const on = this.state === 'idle';
    this.k = damp(this.k, on ? 1 : 0, 7, dt);
    const s = Math.max(0.01, back(this.k)) * 1.15;
    this.icon.p.y = 2.1 + Math.sin(t * 2.2) * 0.14;
    this.icon.r.y = Math.sin(t * 1.3) * 0.7;
    this.icon.s.setScalar(s);
    this.icon.sync();
    this.gl.a = 0.28 * this.k;
    this.pad.tint(0xffffff, on ? 1 + Math.sin(t * 3) * 0.06 : 0.75);
    this.show?.(dt, t, game);
  }
}
