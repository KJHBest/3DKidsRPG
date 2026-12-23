// 꾸미기 카탈로그(데이터) + 로우폴리 모델. 저장 형식: save.owned = ['hat:crown', ...], save.outfit = { hat:'crown', ... }
//   price  : 코인 가격(0 = 처음부터 보유)
//   unlock : 구매 전에 만족해야 하는 조건. {stars:n} 별조각 n개 이상 | {world:id} 그 월드 클리어 | {perfect:id} 그 월드의 할 일을 모두 끝냄
//   gift   : 사는 것이 아니라 조건을 채우면 저절로 내 것이 되는 선물(가격 0)
// 가격 기준: 월드 하나를 놀면 코인 약 350~500개(할 일 보상 포함) → 마음에 드는 것 1~2개를 산다.
//   swatch : (색 전용) 목록에 보일 [위, 아래] 색
import * as THREE from 'three';
import * as LP from '../gfx/lowpoly.js';
import { getMat, patch } from '../gfx/materials.js';
import { shareGeometry } from '../gfx/detail.js';

export const CATALOG = {
  color: [
    { id: 'mint', name: '말랑 민트', price: 0, desc: '처음 만난 그 색', swatch: ['#a6f7dc', '#35c7b0'] },
    { id: 'sky', name: '소다 하늘', price: 60, desc: '톡톡 튀는 소다맛', swatch: ['#b5e6ff', '#4aa3f2'] },
    { id: 'lemon', name: '새콤 레몬', price: 60, desc: '보기만 해도 침이 꿀꺽', swatch: ['#ffffb0', '#dccf2a'] },
    { id: 'peach', name: '말랑 복숭아', price: 60, desc: '보송보송 달콤해', swatch: ['#ffd7bd', '#fb8f6c'] },
    { id: 'pink', name: '딸기 우유', price: 80, desc: '달콤한 분홍 말랑이', swatch: ['#ffc9de', '#f56fa3'] },
    { id: 'lime', name: '연두 젤리', price: 80, desc: '풀밭에서 숨바꼭질', swatch: ['#d8f79a', '#6fc23f'] },
    { id: 'grape', name: '포도 젤리', price: 100, desc: '한 알만 먹으면 안 돼?', swatch: ['#dcc4ff', '#8c62e0'] },
    { id: 'cherry', name: '앵두 사탕', price: 100, desc: '반짝반짝 빨간 사탕', swatch: ['#ffab9e', '#e0384f'] },
    { id: 'milk', name: '우유 푸딩', price: 120, desc: '하얗고 부드러워', swatch: ['#ffffff', '#cfd6ee'] },
    { id: 'choco', name: '초코 푸딩', price: 120, desc: '진한 초콜릿 향기', swatch: ['#d9a37c', '#7a4632'] },
    { id: 'night', name: '밤하늘 젤리', price: 160, desc: '달님이 숨어 있어', swatch: ['#8b9bf0', '#2f3a8f'] },
    { id: 'rainbow', name: '무지개 젤리', price: 420, desc: '일곱 빛깔이 출렁출렁', swatch: ['#ff9fc8', '#6fd3ff'] },
    {
      id: 'galaxy',
      name: '은하수 젤리',
      price: 480,
      unlock: { stars: 9 },
      desc: '몸속에 별이 반짝여',
      swatch: ['#c08bff', '#2a1a66'],
    },
    {
      id: 'gold',
      name: '황금 슬라임',
      price: 550,
      unlock: { stars: 15 },
      desc: '전설의 황금 말랑이',
      swatch: ['#fff0a0', '#d98a18'],
    },
  ],
  hat: [
    { id: 'sprout', name: '새싹', price: 60, desc: '머리에서 쏘옥!' },
    { id: 'straw', name: '밀짚모자', price: 80, desc: '햇볕 아래 산책용' },
    { id: 'party', name: '고깔모자', price: 90, desc: '오늘은 신나는 날' },
    { id: 'bunny', name: '토끼 귀', price: 120, desc: '깡충깡충 쫑긋' },
    { id: 'cat', name: '고양이 귀', price: 120, desc: '야옹 하고 울어볼까' },
    { id: 'flower', name: '꽃화관', price: 150, desc: '초원마을 꽃을 엮었어' },
    { id: 'chef', name: '요리사 모자', price: 130, desc: '오늘 메뉴는 푸딩!' },
    { id: 'santa', name: '산타 모자', price: 150, desc: '선물 주러 왔어' },
    { id: 'explorer', name: '탐험가 모자', price: 160, desc: '모험가의 필수품' },
    { id: 'headphones', name: '헤드폰', price: 180, desc: '둠칫둠칫 리듬 타기' },
    { id: 'pirate', name: '해적 모자', price: 200, desc: '보물은 내 거야!' },
    { id: 'wizard', name: '마법사 모자', price: 230, desc: '별빛 마법을 쓸 것 같아' },
    { id: 'unicorn', name: '유니콘 뿔', price: 260, desc: '무지개 갈기가 찰랑' },
    { id: 'crown', name: '왕관', price: 360, desc: '슬라임 나라의 임금님' },
    { id: 'astro', name: '우주 헬멧', price: 420, desc: '별나라까지 슝!' },
    { id: 'starcrown', name: '별조각 왕관', price: 380, unlock: { stars: 18 }, desc: '별을 모은 영웅의 왕관' },
    // ── 월드 선물(할 일을 모두 끝내면 받는다) ──
    { id: 'windmill', name: '빙글 풍차 모자', price: 0, gift: true, unlock: { perfect: 'meadow' }, desc: '달리면 날개가 쌩쌩' },
    {
      id: 'conductor',
      name: '꼬마 기관사 모자',
      price: 0,
      gift: true,
      unlock: { perfect: 'park' },
      desc: '칙칙폭폭, 출발합니다!',
    },
    { id: 'pharaoh', name: '황금 파라오 관', price: 0, gift: true, unlock: { perfect: 'desert' }, desc: '사막의 꼬마 임금님' },
    { id: 'toucan', name: '큰부리새 친구', price: 0, gift: true, unlock: { perfect: 'amazon' }, desc: '머리 위가 내 자리야!' },
  ],
  wings: [
    { id: 'fairy', name: '요정 날개', price: 150, desc: '하늘하늘 투명해' },
    { id: 'leaf', name: '나뭇잎 날개', price: 180, desc: '바람을 타는 잎사귀' },
    { id: 'bat', name: '박쥐 날개', price: 190, desc: '밤에도 파닥파닥' },
    { id: 'angel', name: '천사 날개', price: 220, desc: '깃털처럼 포근해' },
    { id: 'butterfly', name: '나비 날개', price: 240, desc: '꽃밭의 알록달록 무늬' },
    { id: 'dragon', name: '드래곤 날개', price: 360, unlock: { world: 'volcano' }, desc: '화산에서 얻은 용기' },
    { id: 'mech', name: '기계 날개', price: 420, desc: '제트 엔진 점화!' },
    { id: 'rainbow', name: '무지개 날개', price: 480, desc: '일곱 빛깔 깃털' },
    { id: 'starlight', name: '별빛 날개', price: 420, unlock: { stars: 12 }, desc: '밤하늘을 접어 만들었어' },
    // ── 월드 선물 ──
    { id: 'frost', name: '눈꽃 날개', price: 0, gift: true, unlock: { perfect: 'snow' }, desc: '설원의 얼음으로 만들었어' },
    { id: 'comet', name: '혜성 날개', price: 0, gift: true, unlock: { perfect: 'sky' }, desc: '별꼬리를 휘날리며 슝!' },
  ],
  face: [
    { id: 'heartcheek', name: '하트 볼 스티커', price: 60, desc: '볼이 두근두근' },
    { id: 'glasses', name: '동글 안경', price: 80, desc: '똑똑해 보이지?' },
    { id: 'mustache', name: '콧수염', price: 80, desc: '에헴, 신사 슬라임' },
    { id: 'clown', name: '빨간 코', price: 90, desc: '웃음이 빵 터져' },
    { id: 'patch', name: '해적 안대', price: 120, desc: '한쪽 눈은 비밀이야' },
    { id: 'sunglasses', name: '선글라스', price: 130, desc: '멋쟁이 슬라임' },
    { id: 'heroMask', name: '영웅 가면', price: 150, desc: '정체는 비밀!' },
    { id: 'starglasses', name: '별 안경', price: 180, desc: '파티의 주인공' },
  ],
  back: [
    { id: 'ribbon', name: '왕리본', price: 60, desc: '등에 커다란 리본' },
    { id: 'scarf', name: '포근 목도리', price: 100, desc: '설원에서도 따뜻해' },
    { id: 'tube', name: '오리 튜브', price: 130, desc: '꽥! 물놀이 준비 끝' },
    { id: 'backpack', name: '모험 배낭', price: 140, desc: '간식이 가득해' },
    { id: 'shell', name: '거북 등딱지', price: 160, desc: '느릿느릿? 아니 빨라!' },
    { id: 'cape', name: '영웅 망토', price: 200, desc: '바람에 펄럭펄럭' },
    { id: 'jetpack', name: '꼬마 로켓', price: 300, desc: '3, 2, 1, 발사!' },
    { id: 'royal', name: '임금님 망토', price: 360, unlock: { world: 'castle' }, desc: '성곽을 지킨 영웅에게' },
    // ── 월드 선물 ──
    { id: 'minivolcano', name: '꼬마 화산', price: 0, gift: true, unlock: { perfect: 'volcano' }, desc: '뽀글뽀글 연기가 퐁퐁' },
    { id: 'moon', name: '달빛 망토', price: 0, gift: true, unlock: { perfect: 'castle' }, desc: '밤하늘을 두른 기사님' },
  ],
  trail: [
    { id: 'stardust', name: '별가루', price: 80, desc: '지나간 자리가 반짝' },
    { id: 'petal', name: '꽃잎', price: 100, desc: '살랑살랑 봄바람' },
    { id: 'bubble', name: '비눗방울', price: 100, desc: '몽글몽글 둥실' },
    { id: 'heart', name: '하트', price: 130, desc: '사랑이 퐁퐁' },
    { id: 'note', name: '음표', price: 130, desc: '발걸음마다 노래가' },
    { id: 'rainbow', name: '무지개 길', price: 300, desc: '일곱 빛깔 꼬리' },
    { id: 'comet', name: '별똥별', price: 360, unlock: { stars: 9 }, desc: '소원을 빌어봐' },
  ],
};
/** 부위 표시 순서와 한국어 이름 */
export const CATEGORIES = [
  ['color', '색'],
  ['hat', '모자'],
  ['wings', '날개'],
  ['face', '얼굴'],
  ['back', '등'],
  ['trail', '꼬리 효과'],
];

// ───────────────── 카탈로그 헬퍼 ─────────────────
export const findItem = (cat, id) => CATALOG[cat]?.find((i) => i.id === id) ?? null;
export const itemKey = (cat, id) => `${cat}:${id}`;
/** 가지고 있는가 (가격 0 = 기본 보유, 선물 = 조건을 채우면 보유) */
export function isOwned(save, cat, id) {
  const it = findItem(cat, id);
  if (save.data.owned.includes(itemKey(cat, id))) return true;
  return it?.gift ? !isLocked(it, save) : it?.price === 0;
}
/** 저장된 차림에서 없어진 아이템을 벗긴다(없는 색은 민트로) */
export function cleanOutfit(o) {
  for (const [cat] of CATEGORIES) if (o[cat] && !findItem(cat, o[cat])) o[cat] = cat === 'color' ? 'mint' : null;
}
/** 해금 조건을 아직 못 채웠는가 (save: Save 인스턴스) */
export function isLocked(item, save) {
  const u = item?.unlock;
  if (!u) return false;
  if (u.stars != null && save.starCount < u.stars) return true;
  if (u.perfect != null && !save.data.worlds[u.perfect]?.perfect) return true;
  return u.world != null && !save.data.worlds[u.world]?.cleared;
}
/** 잠금 안내 문구(명사형). worldName: (id)=>이름 */
export function unlockText(item, worldName = (id) => id) {
  const u = item?.unlock;
  if (!u) return '';
  if (u.stars != null) return `별조각 ${u.stars}개 모으기`;
  if (u.perfect != null) return `${worldName(u.perfect)} 할 일 모두 끝내기`;
  return `${worldName(u.world)} 클리어하기`;
}
/** 잠금 안내 문장. 선물과 사는 물건을 구분해 끝까지 말해 준다 */
export function unlockHint(item, worldName = (id) => id) {
  const u = item?.unlock;
  if (!u) return '';
  if (u.stars != null) return `별조각을 ${u.stars}개 모으면 살 수 있어!`;
  if (u.perfect != null) return `${worldName(u.perfect)}의 할 일을 모두 끝내면 선물로 받아!`;
  return `${worldName(u.world)}에서 무지개 문까지 가면 살 수 있어!`;
}
/** 그 월드의 할 일을 모두 끝내면 받는 선물. {cat, item, key:'hat:conductor'} | null */
export function giftOf(worldId) {
  for (const [cat] of CATEGORIES) {
    const item = CATALOG[cat].find((i) => i.gift && i.unlock.perfect === worldId);
    if (item) return { cat, item, key: itemKey(cat, item.id) };
  }
  return null;
}

// ───────────────── 몸 형태 (꾸미기 맞춤 기준) ─────────────────
/** 슬라임 몸: 아래가 퍼진 찹쌀떡. 원점은 발바닥, 정수리 높이 = cy + up */
export const BODY = { r: 0.6, cy: 0.4, up: 0.56, down: 0.4 };
export const TOP = BODY.cy + BODY.up;
/** 껍질 안에 들어가는 속몸의 크기와 띄운 높이. 얼굴은 이 속몸에 그려진다 */
export const CORE = 0.86,
  CORE_Y = 0.055;
/** 높이 y에서 몸 표면까지의 반지름 */
export function bodyRadius(y) {
  const d = y > BODY.cy ? (y - BODY.cy) / BODY.up : (y - BODY.cy) / BODY.down,
    c = Math.sqrt(Math.max(0, 1 - d * d));
  return BODY.r * (d > 0 ? c ** 0.95 : c ** 0.4 * (1 - d * 0.04));
}

// ───────────────── 모델링 도구 ─────────────────
const { place: P, paint, merge, cyl, cone, ico, torus, box, bevelBox, extrude } = LP;
const PI = Math.PI,
  TAU = PI * 2;
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
/** 회전체. pts [[반지름,y],...] 는 바깥면 기준 아래→위 순서 */
const lathe = (pts, seg, color, o) =>
  paint(
    new THREE.LatheGeometry(
      pts.map(([x, y]) => new THREE.Vector2(x, y)),
      seg,
    ),
    color,
    o,
  );
/** 휘어진 원뿔/기둥. off(t)=>[x,z] 는 높이 비율 t에서의 중심 이동, rad(t)=>반지름 */
function stalk(h, rows, seg, rad, off, color, o) {
  const g = new THREE.CylinderGeometry(1, 1, h, seg, rows).translate(0, h / 2, 0),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = LP.clamp(p.getY(i) / h),
      r = Math.max(0.001, rad(t)),
      [x, z, y = 0] = off(t);
    p.setXYZ(i, p.getX(i) * r + x, p.getY(i) + y, p.getZ(i) * r + z);
  }
  return paint(g, color, o);
}
/** 점들을 잇는 둥근 줄 */
const tube = (pts, r, color, seg = 10, o) =>
  paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), seg, r, 5), color, o);
/** 도톰한 잎/깃털: 길이 방향 +X, 밑동이 원점 */
const petal = (len, w, d, color, tip, seed = 1) =>
  paintAlong(
    new THREE.IcosahedronGeometry(0.5, 0)
      .rotateZ(0.55)
      .scale(len / 0.94, w, d)
      .translate(len / 2, 0, 0),
    color,
    tip,
    'x',
    seed,
  );
/** 축 방향 그라데이션으로 칠하기 */
function paintAlong(geo, c0, c1, axis = 'x', seed = 1, jitter = 0.05) {
  const g = paint(geo, 0xffffff, { jitter, seed }),
    p = g.attributes.position,
    c = g.attributes.color,
    k = 'xyz'.indexOf(axis),
    a = new THREE.Color(c0),
    b = new THREE.Color(c1 ?? c0),
    m = new THREE.Color();
  const lo = g.boundingBox.min.getComponent(k),
    hi = g.boundingBox.max.getComponent(k);
  for (let i = 0; i < p.count; i += 3) {
    const v = (p.getComponent(i, k) + p.getComponent(i + 1, k) + p.getComponent(i + 2, k)) / 3;
    m.lerpColors(a, b, LP.clamp((v - lo) / (hi - lo || 1)));
    for (let q = i; q < i + 3; q++) c.setXYZ(q, c.getX(q) * m.r, c.getY(q) * m.g, c.getZ(q) * m.b);
  }
  return g;
}
const heartPts = (s) =>
  [
    [0, -0.5],
    [-0.42, -0.08],
    [-0.5, 0.2],
    [-0.36, 0.42],
    [-0.15, 0.42],
    [0, 0.24],
    [0.15, 0.42],
    [0.36, 0.42],
    [0.5, 0.2],
    [0.42, -0.08],
  ]
    .map(([x, y]) => [x * s, y * s])
    .reverse();
