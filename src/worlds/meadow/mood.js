// 자리마다 달라지는 빛: 높이 오르면 안개가 물러나 온 마을이 보이고, 반딧불 골짜기에 들어서면 하늘이 해 질 녘으로 물든다
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { U } from '../../gfx/materials.js';
import { at } from './layout.js';

const { smooth } = LP;
const c = (h) => new THREE.Color(h);
/** 반딧불 골짜기의 빛 */
const DUSK = {
  top: 0x2a2a86,
  mid: 0x6a5fc4,
  bottom: 0xb79be0,
  fog: 0x7d7ac8,
  glow: 0xc79ad8,
  sun: 0xb9b4ff,
  hemiSky: 0x9aa2ff,
  hemiGround: 0x7f86c8,
  cloud: 0x9a94dc,
};
/** 골짜기 가운데에서 이만큼 안이면 완전히 저녁, 바깥이면 낮 */
const DUSK_IN = 27;
const DUSK_OUT = 42;
const DUSK_FOG = [40, 190];

export function mood(b, theme) {
  const { level } = b;
  const glow = at('glow');
  const day = {
    top: c(theme.sky.top),
    mid: c(theme.sky.mid),
    bottom: c(theme.sky.bottom),
    fog: c(theme.fog.color),
    glow: c(theme.fog.glow),
    sun: c(theme.sun.color),
    hemiSky: c(theme.hemi.sky),
    hemiGround: c(theme.hemi.ground),
    cloud: c(0xffffff),
  };
  const dusk = Object.fromEntries(Object.entries(DUSK).map(([k, v]) => [k, c(v)]));
  let cloudMat = null;
  /** 저녁 k(0..1), 높이 h(0..1) */
  const now = { k: 0, h: 0 };
  let shown = '';
  const paint = (game) => {
    const mix = (out, key) => out.copy(day[key]).lerp(dusk[key], now.k);
    const { sky, lights } = level;
    const u = sky.uniforms;
    mix(u.uTop.value, 'top');
    mix(u.uMid.value, 'mid');
    mix(u.uBot.value, 'bottom');
    u.uStars.value = now.k * 0.9;
    u.uSunSize.value = theme.sky.sunSize * (1 - now.k);
    mix(U.uFogColor.value, 'fog');
    mix(U.uFogGlow.value, 'glow');
    mix(U.uSunColor.value, 'sun');
    const far = 1 + now.h * 0.55;
    U.uFogRange.value
      .set(LP.lerp(theme.fog.near * far, DUSK_FOG[0], now.k), LP.lerp(theme.fog.far * far, DUSK_FOG[1], now.k))
      .multiplyScalar(level.view);
    mix(lights.sun.color, 'sun');
    mix(lights.hemi.color, 'hemiSky');
    mix(lights.hemi.groundColor, 'hemiGround');
    lights.sun.intensity = theme.sun.intensity * (1 - now.k * 0.6);
    lights.hemi.intensity = theme.hemi.intensity * (1 - now.k * 0.08);
    if (!cloudMat) {
      // 구름은 여러 세상이 한 재질을 나눠 쓰니 이 세상 것만 따로 물들인다
      const base = sky.clouds[0].material;
      cloudMat = base.clone();
      cloudMat.onBeforeCompile = base.onBeforeCompile;
      cloudMat.customProgramCacheKey = base.customProgramCacheKey;
      for (const m of sky.clouds) m.material = cloudMat;
    }
    mix(cloudMat.color, 'cloud');
    const g = game.renderer.final?.uniforms;
    if (g) g.uExposure.value = theme.grade.exposure * (1 - now.k * 0.1);
  };
  b.animate((dt, t, game) => {
    const p = game.player.pos;
    const eye = game.camera.cam.position;
    const land = b.heightAt(p.x, p.z) ?? 0;
    const d = Math.hypot(p.x - glow.x, p.z - glow.z);
    const wantK = smooth(DUSK_OUT, DUSK_IN, d) * smooth(34, 22, p.y);
    const wantH = smooth(10, 26, Math.max(eye.y, p.y) - Math.max(land, 6));
    const ease = 1 - Math.exp(-dt * 2.4);
    now.k += (wantK - now.k) * ease;
    now.h += (wantH - now.h) * ease;
    if (now.k < 0.002) now.k = 0;
    if (now.h < 0.002) now.h = 0;
    // 화질을 바꾸거나 꾸미기 방에 다녀오면 색이 처음으로 돌아가니 안개 거리로 알아챈다
    const key = `${now.k.toFixed(3)}|${now.h.toFixed(3)}|${level.view}|${U.uFogRange.value.x.toFixed(2)}`;
    if (key === shown) return;
    paint(game);
    shown = `${now.k.toFixed(3)}|${now.h.toFixed(3)}|${level.view}|${U.uFogRange.value.x.toFixed(2)}`;
  });
  return now;
}
