// 넓은 바닥에 결을 입힌다(사막과 설원이 함께 쓴다). 지형 삼각형은 그대로 두고, 자국 지도 한 장과 셰이더로 그리므로
// 드로우콜도 삼각형도 늘지 않는다. 자국 지도의 색: 빨강 = 물건 밑 그늘, 초록 = 발자국·썰매 자국, 파랑 = 다져진 길.
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { patch } from '../../gfx/materials.js';

const TILE = 96; // 땅을 묶는 칸(m). 화면 밖 칸은 통째로 건너뛴다

export const NOISE = /* glsl */ `
uniform sampler2D uMarks; uniform vec4 uBox;
float fHash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float fNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(fHash(i), fHash(i + vec2(1., 0.)), f.x), mix(fHash(i + vec2(0., 1.)), fHash(i + vec2(1., 1.)), f.x), f.y);
}
vec3 fMarks(vec2 p) { return texture2D(uMarks, (p - uBox.xy) / uBox.zw).rgb; }`;

export class Floor {
  /** o:{x0,z0,w,d(지도가 덮는 땅), px(지도 한 변의 화소)} */
  constructor(b, o) {
    this.b = b;
    this.o = { px: 1536, ...o };
    const { px, w, d } = this.o;
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = px;
    const g = (this.g = this.canvas.getContext('2d'));
    g.fillStyle = '#000';
    g.fillRect(0, 0, px, px);
    g.scale(px / w, px / d);
    g.translate(-this.o.x0, -this.o.z0);
    g.lineCap = g.lineJoin = 'round';
    g.globalCompositeOperation = 'lighten';
  }
  /** b.terrain 이 만든 조각을 일반 묶음 대신 이 바닥이 맡는다(부딪힘은 그대로 등록된다) */
  terrain(o) {
    const list = (this.list = []);
    this.b._bucket = (geo) => list.push(geo);
    const T = this.b.terrain(o);
    delete this.b._bucket;
    this.cast = o.cast ?? true;
    return T;
  }
  // ───────────── 자국 그리기 (월드 좌표, m) ─────────────
  /** 가장자리가 부드럽게 풀리는 길 */
  road(pts, w, soft = 2.2) {
    const { g } = this;
    const n = 7;
    for (let i = 1; i <= n; i++) {
      g.strokeStyle = `rgb(0,0,${Math.round((i / n) * 255)})`;
      g.lineWidth = Math.max(0.3, w + soft * (1 - (2 * i) / n));
      g.beginPath();
      pts.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
      g.stroke();
    }
  }
  yard(x, z, r, soft = 2.2) {
    const { g } = this;
    const grad = g.createRadialGradient(x, z, Math.max(0, r - soft), x, z, r + soft);
    grad.addColorStop(0, 'rgb(0,0,255)');
    grad.addColorStop(1, 'rgb(0,0,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(x, z, r + soft, 0, Math.PI * 2);
    g.fill();
  }
  /** 자국 한 줄. k: 진하기 0..1 */
  line(pts, w = 0.3, k = 0.8) {
    const { g } = this;
    g.strokeStyle = `rgb(0,${Math.round(k * 255)},0)`;
    g.lineWidth = w;
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.stroke();
  }
  /** 자국 한 점(타원) */
  dot(x, z, rx, rz = rx, ry = 0, k = 0.9) {
    const { g } = this;
    g.fillStyle = `rgb(0,${Math.round(k * 255)},0)`;
    g.beginPath();
    g.ellipse(x, z, rx, rz, -ry, 0, Math.PI * 2);
    g.fill();
  }
  /** pts 를 따라 step 간격으로 fn(x, z, ry, i, dx, dz) */
  walk(pts, step, fn) {
    let left = 0;
    let n = 0;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1];
      const dx = pts[i][0] - ax;
      const dz = pts[i][1] - az;
      const len = Math.hypot(dx, dz) || 1;
      let at = left;
      for (; at < len; at += step) fn(ax + (dx * at) / len, az + (dz * at) / len, Math.atan2(dx, dz), n++, dx / len, dz / len);
      left = at - len;
    }
  }
  /** 물건 밑의 부드러운 그늘. k: 진하기 */
  shade(x, z, rx, rz = rx, k = 0.6) {
    const { g } = this;
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.translate(x, z);
    g.scale(rx, rz);
    const grad = g.createRadialGradient(0, 0, 0.3, 0, 0, 1);
    grad.addColorStop(0, `rgb(${Math.round(k * 255)},0,0)`);
    grad.addColorStop(1, 'rgb(0,0,0)');
    g.fillStyle = grad;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  }
  /** 지금까지 놓인 물건들의 밑그늘을 한꺼번에 깐다. 해의 반대쪽으로 조금 길다 */
  shadeProps(sun, k = 0.55) {
    let n = 0;
    for (const [key, list] of this.b.buckets) {
      if (!/^(std|foliage)\|/.test(key)) continue;
      for (const geo of list) {
        const { min, max } = geo.boundingBox;
        const [x, z] = [(min.x + max.x) / 2, (min.z + max.z) / 2];
        const [w, d, h] = [max.x - min.x, max.z - min.z, max.y - min.y];
        if (h < 0.7 || Math.max(w, d) > 30 || Math.max(w, d) < 0.6) continue;
        const y = this.b.heightAt(x, z);
        if (y == null || min.y > y + 0.9 || max.y < y + 0.5) continue;
        const push = Math.min(2.4, h * 0.16);
        this.shade(x - sun[0] * push, z - sun[2] * push, w * 0.5 + 0.7 + push * 0.6, d * 0.5 + 0.7 + push * 0.6, k);
        n++;
      }
    }
    return n;
  }
  // ───────────── 마무리 ─────────────
  /** o:{key, pars(GLSL 함수·유니폼), main(diffuseColor 를 바꾸는 GLSL), uniforms} */
  finish(o) {
    const { x0, z0, w, d } = this.o;
    const { level, scene } = this.b;
    const tex = new THREE.CanvasTexture(this.canvas);
    tex.flipY = false;
    tex.colorSpace = THREE.NoColorSpace;
    tex.anisotropy = 4;
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    mat.userData.uniforms = { uMarks: { value: tex }, uBox: { value: new THREE.Vector4(x0, z0, w, d) }, ...o.uniforms };
    patch(mat, {
      key: o.key,
      onShader: (sh) => {
        sh.fragmentShader = sh.fragmentShader
          .replace('void main() {', `${NOISE}\n${o.pars ?? ''}\nvoid main() {`)
          .replace('#include <color_fragment>', `#include <color_fragment>\n{ ${o.main} }`);
      },
    });
    const tiles = new Map();
    for (const geo of this.list) {
      const { min, max } = geo.boundingBox;
      const key = [(min.x + max.x) / 2, (min.z + max.z) / 2].map((v) => Math.floor(v / TILE)).join();
      tiles.set(key, [...(tiles.get(key) ?? []), geo]);
    }
    for (const list of tiles.values()) {
      const m = new THREE.Mesh(LP.merge(list), mat);
      m.castShadow = this.cast;
      m.receiveShadow = true;
      m.userData.whole = true;
      scene.add(m);
    }
    // 월드를 떠날 때 지도 그림을 돌려준다
    level.entities.push({ update() {}, m: { dispose: () => (tex.dispose(), mat.dispose()) } });
    this.list = null;
  }
}