const starPts = (r, k = 0.5, n = 5) =>
  range(n * 2, (i) => {
    const a = (i / (n * 2)) * TAU + PI / 2,
      q = i % 2 ? r * k : r;
    return [Math.cos(a) * q, Math.sin(a) * q];
  });
const star = (r, d, color, k) => extrude(starPts(r, k), d, color, { bevel: r * 0.12 });
/** XY 평면에 그린 납작한 지오메트리를 몸 앞면 곡면에 감아 붙인다. x = 표면을 따라 잰 거리, lift = 표면에서 띄울 거리 */
function wrap(geo, lift = 0.01) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i),
      a = p.getX(i) / BODY.r,
      r = bodyRadius(y) + lift + p.getZ(i);
    p.setXYZ(i, Math.sin(a) * r, y, Math.cos(a) * r);
  }
  geo.computeVertexNormals();
  return geo;
}
/** 얼굴이 그려진 속몸 표면에 붙인다(좌표는 wrap 과 같은 기준) */
const wrapCore = (geo, lift = 0.01) => wrap(geo, lift).scale(CORE, CORE, CORE).translate(0, CORE_Y, 0);
/** 몸 표면의 점과 바깥 방향. a: 둘레 각도(0 = 앞), y: 높이 */
function onBody(a, y, lift = 0.015) {
  const e = 0.01,
    slope = (bodyRadius(y + e) - bodyRadius(y - e)) / (2 * e);
  const n = new THREE.Vector3(Math.sin(a), -slope, Math.cos(a)).normalize(),
    r = bodyRadius(y);
  return { p: new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r).addScaledVector(n, lift), n };
}
/** 납작한 끈. at(t) => {p, n}: t 0..1 의 위치와 바깥 방향. w: 폭, d: 두께 */
function strap(at, w, d, color, { seg = 16, closed = false, ...o } = {}) {
  const v = [],
    rings = range(seg + 1, (i) => {
      const t = i / seg,
        h = 0.01,
        { p, n } = at(t);
      const q0 = at(closed ? (t - h + 1) % 1 : Math.max(0, t - h)).p,
        q1 = at(closed ? (t + h) % 1 : Math.min(1, t + h)).p;
      const side = q1
          .sub(q0)
          .cross(n)
          .normalize()
          .multiplyScalar(w / 2),
        up = n.clone().multiplyScalar(d);
      return [p.clone().sub(side), p.clone().sub(side).add(up), p.clone().add(side).add(up), p.clone().add(side)];
    });
  const quad = (a, b, c, e) => {
    for (const q of [a, b, c, a, c, e]) v.push(q.x, q.y, q.z);
  };
  for (let i = 0; i < seg; i++)
    for (let k = 0; k < 4; k++) quad(rings[i][k], rings[i][(k + 1) % 4], rings[i + 1][(k + 1) % 4], rings[i + 1][k]);
  if (!closed) {
    quad(rings[0][3], rings[0][2], rings[0][1], rings[0][0]);
    quad(...rings[seg]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  return paint(g, color, o);
}
/** 안팎 타원 사이의 띠(안경테, 가면). XY 평면, 두께 d */
function annulus(cx, cy, rIn, rOut, d, color, seg = 14, o) {
  const v = [],
    at = (i, r, z) => {
      const a = (i / seg) * TAU;
      return [cx + Math.cos(a) * r[0], cy + Math.sin(a) * r[1], z];
    };
  const quad = (a, b, c, e) => v.push(...a, ...b, ...c, ...a, ...c, ...e);
  for (let i = 0; i < seg; i++) {
    quad(at(i, rIn, d), at(i, rOut, d), at(i + 1, rOut, d), at(i + 1, rIn, d));
    quad(at(i, rOut, d), at(i, rOut, 0), at(i + 1, rOut, 0), at(i + 1, rOut, d));
    quad(at(i, rIn, 0), at(i, rIn, d), at(i + 1, rIn, d), at(i + 1, rIn, 0));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  return paint(g, color, o);
}
const RAINBOW = [0xff6b7d, 0xffa24d, 0xffdf57, 0x74dd74, 0x57c4ff, 0x6f86ff, 0xc07bff];

// ───────────────── 꾸미기 전용 재질 (공유) ─────────────────
const TOY =
  'vec3 nT = inverseTransformDirection(normal, viewMatrix); outgoingLight += diffuseColor.rgb * (.13 + .16 * clamp(dot(nT, -uSunDir) * .5 + .5, 0., 1.));';
const _mats = {};
export function cosMat(key) {
  return (_mats[key] ??=
    {
      // 장난감 플라스틱/펠트: 그늘에서도 색이 탁해지지 않게 반사광을 더한다
      toy: () =>
        patch(new THREE.MeshLambertMaterial({ vertexColors: true }), {
          rim: 1.1,
          key: 'cosToy',
          fragment: `{ ${TOY} outgoingLight = min(outgoingLight, vec3(.96)); }`,
        }),
      // 날개: 얇아서 빛이 비쳐 보인다
      wing: () =>
        patch(new THREE.MeshLambertMaterial({ vertexColors: true }), {
          rim: 1.4,
          key: 'cosWing',
          fragment: `{ ${TOY} outgoingLight += diffuseColor.rgb * .14; outgoingLight = min(outgoingLight, vec3(.96)); }`,
        }),
      // 금속: 노멀에 따라 하늘/땅을 비추는 띠 + 또렷한 하이라이트
      metal: () =>
        patch(new THREE.MeshLambertMaterial({ vertexColors: true }), {
          rim: 1.6,
          key: 'cosMetal',
          fragment: /* glsl */ `{
      vec3 nM = inverseTransformDirection(normal, viewMatrix), vM = normalize(cameraPosition - vWPos), rM = reflect(-vM, nM);
      float band = smoothstep(-.1, .25, rM.y) * .5 + smoothstep(.45, .6, rM.y) * .35 - smoothstep(.75, .95, rM.y) * .2;
      outgoingLight = outgoingLight * (.80 + band * .6) + diffuseColor.rgb * .24 + diffuseColor.rgb * pow(max(dot(rM, uSunDir), 0.), 14.) * .8; outgoingLight = min(outgoingLight, vec3(1.12)); }`,
        }),
      // 하늘거리는 천: aCloth = 펄럭임 세기(0..1)
      cloth: () =>
        patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true }), {
          rim: 1,
          key: 'cosCloth',
          fragment: `{ ${TOY} }`,
          onShader: (sh) => {
            sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aCloth;').replace(
              '#include <begin_vertex>',
              `#include <begin_vertex>
        { float cw = sin(uTime * 5.2 + position.x * 5. - position.y * 6.) + .5 * sin(uTime * 8.3 + position.x * 9. + position.y * 3.); transformed.z += cw * aCloth * .06 - aCloth * .02; transformed.x += sin(uTime * 3.7 - position.y * 5.) * aCloth * .02; }`,
            );
          },
        }),
      // 비치는 날개/유리
      gauze: () =>
        patch(
          new THREE.MeshLambertMaterial({
            vertexColors: true,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.72,
            depthWrite: false,
          }),
          {
            rim: 2.4,
            key: 'cosGauze',
            fragment:
              'outgoingLight += diffuseColor.rgb * (.14 + .12 * sin(uTime * 2. + vWPos.y * 9.)); outgoingLight = min(outgoingLight, vec3(1.1));',
          },
        ),
      visor: () =>
        patch(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.16, depthWrite: false }), {
          rim: 1,
          key: 'cosVisor',
          fragment: /* glsl */ `{
      vec3 nV = inverseTransformDirection(normal, viewMatrix), vV = normalize(cameraPosition - vWPos); float fV = pow(1. - max(dot(nV, vV), 0.), 2.5);
      vec3 hV = normalize(vV + normalize(vec3(uSunDir.x, uSunDir.y + .4, uSunDir.z))); float sV = smoothstep(.965, .975, dot(nV, hV));
      outgoingLight = mix(vec3(.55, .8, 1.), vec3(1.), sV); diffuseColor.a = clamp(.07 + fV * .6 + sV * .5, 0., .85); }`,
        }),
      visorPink: () =>
        patch(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false }), {
          rim: 2,
          key: 'cosPink',
        }),
      // 얼음: 각진 면마다 번쩍이고 속에서 푸른빛이 난다
      frost: () =>
        patch(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x6fb8ff, emissiveIntensity: 0.34 }), {
          rim: 2.4,
          key: 'cosFrost',
          fragment: /* glsl */ `{
      vec3 nI = inverseTransformDirection(normal, viewMatrix), vI = normalize(cameraPosition - vWPos), rI = reflect(-vI, nI);
      outgoingLight = mix(outgoingLight, vec3(1.02), smoothstep(.9, .97, dot(nI, normalize(vI + uSunDir))) * .75);
      outgoingLight += vec3(.10, .16, .22) * smoothstep(.1, .8, rI.y); outgoingLight = min(outgoingLight, vec3(1.05)); }`,
        }),
      // 혜성 꼬리: 밑동에서 끝으로 빛이 흘러간다
      comet: () =>
        patch(new THREE.MeshBasicMaterial({ vertexColors: true }), {
          rim: 0,
          key: 'cosComet',
          fragment: /* glsl */ `{
      vec3 nC = normalize(cross(dFdx(vWPos), dFdy(vWPos))); float f = abs(nC.y) * .25 + .82;
      float run = pow(.5 + .5 * sin(vRun * 7. - uTime * 6.), 6.);
      outgoingLight = outgoingLight * f + (outgoingLight * .6 + .18) * run * smoothstep(1.35, .2, vRun); outgoingLight = min(outgoingLight, vec3(1.35)); }`,
          onShader: (sh) => {
            sh.vertexShader = sh.vertexShader
              .replace('void main() {', 'varying float vRun;\nvoid main() {')
              .replace(
                '#include <begin_vertex>',
                '#include <begin_vertex>\n vRun = length(position.xy); transformed.y += sin(uTime * 4. - vRun * 5.) * .035 * vRun * vRun;',
              );
            sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying float vRun;\nvoid main() {');
          },
        }),
      // 밤하늘 천: 펄럭이는 천에 반짝이는 별이 박혀 있다
      nightcloth: () =>
        patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true }), {
          rim: 1.3,
          key: 'cosNight',
          fragment: /* glsl */ `{ ${TOY}
      vec2 g = vec2(atan(vCP.x, -vCP.z) * 5.2, vCP.y * 9.); vec2 id = floor(g), q = fract(g) - .5;
      float h = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5); q += (vec2(h, fract(h * 57.)) - .5) * .5;
      float a = atan(q.x, q.y), r = length(q) * (1. + .42 * cos(a * (h > .75 ? 5. : 4.)));
      float st = smoothstep(.17, .09, r / (.55 + h * .6)) * step(.42, h); outgoingLight = mix(outgoingLight, mix(vec3(1., .93, .62), vec3(.8, .9, 1.), fract(h * 13.)), st * (.6 + .4 * sin(uTime * 2.4 + h * 40.))); }`,
          onShader: (sh) => {
            sh.vertexShader = sh.vertexShader
              .replace('#include <common>', '#include <common>\nattribute float aCloth; varying vec3 vCP;')
              .replace(
                '#include <begin_vertex>',
                `#include <begin_vertex>
        vCP = position; { float cw = sin(uTime * 5.2 + position.x * 5. - position.y * 6.) + .5 * sin(uTime * 8.3 + position.x * 9. + position.y * 3.); transformed.z += cw * aCloth * .06 - aCloth * .02; transformed.x += sin(uTime * 3.7 - position.y * 5.) * aCloth * .02; }`,
              );
            sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCP;');
          },
        }),
      jet: () => patch(new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.3, 1.3, 1.3) }), { rim: 0 }),
    }[key]?.() ?? getMat(key));
}
/** o.name: tick() 에서 움직일 파트 이름, o.at: 그 파트의 회전 중심 */
const part = (geo, mat = 'toy', o = {}) => ({ geo, mat, ...o });

// ───────────────── 모자 (원점 = 정수리) ─────────────────
/** 복슬복슬한 털 고리 */
const fluff = (r, y, t, n, dark = 99) =>
  merge([
    P(torus(r, t * 0.86, 6, n, 0xffffff, { jitter: 0.03 }), { rx: PI / 2, y }),
    ...range(n, (i) =>
      ico(t * (0.92 + (i % 3) * 0.07), 1, i % dark === dark - 1 ? 0x54434f : 0xffffff, { jitter: 0.03, seed: i }).translate(
        Math.sin(((i + 0.5) / n) * TAU) * r,
        y + (i % 2 ? 0.012 : -0.012),
        Math.cos(((i + 0.5) / n) * TAU) * r,
      ),
    ),
  ]);
