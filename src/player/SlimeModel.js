// (임시 구현 — 캐릭터 담당이 교체) 공개 API만 고정
import * as THREE from 'three';
import * as LP from '../gfx/lowpoly.js';
import { patch } from '../gfx/materials.js';
const EL = { fire: 0xff6a2b, water: 0x2f9bff, ice: 0xa8f0ff };
export class SlimeModel {
  constructor(o = {}) { this.group = new THREE.Group(); this.mat = patch(new THREE.MeshLambertMaterial({ color: 0x5fe8b0, flatShading: true })); this.body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 3).scale(1, 0.85, 1).translate(0, 0.52, 0), this.mat); this.body.castShadow = true; this.group.add(this.body); const e = new THREE.Mesh(LP.merge([-1, 1].map((s) => LP.ico(0.1, 1, 0x1c1c3a).translate(s * 0.2, 0.62, 0.52))), new THREE.MeshBasicMaterial({ vertexColors: true })); this.body.add(e); this.s = 0; this.v = 0; }
  setElement(el) { this.mat.color.set(EL[el] ?? 0x5fe8b0); }
  setOutfit() {} emote() {} attack() { this.v = 5; } setBubble() {}
  jump() { this.v = 7; } land(k) { this.v = -8 * k; }
  update(dt, st) { this.v += (-this.s * 180 - this.v * 11) * dt; this.s += this.v * dt; this.body.scale.set(1 - this.s * 0.4, 1 + this.s, 1 - this.s * 0.4); }
}
