// 게임플레이 오브젝트. 공통 규약:
//   update(dt, t, game)          매 프레임(고정 스텝 아님)
//   step(dt, game)               고정 스텝(움직이는 콜라이더용)
//   reacts: ['fire'|...], aim: Vector3, active, hit(element, game)   속성 반응 대상
//   onContact(player, normal)    콜라이더에 플레이어가 닿음
import * as THREE from 'three';
import * as LP from '../gfx/lowpoly.js';
import { getMat, glowSprite, patch, makeFlame } from '../gfx/materials.js';
import { ELEMENTS } from '../player/Player.js';
import { SlimeModel } from '../player/SlimeModel.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const _v = V(0, 0, 0),
  _m = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _s = V(1, 1, 1);
const near = (p, q, r) => p.distanceToSquared(q) < r * r;
const anchor = (p) => {
  const o = new THREE.Object3D();
  o.position.copy(p);
  return o;
};
const ease = (t) => t * t * (3 - 2 * t);
const back = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
export const mesh = (geo, mat = 'std', cast = true) => {
  const m = new THREE.Mesh(geo, typeof mat === 'string' ? getMat(mat) : mat);
  m.castShadow = cast;
  m.receiveShadow = mat === 'std';
  return m;
};

// ───────────────── 아이콘 지오메트리 ─────────────────
export function elementIcon(el, s = 1, color) {
  if (el === 'fire')
    return LP.extrude(
      [
        [0, 0.62],
        [0.2, 0.3],
        [0.3, 0.34],
        [0.42, -0.05],
        [0.3, -0.42],
        [0, -0.56],
        [-0.3, -0.42],
        [-0.42, -0.05],
        [-0.26, 0.2],
        [-0.16, 0.08],
      ].map(([x, y]) => [x * s, y * s]),
      0.16 * s,
      color ?? 0xfff2b0,
      { bevel: 0.04 * s },
    );
  if (el === 'water')
    return LP.extrude(
      [
        [0, 0.62],
        [0.2, 0.24],
        [0.4, -0.1],
        [0.36, -0.36],
        [0.16, -0.54],
        [-0.16, -0.54],
        [-0.36, -0.36],
        [-0.4, -0.1],
        [-0.2, 0.24],
      ].map(([x, y]) => [x * s, y * s]),
      0.16 * s,
      color ?? 0xeafcff,
      { bevel: 0.04 * s },
    );
  const arms = [];
  for (let i = 0; i < 3; i++)
    arms.push(
      LP.place(LP.box(0.13 * s, 1.1 * s, 0.16 * s, color ?? 0xffffff).translate(0, -0.55 * s, 0), {
        rz: (i * Math.PI) / 3,
      }),
    );
  for (let i = 0; i < 6; i++)
    arms.push(
      LP.place(LP.box(0.1 * s, 0.3 * s, 0.15 * s, color ?? 0xffffff).translate(0, -0.15 * s, 0), { rz: 0.9 })
        .translate(0, 0.36 * s, 0)
        .rotateZ((i * Math.PI) / 3),
    );
  return LP.merge(arms);
}
export function starGeo(r = 0.6, d = 0.24, color = 0xffe14a) {
  const p = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 6.283 + Math.PI / 2,
      k = i % 2 ? r * 0.52 : r;
    p.push([Math.cos(a) * k, Math.sin(a) * k]);
  }
  return LP.extrude(p, d, color, { bevel: r * 0.12 });
}
function coinGeo() {
  return LP.merge([
    LP.cyl(0.4, 0.4, 0.12, 12, 0xffc02e, { jitter: 0.06 })
      .translate(0, -0.06, 0)
      .rotateX(Math.PI / 2),
    LP.cyl(0.3, 0.3, 0.17, 12, 0xffe680, { jitter: 0.02 })
      .translate(0, -0.085, 0)
      .rotateX(Math.PI / 2),
    starGeo(0.17, 0.2, 0xff9d1c),
  ]);
}