const gem = (r, color) => paint(new THREE.OctahedronGeometry(r, 0), color, { jitter: 0.16 });
const leafGeo = (len, w, c = 0x58c04a, tip = 0xb6ec6a, seed) => petal(len, w, 0.05, c, tip, seed);
/** 아래로 살짝 굽은 큰 부리. 길이 방향 +Z */
function beakGeo(len, h, w, drop) {
  const g = new THREE.CylinderGeometry(1, 1, len, 7, 5).translate(0, len / 2, 0).rotateX(PI / 2),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = LP.clamp(p.getZ(i) / len),
      k = Math.max(0.03, (1 - t ** 2.4) ** 0.6);
    p.setXYZ(i, p.getX(i) * w * k, p.getY(i) * h * k + Math.sin(t * 2.2) * 0.02 - t ** 2.2 * drop, p.getZ(i));
  }
  return g;
}
/** 챙 + 둥근 갓 (밀짚/탐험가 공용) */
function brimHat({ brim, droop, crownR, crownH, color, light, seg = 14 }) {
  return lathe(
    [
      [0.4, -0.2],
      [brim, -0.2 - droop],
      [brim + 0.015, -0.17 - droop],
      [0.47, -0.14],
      [crownR, crownH * 0.35],
      [crownR * 0.82, crownH * 0.82],
      [crownR * 0.4, crownH],
      [0, crownH * 1.02],
    ],
    seg,
    color,
    { top: light, topMix: 0.8, jitter: 0.09 },
  );
}
const HATS = {
  sprout: {
    bounce: 1.4,
    make: () => [
      part(
        merge([
          stalk(
            0.3,
            4,
            6,
            (t) => 0.045 - t * 0.015,
            (t) => [Math.sin(t * 2) * 0.03, -t * t * 0.03],
            0x4fae4a,
            { top: 0x8ada5c },
          ).translate(0, -0.05, 0),
          P(leafGeo(0.4, 0.26, 0x4fbf4e, 0xc2f277, 2), { x: 0.02, y: 0.23, rz: 0.42, rx: 0.25 }),
          P(leafGeo(0.34, 0.23, 0x57c652, 0xc2f277, 3), { x: 0.02, y: 0.23, ry: PI, rz: 0.55, rx: -0.2 }),
        ]),
      ),
    ],
  },
  straw: {
    tilt: -0.12,
    make: () => [
      part(
        merge([
          brimHat({ brim: 0.84, droop: 0.03, crownR: 0.41, crownH: 0.27, color: 0xe0ad4e, light: 0xffe59a, seg: 16 }),
          lathe(
            [
              [0.485, -0.16],
              [0.47, -0.02],
              [0.44, 0.0],
            ],
            16,
            0xe8574f,
          ),
          ...range(16, (i) =>
            P(box(0.03, 0.012, 0.34, 0xc78f3a, { seed: i }), { y: -0.185, z: 0 })
              .translate(0, 0, 0.64)
              .rotateY((i / 16) * TAU + 0.1),
          ),
          P(LP.flower({ color: 0xffffff, center: 0xffc93a, h: 0.02, r: 0.12 }), { x: 0.34, y: -0.06, z: 0.33, rx: 1.1, ry: 0.8 }),
        ]),
      ),
    ],
  },
  party: {
    tilt: -0.06,
    bounce: 0.5,
    make: () => {
      const h = 0.62,
        r = (t) => 0.3 * (1 - t) + 0.012;
      return [
        part(
          merge([
            ...range(5, (i) => {
              const a = i / 5,
                b = (i + 1) / 5;
              return P(cyl(r(b), r(a), h / 5, 9, [0xff6f9f, 0xfff0b8, 0x4fc8f0, 0xfff0b8, 0xff6f9f][i]), { y: a * h - 0.09 });
            }),
            ...range(9, (i) =>
              ico(0.05, 0, i % 2 ? 0xffffff : 0xffd95a).translate(
                Math.cos((i / 9) * TAU) * 0.3,
                -0.08,
                Math.sin((i / 9) * TAU) * 0.3,
              ),
            ),
            paint(LP.roughen(new THREE.IcosahedronGeometry(0.105, 1), 0.025), 0xffd95a, { jitter: 0.1 }).translate(
              0,
              h - 0.06,
              0,
            ),
          ]),
        ),
      ];
    },
  },
  bunny: {
    bounce: 1.7,
    make: () => {
      const ear = (fold) => {
        const off = (t) => [0, fold ? -0.6 * Math.max(0, t - 0.55) ** 2 : -t * t * 0.1, fold ? -Math.max(0, t - 0.55) * 0.55 : 0],
          w = (t) => 0.115 * Math.sin(PI * (0.2 + t * 0.78)) ** 0.7;
        const out = stalk(0.68, 7, 8, w, off, 0xffffff, { top: 0xffeef4 }),
          inn = stalk(0.56, 7, 6, (t) => w(t) * 0.62, off, 0xffa9c4, { top: 0xffc9da });
        return [P(out, { sz: 0.6 }), P(inn, { y: 0.05, z: 0.035, sz: 0.62 })];
      };
      return [
        part(
          merge([
            ...ear(false).map((g) => P(g, { x: 0.17, y: -0.09, rz: -0.16 })),
            ...ear(true).map((g) => P(g, { x: -0.17, y: -0.09, rz: 0.24 })),
          ]),
        ),
      ];
    },
  },
  cat: {
    bounce: 0.6,
    make: () => [
      part(
        merge(
          [-1, 1].flatMap((s) => [
            P(paint(new THREE.ConeGeometry(0.24, 0.46, 4).rotateY(PI / 4).scale(1, 1, 0.5), 0x6a6080, { top: 0x9d93bd }), {
              x: s * 0.31,
              y: 0.02,
              z: 0.02,
              rz: -s * 0.42,
              ry: s * 0.2,
            }),
            P(paint(new THREE.ConeGeometry(0.15, 0.31, 4).rotateY(PI / 4).scale(1, 1, 0.4), 0xff9fbe, { top: 0xffc6d8 }), {
              x: s * 0.305,
              y: 0.0,
              z: 0.085,
              rz: -s * 0.42,
              ry: s * 0.2,
            }),
          ]),
        ),
      ),
    ],
  },
  flower: {
    make: () => {
      const C = [0xff7eb0, 0xfff3c4, 0xffb052, 0xb08cff, 0xffffff, 0xff8f8f, 0x79c8ff];
      return [
        part(
          merge([
            P(torus(0.42, 0.045, 5, 18, 0x5fb04a, { jitter: 0.12 }), { rx: PI / 2, y: -0.15 }),
            ...range(16, (i) =>
              P(leafGeo(0.16, 0.1, 0x4fae4a, 0x9ee05f, i), { rz: 0.25, y: i % 2 ? -0.13 : -0.18 })
                .translate(0.42, 0, 0)
                .rotateY((i / 16) * TAU + 0.2),
            ),
            ...range(9, (i) =>
              P(
                LP.flower({
                  color: C[i % 7],
                  center: C[i % 7] === 0xfff3c4 ? 0xff9a3c : 0xffe066,
                  h: 0.01,
                  r: i % 3 ? 0.105 : 0.14,
                  petals: 5,
                }),
                { rz: -0.85, x: 0.45, y: -0.11 },
              ).rotateY((-i / 9) * TAU - PI / 2 + 0.05),
            ),
          ]),
        ),
      ];
    },
  },
  chef: {
    bounce: 0.5,
    tilt: -0.06,
    make: () => [
      part(
        merge([
          lathe(
            [
              [0.36, -0.17],
              [0.375, 0.1],
              [0.36, 0.12],
            ],
            14,
            0xf2efe6,
            { jitter: 0.03 },
          ),
          lathe(
            [
              [0.385, -0.15],
              [0.39, -0.08],
              [0.375, -0.07],
            ],
            14,
            0x59b7e8,
          ),
          ...range(6, (i) =>
            ico(0.2, 1, 0xffffff, { jitter: 0.03, seed: i, top: 0xfffdf4 }).translate(
              Math.cos((i / 6) * TAU) * 0.23,
              0.22 + (i % 2) * 0.03,
              Math.sin((i / 6) * TAU) * 0.23,
            ),
          ),
          ico(0.27, 1, 0xffffff, { jitter: 0.03 }).translate(0, 0.3, 0),
        ]),
      ),
    ],
  },
  santa: {
    bounce: 1.2,
    tilt: -0.05,
    make: () => {
      const off = (t) => [0.34 * t * t, -0.2 * t * t, -0.12 * t * t * t];
      const [ex, ez] = off(1);
      return [
        part(
          merge([
            stalk(0.62, 7, 10, (t) => 0.4 * (1 - t) ** 0.85 + 0.03, off, 0xc9283c, { top: 0xf0525a }).translate(0, -0.12, 0),
            fluff(0.41, -0.15, 0.1, 17),
            ico(0.115, 1, 0xffffff, { jitter: 0.04 }).translate(ex, 0.38, ez),
          ]),
        ),
      ];
    },
  },
  explorer: {
    tilt: -0.08,
    make: () => [
      part(
        merge([
          brimHat({ brim: 0.7, droop: 0.06, crownR: 0.44, crownH: 0.3, color: 0xb98a52, light: 0xe6c48a, seg: 12 }),
          lathe(
            [
              [0.49, -0.15],
              [0.475, -0.04],
              [0.45, -0.02],
            ],
            12,
            0x6b4630,
          ),
          P(leafGeo(0.36, 0.13, 0xe85d4a, 0xffc35a, 4), { x: 0.4, y: -0.06, z: 0.06, rz: 1.15, ry: 0.9 }),
          P(bevelBox(0.15, 0.12, 0.04, 0.015, 0xffcf57), { y: -0.16, z: 0.47 }),
        ]),
      ),
    ],
  },
  headphones: {
    follow: 0.7,
    make: () => {
      const z = 0;
      return [
        part(
          merge([
            P(paint(new THREE.TorusGeometry(0.62, 0.05, 6, 16, PI), 0x4a4f78, { jitter: 0.05 }), { y: -0.5, z, sy: 0.98 }),
            P(paint(new THREE.TorusGeometry(0.62, 0.075, 6, 8, PI * 0.4).rotateZ(PI * 0.3), 0xff7a9c, { top: 0xffa3ba }), {
              y: -0.49,
            }),
            ...[-1, 1].flatMap((s) => [
              P(cyl(0.2, 0.2, 0.13, 10, 0xff6f94, { top: 0xff9db5 }), { rz: (-s * PI) / 2, x: s * 0.6, y: -0.47 }),
              P(cyl(0.215, 0.215, 0.07, 10, 0x3f446e), { rz: (-s * PI) / 2, x: s * 0.54, y: -0.47 }),
            ]),
          ]),
        ),
        part(merge([-1, 1].map((s) => P(star(0.1, 0.03, 0xffe98a), { ry: PI / 2, x: s * 0.745, y: -0.47 }))), 'softglow'),
      ];
    },
  },
  pirate: {
    tilt: -0.08,
    make: () => {
      const up = [
        [-0.66, -0.02],
        [-0.42, 0.2],
        [-0.2, 0.36],
        [0, 0.42],
        [0.2, 0.36],
        [0.42, 0.2],
        [0.66, -0.02],
        [0.5, -0.17],
        [0, -0.21],
        [-0.5, -0.17],
      ].reverse();
      const trim = [
        [-0.65, 0.0],
        [-0.42, 0.21],
        [-0.2, 0.37],
        [0, 0.43],
        [0.2, 0.37],
        [0.42, 0.21],
        [0.65, 0.0],
      ];
      const curve = (g, z0) => {
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++)
          p.setZ(
            i,
            p.getZ(i) + z0 - Math.abs(p.getX(i)) ** 1.6 * 0.62 * Math.sign(z0) + (p.getY(i) + 0.2) * 0.12 * Math.sign(z0),
          );
        g.computeVertexNormals();
        return g;
      };
      return [
        part(
          merge([
            curve(extrude(up, 0.05, 0x3b3556, { bevel: 0.015 }), 0.4),
            curve(extrude(up, 0.05, 0x3b3556, { bevel: 0.015 }), -0.4),
            curve(
              tube(
                trim.map(([x, y]) => [x, y, 0.02]),
                0.028,
                0xffc94d,
                18,
              ),
              0.4,
            ),
            curve(
              tube(
                trim.map(([x, y]) => [x, y, -0.02]),
                0.028,
                0xffc94d,
                18,
              ),
              -0.4,
            ),
            lathe(
              [
                [0.42, -0.19],
                [0.44, 0.0],
                [0.34, 0.2],
                [0, 0.26],
              ],
              12,
              0x2e2947,
            ),
            P(ico(0.1, 1, 0xffffff, { jitter: 0.02 }), { y: 0.13, z: 0.475, sz: 0.5 }),
            P(box(0.1, 0.07, 0.05, 0xffffff, { jitter: 0.02 }), { y: 0.015, z: 0.46 }),
            ...[-1, 1].map((s) => ico(0.026, 0, 0x2e2947).translate(s * 0.04, 0.125, 0.525)),
            ...[-1, 1].map((s) => P(box(0.28, 0.035, 0.03, 0xf3ead8), { y: 0.0, z: 0.45, rz: s * 0.5 })),
          ]),
        ),
      ];
    },
  },
  wizard: {
    bounce: 0.9,
    tilt: -0.1,
    make: () => {
      const off = (t) => [t * t * 0.16, -0.3 * t * t * t, 0],
        r = (t) => 0.42 * (1 - t) ** 0.92 + 0.02,
        H = 0.92,
        y0 = -0.16;
      const pt = (t, a, k = 1.02) => {
        const [x, z] = off(t);
        return { x: x + Math.sin(a) * r(t) * k, y: y0 + t * H, z: z + Math.cos(a) * r(t) * k, ry: a, rx: -0.4 };
      };
      return [
        part(
          merge([
            lathe(
              [
                [0.38, -0.21],
                [0.8, -0.24],
                [0.82, -0.2],
                [0.46, -0.14],
              ],
              14,
              0x5a45b8,
              { top: 0x7d68dc, jitter: 0.08 },
            ),
            stalk(H, 8, 10, r, off, 0x5a45b8, { top: 0x9a7df0, jitter: 0.08 }).translate(0, y0, 0),
            lathe(
              [
                [0.46, -0.15],
                [0.42, -0.03],
                [0.38, -0.01],
              ],
              12,
              0xffc94d,
            ),
            P(torus(0.075, 0.022, 4, 8, 0xfff0a8), { y: -0.085, z: 0.45 }),
          ]),
        ),
        part(
          merge([
            P(star(0.1, 0.02, 0xffe27a), pt(0.27, 0.45)),
            P(star(0.075, 0.02, 0xffe27a), pt(0.45, -0.5)),
            P(star(0.11, 0.02, 0xffe27a), pt(0.25, PI + 0.25)),
            P(star(0.07, 0.02, 0xffe27a), pt(0.5, PI - 0.4)),
            P(star(0.08, 0.02, 0xffe27a), pt(0.3, 2)),
            P(star(0.08, 0.02, 0xffe27a), pt(0.32, -1.7)),
            ico(0.06, 0, 0xfff0b0).translate(0.16, H + y0, -0.3),
          ]),
          'softglow',
        ),
      ];
    },
  },
  unicorn: {
    bounce: 0.4,
    make: () => {
      const horn = range(7, (i) =>
        P(cyl(0.1 - (i + 1) * 0.0135, 0.115 - i * 0.0135, 0.085, 7, i % 2 ? 0xffd670 : 0xfff3c9, { seed: i }), {
          y: i * 0.08,
          ry: i * 0.5,
        }),
      );
      // 갈기: 정수리에서 뒤로 흘러내리는 결마다 다른 색의 납작한 갈래
      const mane = range(7, (i) => {
        const x0 = (i - 3) * 0.055;
        return P(
          paint(
            new THREE.TubeGeometry(
              new THREE.CatmullRomCurve3(
                range(7, (k) => {
                  const a = -0.05 + k * 0.29,
                    y = Math.cos(a) * (BODY.up + 0.05) - BODY.up,
                    z = -Math.sin(a) * 0.66;
                  return new THREE.Vector3(x0 * (1 + k * 0.2) + Math.sin(k * 1.4 + i * 0.5) * 0.045, y - (k === 6 ? 0.03 : 0), z);
                }),
              ),
              12,
              0.06,
              5,
            ),
            RAINBOW[i],
            { jitter: 0.06, seed: i },
          ),
          {},
        );
      });
      const fringe = [-0.09, 0.02, 0.12].map((x, i) =>
        P(petal(0.26, 0.13, 0.09, RAINBOW[i * 2], RAINBOW[i * 2 + 1], i + 1), {
          rz: -1.25 - x,
          x: x * 0.8,
          y: 0.03,
          z: 0.27,
          rx: -0.5,
        }),
      );
      return [
        part(
          merge([
            ...horn.map((g) => P(g, { y: -0.02, z: 0.14, rx: 0.34 })),
            ...mane,
            ...fringe,
            ...[-1, 1].map((s) =>
              P(paint(new THREE.ConeGeometry(0.11, 0.24, 5).scale(1, 1, 0.6), 0xffffff, { top: 0xffd9ec }), {
                x: s * 0.3,
                y: 0.0,
                rz: -s * 0.4,
              }),
            ),
          ]),
        ),
      ];
    },
  },
  crown: {
    bounce: 0.3,
    tilt: -0.05,
    make: () => {
      const n = 14,
        r0 = 0.33,
        v = [];
      const at = (i, h, k) => {
        const a = (i / n) * TAU;
        return [Math.sin(a) * r0 * k, h, Math.cos(a) * r0 * k];
      };
      const tip = (i) => (i % 2 ? 0.13 : 0.33);
      const q = (a, b, c, d) => v.push(...a, ...b, ...c, ...a, ...c, ...d);
      for (let i = 0; i < n; i++) {
        q(at(i, -0.1, 1), at(i + 1, -0.1, 1), at(i + 1, tip(i + 1), 1.2), at(i, tip(i), 1.2));
        q(at(i + 1, -0.1, 0.88), at(i, -0.1, 0.88), at(i, tip(i), 1.12), at(i + 1, tip(i + 1), 1.12));
        q(at(i, tip(i), 1.2), at(i + 1, tip(i + 1), 1.2), at(i + 1, tip(i + 1), 1.12), at(i, tip(i), 1.12));
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      return [
        part(
          merge([
            paint(g, 0xf2a82a, { top: 0xffe27a, jitter: 0.07 }),
            P(torus(r0 * 1.02, 0.045, 5, 14, 0xffc33c), { rx: PI / 2, y: -0.08 }),
            ...range(7, (i) => ico(0.05, 1, 0xffe694).translate(...at(i * 2, 0.35, 1.2))),
          ]),
          'metal',
        ),
        part(
          merge(
            range(7, (i) =>
              P(gem(i ? 0.05 : 0.075, [0xff4f6d, 0x4fb4ff, 0x5fe08a, 0xc77bff][i % 4]), { ...{ x: 0, y: 0, z: 0 }, sz: 0.6 })
                .translate(0, i ? 0.03 : 0.06, r0 * 1.12)
                .rotateY((i / 7) * TAU),
            ),
          ),
          'softglow',
        ),
      ];
    },
  },
  astro: {
    follow: 0.9,
    helmet: true,
    make: () => [
      part(
        merge([
          P(torus(0.64, 0.075, 6, 18, 0xf2f4fb, { jitter: 0.03 }), { rx: PI / 2, y: -0.86 }),
          P(torus(0.66, 0.03, 5, 18, 0xff8a4d), { rx: PI / 2, y: -0.79 }),
          ...[-1, 1].flatMap((s) => [
            P(cyl(0.13, 0.15, 0.1, 8, 0xe6e9f5), { rz: (-s * PI) / 2, x: s * 0.7, y: -0.42 }),
            P(cyl(0.08, 0.08, 0.04, 8, 0xff8a4d), { rz: (-s * PI) / 2, x: s * 0.79, y: -0.42 }),
          ]),
          P(cyl(0.012, 0.016, 0.34, 5, 0xc9cfe2), { x: 0.72, y: -0.36, rz: -0.12 }),
        ]),
      ),
      part(ico(0.05, 1, 0xff6b6b).translate(0.76, 0.0, 0), 'softglow'),
      part(ico(0.76, 3, 0xcfeaff, { jitter: 0 }).scale(1, 0.95, 1).translate(0, -0.38, 0), 'visor'),
    ],
  },
  starcrown: {
    bounce: 0.3,
    tilt: -0.04,
    make: () => {
      const C = [0xffe45c, 0xff9fcb, 0x9fe4ff, 0xb6f5a0, 0xcdb2ff];
      const band = lathe(
        [
          [0.375, -0.17],
          [0.4, -0.16],
          [0.435, -0.02],
          [0.425, 0.0],
          [0.405, 0.0],
          [0.365, -0.15],
        ],
        20,
        0xf5ac2c,
        {
          top: 0xffe38a,
          jitter: 0.05,
        },
      );
      // 별을 받치는 뾰족 받침
      const prongs = range(5, (i) =>
        P(cone(0.13, i ? 0.2 : 0.26, 4, 0xffc840, { top: 0xffeeaa }), { y: -0.03, z: 0.415, rx: 0.12, sz: 0.32 }).rotateY(
          (i / 5) * TAU,
        ),
      );
      return [
        part(
          merge([
            band,
            P(torus(0.408, 0.026, 5, 22, 0xffd766), { rx: PI / 2, y: -0.155 }),
            P(torus(0.438, 0.022, 5, 22, 0xfff0b4), { rx: PI / 2, y: -0.01 }),
            ...prongs,
          ]),
          'metal',
        ),
        part(
          merge([
            ...range(5, (i) =>
              P(star(i ? 0.125 : 0.2, 0.055, C[i]), { y: i ? 0.19 : 0.29, z: 0.45, rx: -0.08 }).rotateY((i / 5) * TAU),
            ),
            ...range(5, (i) => P(gem(0.052, C[(i + 2) % 5]), { y: -0.085, z: 0.43, sz: 0.6 }).rotateY(((i + 0.5) / 5) * TAU)),
          ]),
          'softglow',
        ),
        // 왕관 둘레를 도는 꼬마 별 셋과 빛 고리
        part(
          merge([
            ...range(3, (i) =>
              P(star(0.075, 0.03, [0xfff3b0, 0xffc7e4, 0xc4ecff][i]), { y: 0.06 + (i % 2) * 0.1, z: 0.64, rz: 0.3 }).rotateY(
                (i / 3) * TAU,
              ),
            ),
            ...range(9, (i) =>
              gem(0.02, 0xffffff)
                .translate(0, 0.02 + ((i * 7) % 5) * 0.05, 0.6)
                .rotateY(((i + 0.4) / 9) * TAU),
            ),
          ]),
          'softglow',
          { name: 'orbit' },
        ),
      ];
    },
    tick: (u, t) => {
      u.orbit.rotation.y = t * 1.1;
      u.orbit.position.y = Math.sin(t * 2.1) * 0.035;
    },
  },

  // ── 월드 선물 ─────────────────────────────────────────
  windmill: {
    tilt: -0.05,
    bounce: 0.35,
    make: () => {
      const blade = (i) => {
        const sail = [
          P(box(0.035, 0.46, 0.03, 0x9a6440), {}),
          P(box(0.13, 0.32, 0.018, [0xfff6e6, 0xffd9de][i % 2], { jitter: 0.03 }), { x: 0.075, y: 0.12, ry: 0.22 }),
          ...range(3, (k) => P(box(0.15, 0.014, 0.03, 0x9a6440), { x: 0.07, y: 0.15 + k * 0.12, ry: 0.22 })),
        ];
        return P(merge(sail), { rz: (i * PI) / 2 });
      };
      return [
        part(
          merge([
            // 풀밭 언덕 모자
            lathe(
              [
                [0.4, -0.2],
                [0.53, -0.21],
                [0.55, -0.16],
                [0.47, -0.07],
                [0.34, 0.02],
                [0.16, 0.06],
                [0, 0.065],
              ],
              14,
              0x58b948,
              {
                top: 0xa8e763,
                jitter: 0.08,
              },
            ),
            ...range(16, (i) =>
              P(cone(0.05, 0.13, 3, i % 2 ? 0x7dd152 : 0x52b244), { x: 0, y: -0.19, z: 0.5, rx: 0.5 }).rotateY(
                ((i + 0.3) / 16) * TAU,
              ),
            ),
            ...range(6, (i) =>
              P(
                LP.flower({
                  color: [0xffffff, 0xff9fc6, 0xffd75a][i % 3],
                  center: i % 3 === 2 ? 0xff9a4d : 0xffe066,
                  h: 0.01,
                  r: 0.06,
                }),
                {
                  y: -0.055,
                  z: 0.42,
                  rx: 0.75,
                },
              ).rotateY((i / 6) * TAU + 0.55),
            ),
            // 풍차 탑
            P(cyl(0.125, 0.185, 0.36, 8, 0xfff3de, { top: 0xffffff, jitter: 0.04 }), { y: 0.03 }),
            P(torus(0.142, 0.018, 4, 8, 0xe9cfa8), { rx: PI / 2, y: 0.33 }),
            P(cone(0.2, 0.24, 8, 0xd9443f, { top: 0xff8d72 }), { y: 0.37 }),
            ico(0.032, 0, 0xffd45c).translate(0, 0.62, 0),
            P(
              extrude(
                [
                  [-0.045, 0],
                  [0.045, 0],
                  [0.045, 0.09],
                  [0, 0.13],
                  [-0.045, 0.09],
                ],
                0.03,
                0x9a6440,
              ),
              { y: 0.05, z: 0.178, rx: -0.16 },
            ),
            P(cyl(0.03, 0.03, 0.12, 6, 0x7a4c34), { rx: PI / 2, y: 0.32, z: 0.1 }),
          ]),
        ),
        part(P(box(0.055, 0.075, 0.03, 0xffe38a), { y: 0.2, z: 0.142, rx: -0.16 }), 'softglow'),
        part(merge([...range(4, blade), P(ico(0.045, 1, 0xffd45c), { z: 0.02 })]), 'toy', {
          name: 'rotor',
          at: [0, 0.32, 0.235],
        }),
      ];
    },
    // 빨리 달릴수록 쌩쌩 돈다
    tick: (u, t, st, vel) => {
      const dt = Math.min(0.05, Math.max(0, t - (u.last ?? t)));
      u.last = t;
      u.turn = (u.turn ?? 0) + dt * (1.1 + Math.min(13, (vel?.length() ?? 0) * 1.5));
      u.rotor.rotation.z = -u.turn;
    },
  },
  conductor: {
    tilt: -0.07,
    bounce: 0.25,
    make: () => {
      const NAVY = 0x2c3f8f,
        GOLD = 0xffc83e;
      // 앞챙: 앞쪽으로만 나온 반달
      const visor = () => {
        const v = [],
          n = 12,
          at = (i, k, up) => {
            const a = ((i / n) * 2 - 1) * 1.12,
              w = Math.max(0, Math.cos(a * 1.38)) ** 0.6,
              r = 0.41 + k * 0.27 * w;
            return [Math.sin(a) * r, -0.155 - k * 0.075 * w + up, Math.cos(a) * r];
          },
          quad = (a, b, c, d) => v.push(...a, ...b, ...c, ...a, ...c, ...d);
        for (let i = 0; i < n; i++) {
          quad(at(i, 0, 0.03), at(i, 1, 0.022), at(i + 1, 1, 0.022), at(i + 1, 0, 0.03));
          quad(at(i, 1, 0.022), at(i, 1, 0), at(i + 1, 1, 0), at(i + 1, 1, 0.022));
          quad(at(i, 0, 0), at(i + 1, 0, 0), at(i + 1, 1, 0), at(i, 1, 0));
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
        return paint(g, 0x232a52, { top: 0x4a568f, jitter: 0.03 });
      };
      const cord = tube(
        range(9, (i) => {
          const a = ((i / 8) * 2 - 1) * 1.0;
          return [Math.sin(a) * 0.44, -0.115 - Math.cos(a) * 0.012, Math.cos(a) * 0.44];
        }),
        0.019,
        GOLD,
        16,
      );
      // 바퀴 모양 배지와 양옆의 작은 날개
      const badge = [
        P(cyl(0.105, 0.115, 0.03, 12, GOLD, { top: 0xffeaa0 }), { rx: PI / 2 }),
        P(torus(0.078, 0.016, 5, 12, 0xfff2bc), { z: 0.032 }),
        ...range(4, (i) => P(box(0.018, 0.15, 0.016, 0xfff2bc).translate(0, -0.075, 0), { rz: (i / 4) * PI, z: 0.034 })),
        ...[-1, 1].flatMap((s) =>
          [0, 1].map((k) => {
            const g = P(petal(0.17 - k * 0.04, 0.06, 0.03, GOLD, 0xffeaa0, k + 1), {
              x: 0.09,
              y: 0.02 - k * 0.055,
              rz: 0.22 - k * 0.3,
            });
            return s > 0 ? g : mirrorX(g);
          }),
        ),
      ];
      return [
        part(
          merge([
            lathe(
              [
                [0.405, -0.19],
                [0.42, -0.02],
                [0.53, 0.13],
                [0.525, 0.175],
                [0.44, 0.215],
                [0.2, 0.235],
                [0, 0.235],
              ],
              18,
              NAVY,
              {
                top: 0x5872d6,
                jitter: 0.05,
              },
            ),
            lathe(
              [
                [0.418, -0.185],
                [0.434, -0.03],
                [0.424, -0.025],
              ],
              18,
              0xd83a4c,
              { jitter: 0.04 },
            ),
            P(torus(0.528, 0.02, 5, 22, 0xe9515c), { rx: PI / 2, y: 0.15 }),
            visor(),
          ]),
        ),
        part(
          merge([
            cord,
            ...[-1, 1].map((s) => ico(0.034, 1, GOLD).translate(Math.sin(1.0) * 0.445 * s, -0.115, Math.cos(1.0) * 0.445)),
            P(merge(badge), { y: 0.025, z: 0.475, rx: 0.52 }),
            // 옆에 달린 황동 기적
            P(cyl(0.036, 0.036, 0.17, 8, 0xe9a52c, { top: 0xffe594 }), { x: 0.47, y: 0.08, z: -0.05, rz: -0.12 }),
            P(cyl(0.052, 0.052, 0.028, 8, 0xffd766), { x: 0.473, y: 0.13, z: -0.05, rz: -0.12 }),
            P(ico(0.036, 1, 0xffe594), { x: 0.492, y: 0.262, z: -0.05 }),
          ]),
          'metal',
        ),
        part(merge([ico(0.06, 1, 0xffffff, { jitter: 0.02 }), ico(0.042, 1, 0xf2f4ff).translate(0.05, 0.03, 0.02)]), 'softglow', {
          name: 'puff',
          at: [0.5, 0.3, -0.05],
        }),
      ];
    },
    // 기적에서 칙칙폭폭 김이 난다
    tick: (u, t) => {
      const k = (t * 1.25) % 1;
      u.puff.position.set(0.5 + k * 0.07, 0.29 + k * 0.32, -0.05 - k * 0.1);
      u.puff.scale.setScalar(Math.max(0.001, Math.sin(Math.min(1, k * 1.6) * PI) ** 0.7 * (0.6 + k)));
    },
  },
  pharaoh: {
    follow: 0.92,
    make: () => {
      const GOLD = 0xffc638,
        BLUE = 0x2b55c4,
        nu = 48,
        nv = 13;
      const v = [],
        col = [];
      /** 두건의 아랫단 높이: 이마 → 뺨 옆 자락 → 뒤통수 */
      const hem = (a) => {
        const q = Math.abs(a);
        if (q < 0.92) return 0.735;
        if (q < 1.6) return LP.lerp(0.735, 0.2, LP.smooth(0.92, 1.08, q));
        return LP.lerp(0.2, 0.56, LP.smooth(1.6, 1.8, q));
      };
      const at = (i, j) => {
        const a = (i / nu) * TAU - PI,
          t = j / nv,
          y = LP.lerp(TOP + 0.02, hem(a), t ** 1.25),
          q = Math.abs(a),
          flap = LP.smooth(0.92, 1.2, q) * (1 - LP.smooth(1.5, 1.85, q));
        const r =
          bodyRadius(Math.min(y, TOP - 0.002)) +
          0.055 +
          flap * (0.02 + 0.085 * Math.sin(PI * Math.min(1, t * 0.98)) ** 1.5) +
          (q > 1.75 ? 0.05 * t : 0) +
          0.105 * Math.exp(-(((y - 0.72) / 0.12) ** 2)) * LP.smooth(0.92, 1.15, q); // 끝 항: 털깃 위로 지나갈 자리
        return [Math.sin(a) * r, y - TOP + (j === 0 ? 0.03 : 0), Math.cos(a) * r];
      };
      const c = new THREE.Color();
      const tri = (j, ...q) => {
        for (const [a, b] of q) {
          v.push(...at(a, b));
          c.set(j % 2 ? GOLD : BLUE);
          col.push(c.r, c.g, c.b);
        }
      };
      for (let j = 0; j < nv; j++)
        for (let i = 0; i < nu; i++) {
          tri(j, [i, j], [i, j + 1], [i + 1, j]);
          tri(j, [i + 1, j], [i, j + 1], [i + 1, j + 1]);
        }
      const cloth = new THREE.BufferGeometry();
      cloth.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      const g = paint(cloth, 0xffffff, { jitter: 0.05 }),
        gc = g.attributes.color;
      for (let i = 0; i < gc.count; i++)
        gc.setXYZ(i, gc.getX(i) * col[i * 3], gc.getY(i) * col[i * 3 + 1], gc.getZ(i) * col[i * 3 + 2]);
      g.setAttribute('aCloth', new THREE.BufferAttribute(new Float32Array(gc.count), 1));
      const brow = strap(
        (t) => {
          const q = onBody((t * 2 - 1) * 1.02, 0.745, 0.05);
          q.p.y -= TOP;
          return q;
        },
        0.085,
        0.03,
        GOLD,
        { seg: 14, top: 0xffeb9a },
      );
      const front = onBody(0, 0.76, 0.07).p;
      const fy = front.y - TOP,
        fz = front.z;
      // 이마의 코브라 장식
      const cobra = [
        tube(
          [
            [0, fy - 0.02, fz],
            [0, fy + 0.07, fz + 0.06],
            [0, fy + 0.16, fz + 0.03],
            [0, fy + 0.25, fz + 0.075],
          ],
          0.032,
          GOLD,
          10,
          { top: 0xffeb9a },
        ),
        P(
          extrude(
            [
              [-0.03, 0],
              [0.03, 0],
              [0.095, 0.1],
              [0.075, 0.19],
              [0, 0.23],
              [-0.075, 0.19],
              [-0.095, 0.1],
            ],
            0.03,
            0xf5ab2a,
            { top: 0xffe07a, bevel: 0.01 },
          ),
          {
            y: fy + 0.03,
            z: fz + 0.035,
            rx: -0.08,
          },
        ),
        P(ico(0.052, 1, 0xffd45c), { y: fy + 0.262, z: fz + 0.09, sz: 1.35, sy: 0.8 }),
      ];
      const tips = [-1, 1].flatMap((s) =>
        range(3, (k) => {
          const a = s * (1.14 + k * 0.18),
            r = bodyRadius(0.2) + 0.09;
          return ico(0.036, 1, 0xffdc78).translate(Math.sin(a) * r, 0.185 - TOP, Math.cos(a) * r);
        }),
      );
      return [
        part(g, 'cloth'),
        part(merge([brow, ...cobra, ...tips]), 'metal'),
        part(
          merge([
            P(gem(0.036, 0xff4a5c), { y: fy + 0.13, z: fz + 0.062, sz: 0.6, sy: 1.5 }),
            ...[-1, 1].map((s) => ico(0.013, 0, 0x5ff0ff).translate(s * 0.036, fy + 0.275, fz + 0.135)),
            ...[-1, 1].flatMap((s) => {
              const q = onBody(s * 0.62, 0.745, 0.09).p;
              return [P(gem(0.036, 0x4fe0ff), { x: q.x, y: q.y - TOP, z: q.z, ry: s * 0.62, sz: 0.5 })];
            }),
          ]),
          'softglow',
        ),
      ];
    },
  },
  toucan: {
    bounce: 0.5,
    follow: 0.2,
    make: () => {
      const INK = 0x2b2b4a,
        INK2 = 0x51548a;
      const wing = (s) => {
        const g = merge([
          P(petal(0.27, 0.15, 0.055, INK2, INK, 3), { rz: -1.9 }),
          P(petal(0.22, 0.11, 0.05, 0x4a78d8, 0x2f4fb0, 4), { rz: -1.75, x: 0.02, z: 0.0 }),
        ]);
        return s > 0 ? g : mirrorX(g);
      };
      return [
        part(
          merge([
            // 나뭇잎 둥지
            ...range(9, (i) =>
              P(leafGeo(0.36, 0.17, 0x2f9f4c, 0x9fe667, i + 1), { rz: -0.42 + (i % 2) * 0.12, y: -0.03 }).rotateY(
                (i / 9) * TAU + 0.15,
              ),
            ),
            ...range(6, (i) =>
              P(leafGeo(0.22, 0.13, 0x46b956, 0xc6f27c, i + 9), { rz: -0.1, y: 0.01 }).rotateY((i / 6) * TAU + 0.5),
            ),
            P(LP.flower({ color: 0xff5f8f, center: 0xffe066, h: 0.01, r: 0.1 }), { x: -0.27, y: 0.0, z: 0.16, rz: 0.4 }),
            // 몸통과 꼬리
            P(ico(0.19, 2, INK, { top: INK2, jitter: 0.05 }), { y: 0.2, sy: 1.16, sz: 1.04 }),
            P(ico(0.15, 2, 0xfff6da, { jitter: 0.03, top: 0xffdc62 }), { y: 0.215, z: 0.068, sy: 1.02 }),
            ...[-1, 0, 1].map((k) =>
              P(petal(0.26, 0.085, 0.035, INK2, INK, k + 5), { ry: PI / 2 + k * 0.28, rz: -0.35, y: 0.14, z: -0.14 }),
            ),
            ...[-1, 1].map((s) => P(ico(0.045, 1, 0x58a8ff), { x: s * 0.08, y: 0.012, z: 0.09, sy: 0.6 })),
          ]),
        ),
        part(
          merge([
            P(ico(0.158, 2, INK, { top: INK2, jitter: 0.05 }), {}),
            P(ico(0.125, 2, 0xfff6da, { jitter: 0.03 }), { y: -0.05, z: 0.052 }),
            // 커다란 무지갯빛 부리
            P(paintAlong(beakGeo(0.44, 0.125, 0.092, 0.1), 0xff7a2a, 0xffd23e, 'z', 2), { y: 0.0, z: 0.115 }),
            P(paintAlong(beakGeo(0.36, 0.06, 0.07, 0.06), 0xe8443a, 0xff9a3c, 'z', 3), { y: -0.062, z: 0.115 }),
            P(ico(0.05, 1, 0x2f3358), { y: -0.075, z: 0.505, sz: 1.3, rx: 0.5 }),
            ...[-1, 1].flatMap((s) => [
              P(cyl(0.062, 0.066, 0.02, 10, 0x4fd0ff), {
                x: s * 0.118,
                y: 0.045,
                z: 0.092,
                rz: (-s * PI) / 2 + s * 0.45,
                ry: -s * 0.35,
              }),
              ico(0.036, 1, 0x1c1a33).translate(s * 0.136, 0.052, 0.104),
              ico(0.013, 0, 0xffffff).translate(s * 0.16, 0.068, 0.12),
            ]),
            ...[-1, 0, 1].map((k) =>
              P(petal(0.13, 0.05, 0.03, INK2, 0xff7a5c, k + 2), {
                ry: PI / 2,
                rz: 0.95 + k * 0.32,
                y: 0.11,
                z: -0.05,
                x: k * 0.02,
              }),
            ),
          ]),
          'toy',
          { name: 'head', at: [0, 0.44, 0.03] },
        ),
        part(wing(1), 'toy', { name: 'wingR', at: [0.165, 0.3, -0.01] }),
        part(wing(-1), 'toy', { name: 'wingL', at: [-0.165, 0.3, -0.01] }),
      ];
    },
    // 두리번거리다가, 슬라임이 뛰면 놀라서 파닥인다
    tick: (u, t, st) => {
      const air = !(st.onGround ?? true),
        look = Math.sin(t * 0.7) + Math.sin(t * 1.9) * 0.5;
      u.head.rotation.set(Math.sin(t * 5) * 0.05 * (air ? 2 : 1), LP.clamp(look * 1.6, -1, 1) * 0.55, Math.sin(t * 1.3) * 0.12);
      u.fly = (u.fly ?? 0) + ((air ? 1 : 0) - (u.fly ?? 0)) * 0.15;
      const w = u.fly * (0.9 + Math.sin(t * 24) * 0.6) + 0.05 + Math.max(0, Math.sin(t * 0.9) - 0.93) * 4;
      u.wingR.rotation.z = w;
      u.wingL.rotation.z = -w;
    },
  },
};

// ───────────────── 날개 (오른쪽 한 장, 원점 = 어깨, +X 바깥) ─────────────────
/** 깃털 날개: rows [{n,len,w,a0,a1,x,color,tip}] 를 부채꼴로 겹친다 */
function featherWing(rows, arm) {
  const parts = [];
  let seed = 1;
  rows.forEach((r, ri) => {
    for (let i = 0; i < r.n; i++) {
      const t = r.n === 1 ? 0 : i / (r.n - 1),
        len = r.len * (0.72 + 0.28 * Math.sin((0.25 + t * 0.6) * PI)),
        c = Array.isArray(r.color) ? r.color[i % r.color.length] : r.color,
        x = r.x0 + (r.x1 - r.x0) * t;
      parts.push(
        P(petal(len, r.w, 0.05, c, Array.isArray(r.tip) ? r.tip[i % r.tip.length] : (r.tip ?? c), seed++), {
          x,
          y: Math.sin(t * PI * 0.8) * 0.16 + t * 0.12,
          z: ri * 0.03 - t * 0.04,
          rz: LP.lerp(r.a0, r.a1, t),
        }),
      );
    }
  });
  parts.push(
    tube(
      [
        [0, 0, 0.05],
        [0.2, 0.16, 0.06],
        [0.42, 0.24, 0.03],
        [0.6, 0.22, 0],
      ],
      0.055,
      arm,
      6,
    ),
  );
  return merge(parts);
}
/** 막 날개(박쥐/드래곤): 뼈대 끝점 tips, 사이를 오목한 막으로 잇는다 */
function membraneWing(tips, bone, skin, skinTip, o = {}) {
  const v = [],
    O = [0, 0, 0],
    elbow = o.elbow,
    push = (a, b, c) => {
      v.push(
        ...a,
        ...b,
        ...c,
        ...c.map((q, i) => (i === 2 ? q - 0.012 : q)),
        ...b.map((q, i) => (i === 2 ? q - 0.012 : q)),
        ...a.map((q, i) => (i === 2 ? q - 0.012 : q)),
      );
    };
  const mid = (a, b, k) => a.map((q, i) => (q + b[i]) / 2 + (elbow[i] - (q + b[i]) / 2) * k);
  for (let i = 0; i < tips.length - 1; i++) {
    const m = mid(tips[i], tips[i + 1], 0.24),
      h0 = mid(tips[i], elbow, 0),
      h1 = mid(tips[i + 1], elbow, 0);
    m[2] += 0.05;
    const c = mid(h0, h1, 0);
    c[2] += 0.05;
    push(elbow, h0, c);
    push(elbow, c, h1);
    push(h0, tips[i], c);
    push(tips[i], m, c);
    push(c, m, tips[i + 1]);
    push(c, tips[i + 1], h1);
  }
  push(O, elbow, tips[tips.length - 1]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  const mem = paintAlong(g, skin, skinTip, 'x', 3, 0.07);
  return merge([
    mem,
    tube([O, elbow.map((q) => q * 0.55), elbow], 0.045, bone, 5),
    ...tips.slice(0, -1).map((t) => tube([elbow, mid(elbow, t, 0).map((q, i) => q + (i === 2 ? 0.03 : 0)), t], 0.026, bone, 5)),
    ico(0.055, 0, o.claw ?? bone).translate(...elbow),
    P(cone(0.035, 0.13, 5, o.claw ?? bone), { x: elbow[0], y: elbow[1] + 0.03, rz: 0.3 }),
  ]);
}
/** 얇은 판 날개(나비/요정) 한 겹 */
const plate = (pts, d, color, tip, z = 0, seed = 1) =>
  paintAlong(
    new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), {
      depth: d,
      bevelEnabled: false,
    }).translate(0, 0, z - d / 2),
    color,
    tip,
    'x',
    seed,
  );
