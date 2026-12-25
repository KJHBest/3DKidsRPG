// 하나의 월드 인스턴스: 씬/조명/하늘/물리/엔티티의 수명 관리
import * as THREE from 'three';
import { Physics } from '../core/Physics.js';
import { Sky } from '../gfx/Sky.js';
import { U } from '../gfx/materials.js';
import { Detail, coarsen, sortBySize, geoHeft, shareGeometry, surfaceDistance } from '../gfx/detail.js';
import { WorldBuilder } from './WorldBuilder.js';
import { Shot } from './entities.js';

const _v = new THREE.Vector3();
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const NOOP = () => {};
const CULL_EVERY = 0.15; // 초
const EDGE = 6; // 숨김 경계에서 깜빡이지 않게 두는 여유(m)
/** 저사양의 먼 땅: at(m)보다 멀면 cell(m) 격자로 모은 판을 쓰고, part(m)보다 작은 덩어리는 뺀다. min: 이만큼 정점이 많은 조각만 */
const LAND = { at: 62, cell: 5, part: 2.5, min: 4500 };

/** view: 저사양에서 안개를 당겨 시야를 줄이는 배율 */
export function applyThemeUniforms(th, view = 1) {
  U.uSunDir.value.set(...(th.sun.dir ?? [0.5, 0.8, 0.3])).normalize();
  U.uSunColor.value.set(th.sun.color ?? 0xfff0d0);
  U.uFogColor.value.set(th.fog.color);
  U.uFogGlow.value.set(th.fog.glow ?? th.fog.color);
  U.uFogRange.value.set(th.fog.near ?? 45, th.fog.far ?? 190).multiplyScalar(view);
  U.uFogHeight.value.set(...(th.fog.height ?? [-6, 10, 0]));
  U.uRimColor.value.set(th.rim?.color ?? 0xfff2d8);
  U.uRim.value = th.rim?.strength ?? 0.35;
  U.uWind.value = th.wind ?? 0.35;
  U.uView.value = view;
}
export function makeLights(th, scene, shadowSize, span = 34) {
  const hemi = new THREE.HemisphereLight(th.hemi.sky, th.hemi.ground, th.hemi.intensity ?? 1.4);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(th.sun.color ?? 0xffffff, th.sun.intensity ?? 2.6);
  sun.castShadow = shadowSize > 0;
  sun.shadow.mapSize.setScalar(shadowSize || 1024);
  const c = sun.shadow.camera;
  c.left = c.bottom = -span;
  c.right = c.top = span;
  c.near = 1;
  c.far = 170;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.05;
  sun.shadow.intensity = th.sun.shadow ?? 0.85;
  scene.add(sun, sun.target);
  return { hemi, sun, span };
}

/**
 * 멀어서 숨기는 스위치. 월드 코드가 정한 visible은 건드리지 않고 따로 곱한다:
 * 월드 코드가 visible=false로 감춘 것이 거리 숨김 때문에 다시 나타나거나, 그 반대가 되지 않는다.
 */
class FarSwitch {
  /** rest: 숨은 동안 행렬 계산도 쉰다(제자리 물건만. 움직이는 것은 돌아온 줄 알 수 없게 된다) */
  constructor(obj, rest = true) {
    this.obj = obj;
    this.rest = rest;
    this.off = false;
    let want = obj.visible;
    Object.defineProperty(obj, 'visible', {
      configurable: true,
      enumerable: true,
      get: () => want && !this.off,
      set: (v) => (want = v),
    });
  }
  set(off) {
    if (off === this.off) return;
    this.off = off;
    if (!this.rest) return;
    // 숨은 동안에는 자식들의 행렬 계산도 쉰다 (three는 안 보이는 것도 매 프레임 계산한다)
    if (off) this.obj.updateMatrixWorld = NOOP;
    else delete this.obj.updateMatrixWorld;
  }
}

