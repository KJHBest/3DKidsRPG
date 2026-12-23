// 월드 지도의 3D 배경: 일곱 섬을 잇는 무지개 길과, 길 옆에 언제나 열려 있는 놀이공원 섬. 섬은 화면 픽셀 좌표로 배치하므로
// DOM 버튼(MapScreen)과 언제나 정확히 겹친다.
import * as THREE from 'three';
import * as LP from '../gfx/lowpoly.js';
import { U, getMat } from '../gfx/materials.js';
import { applyThemeUniforms, makeLights } from '../world/Level.js';
import { SlimeModel } from '../player/SlimeModel.js';

const FOV = 26,
  DIST = 42,
  TILT = 0.42; // 내려다보는 각도(라디안)
const FWD = new THREE.Vector3(0, -Math.sin(TILT), -Math.cos(TILT)),
  UPV = new THREE.Vector3(0, Math.cos(TILT), -Math.sin(TILT));
const THEME = {
  sun: { dir: [-0.45, 0.72, 0.55], color: 0xfff0d2, intensity: 2.7 },
  hemi: { sky: 0xd4e6ff, ground: 0xb79ad0, intensity: 1.45 },
  fog: { color: 0xbcd3fb, near: 5000, far: 9000, height: [-900, 1, 0] },
  rim: { color: 0xfff0f6, strength: 0.4 },
};
const _p = new THREE.Vector3(),
  _q = new THREE.Vector3();

