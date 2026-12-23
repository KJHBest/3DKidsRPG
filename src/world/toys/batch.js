// 소품 전용 묶음 렌더링. 상자·종·버섯처럼 서로 다른 모양이라도 재질이 같으면 드로우콜 하나로 그린다.
// (three의 BatchedMesh. 소품을 100개 놓아도 드로우콜은 재질 수만큼만 는다)
import * as THREE from 'three';
import { U, FOG_PARS, patch, makeFlame } from '../../gfx/materials.js';

const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);
const WHITE = new THREE.Color(1, 1, 1);

/** 공용 patch()는 인스턴싱만 알기 때문에, 안개용 월드 좌표에 묶음 행렬을 한 번 더 곱해 준다 */
function batched(mat, o = {}) {
  return patch(mat, {
    ...o,
    key: 'toy-' + (o.key ?? 'std'),
    onShader(sh) {
      sh.vertexShader = sh.vertexShader.replace(
        'vWPos = (modelMatrix * wpF).xyz;',
        `#ifdef USE_BATCHING
          wpF = batchingMatrix * wpF;
        #endif
        vWPos = (modelMatrix * wpF).xyz;`,
      );
    },
  });
}

const lambert = (p) => new THREE.MeshLambertMaterial({ vertexColors: true, ...p });

/** 비눗방울·유리: 정면은 맑고 가장자리로 갈수록 진하다 */
const GLASS = /* glsl */ `{
  vec3 nG = inverseTransformDirection(normal, viewMatrix);
  vec3 vG = normalize(cameraPosition - vWPos);
  float e = 1. - clamp(abs(dot(nG, vG)), 0., 1.);
  vec3 iri = .55 + .45 * cos(6.2831 * (e * 1.2 + nG.y * .3 + vec3(0., .33, .67)));
  outgoingLight = mix(outgoingLight * 1.15, iri, .3 * e);
  float spot = smoothstep(.93, .97, dot(nG, normalize(vG + vec3(-.3, 1.1, .25))));
  outgoingLight = mix(outgoingLight, vec3(1.25), spot);
  diffuseColor.a = clamp(diffuseColor.a * (.3 + 1.3 * pow(e, 1.7)) + spot * .7, 0., .95);
}`;

const MAKE = {
  std: () => batched(lambert(), { key: 'std' }),
  glow: () => {
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.15, 1.15, 1.15) });
    return batched(m, { key: 'glow', rim: 0 });
  },
  glass: () =>
    batched(lambert({ transparent: true, opacity: 0.6, depthWrite: false }), { key: 'glass', rim: 1, fragment: GLASS }),
  ice: () => {
    const m = lambert({ transparent: true, opacity: 0.56, emissive: 0x2f96ea, emissiveIntensity: 0.3 });
    return batched(m, { key: 'ice', rim: 2.4 });
  },
};
const mats = {};
/** 재질은 게임 내내 공유한다(월드를 나가도 버리지 않음) */
const matOf = (key) => (mats[key] ??= MAKE[key]());

const OPTS = {
  std: { cast: true, receive: true },
  glow: {},
  glass: { sort: true, order: 4 },
  ice: { sort: true, order: 2, receive: true },
};

/** 위치·법선·색만 남긴 비인덱스 지오메트리로 맞춘다. 원본은 건드리지 않는다 */
function normalize(geo) {
  const src = geo.index ? geo.toNonIndexed() : geo;
  const out = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) {
    const a = src.attributes[k];
    if (!a) throw new Error('toy: LP.paint()로 칠한 지오메트리가 필요합니다 (' + k + ' 없음)');
    out.setAttribute(k, a);
  }
  return out;
}

export class Batch {
  constructor(scene, key) {
    this.scene = scene;
    this.key = key;
    this.mesh = null;
    this.geos = new Map();
    this.slots = [];
    this.stale = true;
  }

  _geo(geo) {
    let g = this.geos.get(geo);
    if (!g) {
      g = { src: normalize(geo), id: -1 };
      this.geos.set(geo, g);
      this.stale = true;
    }
    return g;
  }

  add(geo) {
    const slot = { geo: this._geo(geo), m: HIDDEN.clone(), on: true, color: null, id: -1 };
    this.slots.push(slot);
    this.stale = true;
    return slot;
  }

  setGeo(slot, geo) {
    slot.geo = this._geo(geo);
    if (!this.stale) this.mesh.setGeometryIdAt(slot.id, slot.geo.id);
  }

  setMatrix(slot, m) {
    slot.m.copy(m);
    if (!this.stale) this.mesh.setMatrixAt(slot.id, m);
  }

  setOn(slot, on) {
    if (slot.on === on) return;
    slot.on = on;
    if (!this.stale) this.mesh.setVisibleAt(slot.id, on);
  }

  setColor(slot, color) {
    slot.color = (slot.color ?? new THREE.Color()).copy(color);
    if (!this.stale) this.mesh.setColorAt(slot.id, slot.color);
  }