export class Level {
  constructor(game, def) {
    this.game = game;
    this.def = def;
    this.scene = new THREE.Scene();
    this.physics = new Physics();
    this.entities = [];
    this.reactors = [];
    this.shots = [];
    this.animated = [];
    this.slips = [];
    this.killY = def.killY ?? -18;
    this.time = 0;
    this.score = 0;
    this.coinsGot = 0;
    this.starsGot = [false, false, false]; // 이번에 얻은 별
    this.newStars = [false, false, false]; // 그중 난생처음 얻은 별
    this.zones = [];
    this.zone = null;
    this.quests = [];
    this.culls = [];
    this.bits = [];
    this.shared = []; // 단순판을 따로 주려고 만든 껍데기 지오메트리
    this.cullT = 0;
    this.view = game.renderer.q.view;
    /** 이보다 작게(크기/거리) 보이는 것은 그리지 않는다 */
    this.speck = game.renderer.q.speck;
    applyThemeUniforms(def.theme, this.view);
    this.lights = makeLights(def.theme, this.scene, game.renderer.q.shadow);
    this.sky = new Sky(def.theme);
    this.scene.add(this.sky.group);
    this.b = new WorldBuilder(game, this);
    def.build(this.b);
    this.b.finish();
    this._findBits();
    this.checkpoints = this.entities.filter((e) => e.isCheckpoint);
    this.setQuality(game.renderer.q);
  }

  // ── 품질 ── 이미 만든 월드에도 바로 적용된다
  setQuality(q) {
    this.view = q.view;
    this.speck = q.speck;
    this.cheap = !!q.cheap;
    if (this.game.state !== 'shop') applyThemeUniforms(this.def.theme, q.view); // 꾸미기 방은 자기 색을 쓰는 중
    const { sun } = this.lights;
    const size = q.shadow || sun.shadow.mapSize.x;
    if (sun.shadow.mapSize.x !== size) {
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
      sun.shadow.mapSize.setScalar(size);
    }
    sun.castShadow = q.shadow > 0;
    for (const im of this.b.thinned) {
      const k = { grass: q.grass, tiny: q.cheap ? 0.4 : 1, small: 1 }[im.userData.thin];
      im.count = Math.ceil(im.userData.full * k);
    }
    this._findLand();
    this.refresh();
  }
  /** 저사양: 넓은 땅 조각마다 멀리서 쓸 성긴 판을 만들어 둔다 */
  _findLand() {
    if (!this.cheap || this.landReady) return;
    this.landReady = true;
    const reps = new Map();
    for (const c of this.culls) {
      const s = c.land && c.detail?.steps;
      if (!s || s[0].top < 30 || s[0].end < LAND.min) continue;
      const end = s.findLast((q) => q.top > LAND.part).end;
      c.fine = c.obj.geometry;
      c.coarse = coarsen(c.fine, s[0].end, end, LAND.cell, reps);
      this.shared.push(c.fine, c.coarse);
    }
  }