// ───────────────── 일반 코인 (인스턴싱) ─────────────────
export class CoinField {
  constructor(level, pts) {
    this.level = level;
    this.pts = pts.map(([x, y, z]) => ({ p: V(x, y, z), home: V(x, y, z), s: 0, fly: 0 }));
    this.mesh = new THREE.InstancedMesh(coinGeo(), getMat('coin'), Math.max(1, pts.length));
    this.mesh.castShadow = true;
    this.mesh.frustumCulled = false;
    level.scene.add(this.mesh);
    this.total = pts.length;
    this.got = 0;
    this.fillT = 0;
    this.close = false;
    this.nearT = 0;
    this.near = []; // 플레이어 근처의 코인만 매 프레임 검사한다
  }
  /** 보이는 거리의 코인만 앞쪽 인스턴스에 채운다 (먼 코인은 본 패스·그림자 패스 모두 생략) */
  _fill(eye) {
    const far = 78 * this.level.view;
    let n = 0;
    this.close = false;
    _q.identity();
    for (const c of this.pts) {
      if (c.s === 2) continue;
      const d = c.p.distanceTo(eye);
      if (d > far) continue;
      if (d < 5) this.close = true;
      if (d < 1.3) continue;
      // 카메라 코앞의 코인은 작게 줄여 화면을 가리지 않게 한다
      const k = Math.min(1, (far - d) / 8, (d - 1.2) / 2.6);
      this.mesh.setMatrixAt(n++, _m.compose(c.p, _q, _s.setScalar(k)));
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  update(dt, t, game) {
    const pl = game.player;
    let flying = false;
    if (pl.state === 'play') flying = this._collect(dt, pl, game);
    // 날아오거나 카메라 코앞에 있을 때만 매 프레임, 아니면 0.1초마다 다시 채운다
    if (!flying && !this.close && (this.fillT -= dt) > 0) return;
    this.fillT = 0.1;
    this._fill(game.camera.cam.position);
  }
  _collect(dt, pl, game) {
    if ((this.nearT -= dt) <= 0) {
      this.nearT = 0.1;
      this.near = this.pts.filter((c) => c.s === 1 || (c.s === 0 && c.p.distanceToSquared(pl.pos) < 100));
    }
    let flying = false;
    for (const c of this.near) {
      if (c.s === 2) continue;
      const d2 = c.p.distanceToSquared(pl.pos);
      if (c.s === 0 && d2 < 2.3 * 2.3) c.s = 1; // 자석
      if (c.s !== 1) continue;
      flying = true;
      c.fly += dt;
      c.p.lerp(pl.pos, Math.min(1, dt * (8 + c.fly * 30)));
      if (d2 > 0.7 * 0.7 && c.fly <= 0.6) continue;
      c.s = 2;
      this.got++;
      game.collectCoin(c.p);
      if (this.got === this.total) game.allCoins?.();
    }
    return flying;
  }
}

// ───────────────── 속성 코인 ─────────────────
export class ElementCoin {
  constructor(level, el, p) {
    this.el = el;
    this.pos = V(...p);
    this.cool = 0;
    const E = ELEMENTS[el];
    this.g = new THREE.Group();
    this.g.position.copy(this.pos);
    const body = LP.merge([
      LP.cyl(0.72, 0.72, 0.2, 8, el === 'ice' ? 0x45b4ee : E.color, { jitter: 0.08 })
        .translate(0, -0.1, 0)
        .rotateX(Math.PI / 2),
      LP.paint(new THREE.TorusGeometry(0.72, 0.1, 5, 16), el === 'ice' ? 0xbfeeff : E.light),
    ]);
    this.top = new THREE.Group(); // 재생성을 기다리는 동안 숨는 부분(받침은 남는다)
    this.spin = new THREE.Group();
    this.spin.add(mesh(body, 'softglow'), mesh(elementIcon(el, 0.82), 'glow', false));
    this.haloA = el === 'ice' ? 0.28 : 0.45;
    this.halo = glowSprite(E.color, 4.4, 0.5);
    this.top.add(this.spin, this.halo);
    this.g.add(this.top);
    level.scene.add(this.g);
    const ped = mesh(
      LP.merge([LP.cyl(0.9, 1.1, 0.22, 8, 0xe9e2f5), LP.cyl(0.7, 0.8, 0.12, 8, E.color).translate(0, 0.22, 0)]),
    );
    ped.position.y = -1.05;
    this.g.add(ped);
  }
  update(dt, t, game) {
    this.cool -= dt;
    const on = this.cool <= 0;
    this.top.visible = on;
    if (!on) return;
    this.spin.rotation.y = t * 1.8;
    this.top.position.y = Math.sin(t * 2) * 0.14;
    this.halo.material.opacity = this.haloA + Math.sin(t * 4) * 0.1;
    if (Math.random() < dt * 9)
      game.particles.burst({
        pos: this.g.position,
        colors: ELEMENTS[this.el].colors,
        count: 1,
        radius: 0.8,
        speed: 0.8,
        gravity: this.el === 'fire' ? 3 : -2,
        size: 0.1,
        glow: 2,
        life: 0.8,
      });
    if (game.player.state === 'play' && near(this.pos, game.player.pos, 1.5)) {
      this.cool = 2.5;
      if (game.player.element !== this.el) {
        game.player.setElement(this.el);
        game.hint(
          'el_' + this.el,
          {
            fire: '불 슬라임! 얼음을 녹이고 덩굴을 태워! (F/클릭: 불꽃 발사)',
            water: '물 슬라임! 불을 끄고 새싹을 키워! 물에도 동동 떠. (F/클릭: 물방울 발사)',
            ice: '얼음 슬라임! 물과 용암을 얼려서 밟고 가! (F/클릭: 얼음 발사)',
          }[this.el],
        );
      }
    }
  }
}

// ───────────────── 관문 공통 ─────────────────
/** 열린 뒤 길 쪽으로 흩날리는 금빛 조각 몇 개: '이제 지나가도 돼!' */
const openSparks = (game, at) => {
  game.particles.burst({
    pos: at,
    colors: [0xffe066, 0xffc23a],
    count: 10,
    radius: 1,
    speed: 3.5,
    up: 0.7,
    gravity: -5,
    size: 0.11,
    glow: 1.7,
    life: 1.1,
  });
};
class Gate {
  /** 통로를 막는 관문. 옆으로 돌아가지 못하게 보이지 않는 벽(blockW×blockH)을 함께 둔다 */
  constructor(level, o, reacts) {
    this.level = level;
    this.o = o;
    this.reacts = reacts;
    this.active = true;
    this.isGate = true;
    this.hp = 1;
    this.openT = 0;
    this.pos = V(o.x, o.y, o.z);
    this.aim = V(o.x, o.y + Math.min(1.6, (o.h ?? 4) * 0.4), o.z);
    this.w = o.w ?? 5;
    this.h = o.h ?? 4.5;
    this.d = o.d ?? 1.4;
    this.g = new THREE.Group();
    this.g.position.copy(this.pos);
    this.g.rotation.y = o.ry ?? 0;
    level.scene.add(this.g);
    if (o.block !== false) {
      this.col = level.physics.addDynamic(
        new THREE.BoxGeometry(o.blockW ?? this.w + 1, o.blockH ?? 16, this.d).translate(0, (o.blockH ?? 16) / 2 - 1, 0),
        this.g,
        { entity: this, ghost: true },
      );
    }
    this.reach = Math.max(this.w, this.d) / 2 + 1.2;
  }
  localDist(p) {
    _v.copy(p);
    this.g.worldToLocal(_v);
    const dx = Math.max(0, Math.abs(_v.x) - this.w / 2),
      dy = Math.max(0, -_v.y, _v.y - this.h),
      dz = Math.max(0, Math.abs(_v.z) - this.d / 2);
    return Math.hypot(dx, dy, dz);
  }
  touch(dt, game) {
    // 맞는 속성이면 몸으로 닿아도 작동
    const pl = game.player;
    if (!this.active || pl.state !== 'play') return;
    const d = this.localDist(pl.pos);
    if (d < 1.25 && this.reacts.includes(pl.element)) {
      this.hp -= dt * 1.4;
      this.fx?.(game, 0.4);
      if (this.hp <= 0) this.open(game);
    } else if (d < 1.4 && this.hintMsg) game.hint(this.hintKey, this.hintMsg);
  }
  hit(el, game) {
    if (!this.active) return;
    this.hp -= 0.5;
    this.fx?.(game, 1);
    if (this.hp <= 0.01) this.open(game);
    else game.audio.sfx('gate_hit');
  }
  open(game) {
    if (!this.active) return;
    this.active = false;
    if (this.col) this.col.enabled = false;
    this.openT = 0.0001;
    game.onSolved(this);
    this.onOpen?.(game);
    this.o.onOpen?.(game);
  }
}
/** 얼음벽 → 불로 녹인다 */
export class IceWall extends Gate {
  constructor(level, o) {
    super(level, o, ['fire']);
    this.hintKey = 'icewall';
    this.hintMsg = '꽁꽁 언 얼음벽이야. 불의 코인을 먹고 녹여보자!';
    const R = LP.rng(o.seed ?? 4),
      parts = [],
      n = Math.max(3, Math.round(this.w / 1.1));
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1) - 0.5) * this.w * 0.92,
        hh = this.h * R.range(0.72, 1.1),
        r = (this.w / n) * 0.85;
      parts.push(
        LP.place(
          LP.merge([
            LP.cyl(r * 0.8, r, hh * 0.75, 6, 0x5cbcf2, { top: 0xbdeeff, seed: i }),
            LP.place(LP.cone(r * 0.8, hh * 0.28, 6, 0xe6f9ff), { y: hh * 0.75 }),
          ]),
          { x, z: R.range(-0.25, 0.25), ry: R() * 3, rz: R.range(-0.12, 0.12) },
        ),
      );
      parts.push(
        LP.place(LP.cone(r * 0.5, hh * 0.4, 5, 0x86d4fa), {
          x: x + R.range(-0.4, 0.4),
          z: this.d * 0.55,
          rx: 0.35,
          rz: R.range(-0.5, 0.5),
        }),
      );
    }
    this.m = mesh(LP.merge(parts), 'ice');
    this.g.add(this.m);
    this.glow = glowSprite(0x9feaff, this.w * 1.6, 0.22);
    this.glow.position.y = this.h * 0.5;
    this.g.add(this.glow);
  }
  /** 하늘색 뾰족 조각이 후드득 떨어진다 */
  fx(game, k) {
    game.particles.burst({
      pos: this.aim,
      colors: [0xbfeaff, 0x8fd4fa, 0x6fc0f0],
      count: Math.ceil(7 * k),
      radius: this.w * 0.35,
      speed: 2.4,
      up: 0.2,
      gravity: -13,
      size: 0.13,
      glow: 0.95,
      life: 0.8,
    });
  }
  onOpen(game) {
    game.audio.sfx('melt');
    for (let i = 0; i < 3; i++) {
      game.particles.burst({
        pos: _v.copy(this.aim).setY(this.pos.y + 0.8 + i * 1.2),
        colors: [0xbfeaff, 0x8fd4fa, 0x5fb4ea],
        count: 10,
        radius: this.w * 0.42,
        speed: 3.2,
        up: 0.25,
        gravity: -15,
        size: 0.17,
        glow: 0.95,
        life: 1,
      });
    }
    openSparks(game, this.aim);
  }
  update(dt, t, game) {
    this.touch(dt, game);
    const s = Math.max(0, this.hp);
    if (this.active) {
      this.m.scale.y += (0.55 + 0.45 * s - this.m.scale.y) * dt * 6;
    } else if (this.openT < 1) {
      this.openT += dt * 1.4;
      const k = Math.max(0, 1 - ease(Math.min(1, this.openT)));
      this.m.scale.set(1, Math.max(0.001, this.m.scale.y * k), 1);
      this.glow.material.opacity = 0.22 * k;
      if (this.openT >= 1) this.g.visible = false;
    }
  }
}
/** 불길 → 물로 끈다. 닿으면 뜨겁다 */
export class FireWall extends Gate {
  constructor(level, o) {
    super(level, o, ['water']);
    this.hintKey = 'firewall';
    this.hintMsg = '활활 타는 불길이야. 물의 코인을 먹고 꺼보자!';
    const n = Math.max(3, Math.round(this.w / 0.8));
    const logs = [];
    for (let i = 0; i < n; i++)
      logs.push(
        LP.place(LP.cyl(0.17, 0.2, 1.5, 6, 0x5a3a2c, { seed: i }), {
          x: (i / (n - 1) - 0.5) * this.w,
          y: 0.15,
          z: -0.5 + (i % 2) * 0.3,
          rx: 1.4,
          ry: i,
        }),
      );
    this.g.add(mesh(LP.merge(logs)));
    // 불꽃 다발: 앞뒤 두 줄 + 가운데 키 큰 줄
    const R = LP.rng(o.seed ?? 8),
      N = n * 4;
    this.mat = makeFlame();
    this.fl = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 1, 6, 5, true).translate(0, 0.5, 0), this.mat, N);
    this.fl.frustumCulled = false;
    this.fl.renderOrder = 3;
    for (let i = 0; i < N; i++) {
      const row = i % 3,
        hh = this.h * R.range(0.45, 0.8) * (row === 1 ? 1.25 : 0.8),
        ww = R.range(0.9, 1.6);
      this.fl.setMatrixAt(
        i,
        _m.compose(
          V(((i + 0.5) / N - 0.5) * this.w, 0, (row - 1) * 0.42 + R.range(-0.1, 0.1)),
          _q.setFromAxisAngle(V(0, 1, 0), R() * 6),
          V(ww, hh, ww),
        ),
      );
    }
    this.g.add(this.fl);
    this.halo = glowSprite(0xff7a2a, this.w * 1.8, 0.22);
    this.halo.position.y = 1.6;
    this.g.add(this.halo);
  }
  onContact(player) {
    _v.copy(player.pos);
    this.g.worldToLocal(_v);
    if (this.active && player.element !== 'water' && Math.abs(_v.x) < this.w / 2 + 0.6 && _v.y < this.h + 0.5) {
      if (player.hurt(this._behind(player), 1)) player.game.audio.sfx('sizzle');
    }
  }
  _behind(p) {
    _v.copy(p.pos);
    this.g.worldToLocal(_v);
    return this.g.localToWorld(V(_v.x, 0, 0));
  }
  /** 둥근 김이 위로 피어오르며 작아진다 */
  fx(game, k) {
    game.particles.burst({
      puff: true,
      pos: this.aim,
      colors: [0xeaf1f9, 0xd5e2f0],
      count: Math.ceil(5 * k),
      radius: this.w * 0.35,
      speed: 1,
      up: 0.8,
      gravity: 3,
      size: 0.24,
      glow: 0.9,
      life: 1,
    });
  }
  onOpen(game) {
    game.audio.sfx('extinguish');
    for (let i = 0; i < 3; i++) {
      game.particles.burst({
        puff: true,
        pos: _v.copy(this.aim).setY(this.pos.y + 0.4 + i * 0.7),
        colors: [0xf2f6fb, 0xdde8f4, 0xcfdef0],
        count: 8,
        radius: this.w * 0.42,
        speed: 1.3,
        up: 0.85,
        gravity: 3.4,
        size: 0.3,
        glow: 0.9,
        life: 1.3,
      });
    }
    openSparks(game, this.aim);
  }
  update(dt, t, game) {
    this.touch(dt, game);
    if (!this.active) this.openT += dt * 1.6;
    const k = this.active ? 0.35 + 0.65 * Math.max(0, this.hp) : Math.max(0, 1 - this.openT);
    if (!this.active && this.openT > 1.2) {
      this.fl.visible = false;
      return;
    }
    this.mat.uniforms.uK.value += (k - this.mat.uniforms.uK.value) * Math.min(1, dt * 8);
    this.halo.material.opacity = 0.2 * k + Math.sin(t * 13) * 0.03 * k;
    if (this.active && Math.random() < dt * 22)
      game.particles.burst({
        pos: _v.copy(this.aim).setY(this.pos.y + 1.4),
        colors: ELEMENTS.fire.colors,
        count: 1,
        radius: this.w * 0.45,
        speed: 1,
        gravity: 6,
        size: 0.12,
        glow: 2.4,
        life: 1,
      });
  }
}
/** 가시덩굴 → 불로 태운다 */
export class Vines extends Gate {
  constructor(level, o) {
    super(level, o, ['fire']);
    this.hintKey = 'vines';
    this.hintMsg = '가시덩굴이 길을 막았어. 불로 태울 수 있을 것 같아!';
    const R = LP.rng(o.seed ?? 9),
      parts = [],
      n = Math.round(this.w * 1.7);
    for (let i = 0; i < n; i++) {
      const pts = [],
        x0 = (i / (n - 1) - 0.5) * this.w;
      for (let k = 0; k <= 4; k++) pts.push(V(x0 + R.range(-0.9, 0.9), (k / 4) * this.h, R.range(-0.5, 0.5)));
      const c = new THREE.CatmullRomCurve3(pts);
      parts.push(
        LP.paint(new THREE.TubeGeometry(c, 9, R.range(0.13, 0.26), 5), 0x2f7d4a, {
          top: 0x7a4fa0,
          topMix: 0.5,
          seed: i,
          jitter: 0.1,
        }),
      );
      for (let k = 0; k < 7; k++) {
        const p = c.getPoint(R());
        parts.push(LP.place(LP.cone(0.1, 0.42, 4, 0xf3d9ff), { x: p.x, y: p.y, z: p.z, rx: R() * 6, rz: R() * 6 }));
      }
      if (i % 2) {
        const p = c.getPoint(0.75);
        parts.push(LP.ico(0.24, 0, 0xff6fae).translate(p.x, p.y, p.z + 0.3));
      }
    }
    this.m = mesh(LP.merge(parts));
    this.g.add(this.m);
  }
  fx(game, k) {
    game.particles.burst({
      pos: this.aim,
      colors: ELEMENTS.fire.colors,
      count: Math.ceil(9 * k),
      radius: this.w * 0.4,
      speed: 2.4,
      gravity: 5,
      size: 0.13,
      glow: 1.5,
      life: 0.7,
    });
  }
  onOpen(game) {
    game.audio.sfx('burn');
    openSparks(game, this.aim);
  }
  update(dt, t, game) {
    this.touch(dt, game);
    if (this.active || this.openT >= 1) return;
    this.openT += dt * 0.9;
    const k = Math.max(0.001, 1 - ease(Math.min(1, this.openT)));
    this.m.scale.set(1, k, k);
    if ((this.fxT = (this.fxT ?? 0) - dt) <= 0) {
      this.fxT = 0.07;
      this.fx(game, 0.5);
    }
    if (this.openT >= 1) this.g.visible = false;
  }
}
/** 화로 → 불로 점화. link로 Door와 연결 */
export class Brazier {
  constructor(level, o) {
    this.o = o;
    this.link = o.link;
    this.reacts = ['fire'];
    this.active = true;
    this.pos = V(o.x, o.y, o.z);
    this.aim = V(o.x, o.y + 1.5, o.z);
    this.reach = 1.3;
    this.lit = 0;
    this.g = new THREE.Group();
    this.g.position.copy(this.pos);
    const c = o.color ?? 0x8f86a8;
    this.g.add(
      mesh(
        LP.merge([
          LP.cyl(0.55, 0.8, 0.3, 8, c),
          LP.cyl(0.22, 0.32, 0.8, 6, c, { jitter: 0.1 }).translate(0, 0.3, 0),
          LP.cyl(0.8, 0.4, 0.5, 8, 0xd9a441).translate(0, 1.1, 0),
          LP.cyl(0.66, 0.6, 0.1, 8, 0x3a2f3f).translate(0, 1.54, 0),
        ]),
      ),
    );
    this.f = new THREE.Group();
    const fm = makeFlame();
    for (const [k, x, z, hh] of [
      [1, 0, 0, 1.7],
      [0.7, 0.24, 0.1, 1.1],
      [0.7, -0.22, -0.14, 1.2],
    ]) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.46 * k, 1, 6, 5, true).translate(0, 0.5, 0), fm);
      f.position.set(x, 0, z);
      f.scale.y = hh;
      this.f.add(f);
    }
    this.f.position.y = 1.55;
    this.f.visible = false;
    this.halo = glowSprite(0xff9a3a, 5, 0);
    this.halo.position.y = 2.2;
    this.g.add(this.f, this.halo);
    level.scene.add(this.g);
    this.col = level.physics.addDynamic(new THREE.CylinderGeometry(0.7, 0.8, 1.6, 8).translate(0, 0.8, 0), this.g, {
      entity: this,
    });
  }
  onContact(p) {
    if (this.active && p.element === 'fire') this.hit('fire', p.game);
    else if (this.active) p.game.hint('brazier', '불이 꺼진 화로야. 불 슬라임으로 켜볼까?');
  }
  hit(el, game) {
    if (!this.active) return;
    this.active = false;
    this.lit = 0.001;
    this.f.visible = true;
    game.audio.sfx('ignite');
    game.particles.burst({ pos: this.aim, colors: ELEMENTS.fire.colors, count: 30, speed: 6, glow: 2.2, gravity: 2 });
    game.level.signal(this.link, game);
    game.onSolved(this, true);
  }
  update(dt, t, game) {
    if (!this.lit) return this._smoke(dt, game);
    this.lit = Math.min(1, this.lit + dt * 2);
    this.f.scale.set(1, back(this.lit) * (1 + Math.sin(t * 12) * 0.14), 1);
    this.f.rotation.y = t * 2;
    this.halo.material.opacity = (0.42 + Math.sin(t * 9) * 0.06) * this.lit;
  }
  /** 꺼진 화로에서는 연한 연기가 가늘게 올라와 멀리서도 '아직 안 켠 것'이 보인다 */
  _smoke(dt, game) {
    if (!this.active || Math.random() > dt * 3 || !near(this.pos, game.player.pos, 55)) return;
    game.particles.burst({
      puff: true,
      pos: _v.copy(this.aim).setY(this.pos.y + 1.8),
      colors: [0xd9d4e6, 0xbfb8d2],
      count: 1,
      radius: 0.12,
      speed: 0.3,
      gravity: 2.2,
      size: 0.2,
      grow: 1.2,
      glow: 1,
      life: 2.6,
    });
  }
}
const NUMS = [null, '하나', '두 개', '세 개', '네 개', '다섯 개'];
/** 문: 같은 id의 신호가 needs번 오면 열린다 */
export class Door {
  constructor(level, o) {
    this.o = o;
    this.id = o.id;
    this.isGate = true;
    this.pos = V(o.x, o.y, o.z);
    this.needs = o.needs ?? 1;
    this.n = 0;
    this.t = 0;
    this.w = o.w ?? 4;
    this.h = o.h ?? 5;
    // 닫힌 문은 목적지다: 다른 소품보다 조금 더 멀리서도 보인다
    this.far = (level.def.cullEntity ?? 130) * 1.25;
    const c = o.color ?? 0x7b6fa8,
      trim = o.trim ?? 0xf2c14e;
    this.g = new THREE.Group();
    this.g.position.set(o.x, o.y, o.z);
    this.g.rotation.y = o.ry ?? 0;
    this.panel = new THREE.Group();
    this.y0 = 0;
    const p = [LP.box(this.w, this.h, 0.7, c, { jitter: 0.07 })];
    for (let i = 0; i < 3; i++)
      p.push(LP.box(this.w * 1.01, 0.28, 0.86, trim).translate(0, this.h * (0.14 + i * 0.34), 0));
    p.push(LP.place(starGeo(this.w * 0.2, 0.9, 0xffe27a), { y: this.h * 0.5 }));
    this.panel.add(mesh(LP.merge(p)));
    this.gems = [];
    for (let i = 0; i < this.needs; i++) {
      const m = mesh(LP.ico(0.24, 0, 0xffffff), new THREE.MeshBasicMaterial({ color: 0x403858 }));
      m.position.set((i - (this.needs - 1) / 2) * 0.8, this.h * 0.86, 0.5);
      this.gems.push(m);
      this.panel.add(m);
    }
    this.g.add(this.panel);
    level.scene.add(this.g);
    this.col = level.physics.addDynamic(
      new THREE.BoxGeometry(o.blockW ?? this.w, o.blockH ?? this.h + 8, 0.8).translate(
        0,
        (o.blockH ?? this.h + 8) / 2,
        0,
      ),
      this.g,
      { entity: this, ghost: true },
    );
  }
  onContact(p) {
    const left = this.needs - this.n;
    if (left <= 0) return;
    const more = `화로 ${left}개에 불을 ${this.n ? '더 ' : ''}붙이면 열릴 것 같아!`;
    p.game.hint('door' + this.id + this.n, this.o.more?.() ?? ((!this.n && this.o.hint) || `잠긴 문이야. ${more}`));
  }
  _gem() {
    this.gems[this.n].material = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb040).multiplyScalar(2) });
    this.n++;
  }
  /** 전에 n개를 켜 두었다. 다 켰으면 소리와 장면 없이 열려 있다 */
  resume(n) {
    while (this.n < Math.min(n, this.needs)) this._gem();
    if (this.n < this.needs) return;
    this.t = 1;
    this.col.enabled = this.panel.visible = false;
  }
  signal(game) {
    if (this.n >= this.needs) return;
    this._gem();
    const left = this.needs - this.n;
    if (left > 0) {
      const pips = '●'.repeat(this.n) + '○'.repeat(left);
      game.toast(`${NUMS[this.n] ?? this.n + '개'} 켰다! ${left}개만 더! ${pips}`);
      game.audio.sfx('tick');
      return;
    }
    this.t = 0.001;
    this.col.enabled = false;
    game.audio.sfx('door');
    if (this.needs > 1) game.toast('다 켰다! 문이 열려!');
    game.showSpot?.(this.g.position.clone().add(V(0, this.h * 0.5, 0)), this.g.rotation.y);
  }
  update(dt, t, game) {
    if (this.t > 0 && this.t < 1) {
      this.t = Math.min(1, this.t + dt * 0.6);
      this.panel.position.y = -ease(this.t) * (this.h + 0.5);
      if (Math.random() < dt * 16) {
        game.particles.burst({
          puff: true,
          pos: this.g.position,
          color: 0xd8c9a8,
          count: 1,
          radius: this.w * 0.5,
          speed: 1.5,
          gravity: 0.5,
          size: 0.2,
          glow: 0.9,
        });
      }
      if (this.t >= 1) this.panel.visible = false;
    }
  }
}
/** 새싹 → 물을 주면 잎 발판이 솟아오른다 */
export class Sprout {
  constructor(level, o) {
    this.o = o;
    this.reacts = ['water'];
    this.active = true;
    this.pos = V(o.x, o.y, o.z);
    this.aim = V(o.x, o.y + 0.6, o.z);
    this.reach = 1.4;
    this.h = o.height ?? 4;
    this.grow = 0;
    this.r = o.r ?? 1.7;
    this.g = new THREE.Group();
    this.g.position.copy(this.pos);
    level.scene.add(this.g);
    this.bud = mesh(
      LP.merge([
        LP.cyl(0.5, 0.7, 0.18, 8, 0x8a5a3c),
        LP.cyl(0.06, 0.09, 0.5, 5, 0x6fd45a).translate(0, 0.15, 0),
        LP.place(LP.ico(0.24, 0, 0x9df06a), { x: 0.2, y: 0.72, sy: 0.4 }),
        LP.place(LP.ico(0.24, 0, 0x7fe05a), { x: -0.2, y: 0.66, sy: 0.4 }),
      ]),
    );
    this.g.add(this.bud);
    this.stem = mesh(
      LP.paint(LP.roughen(new THREE.CylinderGeometry(0.2, 0.34, 1, 7, 4), 0.05).translate(0, 0.5, 0), 0x4bb84e, {
        top: 0x9df06a,
      }),
    );
    this.stem.visible = false;
    this.g.add(this.stem);
    this.top = new THREE.Group();
    const petals = [LP.cyl(this.r * 0.82, this.r * 0.55, 0.3, 10, 0x8fe35c, { jitter: 0.06 }).translate(0, -0.3, 0)];
    for (let i = 0; i < 8; i++)
      petals.push(
        LP.place(LP.ico(this.r * 0.36, 0, i % 2 ? 0xff9ccf : 0xffc4e4), {
          x: Math.cos(i * 0.785) * this.r * 0.92,
          z: Math.sin(i * 0.785) * this.r * 0.92,
          y: -0.18,
          sy: 0.34,
        }),
      );
    this.top.add(mesh(LP.merge(petals)));
    this.top.visible = false;
    this.g.add(this.top);
    this.halo = glowSprite(0x9dffb0, 2.4, 0.4);
    this.halo.position.y = 0.7;
    this.g.add(this.halo);
    this.col = level.physics.addDynamic(
      new THREE.CylinderGeometry(this.r * 1.1, this.r * 0.7, 0.4, 12).translate(0, -0.2, 0),
      this.top,
      { entity: this },
    );
    this.col.enabled = false;
  }
  hit(el, game) {
    if (!this.active) return;
    this.active = false;
    this.grow = 0.001;
    this.stem.visible = this.top.visible = true;
    this.col.enabled = true;
    this.halo.visible = false;
    game.audio.sfx('grow');
    game.onSolved(this, true);
    game.particles.burst({ pos: this.aim, colors: [0x9df06a, 0xff9ccf, 0xffffff], count: 30, speed: 6 });
  }
  step(dt) {
    if (this.grow > 0 && this.grow < 1) this.grow = Math.min(1, this.grow + dt * 0.8);
    if (this.grow > 0) this.top.position.y = 0.3 + ease(this.grow) * (this.h - 0.3);
  }
  update(dt, t, game) {
    if (this.active) {
      this.bud.rotation.z = Math.sin(t * 2) * 0.1;
      this.halo.material.opacity = 0.3 + Math.sin(t * 3) * 0.12;
      if (near(this.aim, game.player.pos, 1.7)) {
        if (game.player.element === 'water') this.hit('water', game);
        else game.hint('sprout', '목마른 새싹이야. 물 슬라임이 물을 주면 쑥쑥 자랄 거야!');
      }
    } else {
      this.stem.scale.set(1, Math.max(0.01, this.top.position.y - 0.2), 1);
      this.top.rotation.y = 0;
    }
  }
}
/** 분수 → 얼리면 디딤 기둥 */
export class Geyser {
  constructor(level, o) {
    this.o = o;
    this.reacts = ['ice'];
    this.active = true;
    this.h = o.h ?? 3;
    this.r = o.r ?? 1.1;
    this.pos = V(o.x, o.y, o.z);
    this.aim = V(o.x, o.y + Math.min(1.5, this.h * 0.5), o.z);
    this.reach = this.r + 0.4;
    this.k = 0;
    this.g = new THREE.Group();
    this.g.position.copy(this.pos);
    level.scene.add(this.g);
    this.g.add(mesh(LP.cyl(this.r * 1.15, this.r * 1.4, 0.3, 9, o.color ?? 0xb9b2cf)));
    this.w = mesh(
      LP.merge([
        LP.cyl(this.r * 0.5, this.r * 0.75, 1, 8, 0x5fd0ff, { top: 0xeafcff }),
        LP.cyl(this.r * 0.3, this.r * 0.5, 1.02, 7, 0xffffff),
      ]),
      'glass',
      false,
    );
    this.g.add(this.w);
    this.i = mesh(
      LP.merge([
        LP.cyl(this.r, this.r * 1.1, this.h, 8, 0x8fdcff, { top: 0xffffff, jitter: 0.08 }),
        ...[0, 1, 2, 3, 4].map((i) =>
          LP.place(LP.cone(this.r * 0.3, this.h * 0.5, 5, 0xc8f4ff), {
            x: Math.cos(i * 1.26) * this.r,
            z: Math.sin(i * 1.26) * this.r,
          }),
        ),
      ]),
      'ice',
    );
    this.i.visible = false;
    this.g.add(this.i);
    this.col = level.physics.addDynamic(
      new THREE.CylinderGeometry(this.r * 1.08, this.r * 1.1, this.h, 10).translate(0, this.h / 2, 0),
      this.g,
      { entity: this },
    );
    this.col.enabled = false;
  }
  hit(el, game) {
    if (!this.active) return;
    this.active = false;
    this.i.visible = true;
    this.w.visible = false;
    this.col.enabled = true;
    game.audio.sfx('freeze');
    game.particles.burst({ pos: this.aim, colors: ELEMENTS.ice.colors, count: 36, speed: 6, size: 0.2, glow: 1.6 });
    game.onSolved(this, true);
    const p = game.player;
    if (
      Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z) < this.r * 1.1 + p.radius &&
      p.pos.y < this.pos.y + this.h + p.radius
    )
      p.pos.y = this.pos.y + this.h + p.radius + 0.05;
  }
  update(dt, t, game) {
    if (!this.active) {
      this.k = Math.min(1, this.k + dt * 4);
      this.i.scale.setScalar(0.8 + 0.2 * back(this.k));
      return;
    }
    this.w.scale.set(1, this.h * (0.9 + Math.sin(t * 3) * 0.08), 1);
    this.w.rotation.y = t * 3;
    if (Math.random() < dt * 25)
      game.particles.burst({
        pos: _v.set(this.pos.x, this.pos.y + this.h * 0.92, this.pos.z),
        colors: [0xffffff, 0x9fe6ff],
        count: 2,
        speed: 3,
        up: 0.7,
        size: 0.12,
      });
    if (near(this.aim, game.player.pos, this.reach + 0.9)) {
      if (game.player.element === 'ice') this.hit('ice', game);
      else game.hint('geyser', '솟아오르는 분수! 얼음 슬라임이 얼리면 발판이 될 거야.');
    }
  }
}

