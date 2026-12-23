// 대왕 머리 위 표시: 구름 얼굴(하트) 셋, 지금 벗겨야 할 갑옷 셋(필요한 속성 그림), 어지러울 때 '콩! 박치기'
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { ELEMENTS } from '../../../player/Player.js';
import { elementIcon, mesh } from '../../../world/entities.js';
import { HP, ARMOR, PHASES } from './rules.js';

const DIM = 0x4a4678;

/** 글자가 적힌 둥근 이름표 */
function badge(text) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const x = c.getContext('2d');
  const pill = (color, m) => {
    x.fillStyle = color;
    x.beginPath();
    x.roundRect(m, m, 512 - m * 2, 160 - m * 2, 80 - m);
    x.fill();
  };
  pill('#ffffff', 6);
  pill('#ff5f8f', 18);
  x.fillStyle = '#ffffff';
  x.font = '900 84px Jua, "Noto Sans KR", sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(text, 256, 84);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false }));
  s.renderOrder = 8;
  return s;
}
const flat = (geo) => {
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, depthTest: false, transparent: true });
  const m = mesh(geo, mat, false);
  m.renderOrder = 7;
  return m;
};
/** 하트 대신 쓰는 구름 얼굴 */
function cloudFace() {
  const puffs = [
    [-0.3, 0, 0.32],
    [0.3, 0, 0.32],
    [0, 0.14, 0.42],
  ];
  return LP.merge([
    ...puffs.map(([x, y, r]) => LP.ico(r, 1, 0xffffff, { jitter: 0.02 }).translate(x, y, 0)),
    ...[-1, 1].map((s) => LP.ico(0.07, 0, 0x2a2350).translate(s * 0.15, 0.1, 0.44)),
    LP.box(0.16, 0.04, 0.05, 0x2a2350).translate(0, -0.06, 0.44),
  ]);
}
function armorToken(el) {
  const disc = LP.cyl(0.52, 0.52, 0.1, 16, 0xffffff, { jitter: 0 }).rotateX(Math.PI / 2);
  return LP.merge([disc, elementIcon(el, 0.62, 0x2a2350).translate(0, 0, 0.12)]);
}

export class Gauge {
  constructor(boss) {
    this.boss = boss;
    this.g = new THREE.Group();
    this.g.visible = false;
    boss.level.scene.add(this.g);
    const row = (n, geo, y, gap) =>
      Array.from({ length: n }, (_, i) => {
        const m = flat(geo());
        m.position.set((i - (n - 1) / 2) * gap, y, 0);
        this.g.add(m);
        return m;
      });
    this.hearts = row(HP, cloudFace, 1.25, 1.15);
    this.armor = PHASES.map((p) => row(ARMOR, () => armorToken(p.need), 0, 1.2));
    this.bump = badge('콩! 박치기');
    this.g.add(this.bump);
  }
  update(dt, t, game) {
    const k = this.boss;
    const on = k.fighting || k.dizzy || k.state === 'hurt' || k.state === 'wait';
    this.g.visible = on;
    if (!on) return;
    const cam = game.camera.cam;
    this.g.position.set(k.pos.x, k.pos.y + k.air + 5.1 * k.scale, k.pos.z);
    this.g.quaternion.copy(cam.quaternion);
    this.g.scale.setScalar(THREE.MathUtils.clamp(cam.position.distanceTo(this.g.position) / 17, 0.75, 1.7));
    this.hearts.forEach((m, i) => {
      const live = i < k.hp;
      m.material.color.set(live ? 0xffffff : DIM);
      m.scale.setScalar(live ? 1 + Math.sin(t * 2.4 + i) * 0.04 : 0.8);
    });
    const left = Math.ceil(k.armor - 0.001);
    this.armor.forEach((set, p) =>
      set.forEach((m, i) => {
        m.visible = p === k.phase && !k.dizzy && k.state !== 'hurt';
        const live = i < left;
        m.material.color.set(live ? ELEMENTS[PHASES[p].need].color : DIM);
        m.scale.setScalar(live ? 1 : 0.72);
      }),
    );
    this.bump.visible = k.dizzy;
    this.bump.scale.set(4.6, 1.44, 1).multiplyScalar(1 + Math.sin(t * 9) * 0.09);
  }
}
