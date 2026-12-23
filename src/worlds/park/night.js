// 해 질 녘 ↔ 별밤. 하늘·안개·빛을 k(0 노을, 1 밤)로 섞는다
import * as THREE from 'three';
import { U } from '../../gfx/materials.js';
import { farMat } from './backdrop.js';

const NIGHT = {
  top: 0x1c1a6b,
  mid: 0x6b4ac0,
  bottom: 0xf08fc4,
  fog: 0x7a62c4,
  glow: 0xd08ad8,
  sun: 0xc0b4ff,
  hemiSky: 0xa9a4ff,
  hemiGround: 0xc07fc4,
  far: 0x7f74c8,
};

export class Night {
  constructor(level, theme) {
    this.level = level;
    this.k = 0;
    this.want = 0;
    this.shown = -1;
    const c = (h) => new THREE.Color(h);
    this.day = {
      top: c(theme.sky.top),
      mid: c(theme.sky.mid),
      bottom: c(theme.sky.bottom),
      fog: c(theme.fog.color),
      glow: c(theme.fog.glow),
      sun: c(theme.sun.color),
      hemiSky: c(theme.hemi.sky),
      hemiGround: c(theme.hemi.ground),
      far: c(0xffffff),
    };
    this.dark = Object.fromEntries(Object.entries(NIGHT).map(([k, v]) => [k, c(v)]));
    this.theme = theme;
  }
  mix(out, key) {
    out.copy(this.day[key]).lerp(this.dark[key], this.k);
  }
  update(dt) {
    this.k += (this.want - this.k) * (1 - Math.exp(-dt * 2.2));
    if (Math.abs(this.k - this.shown) < 0.002) return;
    this.shown = this.k;
    const { sky, lights } = this.level;
    const u = sky.uniforms;
    this.mix(u.uTop.value, 'top');
    this.mix(u.uMid.value, 'mid');
    this.mix(u.uBot.value, 'bottom');
    u.uStars.value = 0.15 + this.k * 0.85;
    this.mix(U.uFogColor.value, 'fog');
    this.mix(U.uFogGlow.value, 'glow');
    this.mix(U.uSunColor.value, 'sun');
    this.mix(farMat().color, 'far');
    if (!lights) return;
    this.mix(lights.sun.color, 'sun');
    this.mix(lights.hemi.color, 'hemiSky');
    this.mix(lights.hemi.groundColor, 'hemiGround');
    lights.sun.intensity = this.theme.sun.intensity * (1 - this.k * 0.42);
    lights.hemi.intensity = this.theme.hemi.intensity * (1 - this.k * 0.12);
  }
}