  // ── 거리 숨김 ── 큰 월드에서 먼 것은 그리지도 계산하지도 않는다
  /**
   * 제자리에 있는 물체를 등록. 표면까지의 거리가 far를 넘으면 숨긴다(Infinity면 거리로는 숨기지 않는다).
   * 월드 코드가 visible을 직접 다뤄도 된다. 돌려준 것에 size(m)를 적으면 화면에서 점만 해질 때도 숨기고,
   * detail(detailOf)을 적으면 멀수록 자잘한 덩어리를 빼고 그린다.
   */
  cullable(obj, far) {
    const c = { obj, far, sphere: null, sw: new FarSwitch(obj), off: false, size: Infinity, scale: 1, detail: null };
    this.culls.push(c);
    return c;
  }
  _sphere(obj) {
    const s = new THREE.Sphere();
    if (obj.isInstancedMesh) {
      obj.computeBoundingSphere();
      obj.updateWorldMatrix(true, false);
      s.copy(obj.boundingSphere).applyMatrix4(obj.matrixWorld);
    } else new THREE.Box3().setFromObject(obj).getBoundingSphere(s);
    if (!(s.radius >= 0)) {
      obj.getWorldPosition(s.center); // 형태가 비어 있거나 빛·스프라이트뿐인 경우
      s.radius = 3;
    }
    return s;
  }
  _cull(eye) {
    for (const c of this.culls) {
      c.sphere ??= this._sphere(c.obj);
      const d = c.sphere.center.distanceTo(eye) - c.sphere.radius;
      const far = Math.min(c.far * this.view, c.size / this.speck);
      c.off = d > far + (c.off ? 0 : EDGE) || (!!c.detail && !c.detail.set((Math.max(0, d) * this.speck) / c.scale));
      c.sw.set(c.off);
      if (c.coarse) c.obj.geometry = this.cheap && d > (c.obj.geometry === c.coarse ? LAND.at - EDGE : LAND.at) ? c.coarse : c.fine;
      if (c.thin && this.cheap && !c.off) {
        // 가까이는 빽빽하게, 멀수록 한 포기씩 빠진다
        const k = THREE.MathUtils.lerp(0.85, 0.3, THREE.MathUtils.smoothstep(d, 4, 50));
        c.obj.count = Math.ceil(c.obj.userData.full * k);
      }
    }
    const far = (this.def.cullEntity ?? 130) * this.view;
    const { mounted, vehicle } = this.game.player;
    for (const e of this.entities) {
      if (!e.g?.isObject3D) continue;
      if (e.cull === false) {
        // 멀어서 꺼져 있던 사이에 '숨기지 않음'으로 바뀐 것은 다시 켠다
        if (e.farSwitch?.off) {
          e.off = false;
          e.farSwitch.set(false);
        }
        continue;
      }
      // 지금 타고 있는 것은 출발한 자리에서 아무리 멀어져도 숨기지 않는다
      if (e === vehicle || (mounted && (e === mounted || e.m === mounted))) {
        e.off = false;
        e.farSwitch?.set(false);
        continue;
      }
      const at = e.pos?.isVector3 ? e.pos : e.g.position;
      const d = at.distanceTo(eye) - (e.size ?? 4);
      e.off = d > (e.far ? e.far * this.view : far) + (e.off ? 0 : EDGE);
      if (e.off || e.farSwitch) (e.farSwitch ??= new FarSwitch(e.g)).set(e.off);
    }
    for (const c of this.bits) this._bit(c, eye);
  }
  /** 멀면 자잘한 덩어리를 빼고, 점만 해지면 통째로 숨긴다 */
  _bit(c, eye) {
    const { obj } = c;
    if (!obj.parent) return;
    obj.updateWorldMatrix(true, false); // 부모가 숨어 있던 동안에는 자리가 옛날 것일 수 있다
    const min = Math.max(0, surfaceDistance(obj, eye)) * this.speck;
    const size = c.size * obj.matrixWorld.getMaxScaleOnAxis();
    const tiny = size < min * (c.sw.off ? 0.92 : 1);
    c.sw.set(tiny || (!!c.detail && !c.detail.set((min * c.size) / size)));
  }
  /** 큰 덩어리부터 늘어놓은 단순판 스위치. 삼각형이 적거나 나눌 것이 없으면 null */
  detailOf(geo) {
    if (geo.attributes.position.count < 300) return null;
    const steps = sortBySize(geo);
    return steps?.length ? new Detail(geo, steps) : null;
  }
  /** 병합되지 않은 물체(기구·관문·움직이는 장식)의 메시도 멀면 간단히 그린다 */
  _findBits() {
    const users = new Map();
    const known = new Set(this.culls.map((c) => c.obj));
    const visit = (o) => {
      if ((known.has(o) && !o.isGroup) || o === this.sky.group || o === this.game.player.model.group || o.userData.whole) return;
      if (o.isMesh && !o.isInstancedMesh && !o.isBatchedMesh && !o.isSkinnedMesh && o.frustumCulled) {
        if (!users.has(o.geometry)) users.set(o.geometry, []);
        users.get(o.geometry).push(o);
      }
      o.children.forEach(visit);
    };
    this.scene.children.forEach(visit);
    for (const [geo, list] of users) {
      geo.computeBoundingSphere();
      geo.setDrawRange(0, Infinity); // 여러 월드가 함께 쓰는 모양일 수 있다
      const size = geoHeft(geo);
      // 물결치는 천처럼 꼭짓점을 직접 움직이는 것은 순서를 바꾸지 않는다
      const still = Object.values(geo.attributes).every((a) => a.usage === THREE.StaticDrawUsage);
      const first = still && !list[0].material.isShaderMaterial ? this.detailOf(geo) : null;
      for (const obj of list) {
        if (obj.children.length) continue;
        let detail = first;
        if (first && list.length > 1) {
          obj.geometry = shareGeometry(geo);
          detail = new Detail(obj.geometry, first.steps);
          this.shared.push(obj.geometry);
        }
        this.bits.push({ obj, size, detail, sw: new FarSwitch(obj, false) });
      }
    }
  }
  /** 멀어서 숨긴 것을 잠깐 모두 드러낸다(지도 그리기·미리 컴파일). 반환한 함수를 부르면 되돌린다 */
  revealAll() {
    const all = [...this.culls, ...this.bits].map((c) => c.sw);
    for (const e of this.entities) if (e.farSwitch) all.push(e.farSwitch);
    const hidden = all.filter((s) => s.off);
    hidden.forEach((s) => s.set(false));
    for (const c of [...this.culls, ...this.bits]) c.detail?.whole();
    for (const c of this.culls) if (c.fine) c.obj.geometry = c.fine;
    return () => {
      hidden.forEach((s) => s.set(true));
      this.cullT = 0;
    };
  }
  /** 순간이동처럼 자리가 확 바뀐 뒤: 거리 숨김과 물리 목록을 곧바로 새로 계산한다 */
  refresh() {
    this.cullT = 0;
    this.physics.focus = null;
    this.b.toy.kit.wake();
  }