const scaleAbout = (pts, k) => {
  const c = pts.reduce((s, q) => [s[0] + q[0] / pts.length, s[1] + q[1] / pts.length], [0, 0]);
  return pts.map(([x, y]) => [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k]);
};
const BF_UP = [
    [0, 0],
    [0.3, 0.02],
    [0.72, 0.12],
    [0.98, 0.42],
    [0.94, 0.68],
    [0.72, 0.76],
    [0.4, 0.56],
    [0.14, 0.26],
  ],
  BF_LOW = [
    [0, 0],
    [0.3, -0.02],
    [0.62, -0.06],
    [0.72, -0.28],
    [0.58, -0.5],
    [0.36, -0.5],
    [0.16, -0.26],
  ];
const FY_UP = [
    [0, 0],
    [0.34, 0.04],
    [0.74, 0.24],
    [1.0, 0.58],
    [0.98, 0.8],
    [0.76, 0.86],
    [0.4, 0.66],
    [0.13, 0.3],
  ],
  FY_LOW = [
    [0, 0],
    [0.36, 0.0],
    [0.72, -0.12],
    [0.84, -0.34],
    [0.7, -0.5],
    [0.42, -0.42],
    [0.16, -0.22],
  ];
const WINGS = {
  // flap: 펄럭임 크기, rate: 빠르기, fold: 평소 뒤로 접힌 각도, s: 전체 크기
  fairy: {
    flap: 0.42,
    rate: 15,
    fold: 0.5,
    make: () => [
      part(merge([plate(FY_UP, 0.012, 0x7dffe0, 0xff9df0, 0, 1), plate(FY_LOW, 0.012, 0x86e6ff, 0xffc08a, 0.02, 2)]), 'gauze'),
      part(
        merge([
          ...[
            [0.9, 0.76],
            [0.55, 0.68],
            [0.78, 0.36],
          ].map(([x, y]) =>
            tube(
              [
                [0, 0, 0.012],
                [x * 0.5, y * 0.42, 0.014],
                [x, y, 0.012],
              ],
              0.009,
              0xffffff,
              4,
            ),
          ),
          ...[
            [0.74, -0.36],
            [0.42, -0.36],
          ].map(([x, y]) =>
            tube(
              [
                [0, 0, 0.03],
                [x * 0.5, y * 0.35, 0.03],
                [x, y, 0.03],
              ],
              0.008,
              0xffffff,
              4,
            ),
          ),
          P(gem(0.04, 0xfff6c0), { x: 0.94, y: 0.78 }),
        ]),
        'softglow',
      ),
    ],
  },
  leaf: {
    flap: 0.35,
    rate: 7,
    fold: 0.5,
    make: () => [
      part(
        merge([
          ...[
            [0.95, 0.4, 0.62, 0],
            [0.8, 0.36, 0.12, 0.03],
            [0.6, 0.28, -0.42, 0.06],
          ].flatMap(([l, w, a, z], i) => [
            P(petal(l, w, 0.05, 0x3f9f48, 0xb2e85f, i + 1), { rz: a, z }),
            P(
              tube(
                [
                  [0.02, 0, 0.035],
                  [l * 0.5, 0, 0.045],
                  [l * 0.92, 0, 0.02],
                ],
                0.014,
                0xdff59a,
                4,
              ),
              { rz: a, z },
            ),
          ]),
          ico(0.07, 1, 0x8a5a3c),
        ]),
        'wing',
      ),
    ],
  },
  bat: {
    flap: 0.6,
    rate: 9,
    fold: 0.42,
    make: () => [
      part(
        membraneWing(
          [
            [1.06, 0.6, -0.04],
            [1.04, 0.06, -0.02],
            [0.74, -0.26, 0],
            [0.36, -0.34, 0],
            [0.06, -0.2, 0],
          ],
          0x54407e,
          0x8a62cc,
          0xc79dff,
          { elbow: [0.42, 0.44, 0], claw: 0xffe1a6 },
        ),
        'wing',
      ),
    ],
  },
  angel: {
    flap: 0.5,
    rate: 6,
    fold: 0.45,
    make: () => [
      part(
        featherWing(
          [
            { n: 6, len: 0.74, w: 0.2, a0: -1.25, a1: 0.32, x0: 0.12, x1: 0.56, color: 0xf3f6ff, tip: 0xc9dcff },
            { n: 5, len: 0.5, w: 0.17, a0: -1.15, a1: 0.3, x0: 0.1, x1: 0.5, color: 0xffffff, tip: 0xe2ecff },
            { n: 4, len: 0.3, w: 0.14, a0: -0.9, a1: 0.5, x0: 0.08, x1: 0.44, color: 0xffffff, tip: 0xfff4e0 },
          ],
          0xffffff,
        ),
        'wing',
      ),
    ],
  },
  butterfly: {
    flap: 0.8,
    rate: 6.5,
    fold: 0.5,
    make: () => [
      part(
        merge([
          plate(BF_UP, 0.022, 0x4a3370, 0x3a2760, 0, 1),
          plate(BF_LOW, 0.022, 0x4a3370, 0x3a2760, 0.02, 2),
          plate(scaleAbout(BF_UP, 0.84), 0.034, 0xff8a4d, 0xffd45a, 0, 3),
          plate(scaleAbout(BF_LOW, 0.78), 0.034, 0xff6fa0, 0xffb07a, 0.02, 4),
          ...[
            [0.72, 0.52, 0.11, 0x6fe0ff],
            [0.5, 0.32, 0.075, 0xfff3b8],
            [0.47, -0.3, 0.09, 0x6fe0ff],
            [0.86, 0.38, 0.05, 0xffffff],
            [0.88, 0.58, 0.04, 0xffffff],
          ].map(([x, y, r, c], i) => P(cyl(r, r, 0.05, 7, c), { rx: PI / 2, x, y, z: (y < 0 ? 0.02 : 0) - 0.025 })),
        ]),
        'wing',
      ),
    ],
  },
  dragon: {
    flap: 0.55,
    rate: 5.5,
    fold: 0.4,
    make: () => [
      part(
        membraneWing(
          [
            [1.16, 0.72, -0.06],
            [1.2, 0.12, -0.02],
            [0.88, -0.28, 0],
            [0.46, -0.38, 0.02],
            [0.08, -0.24, 0],
          ],
          0x8f2436,
          0xd8433f,
          0xffa64a,
          { elbow: [0.44, 0.58, 0], claw: 0xfff0cf },
        ),
        'wing',
      ),
    ],
  },
  mech: {
    flap: 0.16,
    rate: 4,
    fold: 0.38,
    make: () => [
      part(
        merge([
          P(cyl(0.1, 0.1, 0.12, 8, 0x5b6486), { rx: PI / 2, z: -0.06 }),
          ...[
            [0.98, 0.5, 0.17],
            [0.86, 0.2, 0.15],
            [0.68, -0.1, 0.13],
          ].flatMap(([l, a, w], i) => [
            P(
              paintAlong(
                new THREE.CylinderGeometry(w * 0.55, w, l, 4, 1)
                  .rotateY(PI / 4)
                  .scale(1, 1, 0.28)
                  .rotateZ(-PI / 2)
                  .translate(l / 2 + 0.06, 0, 0),
                0xc3cce6,
                0xf5f8ff,
                'x',
                i,
              ),
              { rz: a, z: i * 0.045 },
            ),
            P(box(0.12, 0.05, 0.09, 0xff8a4d), { x: Math.cos(a) * 0.34, y: Math.sin(a) * 0.34 - 0.02, z: i * 0.045, rz: a }),
          ]),
        ]),
        'metal',
      ),
      part(
        merge([
          ico(0.055, 1, 0x7df0ff).translate(0, 0, 0.07),
          ...[
            [0.98, 0.5],
            [0.86, 0.2],
            [0.68, -0.1],
          ].map(([l, a], i) =>
            P(box(0.05, 0.12 - i * 0.014, 0.05, 0x6fe9ff).translate(l + 0.07, -0.06, 0), { rz: a, z: i * 0.045 }),
          ),
        ]),
        'softglow',
      ),
    ],
  },
  rainbow: {
    flap: 0.5,
    rate: 6,
    fold: 0.45,
    make: () => [
      part(
        featherWing(
          [
            {
              n: 7,
              len: 0.8,
              w: 0.2,
              a0: -1.25,
              a1: 0.42,
              x0: 0.12,
              x1: 0.56,
              color: [...RAINBOW].reverse(),
              tip: [0xe2b8ff, 0xb4c0ff, 0xb0e6ff, 0xc2f7b8, 0xfff2ae, 0xffd3a0, 0xffb3bd],
            },
            { n: 5, len: 0.46, w: 0.16, a0: -1.1, a1: 0.35, x0: 0.1, x1: 0.48, color: 0xffffff, tip: 0xffeef8 },
            { n: 4, len: 0.28, w: 0.13, a0: -0.9, a1: 0.5, x0: 0.08, x1: 0.42, color: 0xffffff, tip: 0xfff6dc },
          ],
          0xffffff,
        ),
        'wing',
      ),
    ],
  },
  starlight: {
    flap: 0.42,
    rate: 5,
    fold: 0.42,
    make: () => {
      const shards = [
        [1.16, 0.66, 0.3],
        [1.08, 0.3, 0.3],
        [0.88, -0.06, 0.27],
        [0.62, -0.48, 0.22],
      ];
      return [
        part(
          merge(shards.map(([l, a, w], i) => P(petal(l, w, 0.08, 0x3f45b0, 0xb79cff, i + 2), { rz: a, z: i * 0.03 }))),
          'metal',
        ),
        part(
          merge([
            ...shards.map(([l, a], i) =>
              P(star(i ? 0.075 : 0.12, 0.03, i % 2 ? 0xbfe8ff : 0xffeea0), {
                x: Math.cos(a) * l * 0.98,
                y: Math.sin(a) * l * 0.98,
                z: i * 0.03,
              }),
            ),
            ...shards.flatMap(([l, a], i) =>
              [0.4, 0.68].map((k) => gem(0.022, 0xffffff).translate(Math.cos(a) * l * k, Math.sin(a) * l * k, i * 0.03 + 0.045)),
            ),
            ...shards.flatMap(([l, a], i) =>
              [0.4, 0.68].map((k) => gem(0.022, 0xffffff).translate(Math.cos(a) * l * k, Math.sin(a) * l * k, i * 0.03 - 0.045)),
            ),
          ]),
          'softglow',
        ),
      ];
    },
  },

  // ── 월드 선물 ─────────────────────────────────────────
  frost: {
    flap: 0.4,
    rate: 5.5,
    fold: 0.42,
    make: () => {
      // 가느다란 육각 얼음 깃. 길이 방향 +X
      const shard = (len, w, seed) => {
        const g = new THREE.CylinderGeometry(1, 1, len, 6, 4).translate(0, len / 2, 0),
          p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const t = p.getY(i) / len,
            k = [0.35, 0.86, 1, 0.72, 0.02][Math.round(t * 4)] * w;
          p.setX(i, p.getX(i) * k);
          p.setZ(i, p.getZ(i) * k * 0.34);
        }
        return paintAlong(g.rotateZ(-PI / 2), 0x7cc6ff, 0xffffff, 'x', seed, 0.12);
      };
      const F = [
        [1.18, 0.72, 0.125],
        [1.16, 0.42, 0.13],
        [1.02, 0.12, 0.125],
        [0.84, -0.18, 0.115],
        [0.62, -0.5, 0.1],
      ];
      // 여섯 갈래 눈송이
      const flake = (r) =>
        merge(
          range(6, (i) =>
            merge([
              P(box(r * 0.13, r, 0.028, 0xffffff, { jitter: 0 }), {}),
              ...[-1, 1].flatMap((s) =>
                [0.42, 0.7].map((k) =>
                  P(box(r * 0.1, r * (0.46 - k * 0.3), 0.026, 0xe6fbff, { jitter: 0 }), { y: r * k, rz: s * 0.95 }),
                ),
              ),
            ]).rotateZ((i / 6) * TAU),
          ),
        );
      const pane = F.slice(0, -1).map(([l, a], i) => {
        const [l1, a1] = F[i + 1],
          A = [Math.cos(a) * l * 0.86, Math.sin(a) * l * 0.86, 0],
          B = [Math.cos(a1) * l1 * 0.86, Math.sin(a1) * l1 * 0.86, 0],
          m = (a + a1) / 2,
          M = [Math.cos(m) * l1 * 0.72, Math.sin(m) * l1 * 0.72, 0.012],
          O = [0.12, 0.02, 0];
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute([...O, ...M, ...A, ...O, ...B, ...M], 3));
        return paintAlong(g, 0x9fdcff, 0xe9f6ff, 'x', i, 0.04);
      });
      return [
        part(
          merge([
            ...F.map(([l, a, w], i) => P(shard(l, w, i + 1), { rz: a, z: i * 0.022 })),
            ...F.slice(0, 4).map(([l, a, w], i) => P(shard(l * 0.5, w * 0.8, i + 7), { rz: a - 0.14, z: 0.05 + i * 0.022 })),
            P(ico(0.1, 1, 0x7cc4ff, { top: 0xffffff }), { x: 0.04, y: 0.03, z: 0.02 }),
          ]),
          'frost',
        ),
        part(merge(pane), 'gauze'),
        part(
          merge([
            P(flake(0.2), { x: 0.36, y: 0.2, z: 0.1 }),
            P(flake(0.2), { x: 0.36, y: 0.2, z: -0.06 }),
            ...F.map(([l, a], i) =>
              gem(i ? 0.032 : 0.045, 0xffffff).translate(Math.cos(a) * (l + 0.03), Math.sin(a) * (l + 0.03), i * 0.022),
            ),
          ]),
          'softglow',
        ),
      ];
    },
  },
  comet: {
    flap: 0.42,
    rate: 5,
    fold: 0.4,
    make: () => {
      // 끝으로 갈수록 가늘어지며 위로 휘는 꼬리 한 줄기. 길이 방향 +X
      const ribbon = (len, w, bend, c0, c1, seed) => {
        const rad = (t) =>
          w * (0.45 + 1.1 * Math.sin(PI * Math.min(1, 0.18 + t * 0.55)) * (1 - t) ** 0.55 * 0.9) * (t > 0.995 ? 0.02 : 1);
        const g = stalk(len, 9, 5, rad, (t) => [-bend * t * t, 0], 0xffffff, { jitter: 0.04, seed });
        g.scale(1, 1, 0.42).rotateZ(-PI / 2);
        return paintAlong(g, c0, c1, 'x', seed, 0.05);
      };
      const R = [
        [1.2, 0.1, 0.36, 0.5, 0xfff2a8, 0xff9a5c],
        [1.22, 0.105, 0.3, 0.24, 0xffd98a, 0xff6fa8],
        [1.08, 0.1, 0.24, -0.02, 0xffb3c8, 0xb56bff],
        [0.9, 0.09, 0.18, -0.3, 0xd9b8ff, 0x5c8dff],
        [0.68, 0.075, 0.12, -0.6, 0xb4d4ff, 0x4fd8ff],
      ];
      const end = ([l, , b, a]) => {
        const c = Math.cos(a),
          s = Math.sin(a);
        return [c * l - s * b, s * l + c * b];
      };
      return [
        part(merge(R.map(([l, w, b, a, c0, c1], i) => P(ribbon(l, w, b, c0, c1, i + 1), { rz: a, z: i * 0.028 }))), 'comet'),
        part(
          merge([
            // 어깨에 박힌 혜성 머리
            P(star(0.2, 0.07, 0xffe86a, 0.52), { x: 0.13, y: 0.06, z: 0.07, rz: 0.2 }),
            P(star(0.2, 0.07, 0xffe86a, 0.52), { x: 0.13, y: 0.06, z: -0.02, rz: 0.2 }),
            P(star(0.11, 0.09, 0xffffff, 0.52), { x: 0.13, y: 0.06, z: 0.075, rz: 0.2 }),
            ...R.map((r, i) => {
              const [x, y] = end(r);
              return P(
                star([0.095, 0.08, 0.07, 0.06, 0.055][i], 0.03, [0xfff3a8, 0xffc7dd, 0xe6c9ff, 0xc4d8ff, 0xbff4ff][i], 0.45),
                { x: x + 0.02, y: y + 0.01, z: i * 0.028, rz: i },
              );
            }),
            ...range(8, (i) => {
              const r = R[i % 4],
                k = 0.42 + (i % 3) * 0.16,
                a = r[3] + 0.13 + (i % 2) * 0.05;
              return gem(0.018 + (i % 3) * 0.006, 0xffffff).translate(Math.cos(a) * r[0] * k, Math.sin(a) * r[0] * k, 0.07);
            }),
          ]),
          'softglow',
        ),
      ];
    },
  },
};

