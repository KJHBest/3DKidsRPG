// 반짝 설원의 바닥 결: 바람이 쓸고 간 줄, 파란 그늘, 햇빛 반짝이, 다져진 눈길, 스키·토끼·썰매 자국
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { Floor } from '../desert/floor.js';
import * as L from './layout.js';

const col = (c) => ({ value: new THREE.Color(c) });
const f = (n) => Number(n).toFixed(3);

const PARS = /* glsl */ `uniform vec3 uShadeB, uStreak, uWhite, uRoadC, uMarkC, uWarm;`;
const MAIN = /* glsl */ `
vec2 p = vWPos.xz;
vec3 gN = normalize(cross(dFdx(vWPos), dFdy(vWPos))); gN *= gN.y < 0. ? -1. : 1.;
vec3 c = diffuseColor.rgb;
float far = distance(vWPos, cameraPosition);
float n1 = fNoise(p * .05), n2 = fNoise(p * .27), n3 = fNoise(p * 1.1);
float even = smoothstep(.62, .84, gN.y);
vec3 mk = fMarks(p);
float road = fMarks(p + vec2(n2 - .5, n3 - .5) * vec2(1.7, .8)).b;
float core = smoothstep(.36, .7, road + (n3 - .5) * .2);
// 눈인 곳에만 결을 넣는다(얼음·돌바닥은 색이 진하다)
float lum = min(c.r, min(c.g, c.b)), snow = smoothstep(.42, .62, lum) * even * (1. - smoothstep(.1, .5, road));
// 절벽: 눈 쌓인 선반과 하늘빛 얼음 띠
float steep = 1. - smoothstep(.56, .74, gN.y), bandy = fNoise(vec2(vWPos.y * .42 + n1 * 3., (p.x + p.y) * .025));
c = mix(c, vec3(.38, .66, .96) * (.75 + n3 * .3), steep * smoothstep(.56, .66, bandy) * .7);
c = mix(c, uWhite, steep * smoothstep(.34, .24, bandy) * .5 + smoothstep(.4, .52, gN.y) * steep * .75);
// 해를 등진 비탈만 하늘색
float away = 1. - smoothstep(.3, .62, dot(gN, uSunDir));
c = mix(c, c * uShadeB, away * .62 * smoothstep(.3, .5, gN.y));
// 보랏빛 하늘빛을 덜어 내 볕 드는 눈을 하얗게 되돌린다
c *= mix(vec3(1.), vec3(1.09, 1.17, 1.02), smoothstep(.42, .62, lum) * even * (1. - away) * (1. - .5 * clamp(mk.r, 0., 1.)));
// 바람이 쓸고 간 긴 줄과 눈 물결
vec2 w = vec2(dot(p, vec2(.8, .6)), dot(p, vec2(-.6, .8)));
float st = fNoise(vec2(w.x * .05, w.y * .5 + n1 * 5.));
float fade = 1. - smoothstep(60., 170., far);
c = mix(c, c * uStreak, smoothstep(.56, .68, st) * snow * .62 * mix(.45, 1., fade));
c = mix(c, uWhite, smoothstep(.36, .26, st) * snow * .55 * mix(.3, 1., fade));
float q = (w.x + (n1 - .5) * 26. + (n2 - .5) * 3.) / 5.2, fw = fwidth(q), s = fract(q);
float drift = smoothstep(.48, .66, fNoise(p * .026 + 11.)) * (1. - smoothstep(.18, .5, fw)) * snow;
c = mix(c, c * uStreak, smoothstep(.35, .92, s) * (1. - smoothstep(.975, 1., s)) * drift * .75);
c = mix(c, uWhite, smoothstep(0., .03, s) * (1. - smoothstep(.1, .24, s)) * drift * .85);
// 다져진 눈길: 좁고 흐린 가장자리
vec3 rc = mix(c, uRoadC, .62) * (1. - .045 * step(.62, fNoise(p * 1.4)));
c = mix(c, c * mix(vec3(1.), uStreak, .75), smoothstep(.04, .4, road) * (1. - core) * .8);
c = mix(c, rc, core * even);
// 온천: 따뜻한 김에 녹아 젖은 바닥
float hot = smoothstep(39., 20., distance(p, vec2(${f(L.SPRING.x)}, ${f(L.SPRING.z)})) + (n1 - .5) * 14.);
c = mix(c, c * uWarm, hot * smoothstep(.42, .62, n2 * .6 + n1 * .5) * even * .7);
// 자국: 안은 파랗고 해 쪽 테두리는 하얗다
float lit = fMarks(p - uSunDir.xz * .24).g, mf = 1. - smoothstep(45., 110., far);
c = mix(c, c * uMarkC, mk.g * mf * .9 * even);
c = mix(c, uWhite, clamp(lit - mk.g, 0., 1.) * .6 * mf * even);
c = mix(c, c * uShadeB, clamp(mk.r, 0., 1.) * .8);
// 햇빛 반짝이: 가까운 눈밭에서 드문드문
if (far < 46. && snow > .1) {
  vec2 cell = p / .62, id = floor(cell); float h = fHash(id);
  if (h > .9) {
    vec2 o = fract(cell) - .5 - (vec2(fHash(id + 7.), fHash(id + 13.)) - .5) * .7;
    float tw = pow(abs(sin(uTime * 1.3 + h * 90. + dot(cameraPosition.xz, vec2(.23, .31)))), 14.);
    float px = max(.09, far * .0042);
    c += uSunColor * smoothstep(px, px * .3, length(o)) * tw * snow * (1. - smoothstep(26., 46., far)) * 1.5;
  }
}
diffuseColor.rgb = c;`;