  /** 새 소품이 늘었으면 통째로 다시 만든다(보통 월드 시작 때 한 번) */
  flush() {
    if (!this.stale || !this.slots.length) return;
    this.dispose();
    let verts = 0;
    for (const g of this.geos.values()) verts += g.src.attributes.position.count;
    const o = OPTS[this.key];
    const mesh = (this.mesh = new THREE.BatchedMesh(this.slots.length, verts, 0, matOf(this.key)));
    mesh.frustumCulled = false; // 전체가 아니라 조각마다 화면 밖을 거른다
    mesh.perObjectFrustumCulled = true;
    mesh.sortObjects = !!o.sort;
    mesh.castShadow = !!o.cast;
    mesh.receiveShadow = !!o.receive;
    mesh.renderOrder = o.order ?? 0;
    for (const g of this.geos.values()) g.id = mesh.addGeometry(g.src);
    for (const s of this.slots) {
      s.id = mesh.addInstance(s.geo.id);
      mesh.setMatrixAt(s.id, s.m);
      mesh.setColorAt(s.id, s.color ?? WHITE);
      mesh.setVisibleAt(s.id, s.on);
    }
    this.scene.add(mesh);
    this.stale = false;
  }

  dispose() {
    this.mesh?.removeFromParent();
    this.mesh?.dispose();
    this.mesh = null;
    this.stale = true;
  }
}

/** 크기가 자라는 인스턴스 묶음 공통(불꽃·빛무리) */
class Pool {
  constructor(scene) {
    this.scene = scene;
    this.slots = [];
    this.mesh = null;
    this.dirty = false;
  }
  add() {
    const s = { pos: new THREE.Vector3(), size: 0, h: 1, color: new THREE.Color(1, 1, 1), a: 1, on: true };
    this.slots.push(s);
    this.dirty = true;
    return s;
  }
  flush() {
    if (!this.dirty || !this.slots.length) return;
    this.dirty = false;
    if (!this.mesh || this.cap < this.slots.length) {
      this.dispose();
      this.cap = Math.ceil(this.slots.length * 1.3) + 4;
      this.mesh = this.build(this.cap);
      this.mesh.frustumCulled = false;
      this.scene.add(this.mesh);
    }
    let n = 0;
    for (const s of this.slots) if (s.on && s.size > 0.01) this.write(n++, s);
    this.done(n);
  }
  dispose() {
    if (!this.mesh) return;
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.mesh.dispose?.();
    this.mesh = null;
  }
}

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
export class Flames extends Pool {
  build(cap) {
    const g = new THREE.ConeGeometry(0.5, 1, 6, 5, true).translate(0, 0.5, 0);
    const m = new THREE.InstancedMesh(g, makeFlame(), cap);
    m.renderOrder = 3;
    return m;
  }
  write(i, s) {
    this.mesh.setMatrixAt(i, _m.compose(s.pos, _q, _s.set(s.size, s.size * s.h, s.size)));
  }
  done(n) {
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** 빛무리: 카메라를 보는 사각형을 한 번에. (Sprite는 하나가 드로우콜 하나라 쓰지 않는다) */
export class Halos extends Pool {
  build(cap) {
    const g = new THREE.InstancedBufferGeometry();
    const quad = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0];
    g.setAttribute('position', new THREE.Float32BufferAttribute(quad, 3));
    this.aPos = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    this.aCol = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    g.setAttribute('aPos', this.aPos);
    g.setAttribute('aCol', this.aCol);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { ...U },
      vertexShader: /* glsl */ `
        attribute vec4 aPos; attribute vec4 aCol; varying vec2 vU; varying vec4 vC; varying vec3 vWPos;
        void main() {
          vU = position.xy; vC = aCol;
          vec4 v = viewMatrix * vec4(aPos.xyz, 1.); vWPos = aPos.xyz;
          v.xy += position.xy * aPos.w * .5; gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vU; varying vec4 vC; varying vec3 vWPos; ${FOG_PARS}
        void main() {
          float a = pow(max(0., 1. - length(vU)), 2.2) * vC.a;
          a *= 1. - smoothstep(uFogRange.x, uFogRange.y, distance(vWPos, cameraPosition));
          gl_FragColor = vec4(vC.rgb, a);
        }`,
    });
    const m = new THREE.Mesh(g, mat);
    m.renderOrder = 5;
    return m;
  }
  write(i, s) {
    this.aPos.setXYZW(i, s.pos.x, s.pos.y, s.pos.z, s.size);
    this.aCol.setXYZW(i, s.color.r, s.color.g, s.color.b, s.a);
  }
  done(n) {
    this.mesh.geometry.instanceCount = n;
    this.mesh.visible = n > 0;
    this.aPos.needsUpdate = true;
    this.aCol.needsUpdate = true;
  }
}