// ───────────────── 얼굴 (원점 = 발바닥, 눈 중심 x±.215 y.47) ─────────────────
const EX = 0.215,
  EY = 0.47;
/** 안경다리: 눈 옆에서 뒤로 도는 활 */
const temples = (color, y = EY + 0.02) =>
  [-1, 1].map((s) =>
    tube(
      range(6, (i) => {
        const a = s * (0.62 + i * 0.24);
        return [Math.sin(a) * 0.63, y, Math.cos(a) * 0.63];
      }),
      0.014,
      color,
      8,
    ),
  );
const bridge = (color) => wrap(paint(new THREE.TorusGeometry(0.06, 0.013, 5, 6, PI).translate(0, EY + 0.02, 0.02), color), 0.02);
const FACES = {
  heartcheek: () => [
    part(
      merge(
        [-1, 1].map((s) =>
          wrapCore(
            P(extrude(heartPts(0.19), 0.025, 0xff5b86, { bevel: 0.008, jitter: 0.03 }), {
              x: s * 0.385,
              y: 0.355,
              rz: -s * 0.18,
            }),
            0.012,
          ),
        ),
      ),
    ),
  ],
  glasses: () => [
    part(
      merge([
        ...[-1, 1].map((s) => wrap(annulus(s * EX, EY, [0.137, 0.137], [0.172, 0.172], 0.035, 0x6b4a8c, 14), 0.012)),
        bridge(0x6b4a8c),
        ...temples(0x6b4a8c),
      ]),
    ),
  ],
  mustache: () => [
    part(
      merge(
        [-1, 1]
          .map((s) =>
            wrapCore(
              P(
                paintAlong(
                  new THREE.ExtrudeGeometry(
                    new THREE.Shape(
                      [
                        [0, 0.035],
                        [0.08, 0.05],
                        [0.16, 0.0],
                        [0.215, 0.05],
                        [0.2, -0.035],
                        [0.12, -0.07],
                        [0.03, -0.045],
                        [0, -0.02],
                      ].map(([x, y]) => new THREE.Vector2(x, y)),
                    ),
                    { depth: 0.03, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 1 },
                  ),
                  0x5b3a2a,
                  0x7a5238,
                  'x',
                  2,
                ),
                { y: 0.39, sx: 0.88, sy: 0.8 },
              ),
              0.02,
            ),
          )
          .map((g, i) => (i ? g : mirrorX(g))),
      ),
    ),
  ],
  clown: () => [part(ico(0.086, 1, 0xff4b4b, { top: 0xff8f7a, jitter: 0.04 }).translate(0, 0.425, 0.548))],
  patch: () => {
    const INK = 0x2e2947,
      SEW = 0x6a5f96;
    // 이마 위를 지나 반대쪽 귀 아래로 기운 끈 한 바퀴. 눈을 가리지 않게 얼굴 쪽은 높다
    const height = (a) => 0.6 + 0.1 * Math.cos(a + 0.75);
    const ring = (t) => onBody(t * TAU, height(t * TAU), 0.006);
    const knot = onBody(PI + 0.12, height(PI + 0.12), 0.03).p;
    const tie = (rz, len) =>
      P(
        extrude(
          [
            [-0.03, 0],
            [0.03, 0],
            [0.05, -len],
            [0, -len + 0.05],
            [-0.05, -len],
          ].reverse(),
          0.02,
          INK,
          { top: SEW },
        ),
        {
          x: knot.x,
          y: knot.y,
          z: knot.z - 0.01,
          rz,
          rx: 0.35,
        },
      );
    return [
      part(
        merge([
          strap(ring, 0.05, 0.018, INK, { seg: 36, closed: true, jitter: 0.04 }),
          wrap(disc(EX, EY, 0.15, 0.155, 0.03, INK), 0.012),
          wrap(annulus(EX, EY, [0.118, 0.122], [0.13, 0.135], 0.034, SEW, 14), 0.012),
          wrap(P(star(0.066, 0.012, 0xffd45c), { x: EX, y: EY, z: 0.034 }), 0.012),
          P(ico(0.05, 1, SEW), { x: knot.x, y: knot.y, z: knot.z, sz: 0.7 }),
          tie(0.45, 0.2),
          tie(-0.35, 0.17),
        ]),
      ),
    ];
  },
  sunglasses: () => [
    part(
      merge([
        ...[-1, 1].map((s) =>
          wrap(
            lens(
              [
                [-0.15, 0.1],
                [0.155, 0.12],
                [0.165, 0.02],
                [0.1, -0.11],
                [-0.04, -0.12],
                [-0.135, -0.05],
              ],
              s,
              0.035,
              0x232745,
              0x59619c,
            ),
            0.014,
          ),
        ),
        wrap(paint(new THREE.BoxGeometry(0.16, 0.035, 0.03, 4, 1, 1).translate(0, EY + 0.075, 0.02), 0x232745), 0.014),
        ...temples(0x232745, EY + 0.06),
      ]),
    ),
    part(
      merge(
        [-1, 1].flatMap((s) =>
          [0, 1].map((k) =>
            wrap(
              P(paint(new THREE.PlaneGeometry(k ? 0.018 : 0.04, 0.13, 1, 1), 0xbfd4ff), {
                x: s * EX - 0.045 + k * 0.05,
                y: EY + 0.0,
                z: 0.045,
                rz: -0.5,
              }),
              0.014,
            ),
          ),
        ),
      ),
      'softglow',
    ),
  ],
  heroMask: () => [
    part(
      merge(
        [-1, 1].flatMap((s) => [
          wrap(annulus(s * EX, EY, [0.1, 0.125], [0.235, 0.185], 0.022, 0xe0394f, 16, { top: 0xff6f6a, jitter: 0.04 }), 0.008),
          tube(
            [
              [s * 0.42, EY + 0.03, 0.47],
              [s * 0.62, EY + 0.05, 0.12],
              [s * 0.45, EY + 0.06, -0.46],
              [0, EY + 0.06, -0.63],
            ],
            0.03,
            0xe0394f,
            10,
          ),
        ]),
      ),
    ),
  ],
  starglasses: () => [
    part(
      merge([
        ...[-1, 1].map((s) => wrap(starRing(s * EX, EY, 0.225, 0.118, 0.035), 0.014)),
        bridge(0xffc93c),
        ...temples(0xffc93c),
      ]),
    ),
    part(
      merge(
        [-1, 1].map((s) =>
          wrap(P(extrude(starPts(0.17, 0.62), 0.012, 0xff8fc0, { jitter: 0.02 }), { x: s * EX, y: EY, z: 0.004 }), 0.012),
        ),
      ),
      'visorPink',
    ),
  ],
};
function mirrorX(g) {
  g.scale(-1, 1, 1);
  const p = g.attributes.position;
  for (const a of Object.values(g.attributes))
    for (let i = 0; i < p.count; i += 3)
      for (let k = 0; k < a.itemSize; k++) {
        const t = a.getComponent(i, k);
        a.setComponent(i, k, a.getComponent(i + 1, k));
        a.setComponent(i + 1, k, t);
      }
  g.computeVertexNormals();
  return g;
}
/** 곡면에 감을 수 있게 가운데서 부채꼴로 나눈 원판 */
function disc(cx, cy, rx, ry, d, color) {
  return annulus(cx, cy, [0.001, 0.001], [rx, ry], d, color, 12);
}
function lens(pts, s, d, color, tip) {
  const v = [];
  const q = pts.map(([x, y]) => [s * EX + x * s, EY + y]);
  for (let i = 0; i < q.length; i++) {
    const a = q[i],
      b = q[(i + 1) % q.length],
      c = [s * EX, EY];
    const f = [
        [...c, d],
        [...a, d],
        [...b, d],
      ],
      e = [
        [...a, d],
        [...a, 0],
        [...b, 0],
        [...a, d],
        [...b, 0],
        [...b, d],
      ];
    for (const t of [f, e.slice(0, 3), e.slice(3)]) v.push(...(s > 0 ? [t[0], t[2], t[1]] : t).flat());
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  return paint(g, color, { top: tip, topMix: 0.6 });
}
function starRing(cx, cy, r, rin, d) {
  const o = starPts(r, 0.62),
    k = (rin / r / 0.62) * 1.02,
    v = [];
  const quad = (a, b, c, e) => v.push(...a, ...b, ...c, ...a, ...c, ...e);
  for (let i = 0; i < 10; i++) {
    const A = o[i],
      B = o[(i + 1) % 10],
      at = ([x, y], q, z) => [cx + x * q, cy + y * q, z];
    quad(at(A, k, d), at(A, 1, d), at(B, 1, d), at(B, k, d));
    quad(at(A, 1, d), at(A, 1, 0), at(B, 1, 0), at(B, 1, d));
    quad(at(A, k, 0), at(A, k, d), at(B, k, d), at(B, k, 0));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  return paint(g, 0xffc93c, { top: 0xffe88a });
}

// ───────────────── 등/몸 (원점 = 발바닥) ─────────────────
/** 망토를 입었을 때 날개 뿌리를 옮기는 양 [뒤로, 위로, 접힌 각도를 펴는 정도] */
const CAPE_FIT = [0.19, 0.12, 0.16];
/** 우주 헬멧 바깥으로 도는 망토: 옆 단추 높이에서 시작해 유리와 테두리 밖으로 내려온다 */
const HELMET = { r: 0.775, y: 0.56 };
/** 헬멧 양옆 단추를 잇는 뒤쪽 테와 장식 */
function helmetClasp(color, gemColor) {
  const arc = range(11, (i) => {
    const a = PI + ((i / 10) * 2 - 1) * 1.5;
    return [Math.sin(a) * (HELMET.r + 0.03), HELMET.y, Math.cos(a) * (HELMET.r + 0.03)];
  });
  return merge([
    tube(arc, 0.036, color, 22),
    ...[-1, 1].map((s) => P(cyl(0.1, 0.1, 0.05, 10, color), { rz: (-s * PI) / 2, x: s * 0.8, y: 0.54 })),
    ...[-1, 1].map((s) => P(star(0.07, 0.02, gemColor), { x: s * 0.86, y: 0.54, ry: PI / 2 })),
  ]);
}
const helmetFluff = () =>
  merge(
    range(15, (i) => {
      const a = PI + ((i / 14) * 2 - 1) * 1.42;
      return ico(0.085 * (0.92 + (i % 3) * 0.07), 1, i % 4 === 3 ? 0x54434f : 0xffffff, { jitter: 0.03, seed: i }).translate(
        Math.sin(a) * (HELMET.r + 0.03),
        HELMET.y,
        Math.cos(a) * (HELMET.r + 0.03),
      );
    }),
  );
/** 등에 두르는 망토. 위는 목둘레, 아래로 갈수록 넓게 퍼진다 */
function capeGeo(color, inner, o = {}) {
  const nu = 20,
    nv = 6,
    v = [],
    w = [],
    A = o.arc ?? 1.3,
    y0 = o.helmet ? HELMET.y : 0.74,
    y1 = o.y1 ?? 0.05;
  const at = (i, j) => {
    const u = (i / nu) * 2 - 1,
      t = j / nv,
      y = LP.lerp(y0, y1, t),
      a = PI + u * A * (1 - t * 0.2),
      r =
        (o.helmet ? HELMET.r : Math.max(bodyRadius(y), bodyRadius(0.42) * Math.min(1, t * 1.5))) +
        0.035 +
        t * 0.08 +
        Math.cos(u * PI * 5) * 0.075 * t ** 1.3;
    return [Math.sin(a) * r, y + (t === 1 ? Math.abs(Math.cos(u * PI * 2.5)) * 0.05 : 0), Math.cos(a) * r - t * t * 0.2];
  };
  const tri = (...q) => {
    for (const [i, j] of q) {
      v.push(...at(i, j));
      w.push(Math.max(0, j / nv - 0.12));
    }
  };
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      tri([i, j], [i, j + 1], [i + 1, j]);
      tri([i + 1, j], [i, j + 1], [i + 1, j + 1]);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  const p = paint(g, color, { top: inner, topMix: 0.55, jitter: 0.02 });
  p.setAttribute('aCloth', new THREE.Float32BufferAttribute(w, 1));
  return p;
}
/** 목둘레 띠 */
const collar = (y, t, color, n = 18) => P(torus(bodyRadius(y) + 0.015, t, 5, n, color, { jitter: 0.06 }), { rx: PI / 2, y });
/** 마디마다 색이 다른 도넛(목도리, 튜브). 중심 기준, 눕힌 상태 */
function bandRing(r, t, n, color, sy = 1, top) {
  return merge(
    range(n, (i) =>
      paint(new THREE.TorusGeometry(r, t, 8, 1, TAU / n).rotateX(PI / 2).scale(1, sy, 1), color(i), {
        top,
        topMix: top ? 0.5 : 0,
        jitter: 0.03,
        seed: i,
      }).rotateY((i / n) * TAU),
    ),
  );
}
const flutter = (geo, k = 1) => {
  geo.computeBoundingBox();
  const p = geo.attributes.position,
    hi = geo.boundingBox.max.y,
    h = hi - geo.boundingBox.min.y,
    w = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) w[i] = ((hi - p.getY(i)) / h) * k;
  geo.setAttribute('aCloth', new THREE.BufferAttribute(w, 1));
  return geo;
};
/** 배낭 어깨끈: 어깨 → 겨드랑이 → 옆구리를 몸 표면에 붙어 지나고 양 끝은 배낭 속으로 들어간다 */
const PACK_PATH = [
  [2.62, 0.7],
  [2.1, 0.8],
  [1.4, 0.74],
  [1.0, 0.56],
  [1.02, 0.36],
  [1.45, 0.2],
  [2.1, 0.17],
  [2.7, 0.22],
];
const packCurve = new THREE.CatmullRomCurve3(PACK_PATH.map(([a, y]) => new THREE.Vector3(a, y, 0)));
function packStrap(side, color, w = 0.085) {
  const at = (t) => {
    const c = packCurve.getPoint(t),
      q = onBody(c.x * side, c.y, 0.008);
    const inside = Math.max(0, Math.abs(t - 0.5) - 0.42) / 0.08; // 양 끝은 배낭 앞판으로
    q.p.z -= inside * 0.1;
    return q;
  };
  return strap((t) => at(side > 0 ? t : 1 - t), w, 0.026, color, { seg: 22, jitter: 0.04 });
}
function packBuckle(side) {
  const { p } = onBody(0.99 * side, 0.45, 0.02);
  return { x: p.x, y: p.y - 0.035, z: p.z, ry: 0.99 * side };
}
const BACKS = {
  // follow: 몸 찌그러짐을 따라가는 정도(1 = 몸에 두름), lift: 달릴 때 뒤로 들리는 정도
  ribbon: {
    bounce: 1,
    make: () => {
      const loop = (s) =>
        [
          P(
            paintAlong(
              new THREE.CylinderGeometry(0.21, 0.05, 0.4, 7, 2)
                .scale(1, 1, 0.55)
                .rotateZ(-PI / 2)
                .translate(0.21, 0, 0),
              0xe84878,
              0xff86ab,
              'x',
              2,
            ),
            { rz: 0.22 },
          ),
          P(
            paintAlong(
              new THREE.CylinderGeometry(0.15, 0.02, 0.05, 7)
                .scale(1, 1, 0.5)
                .rotateZ(-PI / 2)
                .translate(0.4, 0, 0),
              0xb92a5c,
              0xb92a5c,
              'x',
              2,
            ),
            { rz: 0.22 },
          ),
        ].map((g) => (s > 0 ? g : mirrorX(g)));
      const tail = (s) =>
        P(
          extrude(
            [
              [-0.075, 0],
              [0.075, 0],
              [0.11, -0.38],
              [0.02, -0.31],
              [-0.09, -0.38],
            ].reverse(),
            0.03,
            0xf05d8a,
            { jitter: 0.04 },
          ),
          { rz: s * 0.42, z: 0.02, rx: 0.25 },
        );
      return [
        part(
          P(merge([...loop(1), ...loop(-1), tail(1), tail(-1), P(LP.ico(0.1, 1, 0xff9dbb), { sz: 0.8 })]), {
            y: 0.5,
            z: -0.66,
            rx: 0.08,
          }),
        ),
      ];
    },
  },
  scarf: {
    follow: 1,
    make: () => {
      // 포근하게 두 번 감은 목도리 + 뒤로 날리는 줄무늬 자락
      const RED = 0xe64b5a,
        CREAM = 0xfff0d8,
        wind = (y, t, tilt, seed) =>
          P(
            merge(
              range(18, (i) => {
                const a = (i / 18) * TAU;
                return P(
                  paint(new THREE.IcosahedronGeometry(1, 1).scale(0.145, t, 0.07), RED, {
                    top: 0xff7d80,
                    topMix: 0.5,
                    jitter: 0.07,
                    seed: i + seed,
                  }),
                  { x: Math.sin(a) * (bodyRadius(y) + 0.02), z: Math.cos(a) * (bodyRadius(y) + 0.02), ry: a, rz: 0 },
                );
              }),
            ),
            { y, rx: tilt },
          );
      const tail = (n, x, rz) =>
        merge(
          range(n, (i) =>
            P(bevelBox(0.19, 0.11, 0.05, 0.015, i >= n - 2 && i % 2 === n % 2 ? CREAM : RED), { y: -0.105 * (i + 1) + 0.02 }),
          ).concat(range(4, (i) => P(box(0.028, 0.07, 0.03, CREAM), { x: (i - 1.5) * 0.045, y: -0.105 * n - 0.04 }))),
        )
          .applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(1.0, 0, rz)))
          .translate(x, 0.25, -0.66);
      return [
        part(
          merge([
            wind(0.1, 0.075, 0.03, 1),
            wind(0.205, 0.07, 0.07, 40),
            P(ico(0.14, 1, RED, { top: 0xff7d80 }), { x: -0.2, y: 0.22, z: -0.64, sz: 0.75 }),
          ]),
        ),
        part(flutter(merge([tail(6, -0.24, -0.16), tail(5, -0.16, 0.22)]), 1.5), 'cloth'),
      ];
    },
  },
  tube: {
    follow: 1,
    make: () => {
      const y = 0.13,
        r = 0.7,
        Y = 0xffcf2e,
        HI = 0xfff08a;
      const head = [
        ico(0.17, 2, Y, { top: HI, jitter: 0.03 }).translate(0, 0.3, 0),
        stalk(
          0.22,
          3,
          8,
          (t) => 0.13 - t * 0.02,
          () => [0, 0],
          Y,
        ),
        P(paint(new THREE.ConeGeometry(0.085, 0.17, 5).scale(1.35, 1, 0.6).rotateX(PI / 2), 0xff7f2e), { y: 0.28, z: 0.21 }),
        ...[-1, 1].map((s) => ico(0.034, 1, 0x2e2947).translate(s * 0.1, 0.36, 0.115)),
      ];
      return [
        part(
          merge([
            bandRing(r, 0.135, 24, (i) => (i % 8 < 4 ? Y : 0xffffff), 1, HI).translate(0, y, 0),
            ...head.map((g) => g.translate(0, y + 0.08, r).rotateY(1.05)),
            P(paint(new THREE.ConeGeometry(0.1, 0.26, 5), Y, { top: HI }), { y: 0.32, z: -r - 0.1, rx: -0.9 }),
          ]),
        ),
      ];
    },
  },
  backpack: {
    bounce: 0.6,
    make: () => [
      part(
        merge([
          P(bevelBox(0.6, 0.52, 0.3, 0.07, 0xd9793f, { top: 0xf0a45c }), { y: 0.2, z: -0.71 }),
          P(bevelBox(0.64, 0.2, 0.35, 0.06, 0x8f4a34, { top: 0xb5633f }), { y: 0.57, z: -0.71 }),
          P(bevelBox(0.36, 0.22, 0.12, 0.035, 0xf2b368), { y: 0.25, z: -0.9 }),
          P(box(0.09, 0.16, 0.04, 0xffd45c), { y: 0.5, z: -0.9 }),
          P(cyl(0.11, 0.11, 0.66, 8, 0x5fb8a0, { jitter: 0.08 }).translate(0, -0.33, 0), { rz: PI / 2, y: 0.84, z: -0.7 }),
          ...[-0.18, 0.18].map((x) =>
            P(cyl(0.118, 0.118, 0.06, 8, 0xfff0d0).translate(0, -0.03, 0), { rz: PI / 2, x, y: 0.84, z: -0.7 }),
          ),
          ...[-1, 1].map((s) => packStrap(s, 0x8f4a34)),
          ...[-1, 1].map((s) => P(bevelBox(0.09, 0.07, 0.035, 0.01, 0xffd45c), packBuckle(s))),
          P(star(0.09, 0.03, 0xffe27a), { y: 0.36, z: -0.97 }),
        ]),
      ),
    ],
  },
  shell: {
    bounce: 0.4,
    make: () => {
      const dome = new THREE.IcosahedronGeometry(0.5, 2).scale(1.02, 1.0, 0.62),
        p = dome.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0.06) p.setZ(i, 0.06);
      const cells = [
        [0, 0, 0.17],
        ...range(6, (i) => [Math.cos((i / 6) * TAU + PI / 6) * 0.3, Math.sin((i / 6) * TAU + PI / 6) * 0.3, 0.135]),
      ];
      return [
        part(
          P(
            merge([
              paint(dome, 0x3f8f4e, { top: 0x6cc15c, jitter: 0.09 }),
              P(torus(0.49, 0.06, 5, 14, 0xf4d99a), { z: 0.03 }),
              ...cells.map(([x, y, r], i) => {
                const z = -0.31 * Math.sqrt(Math.max(0, 1 - (x * x + y * y) / 0.26)),
                  n = new THREE.Vector3(x / 0.26, y / 0.25, z / 0.0961).normalize();
                return cyl(r * 0.74, r, 0.06, 6, i ? 0x9ad65c : 0xc8ee7c, { top: 0xe0f7a0, topMix: 0.5 })
                  .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n))
                  .translate(x - n.x * 0.025, y - n.y * 0.025, z - n.z * 0.025);
              }),
            ]),
            { y: 0.5, z: -0.53, rx: 0.12 },
          ),
        ),
      ];
    },
  },
  cape: {
    follow: 0.8,
    lift: 1,
    wingFit: CAPE_FIT,
    helmet: () => [part(capeGeo(0xd9304a, 0xff6a5c, { helmet: true }), 'cloth'), part(helmetClasp(0xffc94d, 0xffe27a), 'metal')],
    make: () => [
      part(capeGeo(0xd9304a, 0xff6a5c), 'cloth'),
      part(
        merge([collar(0.74, 0.035, 0xffc94d), P(star(0.11, 0.03, 0xffe27a), { x: 0.4, y: 0.685, z: 0.37, ry: 0.82, rx: -0.5 })]),
        'metal',
      ),
    ],
  },
  jetpack: {
    bounce: 0.4,
    jet: true,
    make: () => [
      part(
        merge([
          ...[-1, 1].flatMap((s) =>
            [
              P(
                lathe(
                  [
                    [0.09, 0],
                    [0.15, 0.07],
                    [0.15, 0.4],
                    [0.1, 0.52],
                    [0, 0.6],
                  ],
                  9,
                  0xf4f6ff,
                  { jitter: 0.03 },
                ),
                { x: s * 0.18, y: 0.24, z: -0.74 },
              ),
              P(
                lathe(
                  [
                    [0.152, 0],
                    [0.157, 0.01],
                    [0.157, 0.08],
                    [0.152, 0.09],
                  ],
                  9,
                  0xff6f5c,
                ),
                { x: s * 0.18, y: 0.52, z: -0.74 },
              ),
              P(cone(0.105, 0.15, 9, 0xff6f5c), { x: s * 0.18, y: 0.73, z: -0.74 }),
              P(cyl(0.07, 0.12, 0.09, 8, 0x5b6486), { x: s * 0.18, y: 0.16, z: -0.74 }),
              P(
                extrude(
                  [
                    [0, 0],
                    [0.16, -0.05],
                    [0.16, 0.05],
                    [0, 0.22],
                  ],
                  0.035,
                  0xff6f5c,
                ),
                { x: 0.32 * 1, y: 0.3, z: -0.74 },
              ),
            ].map((g, i) => (i === 4 && s < 0 ? mirrorX(g) : g)),
          ),
          P(bevelBox(0.3, 0.36, 0.14, 0.03, 0x7a86b8), { y: 0.32, z: -0.68 }),
        ]),
      ),
      part(
        merge(
          [-1, 1]
            .map((s) =>
              paintAlong(
                new THREE.ConeGeometry(0.085, 0.3, 6).rotateX(PI).translate(s * 0.18, 0, -0.74),
                0xff6a2b,
                0xfff0a0,
                'y',
              ),
            )
            .map((g) => g.translate(0, -0.15, 0)),
        ),
        'jet',
      ),
    ],
  },
  royal: {
    follow: 0.8,
    lift: 0.7,
    wingFit: CAPE_FIT,
    helmet: () => [
      part(capeGeo(0x9a2348, 0xd8486a, { y1: 0.03, arc: 1.45, helmet: true }), 'cloth'),
      part(helmetFluff()),
      part(helmetClasp(0xffc94d, 0x5fd8ff), 'metal'),
    ],
    make: () => {
      const g = capeGeo(0x9a2348, 0xd8486a, { y1: 0.03, arc: 1.45 });
      return [
        part(g, 'cloth'),
        part(fluff(bodyRadius(0.74) + 0.02, 0.73, 0.085, 22, 4)),
        part(merge([P(gem(0.075, 0x5fd8ff), { x: 0, y: 0.72, z: 0.59, sz: 0.6 })]), 'softglow'),
        part(merge([P(torus(0.075, 0.02, 4, 8, 0xffc94d), { y: 0.72, z: 0.58, rx: -0.3 })]), 'metal'),
      ];
    },
  },

  // ── 월드 선물 ─────────────────────────────────────────
  minivolcano: {
    bounce: 0.5,
    wingFit: [0.02, 0.04, 0.1],
    make: () => {
      const H = 0.6,
        N = 11,
        Z = -0.8;
      const wave = (a) => 1 + 0.09 * Math.sin(a * 3 + 0.6) + 0.05 * Math.sin(a * 5);
      const rad = (t) => 0.37 * (1 - t) ** 1.35 + 0.155;
      const rock = lathe(
        range(7, (i) => [rad(i / 6), (i / 6) * H]),
        N,
        0x6b4358,
        { top: 0xb4645a, jitter: 0.12 },
      );
      const p = rock.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const k = wave(Math.atan2(p.getX(i), p.getZ(i)));
        p.setX(i, p.getX(i) * k);
        p.setZ(i, p.getZ(i) * k);
      }
      rock.computeVertexNormals();
      // 비탈을 따라 흐르는 용암 줄기
      const flow = (a, len, w) => {
        const at = (t) => {
          const y = H - t * len,
            r = rad(y / H) * wave(a) + 0.014,
            b = a + Math.sin(t * 5 + a) * 0.12;
          return {
            p: new THREE.Vector3(Math.sin(b) * r, y, Math.cos(b) * r),
            n: new THREE.Vector3(Math.sin(a), 0.6, Math.cos(a)).normalize(),
          };
        };
        const end = at(1).p;
        return [
          strap((t) => at(1 - t), w, 0.03, 0xffa03a, { seg: 7, top: 0xffd75a, jitter: 0.03 }),
          P(ico(w * 0.62, 1, 0xff8a34), { x: end.x, y: end.y, z: end.z, sz: 0.6 }),
        ];
      };
      const lava = [
        ...flow(PI, 0.42, 0.1),
        ...flow(PI + 1.0, 0.27, 0.075),
        ...flow(PI - 0.95, 0.33, 0.08),
        ...flow(PI + 2.0, 0.2, 0.07),
        ...flow(PI - 1.95, 0.24, 0.07),
        P(cyl(0.15, 0.15, 0.04, N, 0xffc94a, { top: 0xffe98a }), { y: H - 0.045 }),
      ];
      const rim = range(N, (i) => {
        const a = (i / N) * TAU;
        return P(LP.rock(0.052 + (i % 3) * 0.012, 0x8a5663, { seed: i }), {
          x: Math.sin(a) * 0.165 * wave(a),
          y: H - 0.03,
          z: Math.cos(a) * 0.165 * wave(a),
          ry: i,
        });
      });
      const base = [
        P(cyl(0.4, 0.43, 0.09, 12, 0x7cbf56, { top: 0xa6e06c, jitter: 0.09 }), { y: -0.07 }),
        ...[
          [-0.36, 0.1],
          [0.36, 0.16],
          [-0.2, 0.35],
          [0.24, -0.33],
        ].map(([x, z], i) => P(LP.bush({ r: 0.085, seed: i }), { x, y: 0.0, z: -z })),
        P(LP.pine({ h: 1.5, r: 0.5, leaf: 0x3fa65c, seed: 3 }), { x: -0.3, y: 0, z: 0.2, s: 0.16 }),
      ];
      return [
        part(
          merge([
            P(merge([rock, ...rim, ...base]), { y: 0.2, z: Z }),
            P(bevelBox(0.56, 0.6, 0.12, 0.04, 0x8a4f3a, { top: 0xb0704a }), { y: 0.17, z: -0.56 }),
            ...[-1, 1].map((s) => packStrap(s, 0x7a4433)),
            ...[-1, 1].map((s) => P(bevelBox(0.09, 0.07, 0.035, 0.01, 0xffd45c), packBuckle(s))),
          ]),
        ),
        part(P(merge(lava), { y: 0.2, z: Z }), 'softglow'),
        part(merge([ico(0.1, 1, 0xf1e6f6, { jitter: 0.03 }), ico(0.068, 1, 0xfff6fb).translate(0.085, 0.03, 0.02)]), 'toy', {
          name: 'puffA',
          at: [0, 0.85, Z],
        }),
        part(merge([ico(0.088, 1, 0xe6d8ee, { jitter: 0.03 }), ico(0.06, 1, 0xfaf0f8).translate(-0.075, 0.02, 0.01)]), 'toy', {
          name: 'puffB',
          at: [0, 0.85, Z],
        }),
        part(
          merge([
            ico(0.042, 0, 0xffd75a),
            ico(0.03, 0, 0xff9a3c).translate(0.09, -0.05, 0.03),
            ico(0.026, 0, 0xffb84a).translate(-0.08, -0.03, -0.03),
          ]),
          'softglow',
          {
            name: 'spark',
            at: [0, 0.85, Z],
          },
        ),
      ];
    },
    // 연기가 번갈아 퐁퐁, 가끔 불똥이 폴짝
    tick: (u, t) => {
      [u.puffA, u.puffB].forEach((m, i) => {
        const k = (t * 0.55 + i * 0.5) % 1;
        m.position.set(Math.sin(k * 4 + i * 2) * 0.06, 0.82 + k * 0.5, -0.8 - k * 0.22);
        m.scale.setScalar(Math.max(0.001, Math.sin(k * PI) ** 0.6 * (0.55 + k * 0.75)));
        m.rotation.y = i + k * 2;
      });
      const h = (t * 0.8) % 1;
      u.spark.position.y = 0.76 + Math.sin(Math.min(1, h * 1.6) * PI) * 0.26;
      u.spark.scale.setScalar(h < 0.62 ? 1 : 0.001);
      u.spark.rotation.y = Math.floor(t * 0.8) * 1.7;
    },
  },
  moon: {
    follow: 0.8,
    lift: 0.9,
    wingFit: CAPE_FIT,
    helmet: () => [
      part(capeGeo(0x2a2a80, 0x7a5fd8, { arc: 1.42, helmet: true }), 'nightcloth'),
      part(helmetClasp(0xd9e2ff, 0xffe27a), 'metal'),
    ],
    make: () => {
      // 달 모양: 바깥 원에서 비껴난 안쪽 원을 뺀다
      const crescent = (r) => {
        const out = range(11, (i) => {
            const a = 0.62 + (i / 10) * (TAU - 1.24);
            return [Math.cos(a) * r, Math.sin(a) * r];
          }),
          inn = range(9, (i) => {
            const a = TAU - 0.95 - (i / 8) * (TAU - 1.9);
            return [r * 0.36 + Math.cos(a) * r * 0.74, Math.sin(a) * r * 0.74];
          });
        return extrude([...out, ...inn.slice(1, -1)], 0.035, 0xffe07a, { top: 0xfff6c8, bevel: 0.01 });
      };
      // 뒤로 세운 깃: 앞은 낮고 뒤는 높다
      const n = 22,
        v = [];
      const at = (i, k) => {
        const a = PI + ((i / n) * 2 - 1) * 1.75,
          back = Math.max(0, Math.cos(((i / n) * 2 - 1) * 1.57)) ** 0.7,
          y = 0.725 + k * (0.02 + 0.2 * back),
          r = bodyRadius(0.725) + 0.05 + k * 0.045 * back;
        return [Math.sin(a) * r, y, Math.cos(a) * r];
      };
      for (let i = 0; i < n; i++)
        v.push(...at(i, 0), ...at(i + 1, 0), ...at(i + 1, 1), ...at(i, 0), ...at(i + 1, 1), ...at(i, 1));
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      const neck = paint(g, 0x5a48b8, { top: 0x9a86f0, jitter: 0.04 });
      neck.setAttribute('aCloth', new THREE.BufferAttribute(new Float32Array(v.length / 3), 1));
      const pin = onBody(0.78, 0.7, 0.06).p;
      const edge = tube(
        range(12, (i) => at((i / 11) * n, 1)),
        0.016,
        0xe6ecff,
        30,
      );
      return [
        part(capeGeo(0x2a2a80, 0x7a5fd8, { arc: 1.42 }), 'nightcloth'),
        part(neck, 'cloth'),
        part(merge([collar(0.725, 0.028, 0xdbe4ff, 20), edge]), 'metal'),
        part(
          merge([
            P(crescent(0.12), { x: pin.x, y: pin.y, z: pin.z, ry: 0.78, rx: -0.45, rz: 0.5 }),
            P(star(0.045, 0.02, 0xffffff), { x: pin.x + 0.045, y: pin.y + 0.03, z: pin.z + 0.02, ry: 0.78, rx: -0.45 }),
          ]),
          'softglow',
        ),
      ];
    },
  },
};

