// 길잡이: 큰 줄거리(def.route)에서 다음에 갈 곳을 알아내고(game.guideTarget),
// 한참 아무 일도 없을 때만 반딧불이 나타나 그쪽으로 이끈다. 놀고 있는 아이는 방해하지 않는다.
import * as THREE from 'three';
import * as LP from '../gfx/lowpoly.js';
import { getMat, glowSprite } from '../gfx/materials.js';

const QUIET = 32; // 이만큼(초) 새로운 일이 없으면 나타난다
const REST = 75; // 따라오지 않으면 이만큼 쉰다
const PATIENCE = 26; // 나타난 뒤 이만큼 기다려 준다
const LOOKAHEAD = 5; // 경로가 허브를 여러 번 지나므로 가까운 앞쪽만 '지나감'으로 센다
const _v = new THREE.Vector3();
const _go = new THREE.Vector3();
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export class Guide {
  constructor(game, level) {
    this.game = game;
    this.level = level;
    this.i = 0; // 다음에 갈 경로 번호
    this.chain = { i: -1, n: 0 }; // 지름길로 앞질러 간 경우를 알아채기 위한 연속 통과 기록
    this.quiet = 0;
    this.rest = 0;
    this.lookT = 0;
    this.shown = 0; // 0 숨음 … 1 보임
    this.outT = 0;
    this.active = false;
    this.target = new THREE.Vector3();
    this.best = Infinity;
    this.points = (level.def.route ?? []).map((w) => this._point(w));
    if (level.goal) this.points.push({ pos: level.goal.pos.clone(), y: true });
    this._build();
    this._locate();
  }
  /** to가 getter인 지점(움직이는 보스 등)은 읽을 때 부작용이 있을 수 있어 처음 한 번만 읽는다 */
  _point(w) {
    const to = w.to;
    const [x, y, z] = to.length === 3 ? to : [to[0], null, to[1]];
    const h = y ?? this.level.b.heightAt(x, z);
    return { pos: new THREE.Vector3(x, h ?? 0, z), y: h != null, element: w.element ?? null };
  }
  _build() {
    this.g = new THREE.Group();
    const body = LP.merge([
      LP.place(LP.ico(0.27, 1, 0xffef8a), { sz: 1.3 }),
      LP.place(LP.ico(0.2, 1, 0xffb35c), { y: 0.05, z: 0.3 }),
      LP.place(LP.ico(0.05, 0, 0x2a2040), { x: 0.09, y: 0.1, z: 0.46 }),
      LP.place(LP.ico(0.05, 0, 0x2a2040), { x: -0.09, y: 0.1, z: 0.46 }),
    ]);
    this.body = new THREE.Mesh(body, getMat('softglow'));
    this.wings = [-1, 1].map((s) => {
      const w = new THREE.Mesh(
        LP.place(LP.ico(0.22, 1, 0xffffff), { x: s * 0.24, sy: 0.14, sz: 0.6 }),
        getMat('glass'),
      );
      w.position.y = 0.16;
      w.userData.s = s;
      this.g.add(w);
      return w;
    });
    this.halo = glowSprite(0xffe680, 3, 0.55);
    this.g.add(this.body, this.halo);
    this.g.visible = false;
    this.level.scene.add(this.g);
  }
  /** 새로운 일이 생겼다: 코인, 별, 놀이, 구역, 점수… → 안내는 물러난다 */
  busy() {
    this.quiet = 0;
    if (this.active) this._hide(20);
  }
  _hide(rest) {
    this.active = false;
    this.rest = rest;
    this.quiet = 0;
  }

  // ── 어디까지 왔나 ─────────────────────────────────────
  _reached(k, p) {
    const w = this.points[k];
    return flat(w.pos, p) < 6.5 && (!w.y || Math.abs(p.y - w.pos.y) < 6);
  }
  _progress(p) {
    const n = this.points.length;
    for (let k = Math.min(n - 1, this.i + LOOKAHEAD); k >= this.i; k--) {
      if (!this._reached(k, p)) continue;
      this.i = Math.min(n - 1, k + 1);
      this.best = Infinity;
      return true;
    }
    // 훨씬 앞의 지점을 순서대로 세 번 지나면 지름길로 온 것이다
    for (let k = this.i + LOOKAHEAD + 1; k < n; k++) {
      if (!this._reached(k, p) || k === this.chain.i) continue;
      this.chain = { i: k, n: k > this.chain.i && k <= this.chain.i + 3 ? this.chain.n + 1 : 1 };
      if (this.chain.n >= 3) {
        this.i = Math.min(n - 1, k + 1);
        this.best = Infinity;
        return true;
      }
      break;
    }
    return false;
  }
  /** 앞의 관문에 필요한 속성이 없으면 그 속성 코인부터 */
  _elementFirst(p) {
    const next = this.points[this.i].pos;
    const el = this.game.player.element;
    const gate = this.level.entities.find((e) => {
      return e.isGate && e.active && e.reacts && !e.reacts.includes(el) && flat(e.pos, next) < 9 && flat(e.pos, p) < 45;
    });
    if (!gate) return null;
    let best = null;
    for (const e of this.level.entities) {
      if (!e.el || !gate.reacts.includes(e.el) || !e.pos) continue;
      const d = flat(e.pos, p);
      if (d < 50 && (!best || d < best.d)) best = { d, e };
    }
    return best?.e.pos ?? null;
  }
  /** 다음 목표 위치를 정해 game.guideTarget에 넣는다 */
  _locate() {
    const n = this.points.length;
    if (!n) {
      this.game.guideTarget = null;
      return;
    }
    const p = this.game.player.pos;
    let k = this.i;
    if (flat(this.points[k].pos, p) > 42) {
      // 줄거리에서 멀리 놀러 나갔다 → 지나온 길 중 가장 가까운 곳에서 이어 간다
      let near = Infinity;
      for (let q = 0; q <= this.i; q++) {
        const d = flat(this.points[q].pos, p);
        if (d < near) {
          near = d;
          k = d < 10 ? Math.min(this.i, q + 1) : q;
        }
      }
    }
    this.target.copy(this._elementFirst(p) ?? this.points[k].pos);
    this.game.guideTarget = this.target;
  }

  // ── 매 프레임 ─────────────────────────────────────────
  update(dt) {
    const game = this.game;
    const p = game.player.pos;
    if ((this.lookT -= dt) <= 0) {
      this.lookT = 0.4;
      if (this.points.length && this._progress(p)) this.busy();
      this._locate();
      this._watch(p);
    }
    const { mounted, vehicle } = game.player;
    const free = game.state === 'play' && !game.busy && !mounted && !vehicle && !game.playing;
    if (game.playing) this.busy(); // 미니게임 중에는 놀이 방법 안내를 밀어내지 않는다
    if (!free || !this.points.length) this.quiet = 0;
    else this.quiet += dt;
    this.rest -= dt;
    if (!this.active && this.quiet > QUIET && this.rest <= 0) this._appear(p);
    if (this.active && (this.outT -= dt) <= 0) this._hide(REST);
    this._fly(dt, p);
  }
  /** 스스로 목표 쪽으로 가고 있으면 헤매는 것이 아니다 */
  _watch(p) {
    const d = flat(this.target, p);
    if (d < this.best - 5) {
      this.best = d;
      if (this.active) this.outT = PATIENCE;
      else this.quiet = 0;
    } else if (d > this.best + 25) this.best = d;
  }
  _appear(p) {
    this.active = true;
    this.outT = PATIENCE;
    this.g.position.set(p.x, p.y + 5, p.z);
    this.game.hint('guide', '반딧불이 길을 알려 준대! 반짝반짝 따라가 볼까?');
    this.game.audio.sfx('checkpoint');
  }
  _fly(dt, p) {
    this.shown += ((this.active ? 1 : 0) - this.shown) * Math.min(1, dt * 3);
    this.g.visible = this.shown > 0.03;
    if (!this.g.visible) return;
    const t = this.level.time;
    const d = flat(this.target, p);
    // 슬라임 앞쪽에서 목표 방향으로 쪼르르 날아갔다 돌아오기를 되풀이한다
    const lead = Math.min(d, 3.2 + 3.4 * (0.5 - 0.5 * Math.cos(t * 1.7)));
    _go.set(this.target.x - p.x, 0, this.target.z - p.z).normalize();
    _v.copy(p).addScaledVector(_go, lead);
    const floor = this.level.b.heightAt(_v.x, _v.z);
    const base = floor != null && Math.abs(floor - p.y) < 6 ? Math.max(floor, p.y - 1) : p.y - 0.5;
    _v.y = base + 1.9 + Math.sin(t * 3.1) * 0.3;
    if (!this.active) _v.y += 6;
    this.g.position.lerp(_v, Math.min(1, dt * 3.5));
    this.g.rotation.y = Math.atan2(_go.x, _go.z);
    this.g.scale.setScalar(this.shown);
    this.halo.material.opacity = 0.42 + Math.sin(t * 6) * 0.14;
    for (const w of this.wings) w.rotation.z = Math.sin(t * 34) * 0.6 * w.userData.s;
    if (Math.random() < dt * 16) {
      this.game.particles.burst({
        pos: this.g.position,
        colors: [0xfff3a0, 0xffe066],
        count: 1,
        radius: 0.15,
        speed: 0.4,
        gravity: -0.6,
        size: 0.09,
        glow: 1.8,
        life: 1.3,
      });
    }
  }
}
