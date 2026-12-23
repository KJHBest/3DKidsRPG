// (임시 구현 — 캐릭터 담당이 교체) 타이틀/꾸미기 화면용 무대
import * as THREE from 'three';
import { SlimeModel } from './SlimeModel.js';
export class Stage {
  constructor(game) { this.game = game; this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x9fd8ff); this.camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 500); this.camera.position.set(0, 1.6, 4.5); this.camera.lookAt(0, 0.6, 0); this.scene.add(new THREE.HemisphereLight(0xffffff, 0x8899cc, 3)); this.model = new SlimeModel(); this.scene.add(this.model.group); }
  setMode(mode) { this.mode = mode; } // 'title' | 'shop'
  setOutfit(o) { this.model.setOutfit(o); }
  rotate(dx) { this.model.group.rotation.y += dx * 0.01; }
  update(dt) { this.model.update(dt, { speed: 0, vy: 0, onGround: true, element: null, state: 'play' }); }
}
