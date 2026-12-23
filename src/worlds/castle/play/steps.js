// 밟으면 빛나는 바닥 조각: 룬 돌, 불꽃 별꽃, 색칠 발판… 한 묶음이라 많이 놓아도 드로우콜이 늘지 않는다
import { Toy, damp } from '../../../world/toys/kit.js';

export class Steps extends Toy {
  /**
   * o: { spots:[{x,z,y?,ry?,s?,c?(켜진 색),geo?,inside?(x,z)=>밟았나}], geo(기본 모양), mat='std', off(꺼진 색), on(켜진 색),
   *   r=1.1(밟는 반지름), hold=초(0이면 모두 켤 때까지), sink=0.06, tune:(i)=>음 번호,
   *   touch:(game,spot,i,toy) 밟을 때마다, all:{msg,coins,quest}, tip:'힌트', dim(꺼진 밝기), glow(켜졌을 때 더 밝아지는 정도 0.45) }
   */
  constructor(kit, o) {
    super(kit, o, { size: o.size ?? Math.max(...o.spots.map((s) => Math.hypot(s.x - o.x, s.z - o.z))) + 2 });
    this.r = o.r ?? 1.1;
    this.spots = o.spots.map((s, i) => {
      const y = s.y ?? kit.ground(s.x, s.z) ?? o.y;
      const part = this.part(s.geo ?? o.geo, o.mat ?? 'std');
      part.world = true;
      part.p.set(s.x, y, s.z);
      part.r.y = s.ry ?? 0;
      part.s.setScalar(s.s ?? 1);
      part.sync();
      return { ...s, i, y, part, k: 0, lit: 0, in: false, c: s.c ?? (Array.isArray(o.on) ? o.on[i % o.on.length] : o.on) };
    });
    this.paint();
  }
  paint() {
    for (const s of this.spots) {
      s.part.tint(s.k > 0.5 ? s.c : (this.o.off ?? 0xffffff), (this.o.dim ?? 1) * (1 - s.k) + (1 + 0.5 * s.k) * s.k);
      s.part.p.y = s.y - (this.o.sink ?? 0.06) * s.k;
      s.part.sync();
    }
  }
  sim(dt, game) {
    const p = game.player;
    const foot = p.pos.y - p.radius;
    const { hold = 6 } = this.o;
    for (const s of this.spots) {
      const near = p.state === 'play' && (s.inside ? s.inside(p.pos.x, p.pos.z) : Math.hypot(p.pos.x - s.x, p.pos.z - s.z) < this.r * (s.s ?? 1) + 0.25);
      const on = near && p.onGround && Math.abs(foot - s.y) < 1.1;
      if (on && !s.in) this.press(game, s);
      s.in = on;
      if (hold && s.lit > 0 && !on) s.lit = Math.max(0, s.lit - dt);
    }
  }
  press(game, s) {
    const fresh = !s.lit;
    s.lit = this.o.hold || 1;
    if (!fresh) return;
    this.kit.note(this.o.tune?.(s.i) ?? s.i);
    this.kit.puff({ x: s.x, y: s.y + 0.4, z: s.z }, [s.c, 0xffffff], 9, { speed: 3.4, up: 0.9, glow: 1.6 });
    this.o.touch?.(game, s, s.i, this);
    if (this.o.tip) this.tip(game, this.o.tipKey ?? 'steps', this.o.tip);
    const { all } = this.o;
    if (!all || !this.spots.every((q) => q.lit > 0)) return;
    this.kit.party({ x: this.pos.x, y: this.pos.y + 2, z: this.pos.z }, 2);
    game.audio.sfx('solve');
    if (all.msg) game.toast(all.msg);
    this.finish(game, { coins: all.coins ?? 5, again: 1, pos: game.player.pos.clone() });
    all.fx?.(game, this);
    for (const q of this.spots) q.lit = 3;
    this.rest = true;
  }
  draw(dt) {
    for (const s of this.spots) {
      // 다 켠 뒤에는 잠깐 빛나다가 처음으로 돌아가 다시 놀 수 있다
      if (this.rest && !this.o.hold) s.lit = Math.max(0, s.lit - dt);
      const to = s.lit > 0 ? 1 : 0;
      if (Math.abs(s.k - to) < 0.004) continue;
      s.k = damp(s.k, to, to ? 12 : 3, dt);
      if (Math.abs(s.k - to) < 0.004) s.k = to;
      s.part.tint(s.k > 0.5 ? s.c : (this.o.off ?? 0xffffff), s.k > 0.5 ? 0.9 + s.k * (this.o.glow ?? 0.45) : (this.o.dim ?? 1));
      s.part.p.y = s.y - (this.o.sink ?? 0.06) * s.k;
      s.part.sync();
    }
    if (this.rest && this.spots.every((s) => !s.lit)) this.rest = false;
  }
}