export const openFloor = (b) => new Floor(b, { x0: -183, z0: -218, w: 366, d: 402, px: 1536 });

/** 토끼 발자국: 뒤에 작은 점 둘, 앞에 길쭉한 발 둘이 깡충깡충 */
function rabbit(F, pts, seed) {
  const R = LP.rng(seed);
  F.walk(LP.curve(pts, 6), 1.9, (x, z, ry, i, dx, dz) => {
    const put = (a, s, rx, rz) => F.dot(x + dx * a - dz * s, z + dz * a + dx * s, rx, rz, ry, 1);
    put(-0.4 + R.range(-0.05, 0.05), 0.1, 0.14, 0.17);
    put(-0.7, -0.1, 0.14, 0.17);
    put(0.2, 0.28, 0.17, 0.36);
    put(0.2, -0.28, 0.17, 0.36);
  });
}
/** 스키 두 줄 */
function skis(F, pts, wide = 0.85, k = 0.75) {
  const line = LP.curve(pts, 6);
  for (const s of [-wide / 2, wide / 2])
    F.line(
      line.map(([x, z], i) => {
        const [a, c] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
        const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
        return [x - ((c[1] - a[1]) / l) * s, z + ((c[0] - a[0]) / l) * s];
      }),
      0.34,
      k,
    );
}
/** 활강로: 3m 마다 가로줄, 파란 화살표, 구불구불한 스키 자국 */
function skiRun(F) {
  const n = L.RUN.length - 1.001;
  const at = (u, side) => L.along(L.RUN, Math.min(n, Math.max(0, u)), side);
  for (let k = 0; k < 3; k++) {
    const pts = [];
    for (let i = 0; i <= 60; i++) {
      const a = at((i / 60) * n, Math.sin(i * (0.42 + k * 0.05) + k * 1.7) * (2.6 + k * 0.9) + (k - 1) * 1.6);
      pts.push([a.x, a.z]);
    }
    skis(F, pts, 0.9, 0.34);
  }
  let left = 0;
  for (let i = 0; i < L.RUN.length - 1; i++) {
    const [a, c] = [L.RUN[i], L.RUN[i + 1]];
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    for (let d = left; d < len; d += 3) {
      const u = i + d / len;
      for (const s of [-1, 1]) {
        const [p, q] = [at(u, s * 5.2), at(u, s * 7)];
        F.line([[p.x, p.z], [q.x, q.z]], 0.42, 1); // prettier-ignore
      }
    }
    left = (left - len) % 3;
    if (left < 0) left += 3;
  }
  for (const u of [0.55, 1.3, 2.1, 2.9, 3.7, 4.5]) {
    for (const back of [0, 0.26]) {
      const [m, l, r] = [at(u + 0.4 - back, 0), at(u - back, 2.5), at(u - back, -2.5)];
      F.line([[l.x, l.z], [m.x, m.z], [r.x, r.z]], 1.15, 1.6); // prettier-ignore
    }
  }
}

