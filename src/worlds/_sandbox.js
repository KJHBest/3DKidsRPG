// 기능 시험용 월드 (게임 목록에는 없음). 각 요소의 사용 예시를 겸한다.
export default {
  id: '_sandbox', name: '시험장', spawn: { x: 0, z: 20, yaw: 0 }, killY: -15,
  theme: {
    sky: { top: 0x3f8ff0, mid: 0x9fdcff, bottom: 0xfff1d6 }, sun: { dir: [0.55, 0.75, 0.35], color: 0xfff0d0, intensity: 2.7 }, hemi: { sky: 0xbfe4ff, ground: 0x8a9a7a, intensity: 1.25 },
    fog: { color: 0xbfe4ff, glow: 0xfff0cc, near: 50, far: 200 }, ambient: { count: 160, colors: [0xffffff, 0xffc4e0], size: 0.13 }, clouds: { count: 14 }, grade: {},
  },
  build(b) {
    const { LP } = b;
    b.terrain({ x: 0, z: -20, w: 60, d: 110, seg: 2, height: (x, z) => { const edge = LP.smooth(9, 22, Math.abs(x)) * 7; const river = z < -26 && z > -38 ? -2.2 * LP.smooth(6, 3.5, Math.abs(z + 32)) : 0; return edge + river + LP.fbm2(x * 0.08, z * 0.08, 2) * 0.7; }, color: (x, y, z, s) => (s > 0.4 ? 0xb98a5e : y < -0.8 ? 0xf0dca0 : y > 4 ? 0x4f9f58 : 0x86c65a) });
    b.liquid({ type: 'water', x: 0, z: -32, w: 60, d: 13, y: -0.8 });
    b.grass({ area: [-20, -70, 20, 34], count: 5200, color: 0x79bb52, tip: 0xcdea86, ok: (x, z, y) => y > -0.4 });
    for (const p of b.randomPoints([-26, -72, 26, 34], 40, { ok: (x) => Math.abs(x) > 12, minDist: 4 })) b.prop(LP.tree({ seed: (p.r * 99) | 0, h: 4 + p.r * 2 }), p, {});
    b.coinLine([0, 14], [0, 4], 6); b.elementCoin('fire', 0, null, 6); b.iceWall({ x: 0, z: -2, w: 10, blockW: 40 }); b.elementCoin('water', 0, null, -8); b.fireWall({ x: 0, z: -16, w: 10, blockW: 40 }); b.elementCoin('ice', 0, null, -22);
    b.star(6, null, 0); b.star(-6, null, -20); b.star(0, null, -46); b.checkpoint({ x: 4, z: -20 }); b.npc({ x: -4, z: 12, name: '몽글이', lines: ['안녕!'] }); b.enemy({ x: 5, z: -44, range: 3 }); b.bounce({ x: -7, z: 2 }); b.sprout({ x: 7, z: -11 }); b.geyser({ x: -7, z: -44, h: 3 }); b.brazier({ x: 6, z: 2, link: 'a' }); b.door({ x: 0, z: -56, id: 'a', w: 5, blockW: 40 }); b.movingPlatform({ path: [[8, 2, -40], [8, 4, -50]] }); b.chest({ x: -5, z: 6 }); b.goal({ x: 0, z: -66 });
  },
  route: [{ to: [0, 6], element: 'fire' }, { to: [6, 3.8], r: 1 }, { to: [6, 5] }, { to: [6, 0] }, { to: [0, 1], attack: true }, { to: [0, -8], element: 'water', attack: true }, { to: [0, -12] }, { to: [0, -22], attack: true, element: 'ice' }, { to: [0, -46] }, { to: [-6, -46] }, { to: [0, -52] }, { to: [0, -66] }],
};