// ───────────────── 조립 ─────────────────
const _built = new Map();
const TABLE = { hat: HATS, wings: WINGS, back: BACKS };
/**
 * 부위/아이템의 지오메트리 파트 목록(공유 캐시)과 속성. 없는 id면 null.
 * fit: 'helmet' 이면 우주 헬멧과 함께 입는 모양(있는 아이템만)
 */
export function buildItem(cat, id, fit = null) {
  if (!id) return null;
  const list = cat === 'face' ? FACES : TABLE[cat];
  if (!list || !Object.hasOwn(list, id)) return null;
  const def = cat === 'face' ? { follow: 1, make: FACES[id] } : list[id];
  const alt = fit === 'helmet' && typeof def?.helmet === 'function',
    key = itemKey(cat, id) + (alt ? '+helmet' : '');
  if (_built.has(key)) return _built.get(key);
  const out = { ...def, id, parts: alt ? def.helmet() : def.make() };
  if (alt) Object.assign(out, { hingeY: HELMET.y, wingFit: [0.4, 0.1, 0.1] });
  _built.set(key, out);
  return out;
}
const NO_SHADOW = ['softglow', 'glow', 'visor', 'visorPink', 'jet', 'comet'];
/** 파트들을 메시 묶음으로. 지오메트리·재질은 공유하므로 dispose 하지 말 것 */
export function itemMeshes(item, npc = false) {
  const g = new THREE.Group();
  for (const p of item.parts) {
    // 먼 이웃의 옷은 월드가 그릴 범위를 줄인다. 같은 옷을 입은 주인공까지 사라지지 않게 이웃용은 따로 둔다
    const geo = npc && !p.geo.index ? (p.npcGeo ??= shareGeometry(p.geo)) : p.geo;
    const m = new THREE.Mesh(geo, cosMat(p.mat));
    m.castShadow = !NO_SHADOW.includes(p.mat);
    if (p.at) m.position.set(...p.at);
    if (p.name) g.userData[p.name] = m;
    if (p.mat === 'visor') m.renderOrder = 1;
    if (p.mat === 'jet') {
      m.position.y = 0.18;
      g.userData.jet = m;
    }
    g.add(m);
  }
  return g;
}