// ───────────────── 발판/이동 ─────────────────
export class MovingPlatform {
  /** path: [[x,y,z],...] 왕복, speed(m/s), wait(sec), w,d,h, geo(선택: 로컬 지오메트리, 윗면 y=0) */
  constructor(level, o) {
    this.o = o;
    this.pts = o.path.map((p) => V(...p));
    this.i = 0;
    this.dir = 1;
    this.t = o.phase ?? 0;
    this.wait = 0;
    this.g = new THREE.Group();
    this.g.position.copy(this.pts[0]);
    level.scene.add(this.g);
    const w = o.w ?? 3,
      d = o.d ?? 3,
      h = o.h ?? 0.5;
    const geo =
      o.geo ??
      LP.merge([
        LP.bevelBox(w, h, d, 0.12, o.color ?? 0xe8d9ff).translate(0, -h, 0),
        LP.bevelBox(w * 0.7, h, d * 0.7, 0.12, o.trim ?? 0xa98be8).translate(0, -h * 1.7, 0),
      ]);
    this.g.add(mesh(geo));
    this.col = level.physics.addDynamic(o.geo ?? new THREE.BoxGeometry(w, h, d).translate(0, -h / 2, 0), this.g, {
      entity: this,
    });
    if (o.glow !== false) {
      const s = glowSprite(o.glow ?? 0xc9a8ff, Math.max(w, d) * 1.3, 0.3);
      s.position.y = -h * 2;
      this.g.add(s);
    }
  }
  step(dt) {
    if (this.wait > 0) {
      this.wait -= dt;
      return;
    }
    const a = this.pts[this.i],
      b = this.pts[this.i + this.dir];
    const len = a.distanceTo(b);
    this.t += (dt * (this.o.speed ?? 2.5)) / len;
    const k = Math.min(1, this.t);
    this.g.position.lerpVectors(a, b, ease(k));
    if (this.t >= 1) {
      this.t = 0;
      this.i += this.dir;
      if (this.i === 0 || this.i === this.pts.length - 1) this.dir *= -1;
      this.wait = this.o.wait ?? 0.8;
    }
  }
}
export class BouncePad {
  constructor(level, o) {
    this.pos = V(o.x, o.y, o.z);
    this.power = o.power ?? 20;
    this.s = 0;
    this.v = 0;
    this.r = o.r ?? 1.2;
    this.g = new THREE.Group();
    this.g.position.copy(this.pos);
    this.g.add(mesh(o.geo ?? LP.mushroom({ h: 0.75, r: this.r, cap: o.color ?? 0xff6fa3 })));
    level.scene.add(this.g);
    this.col = level.physics.addDynamic(
      new THREE.CylinderGeometry(this.r * 0.9, this.r, 1.1, 10).translate(0, 0.55 + (o.top ?? 0), 0),
      this.g,
      { entity: this },
    );
  }
  onContact(p, n) {
    if (n.y > 0.5 && p.vel.y <= 0.5) {
      p.launch(this.power);
      this.v = -9;
      p.game.audio.sfx('bounce');
      p.game.particles.burst({ pos: this.pos, colors: [0xffffff, 0xffb3d1], count: 14, speed: 6 });
    }
  }
  update(dt) {
    this.v += (-this.s * 190 - this.v * 9) * dt;
    this.s += this.v * dt;
    this.g.children[0].scale.set(1 - this.s * 0.5, Math.max(0.3, 1 + this.s), 1 - this.s * 0.5);
  }
}
/** 상승기류: 기둥 안에서 위로 떠오른다 */
export class Updraft {
  constructor(level, o) {
    this.o = o;
    this.pos = V(o.x, o.y, o.z);
    this.r = o.r ?? 1.6;
    this.h = o.h ?? 8;
    this.g = new THREE.Group();
    this.g.position.copy(this.pos);
    this.size = this.h;
    level.scene.add(this.g);
    const n = 5;
    this.rings = [];
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(
        new THREE.TorusGeometry(this.r * 0.85, 0.06, 4, 14).rotateX(Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: o.color ?? 0xffffff, transparent: true, opacity: 0.5, depthWrite: false }),
      );
      this.g.add(m);
      this.rings.push(m);
    }
  }
  step(dt, game) {
    const p = game.player;
    if (
      p.state === 'play' &&
      Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z) < this.r &&
      p.pos.y > this.pos.y - 0.5 &&
      p.pos.y < this.pos.y + this.h
    ) {
      p.vel.y = Math.min(this.o.speed ?? 9, p.vel.y + 70 * dt);
      p.jumps = 1;
      p.launched = true;
    }
  }
  update(dt, t) {
    this.rings.forEach((m, i) => {
      const k = (t * 0.5 + i / this.rings.length) % 1;
      m.position.y = k * this.h;
      m.material.opacity = Math.sin(k * Math.PI) * 0.55;
      m.scale.setScalar(0.8 + k * 0.4);
    });
  }
}