  // ── 구역 · 할 일 ─────────────────────────────────────
  /** 이름이 없는 체크포인트에는 가까운 구역 이름을 붙이고, 방향이 없으면 큰 줄거리의 다음 지점을 보게 한다 */
  nameCheckpoints() {
    const used = new Map();
    const route = (this.def.route ?? []).map(({ to }) => ({ x: to[0], z: to.at(-1) }));
    for (const c of this.checkpoints) {
      const base = c.o.name ?? this._zoneAt(c.pos, 1.6)?.name ?? '깃발';
      const n = (used.get(base) ?? 0) + 1;
      used.set(base, n);
      c.name = n > 1 ? `${base} ${n}` : base;
      c.yaw = c.o.yaw ?? this._ahead(c.pos, route);
    }
  }
  _ahead(p, route) {
    let k = -1;
    let best = 20;
    route.forEach((w, i) => {
      const d = Math.hypot(w.x - p.x, w.z - p.z);
      if (d < best) {
        best = d;
        k = i;
      }
    });
    const next = k < 0 ? null : route.slice(k + 1).find((w) => Math.hypot(w.x - p.x, w.z - p.z) > 6);
    return next ? Math.atan2(p.x - next.x, p.z - next.z) : null;
  }
  /** p가 들어 있는 구역(겹치면 가운데에 더 가까운 쪽). slack: 반지름을 이만큼 늘려 찾는다 */
  _zoneAt(p, slack = 1) {
    let best = null;
    for (const z of this.zones) {
      if (z.y != null && Math.abs(p.y - z.y) > (z.dy ?? 14)) continue;
      const d = Math.hypot(p.x - z.x, p.z - z.z) / z.r;
      if (d < slack && (!best || d < best.d)) best = { z, d };
    }
    return best?.z ?? null;
  }
  _zones(p) {
    const z = this._zoneAt(p);
    if (!z || z === this.zone) return;
    this.zone = z;
    const first = !z.seen;
    z.seen = true;
    // 도는 기구가 구역 경계를 넘나들 때 같은 알림이 깜빡이지 않게, 처음 온 곳만 알린다
    if (first || !this.game.player.mounted) this.game.ui?.zone?.(z, first);
    if (!first) return;
    this.game.audio.sfx('zone');
    this.game.addScore(50);
  }
  /**
   * 길이나 별을 여는 데 쓰는 물건(별 전등, 추억 섬…)을 해냈다고 적는다. 할 일이 있으면 progress()보다 먼저 부른다.
   * 다시 들어왔을 때 할 일이 있으면 b.resumed(), 없으면 b.did()로 이어 간다. key는 월드 안에서 겹치지 않는 글자.
   * 'plot:'으로 시작하면 월드를 깰 때 지워져서, 다음에는 처음부터 새로 논다
   */
  remember(key) {
    const list = (this.game.save.world(this.def.id).woke ??= []);
    if (list.includes(key)) return;
    list.push(key);
    this.game.save.write();
  }
  /** 할 일 진행. 이미 끝났거나 없는 id면 무시 */
  progress(id, n = 1) {
    const q = this.quests.find((v) => v.id === id);
    if (!q || q.done) return;
    q.n = Math.min(q.need, q.n + n);
    q.done = q.n >= q.need;
    this.game.onQuest(q);
  }