// ───────────────── 첫 장착 멈칫 줄이기 ─────────────────
const COS_MATS = [
  'toy',
  'wing',
  'metal',
  'cloth',
  'gauze',
  'visor',
  'visorPink',
  'jet',
  'frost',
  'comet',
  'nightcloth',
  'softglow',
];
/** 꾸미기 재질마다 작은 견본 메시 하나씩. 무대가 처음 뜰 때 함께 컴파일한다 */
export function warmupItems() {
  const geo = flutter(ico(0.01, 0, 0xffffff));
  const solid = COS_MATS.map((k) => {
    const m = new THREE.Mesh(geo, cosMat(k));
    m.castShadow = !NO_SHADOW.includes(k);
    return m;
  });
  const trails = [...new Set(Object.values(TRAILS).map((d) => d.mat))].map((k) => {
    const m = new THREE.InstancedMesh(geo, cosMat(k), 1);
    m.setColorAt(0, new THREE.Color(0xffffff));
    return m;
  });
  return [...solid, ...trails];
}
const _later = [];
for (const cat of ['hat', 'wings', 'face', 'back']) for (const it of CATALOG[cat]) _later.push([cat, it.id]);
/** 모델을 하나씩 미리 만들어 둔다. 한가한 화면에서 프레임마다 부르면 된다. 다 만들었으면 false */
export function prebuildNext() {
  const job = _later.shift();
  if (job) buildItem(...job);
  return _later.length > 0;
}

