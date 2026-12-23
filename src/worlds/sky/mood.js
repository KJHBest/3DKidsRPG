// 진행에 따라 하늘빛이 변한다: 분홍 낮 → (고래 타고 올라가며) 별밤 → (왕관 섬) 무지개 새벽
import * as THREE from 'three';
import { smooth } from '../../gfx/lowpoly.js';
import { U } from '../../gfx/materials.js';

const C = (h) => new THREE.Color(h);
const NIGHT = { top: 0x17134f, mid: 0x3a2fa6, bottom: 0x8a68dc, fog: 0x8f6ce0, glow: 0xc58af0, sun: 0xd9ccff, sunI: 2.1, hemi: 1.35, sea: 0xb9a4f2 };
const DAWN = { top: 0x5a4fd0, mid: 0xb489f0, bottom: 0xffb4d2, fog: 0xf7b0da, glow: 0xffd2b8, sun: 0xffe2c0, sunI: 2.7, hemi: 1.6, sea: 0xfff0ee };

/** theme을 낮으로 삼아 플레이어 위치에 따라 섞는다. sea: 구름 바다 재질 */
export function mood(b, theme, sea) {
  const day = { top: theme.sky.top, mid: theme.sky.mid, bottom: theme.sky.bottom, fog: theme.fog.color, glow: theme.fog.glow, sun: theme.sun.color, sunI: theme.sun.intensity, hemi: theme.hemi.intensity, sea: 0xffffff };
  const keys = Object.keys(day), pal = [day, NIGHT, DAWN].map((p) => Object.fromEntries(keys.map((k) => [k, k === 'sunI' || k === 'hemi' ? p[k] : C(p[k])]))), base = sea.color.clone(), cur = Object.fromEntries(keys.map((k) => [k, typeof pal[0][k] === 'number' ? 0 : C(0)]));
  let night = 0, dawn = 0;
  b.animate((dt, t, g) => {
    const p = g.player.pos, far = p.z < -130, e = Math.min(1, dt * 1.2); night += ((far ? smooth(14, 32, p.y) : 0) - night) * e; dawn += ((far ? smooth(-233, -241, p.z) : 0) - dawn) * e;
    for (const k of keys) { const [d, n, w] = pal.map((q) => q[k]); if (typeof d === 'number') cur[k] = (d + (n - d) * night) * (1 - dawn) + w * dawn; else cur[k].copy(d).lerp(n, night).lerp(w, dawn); }
    const s = b.level.sky.uniforms, L = b.level.lights; s.uTop.value.copy(cur.top); s.uMid.value.copy(cur.mid); s.uBot.value.copy(cur.bottom); U.uFogColor.value.copy(cur.fog); U.uFogGlow.value.copy(cur.glow); L.sun.color.copy(cur.sun); L.sun.intensity = cur.sunI; L.hemi.intensity = cur.hemi; sea.color.copy(base).multiply(cur.sea);
  });
}