// ───────────────── 표식 ─────────────────
export class Checkpoint {
  /**
   * o:{x,y,z, r?(켜지는 반경, 기본 9m: 길 한가운데로 달려도 켜진다), dy?(높이 차 한계 4m), yaw?(부활 때 볼 방향), name?, ry?}
   * 켜면: spot(부활 자리), name(지도·순간이동 목록), yaw. 닫힌 관문 너머에서는 켜지지 않는다.
   */
  constructor(level, o) {
    this.level = level;
    this.o = o;
    this.isCheckpoint = true;
    this.pos = V(o.x, o.y, o.z);
    this.on = false;
    this.inside = false;
    this.pop = 0;
    this.name = o.name ?? '깃발';
    this.yaw = o.yaw ?? null;
    const self = this;
    this.mark = {
      icon: 'flag',
      get label() {
        return self.name;
      },
    };
    this.g = new THREE.Group();
    this.g.position.copy(this.pos);
    this.g.rotation.y = o.ry ?? 0;
    this.g.add(
      mesh(
        LP.merge([
          LP.cyl(0.8, 1, 0.2, 8, 0xf1e9ff),
          LP.cyl(0.07, 0.09, 3, 6, 0xfff4d6),
          LP.ico(0.2, 0, 0xffd34d).translate(0, 3.1, 0),
        ]),
      ),
    );
    this.cloth = new THREE.MeshLambertMaterial({ color: 0xb9b2c9, emissive: 0x000000 });
    this.flag = mesh(
      LP.extrude(
        [
          [0, 0],
          [1.3, -0.35],
          [0, -0.85],
        ],
        0.06,
        0xffffff,
      ),
      this.cloth,
    );
    this.flag.position.y = 2.9;
    this.halo = glowSprite(0x7dffa8, 3.4, 0);
    this.halo.position.y = 2.6;
    this.g.add(this.flag, this.halo);
    level.scene.add(this.g);
  }
  _touches(p) {
    const { r = 9, dy = 4 } = this.o;
    if (Math.abs(p.pos.y - p.radius - this.pos.y) > dy) return false;
    return Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z) < r;
  }
  update(dt, t, game) {
    const p = game.player;
    this.flag.rotation.y = Math.sin(t * 2.4) * 0.25;
    if (this.pop > 0) {
      this.pop = Math.max(0, this.pop - dt * 1.6);
      const k = Math.sin(this.pop * 9) * this.pop * 0.35;
      this.flag.scale.set(1 + k, 1 + k, 1);
      this.halo.material.opacity = 0.16 + this.pop * 0.6;
    }
    if (p.state !== 'play') return;
    if (!this._touches(p)) {
      this.inside = false;
      return;
    }
    if (!this.on && !this._light(game)) return;
    if (!this.inside) this._visit(game);
    this.inside = true;
    this._findSpot(p);
  }
  _light(game) {
    const p = game.player;
    const top = _v.copy(this.pos).setY(this.pos.y + 1.2);
    if (this.level.physics.gateBetween(p.pos, top)) return false; // 아직 못 연 문 너머로는 켜지지 않는다
    this.on = true;
    this.pop = 1;
    this.cloth.color.set(0x5fe08f);
    this.cloth.emissive.set(0x1a7a3a);
    game.audio.sfx('checkpoint');
    game.toast(this.name.startsWith('깃발') ? '깃발을 켰어! 이제 여기서 다시 시작해' : `${this.name} 깃발을 켰어!`);
    game.guide?.busy();
    game.save?.write();
    game.particles.burst({
      pos: top.setY(this.pos.y + 2),
      colors: [0x7dff9f, 0xffe66d, 0xff9fd0, 0x8fd8ff],
      count: 32,
      speed: 6,
      up: 0.7,
      size: 0.13,
    });
    return true;
  }
  /** 지날 때마다: 부활 자리를 여기로 옮기고 닳은 하트를 채운다 */
  _visit(game) {
    const p = game.player;
    p.setCheckpoint(this.spot ?? this.pos, this.yaw);
    if (p.hearts >= p.maxHearts) return;
    p.hearts = p.maxHearts;
    game.ui?.setHearts(p.hearts, p.maxHearts);
    game.audio.sfx('heart');
    this.pop = 1;
    game.particles.burst({ pos: p.pos, color: 0xff8fb0, count: 14, speed: 4, up: 0.7 });
  }
  /** 깃발 옆이 아니라 실제로 지나간 길 위에서 다시 시작하게 한다 */
  _findSpot(p) {
    if (this.spot || !p._steady() || p.vehicle) return;
    this.spot = V(p.pos.x, p.pos.y - p.radius, p.pos.z);
    p.setCheckpoint(this.spot, this.yaw);
  }
}
export class Star {
  /** 별조각. 예전에 찾은 것은 속이 비치는 유령 별로 나온다(먹으면 점수만) */
  constructor(level, idx, p) {
    this.idx = idx;
    this.pos = V(...p);
    this.got = false;
    this.old = !!level.game.save?.world(level.def.id).stars[idx];
    this.g = new THREE.Group();
    this.g.position.copy(this.pos);
    this.m = mesh(starGeo(0.75, 0.3, 0xffdf3f), this.old ? 'ghost' : 'softglow', !this.old);
    this.h = glowSprite(this.old ? 0x9fd0ff : 0xffe680, this.old ? 3 : 4.5, this.old ? 0.22 : 0.6);
    this.g.add(this.m, this.h);
    level.scene.add(this.g);
  }
  update(dt, t, game) {
    if (this.got) return;
    const p = game.player;
    this.m.rotation.y = t * 1.7;
    this.g.position.y = this.pos.y + Math.sin(t * 1.8) * 0.18;
    // 가까이서 한 번 본 별은 지도에도 표시한다
    if (!this.mark && near(this.pos, p.pos, 35)) this.mark = { icon: 'star', label: '별조각' };
    if (!this.old && Math.random() < dt * 5) {
      game.particles.burst({
        pos: this.g.position,
        colors: [0xfff3a0, 0xffffff],
        count: 1,
        radius: 0.9,
        speed: 0.5,
        gravity: -1,
        glow: 2,
        size: 0.1,
        life: 1,
      });
    }
    if (p.state !== 'play' || !near(this.g.position, p.pos, 1.6)) return;
    this.got = true;
    this.mark = null;
    this.g.visible = false;
    game.collectStar(this);
  }
}
export class Heart {
  constructor(level, p) {
    this.pos = V(...p);
    this.cool = 0;
    const s = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.283;
      s.push([
        0.034 * 16 * Math.sin(a) ** 3,
        0.034 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)),
      ]);
    }
    this.m = mesh(LP.extrude(s.reverse(), 0.2, 0xff5c86, { bevel: 0.06 }), 'softglow');
    this.g = new THREE.Group();
    this.g.position.copy(this.pos);
    this.g.add(this.m);
    level.scene.add(this.g);
  }
  update(dt, t, game) {
    this.cool -= dt;
    const p = game.player;
    this.m.visible = this.cool <= 0;
    this.m.rotation.y = t * 2;
    if (this.cool <= 0 && p.hearts < p.maxHearts && near(this.pos, p.pos, 1.4)) {
      this.cool = 25;
      p.hearts++;
      game.ui?.setHearts(p.hearts, p.maxHearts);
      game.audio.sfx('heart');
      game.particles.burst({ pos: this.pos, color: 0xff8fb0, count: 16, speed: 5 });
    }
  }
}
/** 월드 끝 무지개 포털 */
export class Goal {
  constructor(level, o) {
    this.o = o;
    this.cull = false; // 무지개 문은 멀리서도 보이는 목표다
    this.mark = { icon: 'goal', label: '무지개 문' };
    this.pos = V(o.x, o.y + 1.8, o.z);
    this.g = new THREE.Group();
    this.g.position.set(o.x, o.y, o.z);
    this.g.rotation.y = o.ry ?? 0;
    level.scene.add(this.g);
    this.done = false;
    this.locked = !!o.locked;
    const cols = [0xff6b6b, 0xffa94d, 0xffe066, 0x69db7c, 0x4dabf7, 0xb197fc];
    this.g.add(
      mesh(LP.merge([LP.cyl(3, 3.4, 0.4, 10, 0xf4ecff), LP.cyl(2.4, 2.8, 0.25, 10, 0xd9c8ff).translate(0, 0.4, 0)])),
    );
    this.arc = mesh(
      LP.merge(cols.map((c, i) => LP.paint(new THREE.TorusGeometry(2.75 - i * 0.16, 0.1, 5, 22), c))),
      'softglow',
    );
    this.arc.position.y = 3;
    this.g.add(this.arc);
    this.sw = new THREE.Mesh(
      new THREE.CircleGeometry(1.85, 28),
      new THREE.ShaderMaterial({
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        uniforms: { t: { value: 0 }, k: { value: 1 } },
        vertexShader:
          'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying vec2 u; uniform float t,k; void main(){ float r=length(u), a=atan(u.y,u.x); float s=sin(a*3.+r*9.-t*4.)*.5+.5; vec3 c=.55+.45*cos(6.283*(r*.6-t*.15+vec3(0.,.33,.67))); c=mix(c,vec3(1.),s*.45); gl_FragColor=vec4(c*1.35,(1.-smoothstep(.8,1.,r))*mix(.12,.92,k)); }',
      }),
    );
    this.sw.position.y = 3;
    this.g.add(this.sw);
    this.halo = glowSprite(0xd8c0ff, 11, 0.4);
    this.halo.position.y = 3;
    this.g.add(this.halo);
    this.col = level.physics.addDynamic(new THREE.CylinderGeometry(2.8, 3.4, 0.65, 12).translate(0, 0.33, 0), this.g, {
      entity: this,
    });
  }
  unlock() {
    this.locked = false;
  }
  update(dt, t, game) {
    this.sw.material.uniforms.t.value = t;
    this.sw.material.uniforms.k.value = this.locked ? 0 : 1;
    if (!this.told && !game.busy && near(this.pos, game.player.pos, 45)) {
      this.told = true;
      game.toast(this.locked ? '무지개 문이야! 그런데 아직 잠들어 있네…' : '무지개 문이 보여! 들어가면 성공이야!');
    }
    // 잠긴 문 앞에 서면 무엇을 더 해야 하는지 알려 준다
    if (this.locked && this.o.hint && near(this.pos, game.player.pos, 7)) game.hint('goal' + this.o.hint(), this.o.hint());
    this.halo.material.opacity = this.locked ? 0.08 : 0.4;
    if (!this.locked && Math.random() < dt * 12 && near(this.pos, game.player.pos, 60))
      game.particles.burst({
        pos: _v.copy(this.g.position).setY(this.g.position.y + 3),
        colors: [0xff9fd0, 0xffe66d, 0x9fe8ff, 0xc9a8ff],
        count: 1,
        radius: 2.4,
        speed: 1.4,
        gravity: 1,
        glow: 1.8,
        life: 1.2,
      });
    if (
      !this.done &&
      !this.locked &&
      game.player.state === 'play' &&
      near(_v.copy(this.g.position).setY(this.g.position.y + 1.6), game.player.pos, 1.9)
    ) {
      this.done = true;
      game.clearWorld();
    }
    if (this.locked && this.told && game.player.state === 'play' && near(this.pos, game.player.pos, 3.4))
      game.hint('goalSleep', '무지개 문이 아직 쿨쿨 자고 있어. 깨울 방법을 친구들에게 물어보자!');
  }
}