// ───────────────── 꼬리 효과 ─────────────────
const T_N = 56,
  _m = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _e = new THREE.Euler(),
  _p = new THREE.Vector3(),
  _s = new THREE.Vector3(),
  _c = new THREE.Color();
const noteGeo = () =>
  merge([
    P(ico(0.3, 1, 0xffffff, { jitter: 0.02 }), { x: -0.16, y: -0.36, sz: 0.4, sy: 0.75, rz: 0.4 }),
    box(0.09, 0.9, 0.09, 0xffffff).translate(0.08, -0.32, 0),
    P(
      extrude(
        [
          [0, 0],
          [0.34, -0.2],
          [0.34, -0.42],
          [0, -0.22],
        ].reverse(),
        0.09,
        0xffffff,
      ),
      { x: 0.05, y: 0.58 },
    ),
  ]);
/** step: 한 개를 떨어뜨리는 이동 거리(m), g: 중력, up: 처음 솟는 속도, face: 세워서 진행 방향을 보게, road: 바닥에 까는 띠 */
const TRAILS = {
  stardust: {
    step: 0.32,
    life: 0.9,
    size: 0.15,
    g: -1.5,
    up: 1.2,
    mat: 'softglow',
    colors: [0xffe45c, 0xfff6c8, 0xffc0e0],
    geo: () => star(1, 0.35, 0xffffff),
  },
  petal: {
    step: 0.36,
    life: 1.5,
    size: 0.19,
    g: -1.1,
    up: 1.1,
    mat: 'wing',
    colors: [0xffa9c9, 0xffd0e0, 0xff86b0],
    geo: () => ico(1, 0, 0xffffff).scale(1, 0.22, 0.66),
  },
  bubble: {
    step: 0.42,
    life: 1.4,
    size: 0.17,
    g: 0.9,
    up: 0.5,
    mat: 'visor',
    colors: [0xffffff],
    geo: () => ico(1, 2, 0xdff6ff, { jitter: 0 }),
  },
  heart: {
    step: 0.5,
    life: 1.1,
    size: 0.3,
    g: 0.6,
    up: 0.8,
    face: true,
    mat: 'softglow',
    colors: [0xff5f8f, 0xff9fc0, 0xff3f6f],
    geo: () => extrude(heartPts(1), 0.26, 0xffffff, { bevel: 0.07 }),
  },
  note: {
    step: 0.55,
    life: 1.2,
    size: 0.27,
    g: 0.5,
    up: 0.9,
    face: true,
    mat: 'softglow',
    colors: [0x6fd3ff, 0xffd45c, 0xff8fc0, 0x9be86f],
    geo: noteGeo,
  },
  rainbow: {
    step: 0.24,
    life: 1.15,
    size: 1,
    g: 0,
    up: 0,
    road: true,
    mat: 'softglow',
    colors: [0xffffff],
    geo: () => merge(RAINBOW.map((c, i) => box(0.125, 0.03, 0.34, c, { jitter: 0.02 }).translate((i - 3) * 0.125, 0, 0))),
  },
  comet: {
    step: 0.2,
    life: 0.75,
    size: 0.2,
    g: 0,
    up: 0.1,
    glow: 1.5,
    mat: 'softglow',
    colors: [0xfff2b0, 0x9fe4ff, 0xc9b2ff],
    geo: () => star(1, 0.4, 0xffffff, 0.38),
  },
};
const _trailGeo = {};
/** 가벼운 파티클 띠. 슬라임이 속한 씬에 스스로 붙고, 씬이 바뀌면 따라 옮긴다 */
export class Trail {
  constructor(id) {
    const d = (this.def = TRAILS[id]);
    this.id = id;
    this.mesh = new THREE.InstancedMesh((_trailGeo[id] ??= d.geo()), cosMat(d.mat), T_N);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(T_N * 3).fill(1), 3);
    this.mesh.count = 0;
    this.list = [];
    this.acc = 0;
    this.camQ = new THREE.Quaternion();
    if (d.face) this.mesh.onBeforeRender = (r, s, cam) => cam.getWorldQuaternion(this.camQ); // 하트·음표는 카메라를 본다
    this.last = new THREE.Vector3();
    this.n = 0;
  }
  /** preview: 가만히 있어도 주변에 뿌린다(꾸미기 방) */
  update(dt, group, preview) {
    let root = group;
    while (root.parent) root = root.parent;
    group.getWorldPosition(_p);
    if (this.mesh.parent !== root) {
      root.add(this.mesh);
      this.list.length = 0;
      this.last.copy(_p);
    }
    const d = this.def,
      moved = this.last.distanceTo(_p);
    if (moved > 3) this.last.copy(_p); // 순간이동
    this.acc += moved > 3 ? 0 : moved;
    if (preview) this.acc += dt * (d.road ? 4 : 4.4 * d.step);
    const heading = moved > 1e-3 ? Math.atan2(_p.x - this.last.x, _p.z - this.last.z) : group.rotation.y;
    if (group.visible || preview)
      for (let k = 0; this.acc > d.step && k < 6; k++) {
        this.acc -= d.step;
        this._emit(_p, heading, preview, group.rotation.y);
      }
    this.last.copy(_p);
    this._draw(dt);
  }
  _emit(p, heading, preview, ry) {
    const d = this.def,
      R = Math.random,
      i = this.n++;
    if (this.list.length >= T_N) this.list.shift();
    if (preview && d.road) {
      const q = (i * d.step) / 1.1;
      p = _s.set(p.x + Math.sin(q) * 1.1, p.y, p.z + Math.cos(q) * 1.1);
      heading = q + PI / 2;
    } // 미리보기: 둘레를 도는 무지개
    const a = preview ? PI / 2 - ry + (R() < 0.5 ? 1 : -1) * (1.15 + R() * 1.9) : R() * TAU,
      r = d.road ? 0 : preview ? 0.75 + R() * 0.35 : R() * 0.32,
      back = preview || d.road ? 0 : 0.45;
    this.list.push({
      x: p.x + Math.cos(a) * r - Math.sin(ry) * back,
      y: p.y + (d.road ? 0.05 : 0.15 + R() * 0.55),
      z: p.z + Math.sin(a) * r - Math.cos(ry) * back,
      vx: (R() - 0.5) * 0.9,
      vy: d.up * (0.6 + R() * 0.8),
      vz: (R() - 0.5) * 0.9,
      t: 0,
      s: d.size * (d.road ? 1 : 0.7 + R() * 0.6),
      rot: d.road ? heading : R() * TAU,
      c: d.colors[i % d.colors.length],
      w: (R() - 0.5) * 5,
    });
  }
  _draw(dt) {
    const d = this.def;
    let n = 0;
    for (const q of this.list) {
      q.t += dt;
      if (q.t >= d.life) continue;
      const k = q.t / d.life;
      q.vy += d.g * dt;
      if (!d.road) {
        q.x += (q.vx + Math.sin(q.t * 4 + q.rot) * 0.5) * dt;
        q.y += q.vy * dt;
        q.z += q.vz * dt;
      }
      const s = q.s * (d.road ? Math.min(1, q.t * 9) : Math.min(1, q.t * 8)) * (1 - k ** 3);
      if (d.road) _q.setFromEuler(_e.set(0, q.rot, 0));
      else if (d.face)
        _q.setFromEuler(_e.set(0, Math.sin(q.rot + q.t * 2) * 0.5, Math.sin(q.t * 5 + q.rot) * 0.3)).premultiply(this.camQ);
      else _q.setFromEuler(_e.set(q.rot + q.t * q.w, q.rot * 2 + q.t * q.w * 0.7, q.t * 2));
      this.mesh.setMatrixAt(n, _m.compose(_p.set(q.x, q.y, q.z), _q, _s.set(s, d.road ? 1 : s, d.road ? 1 : s)));
      _c.set(q.c).multiplyScalar(d.glow ?? 1);
      this.mesh.setColorAt(n, _c);
      this.list[n++] = q;
    }
    this.list.length = n;
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor.needsUpdate = true;
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.dispose();
  }
}
