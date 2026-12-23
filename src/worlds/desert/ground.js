// 황금 사막의 바닥 결: 바람 물결, 모래 바다의 푸른 파도, 시장 타일 띠, 야영지 불빛, 낙타 발자국
import * as THREE from 'three';
import * as LP from '../../gfx/lowpoly.js';
import { Floor } from './floor.js';
import { CHUTES, FIRE, PLAZAS, ROADS, SEA, inTemple } from './layout.js';

const col = (c) => ({ value: new THREE.Color(c) });
const f = (n) => Number(n).toFixed(3);

const PARS = /* glsl */ `
uniform vec3 uSunDirG, uLo, uHi, uRoadC, uTeal, uSeaA, uSeaB, uSeaC, uFoamC, uShadeC;
float seaDist(vec2 p, float n) {
  vec2 a = (p - vec2(${f(SEA[0][0])}, ${f(SEA[0][1])})) / vec2(${f(SEA[0][2])}, ${f(SEA[0][3])});
  vec2 b = (p - vec2(${f(SEA[1][0])}, ${f(SEA[1][1])})) / vec2(${f(SEA[1][2])}, ${f(SEA[1][3])});
  float d = min((length(a) - 1.) * ${f(Math.min(SEA[0][2], SEA[0][3]))}, (length(b) - 1.) * ${f(Math.min(SEA[1][2], SEA[1][3]))});
  return d + (n - .5) * 5.;
}`;
const MAIN = /* glsl */ `
vec2 p = vWPos.xz;
vec3 gN = normalize(cross(dFdx(vWPos), dFdy(vWPos))); gN *= gN.y < 0. ? -1. : 1.;
vec3 c = diffuseColor.rgb;
float n1 = fNoise(p * .043), n2 = fNoise(p * .23), n3 = fNoise(p * .9);
float even = smoothstep(.58, .82, gN.y);
vec3 mk = fMarks(p);
float road = fMarks(p + vec2(n2 - .5, n3 - .5) * vec2(1.5, .9)).b;
float core = smoothstep(.4, .62, road + (n3 - .5) * .16);
float wild = (1. - smoothstep(.1, .5, road)) * even;
// 큰 바람 결(멀리서도 보인다)과 발밑의 잔물결. 앞은 밝은 마루, 뒤는 보랏빛 그늘
float u = dot(p, vec2(.84, .54)) + (n1 - .5) * 34. + (n2 - .5) * 3.4;
float q = u / 4.4, w = fwidth(q), s = fract(q);
float patchy = smoothstep(.34, .6, fNoise(p * .021 + 7.));
float near = (1. - smoothstep(.16, .5, w)) * wild * mix(.3, 1., patchy);
float crest = smoothstep(0., .025, s) * (1. - smoothstep(.09, .2, s));
float lee = smoothstep(.42, .9, s) * (1. - smoothstep(.985, 1., s));
c = mix(c, c * uLo, lee * near * .6);
c = mix(c, mix(c, uHi, .62), crest * near * .62);
// 발밑의 잔물결: 가까이서만 보이는 가는 결
float qf = (u + (n3 - .5) * .7 + (n2 - .5) * 2.) / .86, wf = fwidth(qf), sf = fract(qf);
float fine = (1. - smoothstep(.14, .42, wf)) * wild * smoothstep(.36, .56, fNoise(p * .11 + 3.));
c = mix(c, c * uLo, smoothstep(.4, .86, sf) * (1. - smoothstep(.94, 1., sf)) * fine * .22);
c = mix(c, mix(c, uHi, .5), smoothstep(0., .06, sf) * (1. - smoothstep(.12, .3, sf)) * fine * .3);
float q2 = u / 23. + n1 * .6, s2 = fract(q2);
float wide = smoothstep(.35, .95, s2) * (1. - smoothstep(.96, 1., s2)) * (1. - smoothstep(.3, .8, fwidth(q2)));
c = mix(c, c * uLo, wide * wild * .3);
c = mix(c, mix(c, uHi, .5), smoothstep(.02, .1, s2) * (1. - smoothstep(.14, .3, s2)) * wild * .34);
// 길: 구역 모래 색을 따라가며 가장자리가 부드럽게 풀린다
vec3 rc = mix(c, uRoadC, .56) * (1.04 - .07 * step(.66, fNoise(p * 1.15 + 3.)) - .05 * step(.7, fNoise(p * 2.1)));
c = mix(c, c * vec3(.93, .86, .84), smoothstep(.08, .42, road) * (1. - core) * .8);
c = mix(c, rc, core);
// 시장 광장의 청록 타일 띠
vec2 mp = p - vec2(0., 58.); float mr = length(mp), ma = atan(mp.y, mp.x) / 6.2832;
float band = smoothstep(13.4, 13.5, mr) * (1. - smoothstep(16.5, 16.6, mr));
if (band > 0.) {
  float a1 = ma * 44., row = floor((mr - 13.5) / 1.5), k = floor(a1 + row * .5);
  vec2 cell = vec2(fract(a1 + row * .5) - .5, fract((mr - 13.5) / 1.5) - .5);
  float grout = 1. - smoothstep(.4, .46, max(abs(cell.x), abs(cell.y)));
  vec3 tc = mod(k + row, 3.) < 1. ? uHi : mod(k + row, 3.) < 2. ? uTeal : uTeal * vec3(1.35, 1.15, 1.05);
  tc = mix(tc, uRoadC * vec3(1., .62, .42), step(abs(cell.x) + abs(cell.y), .2));
  c = mix(c, mix(c * .82, tc, grout), band * .92);
}
c = mix(c, uTeal, (smoothstep(.16, .1, abs(mr - 9.4)) + smoothstep(.16, .1, abs(mr - 17.3))) * .75);
// 모닥불 둘레는 불빛에 물든다
float fd = distance(p, vec2(${f(FIRE.x)}, ${f(FIRE.z)}));
c = mix(c, c * vec3(1.6, 1.14, .72) + vec3(.1, .03, 0.), exp(-fd * fd / 190.) * (.82 + .1 * sin(uTime * 6.) + .06 * sin(uTime * 15.)));
// 모래 바다: 남보라 깊은 곳에서 청록 물가로, 초승달 물마루와 하얀 거품이 밀려온다
float sd = max(seaDist(p, n1 * .6 + n2 * .4), (vWPos.y - 2.6) * 9.);
if (sd < 6.) {
  float sea = smoothstep(.3, -.3, sd) * (1. - core * .0);
  float deep = smoothstep(-2., -17., sd + (n2 - .5) * 5.);
  vec3 sc = mix(mix(uSeaA, uSeaB, smoothstep(0., .5, deep)), uSeaC, smoothstep(.45, 1., deep));
  vec2 e = vec2(dot(p, vec2(.76, .65)), dot(p, vec2(-.65, .76)));
  float lane = floor(e.y / 9.), arc = abs(fract(e.y / 9.) - .5) * 2.;
  float ph = (e.x + arc * arc * 4.2 + fHash(vec2(lane, 3.)) * 7.) / 7.4 - uTime * .13, fr = fract(ph), fw = fwidth(ph);
  float ends = (1. - smoothstep(.55, .92, arc)) * (1. - smoothstep(.25, .7, fw)) * step(.24, fHash(vec2(lane, floor(ph))));
  sc = mix(sc, sc * .8, smoothstep(.3, .92, fr) * ends * .8);
  sc = mix(sc, mix(sc, uFoamC, .9), smoothstep(.0, .03, fr) * (1. - smoothstep(.08, .13 + .05 * (1. - arc), fr)) * ends);
  sc *= .95 + .1 * n3;
  float push = sin(uTime * .7 + n2 * 5.) * .5;
  float foam = smoothstep(1.5, .9, abs(sd + .6 + push * .5) + (n3 - .5) * .9);
  foam = max(foam, .75 * smoothstep(.55, .25, abs(sd + 3.4 + push + (n3 - .5) * 1.6)));
  foam = max(foam, .5 * smoothstep(.45, .2, abs(sd + 6.4 + push * 1.4 + (n2 - .5) * 3.)));
  sc = mix(sc, uFoamC, foam);
  c = mix(c, c * vec3(.86, .8, .84), smoothstep(6., .5, sd) * (1. - sea) * .7);
  c = mix(c, sc, max(sea, smoothstep(.95, .75, abs(sd))) * smoothstep(.5, .8, gN.y));
}
// 발자국은 해 쪽 가장자리가 밝고 안이 어둡다
float lit = fMarks(p - uSunDirG.xz * .22).g;
float mf = 1. - smoothstep(30., 75., distance(vWPos, cameraPosition));
c = mix(c, c * uShadeC * vec3(1.05, .92, .86), .72 * mk.g * mf); c = mix(c, uHi, clamp(lit - mk.g, 0., 1.) * .42 * mf);
c = mix(c, c * uShadeC, clamp(mk.r, 0., 1.) * .75);
diffuseColor.rgb = c;`;

