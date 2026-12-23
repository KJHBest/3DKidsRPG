// 꾸미기 썸네일: 작은 WebGLRenderer 하나로 실제 3D 모델을 프레임당 1개씩 그려 이미지로 캐시한다.
// WebGL을 하나 더 못 여는 기기에서는 조용히 포기하고 상점이 아이콘을 그대로 보여준다.
import * as THREE from 'three';
import { SlimeModel } from '../player/SlimeModel.js';
import { U } from '../gfx/materials.js';

const SIZE = 176;
/** 부위별 촬영 구도 [좌우 각도, 카메라 높이, 거리, 바라볼 높이] */
const SHOT = {
  color: [0.35, 0.95, 3.6, 0.52],
  hat: [0.42, 1.35, 4.3, 0.8],
  wings: [0.45, 1.3, 5.3, 0.7],
  face: [0.16, 0.8, 3.3, 0.46],
  back: [2.55, 1.2, 4.2, 0.55],
  trail: [0.7, 1.4, 5.4, 0.5],
};

export class Thumbs {
  constructor() {
    this.cache = new Map();
    this.queue = [];
    this.failed = false;
  }
  /** 요청 순서대로 그린다. done(dataURL) */
  get(cat, item, done) {
    const key = `${cat}:${item.id}`,
      hit = this.cache.get(key);
    if (hit) done(hit);
    else if (!this.failed) this.queue.push({ key, cat, item, done });
  }
  /** 탭을 바꾸면 기다리던 것은 취소 */
  clear() {
    this.queue.length = 0;
  }
  _open() {
    const gl = (this.gl = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
    }));
    gl.setSize(SIZE, SIZE, false);
    gl.setClearColor(0, 0);
    this.scene = new THREE.Scene();
    this.scene.add(new THREE.HemisphereLight(0xeaf2ff, 0xc9a8d8, 1.7));
    const sun = new THREE.DirectionalLight(0xfff2da, 2.6);
    sun.position.set(-3, 6, 5);
    this.scene.add(sun);
    this.camera = new THREE.PerspectiveCamera(24, 1, 0.1, 60);
    this.model = new SlimeModel();
    this.scene.add(this.model.group);
  }
  /** 매 프레임 1개 */
  step() {
    const job = this.queue.shift();
    if (!job) {
      if (this.gl && ++this.idle > 240) this.close();
      return;
    }
    this.idle = 0;
    if (this.cache.has(job.key)) return job.done(this.cache.get(job.key));
    const fog = U.uFogRange.value.clone(),
      rim = U.uRim.value;
    U.uFogRange.value.set(900, 999); // 공유 유니폼을 잠깐 빌렸다 돌려준다
    try {
      if (!this.gl) this._open();
      const url = this._draw(job.cat, job.item);
      this.cache.set(job.key, url);
      job.done(url);
    } catch (e) {
      console.warn('썸네일 생략:', e.message);
      this.failed = true;
      this.queue.length = 0;
      this.close();
    }
    U.uFogRange.value.copy(fog);
    U.uRim.value = rim;
  }
  _draw(cat, item) {
    const m = this.model,
      g = m.group,
      [yaw, h, dist, look] = SHOT[cat],
      n = cat === 'trail' ? 44 : 14;
    m.setOutfit(cat === 'color' ? { color: item.id } : { color: 'mint', [cat]: item.id });
    // 한 프레임에 몰아서 움직이므로 졸거나 깜빡이지 않게 고정
    m.emo = null;
    m.blinkT = 99;
    m.blink = 0;
    g.rotation.y = yaw;
    for (let i = 0; i < n; i++) {
      m.idle = 0;
      if (cat === 'trail') g.position.set(-2.2 + (i / n) * 2.5, 0, -1.6 + (i / n) * 1.6);
      else g.position.set(0, 0, 0);
      m.update(1 / 30, {
        speed: 0,
        vy: 0,
        onGround: true,
        element: null,
        state: 'play',
        preview: cat === 'trail',
      });
    }
    this.camera.position.set(0, h, dist);
    this.camera.lookAt(cat === 'trail' ? -0.38 : 0, look, 0);
    this.gl.render(this.scene, this.camera);
    return this.gl.domElement.toDataURL('image/png');
  }
  close() {
    this.model?.setOutfit({});
    this.gl?.dispose();
    this.gl?.forceContextLoss?.();
    this.gl = null;
  }
}
