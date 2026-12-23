// 월드를 바로 위에서 한 번 찍어 지도 그림을 만든다 (따로 그린 지도 이미지가 필요 없다)
import * as THREE from 'three';
import { U } from '../gfx/materials.js';

/** def.map: {x0,z0,x1,z1, top?(이 높이보다 위는 자른다)} — 없으면 구역·코인·체크포인트 범위로 정한다 */
function bounds(L) {
  if (L.def.map) return { ...L.def.map };
  const b = { x0: Infinity, z0: Infinity, x1: -Infinity, z1: -Infinity }, add = (x, z, r) => { b.x0 = Math.min(b.x0, x - r); b.x1 = Math.max(b.x1, x + r); b.z0 = Math.min(b.z0, z - r); b.z1 = Math.max(b.z1, z + r); };
  for (const z of L.zones) add(z.x, z.z, z.r); for (const c of L.coins.pts) add(c.home.x, c.home.z, 14); add(L.def.spawn.x, L.def.spawn.z, 20); if (L.goal) add(L.goal.g.position.x, L.goal.g.position.z, 20); return b;
}
export function captureMap(game) {
  const L = game.level, gl = game.renderer.gl, b = bounds(L), w = b.x1 - b.x0, d = b.z1 - b.z0, S = 640, W = Math.max(8, Math.round(w >= d ? S : (S * w) / d)), H = Math.max(8, Math.round(w >= d ? (S * d) / w : S)), top = b.top ?? 300;
  const cam = new THREE.OrthographicCamera(-w / 2, w / 2, d / 2, -d / 2, 0.1, top + 200); cam.position.set((b.x0 + b.x1) / 2, top, (b.z0 + b.z1) / 2); cam.up.set(0, 0, -1); cam.lookAt(cam.position.x, 0, cam.position.z);
  const hide = [L.sky.group, game.player.model.group, game.player.shadow, L.coins.mesh].filter((o) => o.visible), shown = L.culls.filter((c) => c.off), off = L.entities.filter((e) => e.off), fog = U.uFogRange.value.clone(), fh = U.uFogHeight.value.clone(), prev = gl.getRenderTarget(), rt = new THREE.WebGLRenderTarget(W, H), px = new Uint8Array(W * H * 4), pr = gl.getClearColor(new THREE.Color()), pa = gl.getClearAlpha();
  hide.forEach((o) => (o.visible = false)); shown.forEach((c) => (c.obj.visible = true)); off.forEach((e) => e._parent?.add(e.g)); U.uFogRange.value.set(1e5, 2e5); U.uFogHeight.value.z = 0;
  try { gl.setRenderTarget(rt); gl.setClearColor(L.def.theme.fog.color, 1); gl.clear(); gl.render(L.scene, cam); gl.readRenderTargetPixels(rt, 0, 0, W, H, px); }
  finally { gl.setRenderTarget(prev); gl.setClearColor(pr, pa); rt.dispose(); hide.forEach((o) => (o.visible = true)); shown.forEach((c) => (c.obj.visible = false)); off.forEach((e) => e.g.removeFromParent()); U.uFogRange.value.copy(fog); U.uFogHeight.value.copy(fh); }
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; const ctx = canvas.getContext('2d'), img = ctx.createImageData(W, H), enc = Uint8ClampedArray.from({ length: 256 }, (_, i) => 255 * Math.pow(Math.min(1, (i / 255) * 1.1), 1 / 2.2));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, j = ((H - 1 - y) * W + x) * 4; img.data[i] = enc[px[j]]; img.data[i + 1] = enc[px[j + 1]]; img.data[i + 2] = enc[px[j + 2]]; img.data[i + 3] = 255; } ctx.putImageData(img, 0, 0);
  return { canvas, ...b };
}