/** 화면 전체 하늘: 아래는 분홍 새벽, 위로 갈수록 별이 뜨는 보라 하늘 */
function backdrop() {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uT: U.uTime,
        uAsp: { value: 1 },
        a: { value: new THREE.Color(0xffd9e4) },
        b: { value: new THREE.Color(0x9fd4ff) },
        c: { value: new THREE.Color(0x6f8df0) },
        d: { value: new THREE.Color(0x5a4cc0) },
      },
      vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 1., 1.); }',
      fragmentShader: `varying vec2 v; uniform vec3 a, b, c, d; uniform float uT, uAsp;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){ float y = v.y; vec3 o = mix(a, b, smoothstep(0., .42, y)); o = mix(o, c, smoothstep(.4, .82, y)); o = mix(o, d, smoothstep(.78, 1.12, y));
        vec2 g = v * vec2(uAsp, 1.) * 26., i = floor(g), f = fract(g) - .5 - (vec2(h(i), h(i + 7.)) - .5) * .6; float s = step(.8, h(i + 3.)) * smoothstep(.09, .0, abs(f.x) + abs(f.y)) * (.5 + .5 * sin(uT * 2. + h(i) * 40.));
        gl_FragColor = vec4(o + s * smoothstep(.55, 1., y) * .9, 1.); }`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = -100;
  return m;
}
/** 무지개 길. uDone 번째 섬까지는 일곱 빛깔, 그 뒤는 빛을 잃은 흐린 점선 */
function roadMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    uniforms: { uT: U.uTime, uDone: { value: 0 } },
    vertexShader:
      'attribute vec2 aR; varying vec2 r; void main(){ r = aR; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 r; uniform float uT, uDone;
      vec3 band(float i){ return .62 + .38 * cos(6.2831 * (.78 - i / 6. * .8 + vec3(0., .67, .33))); }
      void main(){ float w = abs(r.y * 2. - 1.), edge = smoothstep(1., .93, w), i = floor(clamp(r.y, 0., .999) * 7.);
        float lit = smoothstep(.02, -.02, r.x - uDone), shine = smoothstep(.86, 1., sin(r.x * 5. - uT * 2.2)) * .22;
        vec3 on = mix(vec3(1.), band(i), step(w, .86)) * 1.02 + shine; float dash = smoothstep(.0, .08, abs(fract(r.x * 5.) - .5) - .2);
        gl_FragColor = vec4(mix(vec3(.93, .92, 1.), on, lit), edge * mix(dash * .8 * step(w, .55), .96, lit)); }`,
  });
}

const plainIsland = (color) => {
  const g = new THREE.Group();
  const geo = [
    LP.cyl(2.3, 2.4, 0.4, 9, color).translate(0, -0.4, 0),
    LP.cone(2.3, 2.2, 9, 0x9a7ab0).rotateX(Math.PI).translate(0, -0.35, 0),
  ];
  g.add(new THREE.Mesh(LP.merge(geo), getMat('std')));
  return g;
};
/** 무대에 놀이공원 섬이 없을 때 쓰는 작은 놀이공원: 돌아가는 관람차와 줄무늬 천막 */
function parkIsland() {
  const g = plainIsland(0x8fe0a8);
  const TAU = Math.PI * 2;
  const props = [
    LP.place(LP.cyl(0.85, 0.85, 0.75, 10, 0xfff3dc), { x: -1.15, z: 0.35 }),
    LP.place(LP.cone(1.05, 0.95, 10, 0xff5d8a), { x: -1.15, y: 0.72, z: 0.35 }),
    LP.place(LP.ico(0.16, 0, 0xffcf33), { x: -1.15, y: 1.72, z: 0.35 }),
    LP.place(LP.box(0.16, 2.3, 0.16, 0xc8bff0), { x: 0.45, z: -0.5, rz: 0.24 }),
    LP.place(LP.box(0.16, 2.3, 0.16, 0xc8bff0), { x: 1.55, z: -0.5, rz: -0.24 }),
    LP.place(LP.bush({ r: 0.35, seed: 4 }), { x: 1.5, z: 0.7 }),
  ];
  g.add(new THREE.Mesh(LP.merge(props), getMat('std')));
  const wheel = [LP.torus(1.35, 0.08, 5, 18, 0xff8fc0), LP.ico(0.24, 0, 0xffcf33)];
  const colors = [0xff5d7a, 0xffb93a, 0xffe27a, 0x5fd67c, 0x4fa8ff, 0xa47bf5];
  colors.forEach((c, i) => {
    const a = (i / colors.length) * TAU;
    wheel.push(LP.place(LP.box(0.07, 1.35, 0.07, 0xffffff), { rz: a }));
    wheel.push(LP.place(LP.ico(0.3, 0, c), { x: -Math.sin(a) * 1.35, y: Math.cos(a) * 1.35 }));
  });
  const m = new THREE.Mesh(LP.merge(wheel), getMat('std'));
  m.position.set(1, 2.15, -0.4);
  m.userData.spin = 'z';
  g.add(m);
  return g;
}

export class MapScene {
  constructor(game) {
    this.game = game;
    this.scene = new THREE.Scene();
    /** 무지개 길이 지나는 월드 번호들 (언제나 열린 놀이공원은 길 옆에 떠 있다) */
    this.path = game.WORLDS.map((w, i) => (w.free ? -1 : i)).filter((i) => i >= 0);
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200);
    this.t = 0;
    this.selected = 0;
    this.route = [];
    this.camera.position.copy(FWD).multiplyScalar(-DIST);
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(0, 0, 0);
    makeLights(THEME, this.scene, 256, 8).sun.castShadow = false;
    this.back = backdrop();
    this.scene.add(this.back);
    this._clouds();
    this.islands = this._cloneIslands();
    this.spots = game.WORLDS.map(() => ({ pos: new THREE.Vector3(), s: 1, k: 1 }));
    this.gloom = game.WORLDS.map((_, i) => this._gloom(i)); // 잠긴 섬을 덮은 먹구름
    this.road = new THREE.Mesh(new THREE.BufferGeometry(), roadMaterial());
    this.road.renderOrder = -10;
    this.road.frustumCulled = false;
    this.scene.add(this.road);
    this.hero = new SlimeModel();
    this.scene.add(this.hero.group);
    this.heroAt = 0;
    this.heroY = 0;
    this.heroV = 0;
    this.ry = 0;
  }
  /** 무대(Stage)에 떠 있는 미니 섬을 복제한다(stage.islands = {id: Group}). 못 찾으면 단순한 섬으로 대신한다 */
  _cloneIslands() {
    const stage = this.game.stage;
    const old = stage.scene.children.filter(
      (c) => c.isGroup && c.position.z < -12 && c.children[0]?.isMesh && c.scale.x !== 1,
    );
    return this.game.WORLDS.map((w, i) => {
      const src =
        stage.islands?.[w.id] ?? (old.length === this.path.length ? old[this.path.indexOf(i)] : null);
      const g = src ? this._copyIsland(src, w.id) : w.free ? parkIsland() : plainIsland(w.color);
      this.scene.add(g);
      return g;
    });
  }
  _copyIsland(src, id) {
    const g = new THREE.Group();
    for (const m of src.children) {
      const moving = m.position.lengthSq() > 0;
      if (id === 'volcano' && moving) continue; // 화산 연기는 복제하지 않는다
      const c = m.clone();
      c.castShadow = false;
      if (moving && !(id === 'park' && m.position.x !== 0 && m.position.y < 1))
        c.userData.spin = m.userData.spin ?? (id === 'sky' ? 'y' : 'z');
      g.add(c);
    }
    return g;
  }
  _gloom(i) {
    const g = new THREE.Group(),
      geo = (this._gloomGeo ??= [1, 2].map((s) =>
        LP.cloud({ s: 1.15, seed: s + 4, color: 0xa79fd0, bottom: 0x6a62a0, n: 5 }).scale(0.62, 0.8, 0.7),
      ));
    [
      [-0.8, 0.45, 1.7, 0],
      [0.9, 0.9, 1.3, 1],
      [-0.1, 1.9, 0.5, 0],
    ].forEach(([x, y, z, k], j) => {
      const m = new THREE.Mesh(geo[k], getMat('softglow'));
      m.position.set(x, y, z);
      m.rotation.y = i + j * 2;
      m.userData.x = x;
      g.add(m);
    });
    this.scene.add(g);
    return g;
  }
  _clouds() {
    const R = LP.rng(8),
      geo = [1, 2, 3].map((s) => LP.cloud({ s: 1.4, seed: s, color: 0xffffff, bottom: 0xc6c4f4, n: 6 }));
    this.clouds = Array.from({ length: 12 }, (_, i) => {
      const m = new THREE.Mesh(geo[i % 3], getMat('softglow'));
      m.userData = { u: R(), v: (i / 12) * 1.1 - 0.05, sp: R.range(0.004, 0.012), z: R.range(6, 12) };
      m.scale.setScalar(R.range(0.7, 1.7));
      this.scene.add(m);
      return m;
    });
  }
  /** 화면 픽셀 → 카메라를 마주보는 평면 위의 월드 좌표 */
  _world(px, py, out, depth = 0) {
    const k = this.wpp;
    out.set((px - innerWidth / 2) * k, 0, 0).addScaledVector(UPV, (innerHeight / 2 - py) * k);
    return depth ? out.addScaledVector(FWD, depth) : out;
  }
  /** spots: [{x,y,size}] 섬 중심과 지름(px). road: 섬 크기 대비 길 폭, sag: 길이 위로 휘는 정도 */
  layout(spots, { road = 0.15, sag = 0.12 } = {}) {
    this.wpp = (2 * DIST * Math.tan((FOV * Math.PI) / 360)) / innerHeight;
    this.back.material.uniforms.uAsp.value = innerWidth / innerHeight;
    spots.forEach((s, i) => {
      const q = this.spots[i];
      this._world(s.x, s.y, q.pos);
      q.s = (s.size * this.wpp) / 5;
    });
    this._buildRoad(spots, road, sag);
    this.placeHero(this.selected);
  }
  _buildRoad(spots, road, bend) {
    const pts = this.path
        .map((k) => spots[k])
        .map((s) => this._world(s.x, s.y + s.size * 0.1, new THREE.Vector3(), 3)),
      curve = (this.curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal')),
      N = 26,
      n = (pts.length - 1) * N,
      w = spots[0].size * this.wpp * road,
      v = [],
      r = [],
      ix = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      curve.getPoint(t, _p);
      curve.getTangent(t, _q);
      const side = _q.cross(FWD).normalize(),
        sag = Math.sin(((i % N) / N) * Math.PI) * spots[0].size * this.wpp * bend;
      _p.addScaledVector(UPV, sag);
      v.push(
        _p.x - side.x * w,
        _p.y - side.y * w,
        _p.z - side.z * w,
        _p.x + side.x * w,
        _p.y + side.y * w,
        _p.z + side.z * w,
      );
      r.push(i / N, 0, i / N, 1);
      if (i < n) {
        const a = i * 2;
        ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    this.road.geometry.dispose();
    const g = (this.road.geometry = new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.setAttribute('aR', new THREE.Float32BufferAttribute(r, 2));
    g.setIndex(ix);
  }
  /** 화면에 올린다. Game.toMap()이 무대를 켠 직후 호출 */
  show(selected, open) {
    const g = this.game;
    open ??= this.path.filter((i) => g.isUnlocked(g.WORLDS[i].id)).length - 1;
    applyThemeUniforms(THEME);
    U.uPlayer.value.set(0, -999, 0);
    g.renderer.setView(this.scene, this.camera);
    g.renderer.setGrade({
      exposure: 1.02,
      saturation: 1.06,
      contrast: 1.03,
      vignette: 0.16,
      bloom: 0.22,
      bloomThreshold: 1.1,
    });
    this.open = open;
    this.parade = false;
    this.gloom.forEach((c, i) => {
      c.visible = this.path.indexOf(i) > this.open;
    });
    this.road.material.uniforms.uDone.value = this.open;
    this.hero.setOutfit({ ...g.save.data.outfit, trail: null });
    this.selected = selected;
    this.placeHero(selected);
  }
  /** 엔딩: 슬라임이 첫 섬부터 별나라까지 뛰어가는 자리마다 무지개에 빛이 돌아온다 */
  startParade() {
    this.show(this.path[0], this.path.length - 1);
    this.parade = true;
    this.road.material.uniforms.uDone.value = 0;
    this.wait = 1;
  }
  _parade(dt) {
    if (this.wait > 0 && (this.wait -= dt) <= 0) this.select(this.path[this.open]);
    const at = this.path.indexOf(this.heroAt);
    this.road.material.uniforms.uDone.value = at + (this.move ?? 0) + (at === this.open ? 0.1 : 0);
  }
  /** 섬 위에서 슬라임이 서는 앞마당 */
  _stand(i, out) {
    const q = this.spots[i];
    return out.copy(q.pos).add(_q.set(0, 0.06, 1.62).multiplyScalar(q.s * q.k));
  }
  placeHero(i) {
    this.route = [];
    this.heroAt = i;
  }
  /** 고른 섬으로 무지개를 타고 통통 뛰어간다. 잠긴 섬이면 제자리에서 바라본다 */
  select(i) {
    this.selected = i;
    const from = this.route.at(-1) ?? this.heroAt;
    const p1 = Math.min(this.path.indexOf(i), this.open);
    const to = p1 < 0 ? i : this.path[p1];
    if (to === from) {
      this._hop(4);
      return;
    }
    const p0 = this.path.indexOf(from);
    // 놀이공원은 길에 있지 않으니 한 번에 풀쩍 날아간다
    if (p0 < 0 || p1 < 0) this.route.push(to);
    else for (let k = p0; k !== p1; ) this.route.push(this.path[(k += Math.sign(p1 - k))]);
  }
  _hop(v) {
    if (this.heroY <= 0) {
      this.heroV = v;
      this.hero.jump(1);
    }
  }
  update(dt) {
    dt = Math.min(dt, 0.05);
    this.t += dt;
    const t = this.t;
    this.spots.forEach((q, i) => {
      const on = i === this.selected;
      q.k += ((on ? 1.14 : 1) - q.k) * Math.min(1, dt * 9);
      const g = this.islands[i],
        y = Math.sin(t * 0.9 + i * 1.7) * 0.12;
      g.position.copy(q.pos);
      g.position.y += y * q.s;
      g.scale.setScalar(q.s * q.k);
      g.rotation.y = Math.sin(t * 0.3 + i) * 0.18 + (on ? Math.sin(t * 1.2) * 0.1 : 0);
      for (const c of g.children) if (c.userData.spin) c.rotation[c.userData.spin] += dt * 1.1;
      const c = this.gloom[i];
      if (c.visible) {
        c.position.copy(g.position);
        c.scale.copy(g.scale);
        for (const m of c.children)
          m.position.x = m.userData.x + Math.sin(t * 0.7 + m.userData.x * 5 + i) * 0.18;
      }
    });
    const H = innerHeight,
      W = innerWidth;
    for (const m of this.clouds) {
      const o = m.userData;
      o.u = (o.u + dt * o.sp) % 1;
      this._world((o.u * 1.3 - 0.15) * W, (1 - o.v) * H, m.position, o.z);
    }
    this._hero(dt);
    if (this.parade) this._parade(dt);
  }
  _hero(dt) {
    const h = this.hero,
      g = h.group;
    let speed = 0,
      want = 0.25;
    if (this.route.length) {
      // 섬 사이를 이동 중
      const to = this.route[0],
        s0 = this._stand(this.heroAt, new THREE.Vector3()),
        s1 = this._stand(to, _p);
      this.move = Math.min(
        1,
        (this.move ?? 0) + dt * (this.parade ? 1.5 : Math.min(5, 1.7 * this.route.length)),
      );
      const k = this.move;
      g.position.lerpVectors(s0, s1, k);
      const leap = this.path.includes(to) && this.path.includes(this.heroAt) ? 1.5 : 3;
      g.position.y += Math.sin(k * Math.PI) * leap * this.spots[0].s;
      speed = 6;
      want = Math.atan2(s1.x - s0.x, 1.4 + (s1.z - s0.z) * 0.2);
      if (k >= 1) {
        this.route.shift();
        this.heroAt = to;
        this.move = 0;
        h.land(0.5);
        if (!this.route.length) {
          this._hop(3.5);
          h.emote('happy');
        }
      }
    } else {
      this.move = 0;
      this._stand(this.heroAt, g.position);
      if (this.heroY > 0 || this.heroV > 0) {
        this.heroV -= 14 * dt;
        this.heroY += this.heroV * dt;
        if (this.heroY <= 0) {
          this.heroY = this.heroV = 0;
          h.land(0.35);
        }
      }
      g.position.y += this.heroY * 0.6 * this.spots[0].s;
      if (Math.random() < dt * 0.35) this._hop(3);
    }
    this.ry += (want - this.ry) * Math.min(1, dt * 9);
    g.rotation.y = this.ry;
    g.scale.setScalar(this.spots[this.heroAt].s * 1.25);
    h.update(dt, { speed, vy: this.heroV, onGround: this.heroY <= 0, element: null, state: 'play' });
  }
}