export function openFloor(b) {
  return new Floor(b, { x0: -204, z0: -267.8, w: 408, d: 455.6 });
}

/** 낙타 발자국 한 줄: 다음 놀거리까지 이어진다 */
function camelTrail(F, pts, seed) {
  const R = LP.rng(seed);
  F.walk(LP.curve(pts, 6), 1.25, (x, z, ry, i, dx, dz) => {
    const s = (i % 2 ? 0.55 : -0.55) + R.range(-0.08, 0.08);
    const [px, pz] = [x - dz * s, z + dx * s];
    if (inTemple(px, pz)) return;
    for (const t of [-0.17, 0.17]) F.dot(px - dz * t, pz + dx * t, 0.2, 0.42, ry + t, 1);
  });
}
/** 도마뱀이 지나간 자리: 꼬리 줄과 작은 발 */
function lizardTrail(F, pts) {
  const line = LP.curve(pts, 8);
  F.line(line, 0.2, 0.55);
  F.walk(line, 0.75, (x, z, ry, i, dx, dz) => {
    const s = i % 2 ? 0.42 : -0.42;
    F.dot(x - dz * s, z + dx * s, 0.17, 0.22, ry, 0.9);
  });
}

export function closeFloor(b, F, sun) {
  for (const r of Object.values(ROADS)) F.road(r.pts, r.w, 2.4);
  for (const [x, z, r] of PLAZAS) F.yard(x, z, r, 1.4);
  [
    [[-84, 95], [-70, 82], [-56, 72], [-40, 66], [-30, 64]],
    [[-140, 98], [-146, 80], [-140, 56], [-134, 34]],
    [[-122, 2], [-133, -14], [-130, -40], [-124, -56]],
    [[-46, 46], [-62, 38], [-74, 36], [-86, 34]],
    [[-40, -26], [-52, -50], [-58, -72], [-62, -82]],
    [[42, -26], [52, -48], [62, -70], [67, -82]],
    [[124, -2], [138, -16], [142, -34], [140, -44]],
    [[28, 64], [38, 74], [46, 82], [49, 86]],
    [[-32, 134], [-40, 118], [-46, 104], [-47, 96]],
    [[56, 138], [68, 144], [78, 146]],
    [[-108, -200], [-120, -212], [-134, -222], [-148, -228]],
    [[108, -200], [120, -212], [134, -222], [148, -228]],
    [[-58, -20], [-70, -8], [-84, 2], [-98, 8]],
    [[60, 20], [74, 4], [90, -2], [104, 2]],
    [[66, 84], [72, 64], [86, 44], [104, 30]],
    [[-30, 40], [-48, 14], [-50, -8], [-42, -16]],
  ].forEach((pts, i) => camelTrail(F, pts, i + 3)); // prettier-ignore
  [
    [[-70, 60], [-62, 54], [-58, 46], [-64, 38]],
    [[52, 60], [60, 54], [58, 46], [66, 38]],
    [[-60, -40], [-66, -52], [-60, -62]],
    [[64, -30], [58, -40], [66, -50]],
    [[-20, 108], [-30, 112], [-34, 122]],
    [[20, 104], [30, 110], [38, 106]],
    [[-140, 150], [-120, 152], [-104, 146]],
  ].forEach((pts) => lizardTrail(F, pts)); // prettier-ignore
  // 모래 미끄럼에 먼저 다녀간 아이들의 자국
  for (const pts of CHUTES) for (const s of [-1.6, -1.1, 0.5, 1, 2.1]) F.line(pts.map(([x, z], i) => [x + s, z + s * 0.4 + Math.sin(i + s) * 0.5]), 0.45, 0.9); // prettier-ignore
  F.shadeProps(sun);
  F.finish({
    key: 'desert-floor',
    pars: PARS,
    main: MAIN,
    uniforms: {
      uSunDirG: { value: new THREE.Vector3(...sun).normalize() },
      uLo: col(0xd9a2a8),
      uHi: col(0xfff0cc),
      uRoadC: col(0xffeec6),
      uTeal: col(0x3fb3ad),
      uSeaA: col(0x5fd0cc),
      uSeaB: col(0x4a93d6),
      uSeaC: col(0x6a62c8),
      uFoamC: col(0xfff8ec),
      uShadeC: col(0xa678a0),
    },
  });
}

