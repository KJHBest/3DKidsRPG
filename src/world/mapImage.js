// 월드를 바로 위에서 한 번 찍어 지도 그림을 만든다 (따로 그린 지도 이미지가 필요 없다)
import * as THREE from 'three';
import { U, getMat } from '../gfx/materials.js';

const SIZE = { small: 768, wide: 1280, low: 768 }; // 긴 변의 픽셀 수. 넓은 월드는 크게 보기를 해도 또렷하게
const SEE = 0.35; // 이보다 투명하거나 빛나기만 하는 것은 지도에 찍지 않는다

/** def.map: {x0,z0,x1,z1, top?(이 높이보다 위는 자른다)} — 없으면 구역·코인·체크포인트 범위로 정한다 */
function bounds(L) {
  if (L.def.map) return { ...L.def.map };
  const b = { x0: Infinity, z0: Infinity, x1: -Infinity, z1: -Infinity };
  const add = (p, r) => {
    b.x0 = Math.min(b.x0, p.x - r);
    b.x1 = Math.max(b.x1, p.x + r);
    b.z0 = Math.min(b.z0, p.z - r);
    b.z1 = Math.max(b.z1, p.z + r);
  };
  for (const z of L.zones) add(z, z.r);
  for (const c of L.coins.pts) add(c.home, 14);
  for (const c of L.checkpoints ?? []) add(c.pos, 14);
  add(L.def.spawn, 20);
  if (L.goal) add(L.goal.pos, 20);
  return b;
}
/** 지도에 방해되는 것: 구름, 빛 번짐, 안개·빛줄기 같은 반투명 막, 파티클 */
function blocks(o) {
  if (o.isSprite || o.isPoints) return true;
  const m = o.material;
  if (!m || Array.isArray(m)) return false;
  if (m === getMat('cloud')) return true;
  if (m.blending === THREE.AdditiveBlending) return true;
  if (m.isShaderMaterial) return m.transparent && !m.uniforms.uShallow; // 물만 남긴다
  return m.transparent && m.opacity < SEE;
}
function camera(b, w, d, top) {
  const cam = new THREE.OrthographicCamera(-w / 2, w / 2, d / 2, -d / 2, 0.1, top + 200);
  cam.position.set((b.x0 + b.x1) / 2, top, (b.z0 + b.z1) / 2);
  cam.up.set(0, 0, -1);
  cam.lookAt(cam.position.x, 0, cam.position.z);
  return cam;
}
/** 렌더 결과(아래에서 위로)를 캔버스(위에서 아래로)로 옮긴다 */
function toCanvas(px, W, H) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(W, H);
  const row = W * 4;
  for (let y = 0; y < H; y++) img.data.set(px.subarray((H - 1 - y) * row, (H - y) * row), y * row);
  for (let i = 3; i < img.data.length; i += 4) img.data[i] = 255;
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/** 반환: {canvas, x0,z0,x1,z1, top?} — 위쪽이 -Z(진행 방향) */
export function captureMap(game) {
  const L = game.level;
  const gl = game.renderer.gl;
  const b = bounds(L);
  const w = b.x1 - b.x0;
  const d = b.z1 - b.z0;
  const long = Math.max(w, d);
  const size = game.renderer.quality === 'low' ? SIZE.low : long > 220 ? SIZE.wide : SIZE.small;
  const W = Math.max(8, Math.round((size * w) / long));
  const H = Math.max(8, Math.round((size * d) / long));
  const cam = camera(b, w, d, b.top ?? 300);
  const px = new Uint8Array(W * H * 4);
  // sRGB 버퍼에 그려야 어두운 색이 계단지지 않는다
  const rt = new THREE.WebGLRenderTarget(W, H, { colorSpace: THREE.SRGBColorSpace });

  const { sun } = L.lights;
  const keep = {
    target: gl.getRenderTarget(),
    color: gl.getClearColor(new THREE.Color()),
    alpha: gl.getClearAlpha(),
    fog: U.uFogRange.value.clone(),
    mist: U.uFogHeight.value.z,
    fade: U.uFade.value.x,
    view: U.uView.value,
    shadow: sun.shadow.intensity,
  };
  const restore = L.revealAll();
  const hidden = [];
  const hide = (o) => {
    if (!o?.visible) return;
    o.visible = false;
    hidden.push(o);
  };
  hide(L.sky.group);
  hide(game.player.model.group);
  hide(game.player.shadow);
  hide(game.player.vehicle?.obj);
  hide(game.particles.mesh);
  hide(game.particles.puffs);
  hide(L.coins.mesh);
  hide(game.guide?.g);
  L.scene.traverseVisible((o) => blocks(o) && hidden.push(o));
  for (const o of hidden) o.visible = false;
  U.uFogRange.value.set(1e5, 2e5);
  U.uFogHeight.value.z = 0;
  U.uFade.value.x = 0;
  U.uView.value = 0;
  sun.shadow.intensity = 0; // 그림자맵은 슬라임 둘레만 덮으므로 네모난 얼룩이 된다
  try {
    gl.setRenderTarget(rt);
    gl.setClearColor(L.def.theme.fog.color, 1);
    gl.clear();
    gl.render(L.scene, cam);
    gl.readRenderTargetPixels(rt, 0, 0, W, H, px);
  } finally {
    gl.setRenderTarget(keep.target);
    gl.setClearColor(keep.color, keep.alpha);
    rt.dispose();
    for (const o of hidden) o.visible = true;
    restore();
    U.uFogRange.value.copy(keep.fog);
    U.uFogHeight.value.z = keep.mist;
    U.uFade.value.x = keep.fade;
    U.uView.value = keep.view;
    sun.shadow.intensity = keep.shadow;
  }
  return { canvas: toCanvas(px, W, H), ...b };
}