export function closeFloor(b, F, sun) {
  for (const [k, pts] of Object.entries(L.ROADS)) {
    const road = k === 'springB' ? pts.filter((p) => p[0] < -73) : pts;
    F.road(road, k === 'main' ? 7.5 : 5, 2.6);
  }
  skiRun(F);
  // 스키장 아래로 흩어진 자국
  skis(F, [[-56, 34], [-60, 44], [-70, 50], [-80, 50]]); // prettier-ignore
  skis(F, [[-54, 33], [-48, 28], [-40, 30], [-34, 38]]); // prettier-ignore
  skis(F, [[-100, 40], [-90, 46], [-80, 40], [-72, 30]]); // prettier-ignore
  skis(F, [[-138, 14], [-134, 26], [-124, 34], [-112, 42]]); // prettier-ignore
  // 스쿠터 눈밭의 무한궤도
  const { x, z } = L.SCOOTER;
  for (const r of [24.6, 25.8, 28.4, 29.6]) {
    const ring = Array.from({ length: 73 }, (_, i) => [x + Math.cos((i / 72) * 6.2832) * r, z + Math.sin((i / 72) * 6.2832) * r]); // prettier-ignore
    F.line(ring, 0.5, 0.5);
    F.walk(ring, 0.8, (px, pz, ry, i, dx, dz) => F.line([[px - dz * 0.35, pz + dx * 0.35], [px + dz * 0.35, pz - dx * 0.35]], 0.2, 0.9)); // prettier-ignore
  }
  [
    [[-90, 94], [-102, 88], [-116, 86], [-130, 92]],
    [[-84, 126], [-94, 134], [-108, 138], [-120, 134]],
    [[-60, 128], [-50, 134], [-40, 146], [-24, 148]],
    [[-46, 104], [-56, 92], [-66, 84], [-78, 76]],
    [[-30, 118], [-40, 110], [-50, 106]],
    [[-20, 30], [-34, 34], [-44, 46], [-48, 60]],
    [[24, 26], [36, 22], [46, 12], [58, 4]],
    [[14, 20], [22, 8], [16, -6], [8, -12]],
    [[44, 92], [52, 110], [46, 126], [34, 142]],
    [[24, 120], [36, 114], [48, 118], [60, 130]],
    [[-14, 0], [-26, 4], [-40, -4], [-50, 6]],
    [[148, 66], [152, 56], [150, 44], [142, 38]],
    [[78, -128], [66, -134], [58, -152], [66, -168]],
  ].forEach((pts, i) => rabbit(F, pts, i + 3)); // prettier-ignore
  F.shadeProps(sun, 0.62);
  F.finish({
    key: 'snow-floor',
    pars: PARS,
    main: MAIN,
    uniforms: {
      uShadeB: col(0x9dbcfa),
      uStreak: col(0xc9dcfb),
      uWhite: col(0xffffff),
      uRoadC: col(0xf5dec6),
      uMarkC: col(0x86acf2),
      uWarm: col(0xb98f8c),
    },
  });
}