  // ── 엔티티 ────────────────────────────────────────────
  addEntity(e) {
    this.entities.push(e);
    if (e.reacts) this.reactors.push(e);
  }
  /** 신호 전달: link id가 같은 Door 등 signal()을 가진 엔티티로 */
  signal(id, game) {
    for (const e of this.entities) if (e.id === id && e.signal) e.signal(game);
  }
  floe(x, y, z) {
    if (!this.floes.add(x, y, z)) return;
    this.game.audio.sfx('floe');
    this.game.particles.burst({
      pos: _v.set(x, y + 0.1, z),
      color: 0xe8fbff,
      count: 4,
      speed: 2.5,
      size: 0.1,
      radius: 0.7,
    });
  }
  /** 벽 너머의 장치는 조준하지 않는다 */
  _sees(from, e, d) {
    _a.copy(from);
    _a.y += 0.4;
    const h = this.physics.raycast(_a, _b.subVectors(e.aim, _a).normalize(), d, { staticOnly: true });
    return !h || h.distance > d - (e.reach ?? 1.2) - 0.9;
  }
  /** 슬라임이 바라보는 쪽에서 가장 그럴듯한 반응 대상 */
  _aimAt(pl, fx, fz) {
    const el = pl.element;
    const far = el ? 17 : 3.2;
    let best = null;
    let score = Infinity;
    for (const e of this.reactors) {
      if (!e.active || !e.reacts.includes(el ?? 'bump')) continue;
      _v.subVectors(e.aim, pl.pos);
      const d = _v.length();
      if (d > far) continue;
      const dot = (_v.x * fx + _v.z * fz) / (Math.hypot(_v.x, _v.z) || 1);
      if (dot < 0.25 && d > 3) continue;
      if (el && !this._sees(pl.pos, e, d)) continue;
      const s = d * (1.6 - dot);
      if (s < score) {
        score = s;
        best = e;
      }
    }
    return best;
  }
  fire(pl) {
    const fx = Math.sin(pl.facing);
    const fz = Math.cos(pl.facing);
    const el = pl.element;
    const best = this._aimAt(pl, fx, fz);
    if (!el) {
      if (!pl.mounted) {
        pl.vel.x += fx * 7;
        pl.vel.z += fz * 7;
      }
      this.game.audio.sfx('bump');
      best?.hit('bump', this.game);
      return;
    }
    this.game.audio.sfx('shoot_' + el);
    const dir = new THREE.Vector3(fx, 0.05, fz);
    if (best) {
      dir.subVectors(best.aim, pl.pos).normalize();
      if (!pl.mounted) pl.facing = Math.atan2(dir.x, dir.z);
    }
    const from = pl.pos.clone().add(new THREE.Vector3(fx * 0.6, 0.2, fz * 0.6));
    new Shot(this, el, from, dir, best);
  }

  // ── 시간 ─────────────────────────────────────────────
  step(dt, inp) {
    const g = this.game;
    const pl = g.player;
    this.time += dt;
    for (const e of this.entities) e.step?.(dt, g);
    this.physics.syncDynamics(pl.pos);
    pl.slip = this.slips.some((s) => s.contains(pl.pos.x, pl.pos.z) && Math.abs(pl.pos.y - pl.radius - s.y) < 1.2)
      ? 1
      : 0;
    pl.step(dt, inp);
  }
  update(dt) {
    const g = this.game;
    const t = this.time;
    if ((this.cullT -= dt) <= 0) {
      this.cullT = CULL_EVERY;
      this._cull(g.camera.cam.position);
      this._zones(g.player.pos);
    }
    for (const e of this.entities) if (!e.off) e.update?.(dt, t, g);
    for (const f of this.animated) f(dt, t, g);
    this.shots = this.shots.filter((s) => s.update(dt, t, g));
    this.updateLight(g.player.pos);
  }
  updateLight(p) {
    const { sun, span } = this.lights;
    const d = U.uSunDir.value;
    const tx = ((span * 2) / sun.shadow.mapSize.x) * 4; // 텍셀 스냅으로 그림자 떨림 방지
    const x = Math.round(p.x / tx) * tx;
    const y = Math.round(p.y / tx) * tx;
    const z = Math.round(p.z / tx) * tx;
    sun.target.position.set(x, y, z);
    sun.position.set(x + d.x * 80, y + d.y * 80, z + d.z * 80);
    sun.target.updateMatrixWorld();
  }
  dispose() {
    for (const c of this.bits) c.detail?.whole();
    for (const g of this.shared) g.dispose(); // 친구 슬라임은 아래에서 먼저 장면을 떠난다
    for (const e of this.entities) e.m?.dispose?.();
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.isInstancedMesh) o.dispose();
      if (o.material?.isShaderMaterial || o.isSprite) o.material.dispose();
      o.material?.map?.dispose(); // 월드가 직접 그린 그림. 함께 쓰는 것이면 다시 올라간다
    });
    this.lights.sun.dispose();
    this.physics.dispose();
  }
}