// ───────────────── 캐릭터 ─────────────────
/**
 * 말 걸기 거리. 달려서 지나가도 읽을 수 있게 6m에서 시작하고, 멀어져도 최소 2.5초는 보여 준 뒤 12m 밖에서 닫는다.
 * 반환: 'start' | 'stop' | null
 */
const TALK = { start: 6, stop: 12, hold: 2.5, dy: 3.6 };
function talk(e, dt, game) {
  const p = game.player.pos;
  const d = Math.hypot(p.x - e.pos.x, p.z - e.pos.z);
  if (!e.near) {
    if (d > (e.o.talk ?? TALK.start) || Math.abs(p.y - e.pos.y) > TALK.dy || game.busy) return null;
    e.near = true;
    e.said = 0;
    return 'start';
  }
  e.said += dt;
  if (d < TALK.stop || e.said < TALK.hold) return null;
  e.near = false;
  return 'stop';
}
export class Npc {
  constructor(level, o) {
    this.o = o;
    this.pos = V(o.x, o.y, o.z);
    this.m = new SlimeModel({ color: o.color ?? 'pink', outfit: o.outfit, npc: true });
    this.m.group.position.copy(this.pos);
    this.m.group.scale.setScalar(o.scale ?? 1.05);
    this.ry = o.ry ?? 0;
    this.m.group.rotation.y = this.ry;
    this.g = this.m.group;
    level.scene.add(this.m.group);
    this.near = false;
    this.mark = { icon: 'npc', label: o.name };
    this.R = LP.rng(Math.round(o.x * 13 + o.z * 7) + 500);
    this.hop = this.R() * 3;
    this.col = level.physics.addDynamic(
      new THREE.CylinderGeometry(0.6, 0.7, 1.2, 8).translate(0, 0.6, 0),
      anchor(this.pos),
      {
        entity: this,
        ghost: true,
      },
    );
  }
  update(dt, t, game) {
    const p = game.player.pos;
    const g = this.m.group;
    const d = p.distanceTo(this.pos);
    if ((this.hop -= dt) < 0) {
      this.hop = 2 + this.R() * 2;
      this.m.jump?.(1);
    }
    this.m.update(dt, { speed: 0, vy: 0, onGround: true, element: null, state: 'play' });
    const want = d < 10 ? Math.atan2(p.x - this.pos.x, p.z - this.pos.z) : this.ry;
    const turn = Math.atan2(Math.sin(want - g.rotation.y), Math.cos(want - g.rotation.y));
    g.rotation.y += turn * Math.min(1, dt * 5);
    const now = talk(this, dt, game);
    if (now === 'start') {
      game.ui?.speech(this.o.name, this.o.lines, this);
      this.m.emote?.('happy');
      game.audio.sfx('talk');
    } else if (now === 'stop') game.ui?.speech(null, null, this);
  }
}
export class Sign {
  constructor(level, o) {
    this.o = o;
    this.pos = V(o.x, o.y, o.z);
    const g = mesh(
      LP.merge([
        LP.cyl(0.09, 0.12, 1.5, 6, 0x8a5a3c),
        LP.bevelBox(1.7, 0.95, 0.16, 0.05, 0xd9a066).translate(0, 1.15, 0.06),
        LP.bevelBox(1.4, 0.68, 0.1, 0.03, 0xfff1d0).translate(0, 1.28, 0.14),
      ]),
    );
    g.position.copy(this.pos);
    g.rotation.y = o.ry ?? 0;
    level.scene.add(g);
    {
      const i = mesh(
        ELEMENTS[o.icon]
          ? elementIcon(o.icon, 0.42, ELEMENTS[o.icon].color)
          : o.icon === 'star'
            ? starGeo(0.24, 0.08)
            : LP.merge([LP.box(0.1, 0.3, 0.07, 0xff7a5c), LP.ico(0.07, 0, 0xff7a5c).translate(0, -0.12, 0)]),
        'softglow',
        false,
      );
      i.position.set(0, 1.62, 0.24);
      g.add(i);
    }
    this.g = g;
    this.near = false;
  }
  update(dt, t, game) {
    const now = talk(this, dt, game);
    if (now === 'start') game.ui?.speech('표지판', [this.o.text], this);
    else if (now === 'stop') game.ui?.speech(null, null, this);
  }
}
export class Chest {
  constructor(level, o) {
    this.o = o;
    this.pos = V(o.x, o.y, o.z);
    this.t = 0;
    this.g = new THREE.Group();
    this.g.position.copy(this.pos);
    this.g.rotation.y = o.ry ?? 0;
    this.g.add(
      mesh(
        LP.merge([
          LP.bevelBox(1.4, 0.7, 0.95, 0.06, 0xb5723c),
          LP.box(0.16, 0.74, 1, 0xffcf4d).translate(-0.45, 0, 0),
          LP.box(0.16, 0.74, 1, 0xffcf4d).translate(0.45, 0, 0),
        ]),
      ),
    );
    this.lid = new THREE.Group();
    this.lid.position.set(0, 0.7, -0.46);
    this.lid.add(
      mesh(
        LP.merge([
          LP.bevelBox(1.44, 0.38, 0.98, 0.12, 0xc98247).translate(0, 0, 0.46),
          LP.box(0.3, 0.34, 0.12, 0xffe27a).translate(0, -0.12, 0.98),
        ]),
      ),
    );
    this.g.add(this.lid);
    level.scene.add(this.g);
    this.halo = glowSprite(0xffd766, 3.2, 0.35);
    this.halo.position.y = 0.8;
    this.g.add(this.halo);
    this.col = level.physics.addDynamic(new THREE.BoxGeometry(1.4, 1.05, 1).translate(0, 0.52, 0), this.g, {
      entity: this,
    });
  }
  update(dt, t, game) {
    if (!this.t && near(this.pos, game.player.pos, 2)) {
      this.t = 0.001;
      game.audio.sfx('chest');
      this.halo.visible = false;
      const n = this.o.coins ?? 10;
      for (let i = 0; i < n; i++)
        game.after(0.25 + i * 0.07, () => {
          game.particles.burst({
            pos: _v.copy(this.pos).setY(this.pos.y + 1),
            colors: [0xffe066, 0xffb52e],
            count: 4,
            speed: 6,
            up: 0.8,
            glow: 1.6,
          });
          game.collectCoin(this.pos);
        });
    }
    if (this.t && this.t < 1) {
      this.t = Math.min(1, this.t + dt * 3);
      this.lid.rotation.x = -back(this.t) * 1.9;
    }
  }
}
/** 심술 젤리: 밟거나 속성탄으로 물리친다. o:{x,y,z,range,axis:'x'|'z',color,element,speed} */
export class Enemy {
  constructor(level, o) {
    this.o = o;
    this.level = level;
    this.home = V(o.x, o.y, o.z);
    this.pos = this.home.clone();
    this.aim = this.pos;
    this.reacts = ['fire', 'water', 'ice', 'bump'];
    this.active = true;
    this.reach = 1;
    this.t = LP.rng(Math.round(o.x * 31 + o.z * 17) + 900)() * 6; // 시작 위치도 매번 같게
    this.dead = 0;
    this.r = 0.7;
    this.g = new THREE.Group();
    level.scene.add(this.g);
    const c = o.color ?? 0x8a5fd0;
    const body = LP.roughen(new THREE.IcosahedronGeometry(0.72, 2).scale(1, 0.82, 1), 0.03).translate(0, 0.56, 0);
    const parts = [LP.paint(body, c, { top: new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.35), jitter: 0.05 })];
    for (const s of [-1, 1]) {
      parts.push(LP.place(LP.cone(0.17, 0.42, 5, 0x3a2a55), { x: s * 0.36, y: 1.02, rz: -s * 0.45 }));
      parts.push(LP.place(LP.ico(0.17, 1, 0xffffff), { x: s * 0.24, y: 0.68, z: 0.58, sz: 0.5 }));
      parts.push(LP.place(LP.ico(0.09, 1, 0x20163a), { x: s * 0.22, y: 0.66, z: 0.67, sz: 0.5 }));
      parts.push(LP.place(LP.box(0.34, 0.08, 0.1, 0x3a2a55), { x: s * 0.25, y: 0.84, z: 0.62, rz: s * 0.45 }));
    }
    parts.push(LP.place(LP.box(0.26, 0.06, 0.08, 0x3a2a55), { y: 0.36, z: 0.68 }));
    this.m = mesh(LP.merge(parts));
    this.g.add(this.m);
  }
  update(dt, t, game) {
    if (this.dead) {
      this.dead += dt * 4;
      this.m.scale.set(1 + this.dead * 0.3, Math.max(0.05, 1 - this.dead), 1 + this.dead * 0.3);
      if (this.dead > 1) this.g.visible = false;
      return;
    }
    if (game.busy) return; // 연출 중에는 적도 함께 구경한다
    this.t += dt;
    const rg = this.o.range ?? 3,
      sp = (this.o.speed ?? 1.6) / Math.max(0.5, rg),
      k = Math.sin(this.t * sp),
      ax = this.o.axis ?? 'x';
    const px = this.pos.x,
      pz = this.pos.z;
    this.pos.x = this.home.x + (ax === 'x' ? k * rg : 0);
    this.pos.z = this.home.z + (ax === 'z' ? k * rg : 0);
    const gy = this.level.b?.heightAt?.(this.pos.x, this.pos.z);
    this.pos.y = this.o.fly || gy == null || Math.abs(gy - this.home.y) > 1.5 ? this.home.y : gy;
    const hop = Math.abs(Math.sin(this.t * 5));
    this.g.position.set(this.pos.x, this.pos.y + hop * 0.35, this.pos.z);
    this.g.rotation.y = Math.atan2(this.pos.x - px, this.pos.z - pz);
    this.m.scale.set(1.08 - hop * 0.12, 0.9 + hop * 0.16, 1.08 - hop * 0.12);
    const p = game.player;
    if (p.state !== 'play') return;
    const d = Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z),
      dy = p.pos.y - this.g.position.y;
    if (d < this.r + p.radius && dy > -0.6 && dy < 1.9) {
      if (p.vel.y < -1 && dy > 0.75) {
        p.launch(11);
        this.kill(game);
      } else if (p.vehicle && Math.hypot(p.vel.x, p.vel.z) > 6)
        this.kill(game); // 신나게 달리는 탈것에 치이면 데굴데굴
      else p.hurt(this.pos);
    }
  }
  hit(el, game) {
    this.kill(game);
  }
  kill(game) {
    if (this.dead) return;
    this.dead = 0.001;
    this.active = false;
    game.audio.sfx('stomp');
    game.particles.burst({
      pos: _v.copy(this.pos).setY(this.pos.y + 0.6),
      colors: [this.o.color ?? 0x8a5fd0, 0xffffff],
      count: 24,
      speed: 7,
    });
    for (let i = 0; i < 3; i++) game.after(i * 0.08, () => game.collectCoin(this.pos));
    game.addScore(50);
  }
}
/** 액체 영역 (사각형). contains는 회전 없는 AABB */
export class Liquid {
  constructor(o) {
    Object.assign(this, { type: 'water' }, o);
    this.x0 = o.x - o.w / 2;
    this.x1 = o.x + o.w / 2;
    this.z0 = o.z - o.d / 2;
    this.z1 = o.z + o.d / 2;
  }
  contains(x, z) {
    return x > this.x0 && x < this.x1 && z > this.z0 && z < this.z1;
  }
}
/** 얼음 슬라임이 지나간 자리의 유빙 */
export class Floes {
  constructor(level) {
    this.n = 48;
    this.i = 0;
    this.t = new Float32Array(this.n).fill(-1);
    this.p = [];
    const g = LP.merge([LP.cyl(1, 0.8, 0.22, 7, 0xd8f7ff, { top: 0xffffff }).translate(0, -0.1, 0)]);
    this.mesh = new THREE.InstancedMesh(g, getMat('ice'), this.n);
    this.mesh.frustumCulled = false;
    for (let i = 0; i < this.n; i++) {
      this.p.push(V(0, -999, 0));
      this.mesh.setMatrixAt(i, _m.makeScale(0, 0, 0));
    }
    level.scene.add(this.mesh);
  }
  add(x, y, z) {
    for (let i = 0; i < this.n; i++)
      if (this.t[i] >= 0 && Math.hypot(this.p[i].x - x, this.p[i].z - z) < 0.75) {
        this.t[i] = Math.min(this.t[i], 0.3);
        return false;
      }
    this.p[this.i].set(x, y, z);
    this.t[this.i] = 0;
    this.i = (this.i + 1) % this.n;
    return true;
  }
  update(dt) {
    let any = false;
    for (let i = 0; i < this.n; i++) {
      if (this.t[i] < 0) continue;
      any = true;
      this.t[i] += dt;
      const t = this.t[i],
        s = t < 0.25 ? back(t / 0.25) : t > 3 ? Math.max(0, 1 - (t - 3) / 0.8) : 1;
      if (t > 3.8) this.t[i] = -1;
      this.mesh.setMatrixAt(
        i,
        _m.compose(this.p[i], _q.setFromAxisAngle(_v.set(0, 1, 0), i * 1.7), _s.setScalar(Math.max(0, s) * 1.15)),
      );
    }
    if (any) this.mesh.instanceMatrix.needsUpdate = true;
  }
}
/** 속성탄 */
export class Shot {
  constructor(level, el, pos, dir, target) {
    this.el = el;
    this.target = target;
    this.life = target ? 1.6 : 0.7;
    this.v = dir.clone().multiplyScalar(20);
    const E = ELEMENTS[el];
    this.g = new THREE.Group();
    this.g.position.copy(pos);
    this.g.add(mesh(LP.ico(0.3, 1, E.light), 'glow', false), glowSprite(E.color, 2.4, 0.8));
    level.scene.add(this.g);
    level.shots.push(this);
  }
  update(dt, t, game) {
    this.life -= dt;
    const p = this.g.position;
    if (this.target?.active) {
      _v.subVectors(this.target.aim, p).normalize().multiplyScalar(22);
      this.v.lerp(_v, Math.min(1, dt * 12));
    }
    const wall = game.level.physics.raycast(p, _s.copy(this.v).normalize(), this.v.length() * dt + 0.1, {
      staticOnly: true,
    });
    if (wall && !(this.target?.active && p.distanceTo(this.target.aim) < (this.target.reach ?? 1.2) + 1.2))
      this.life = 0;
    p.addScaledVector(this.v, dt);
    game.particles.burst({
      pos: p,
      colors: ELEMENTS[this.el].colors,
      count: 2,
      radius: 0.15,
      speed: 1,
      gravity: 0,
      size: 0.14,
      glow: 2,
      life: 0.4,
    });
    let done = this.life <= 0;
    for (const e of game.level.reactors)
      if (e.active && e.reacts.includes(this.el) && p.distanceTo(e.aim) < (e.reach ?? 1.2)) {
        e.hit(this.el, game);
        done = true;
        break;
      }
    if (done) {
      game.particles.burst({ pos: p, colors: ELEMENTS[this.el].colors, count: 14, speed: 5, glow: 2 });
      this.g.removeFromParent();
      this.g.children[0].geometry.dispose();
    }
    return !done;
  }
}
export { patch };
