// 공용 머티리얼. 모든 라이트 머티리얼은 patch()를 통해 같은 안개/림라이트/바람을 공유한다.
import * as THREE from 'three';

/** 전 셰이더가 공유하는 유니폼. 테마 적용은 applyThemeUniforms(), 시간은 Game 루프가 갱신 */
export const U = {
  uTime: { value: 0 },
  uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.3).normalize() },
  uSunColor: { value: new THREE.Color(0xfff0d0) },
  uFogColor: { value: new THREE.Color(0xbfe6ff) },
  uFogGlow: { value: new THREE.Color(0xffe6b0) },
  uFogRange: { value: new THREE.Vector2(45, 190) },
  uFogHeight: { value: new THREE.Vector3(-6, 10, 0) }, // (이 높이 아래로 짙어짐, 두께, 최대강도)
  uRimColor: { value: new THREE.Color(0xfff2d8) },
  uRim: { value: 0.35 },
  uWind: { value: 0.35 },
  uPlayer: { value: new THREE.Vector3(0, -999, 0) },
  /** 시야를 가리는 물체 비우기: (세기 0/1, 원통 반지름, 슬라임 쪽에서 남겨 둘 길이) */
  uFade: { value: new THREE.Vector3(0, 1.2, 1.7) },
  /** 1이면 액체를 단순하게 그린다(저사양) */
  uCheap: { value: 0 },
  /** 거리 숨김의 점무늬 전환: 시야 배율. 0이면 끔(지도 그림을 찍을 때) */
  uView: { value: 1 },
};

/**
 * 카메라와 슬라임 사이 원통 안에 있는 조각을 점무늬로 버린다. 투명 정렬 문제가 없고 모든 재질에 똑같이 듣는다.
 * 그림자는 따로 있는 깊이 재질로 그리므로 영향을 받지 않는다. 발아래 땅(위를 보는 면 + 시선보다 아래)은 남긴다.
 */
const BAYER = /* glsl */ `
float bayer2(vec2 a) { a = floor(a); return fract(a.x * .5 + a.y * a.y * .75); }
float bayer4(vec2 a) { return bayer2(a * .5) * .25 + bayer2(a); }`;
/** 숨김 거리에 가까워지면 점무늬로 옅어진다. 멀리서 물건이 툭 나타나지 않게 한다 */
const FAR_MAIN = /* glsl */ `
if (uView > 0.) {
  float farAt = uFar * uView;
  float gone = smoothstep(farAt - 3. - farAt * .06, farAt, distance(vWPos, cameraPosition));
  if (gone > 0. && bayer4(gl_FragCoord.xy) < gone * .95) discard;
}`;
const FADE_PARS = /* glsl */ `
uniform vec3 uFade; uniform vec3 uPlayer;
float seeThrough(vec3 wpos, vec3 face) {
  vec3 axis = uPlayer - cameraPosition; float len = length(axis); axis /= max(len, 1e-3);
  vec3 d = wpos - cameraPosition; float along = dot(d, axis);
  vec3 off = d - axis * along; float gap = length(off);
  float ground = step(.72, abs(face.y)) * step(.35, -off.y);
  float inside = 1. - smoothstep(uFade.y * .7, uFade.y, gap);
  float span = smoothstep(0., .4, along) * (1. - smoothstep(len - uFade.z - .8, len - uFade.z, along));
  return inside * span * uFade.x * (1. - ground);
}`;
const FADE_MAIN = /* glsl */ `
{
  vec3 fadeN = cross(dFdx(vWPos), dFdy(vWPos));
  float see = seeThrough(vWPos, fadeN / max(length(fadeN), 1e-6));
  if (see > 0. && bayer4(gl_FragCoord.xy) < see * .93) discard;
}`;

export const FOG_PARS = /* glsl */ `
uniform vec3 uFogColor; uniform vec3 uFogGlow; uniform vec2 uFogRange; uniform vec3 uFogHeight; uniform vec3 uSunDir;
vec3 applyWorldFog(vec3 col, vec3 wpos) {
  vec3 dv = wpos - cameraPosition; float dist = length(dv); vec3 dir = dv / max(dist, 1e-4);
  float f = smoothstep(uFogRange.x, uFogRange.y, dist);
  float hf = clamp((uFogHeight.x - wpos.y) / uFogHeight.y, 0.0, 1.0) * uFogHeight.z;
  f = clamp(max(f, hf), 0.0, 1.0);
  float sun = pow(max(dot(dir, uSunDir), 0.0), 6.0);
  return mix(col, mix(uFogColor, uFogGlow, sun * 0.65), f);
}`;

/** three 기본 머티리얼에 월드 안개 + 림 + (선택)바람/코인회전을 주입 */
export function patch(mat, o = {}) {
  const { rim = 1, sway = false, spin = false, grass = false, fade = true, far = 0 } = o;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    if (far) sh.uniforms.uFar = { value: far };
    if (mat.userData.uniforms) Object.assign(sh.uniforms, mat.userData.uniforms);
    sh.vertexShader = sh.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWPos; uniform float uTime; uniform float uWind; uniform vec3 uPlayer;
        ${sway ? 'attribute float aSway;' : ''}`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
        ${spin ? `float sa = uTime * 2.6 + instanceMatrix[3].x * .35 + instanceMatrix[3].z * .35; mat2 sr = mat2(cos(sa), -sin(sa), sin(sa), cos(sa)); objectNormal.xz = sr * objectNormal.xz;` : ''}`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        ${spin ? 'transformed.xz = sr * transformed.xz; transformed.y += sin(uTime * 2.2 + instanceMatrix[3].x + instanceMatrix[3].z) * .12;' : ''}
        ${
          sway || grass
            ? `
          vec4 wp0 = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            wp0 = instanceMatrix * wp0;
          #endif
          wp0 = modelMatrix * wp0;
          float sw = ${grass ? 'max(position.y, 0.0) * 1.2' : 'aSway'};
          float w1 = sin(uTime * 1.6 + wp0.x * .35 + wp0.z * .25) + .5 * sin(uTime * 3.1 + wp0.x * .9 - wp0.z * .7);
          vec2 off = vec2(w1, w1 * .6) * uWind * sw * .28;
          ${grass ? `vec2 pd = wp0.xz - uPlayer.xz; float pl = length(pd); if (abs(wp0.y - uPlayer.y) < 2.0) off += normalize(pd + 1e-3) * smoothstep(1.5, 0.2, pl) * sw * .8;` : ''}
          #ifdef USE_INSTANCING
            off = (inverse(mat3(instanceMatrix)) * vec3(off.x, 0.0, off.y)).xz;
          #endif
          transformed.xz += off;`
            : ''
        }`,
      )
      .replace(
        '#include <fog_vertex>',
        `
        vec4 wpF = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          wpF = instanceMatrix * wpF;
        #endif
        vWPos = (modelMatrix * wpF).xyz;`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWPos; uniform float uTime; uniform vec3 uRimColor; uniform vec3 uSunColor; uniform float uRim; ${FOG_PARS} ${fade || far ? BAYER : ''} ${fade ? FADE_PARS : ''}
        ${far ? 'uniform float uFar; uniform float uView;' : ''}`,
      )
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment> ${far ? FAR_MAIN : ''} ${fade ? FADE_MAIN : ''}`)
      .replace(
        '#include <normal_fragment_begin>',
        grass
          ? 'vec3 normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz); vec3 nonPerturbedNormal = normal;'
          : '#include <normal_fragment_begin>',
      )
      .replace(
        '#include <opaque_fragment>',
        `
        ${
          rim
            ? `{ vec3 nW = inverseTransformDirection(normal, viewMatrix); vec3 vW = normalize(cameraPosition - vWPos);
          float fr = pow(1.0 - clamp(dot(nW, vW), 0.0, 1.0), 3.0);
          outgoingLight += uRimColor * diffuseColor.rgb * fr * uRim * ${rim.toFixed(2)} * (0.45 + 0.55 * clamp(dot(nW, uSunDir) * .5 + .5, 0., 1.)) * 2.0; }`
            : ''
        }
        ${o.fragment ?? ''}
        #include <opaque_fragment>`,
      )
      .replace('#include <fog_fragment>', o.fog ?? 'gl_FragColor.rgb = applyWorldFog(gl_FragColor.rgb, vWPos);');
    o.onShader?.(sh);
  };
  mat.customProgramCacheKey = () => JSON.stringify([rim, sway, spin, grass, fade, !!far, o.key ?? '', o.fragment ?? '']);
  mat.fog = false;
  return mat;
}

const L = (p) => new THREE.MeshLambertMaterial({ vertexColors: true, ...p });
const cache = {};
/** 재질 키 → 공유 머티리얼 (dispose 금지). far(m)를 주면 그 거리에서 점무늬로 사라지는 재질(셰이더는 함께 쓴다) */
export function getMat(key, far = 0) {
  far = Number.isFinite(far) ? Math.round(far) : 0;
  return (cache[far ? `${key}@${far}` : key] ??=
    {
      std: () => patch(L(), { far }),
      foliage: () => patch(L({ side: THREE.DoubleSide }), { sway: true, rim: 1.2, far }),
      grass: () => patch(L({ side: THREE.DoubleSide }), { grass: true, rim: 0, fade: false, far }),
      coin: () => patch(L({ emissive: 0xffa51e, emissiveIntensity: 0.32 }), { spin: true, rim: 1.6, fade: false }),
      // 자체발광: 버텍스 컬러를 그대로 HDR로 출력 → 블룸
      glow: () =>
        patch(new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.45, 1.45, 1.45) }), {
          rim: 0,
          far,
        }),
      softglow: () =>
        patch(new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.15, 1.15, 1.15) }), {
          rim: 0,
          far,
        }),
      // 이미 찾은 별조각: 속이 비치는 유령
      ghost: () =>
        patch(
          new THREE.MeshBasicMaterial({
            vertexColors: true,
            color: new THREE.Color(0.75, 0.9, 1.15),
            transparent: true,
            opacity: 0.34,
            depthWrite: false,
          }),
          { rim: 0 },
        ),
      // 구름: 거리 안개 대신 아래쪽만 하늘색으로 살짝 섞인다
      cloud: () =>
        patch(new THREE.MeshBasicMaterial({ vertexColors: true }), {
          rim: 0,
          key: 'cloud',
          fog: 'gl_FragColor.rgb = mix(gl_FragColor.rgb, uFogColor, 0.22) + uSunColor * pow(max(dot(normalize(vWPos - cameraPosition), uSunDir), 0.0), 5.0) * 0.25;',
        }),
      ice: () =>
        patch(
          new THREE.MeshStandardMaterial({
            vertexColors: true,
            roughness: 0.15,
            metalness: 0,
            transparent: true,
            opacity: 0.82,
            emissive: 0x1f86e0,
            emissiveIntensity: 0.28,
            flatShading: true,
          }),
          { rim: 2.4, far },
        ),
      glass: () => patch(L({ transparent: true, opacity: 0.55, depthWrite: false }), { rim: 2, far }),
    }[key]?.() ??
    (() => {
      throw new Error('unknown material: ' + key);
    })());
}

/** 불꽃: 아래 노랑 → 주황 → 끝 붉은 반투명. geometry는 y 0..1 원뿔, 인스턴싱 가능. uK로 세기 조절 */
export function makeFlame() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { ...U, uK: { value: 1 } },
    vertexShader: /* glsl */ `
      varying float vY; varying vec3 vWPos; varying vec3 vN; uniform float uTime; uniform float uK;
      void main() {
        vec3 p = position; vec4 o = vec4(0., 0., 0., 1.);
        #ifdef USE_INSTANCING
          o = instanceMatrix * o;
        #endif
        float ph = o.x * 2.3 + o.z * 3.7; vY = p.y;
        p.y *= uK * (.86 + .22 * sin(uTime * 7. + ph) + .1 * sin(uTime * 13. + ph * 2.));
        float s = p.y * p.y; p.x += s * (.22 * sin(uTime * 5.5 + ph + p.y * 3.) + .08 * sin(uTime * 11. + ph)); p.z += s * .18 * cos(uTime * 6.1 + ph + p.y * 2.5);
        vec4 w = vec4(p, 1.);
        #ifdef USE_INSTANCING
          w = instanceMatrix * w;
        #endif
        w = modelMatrix * w; vWPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      varying float vY; varying vec3 vWPos; uniform float uTime; uniform float uK; ${FOG_PARS}
      void main() {
        vec3 n = normalize(cross(dFdx(vWPos), dFdy(vWPos))); vec3 v = normalize(cameraPosition - vWPos); float f = abs(dot(n, v));
        float y = clamp(vY + (.5 - f) * .35, 0., 1.);
        vec3 c = mix(vec3(1.25, .82, .16), vec3(1.15, .3, .02), smoothstep(.05, .4, y)); c = mix(c, vec3(.85, .05, .03), smoothstep(.45, .95, y));
        float a = (1. - smoothstep(.55, 1.02, vY)) * mix(.7, .97, f) * smoothstep(0., .15, uK);
        gl_FragColor = vec4(applyWorldFog(c, vWPos), a);
      }`,
  });
}

/** 액체(물/용암) 재질. geometry에 aDepth(수심) 어트리뷰트가 있으면 물가에 거품을 그린다 */
export function makeLiquid(type, o = {}) {
  const lava = type === 'lava';
  return new THREE.ShaderMaterial({
    transparent: !lava,
    depthWrite: lava,
    uniforms: {
      ...U,
      uShallow: { value: new THREE.Color(o.shallow ?? (lava ? 0xd8822a : 0x6ff0e6)) },
      uDeep: { value: new THREE.Color(o.deep ?? (lava ? 0xc83a1c : 0x1c86d8)) },
      uFoam: { value: new THREE.Color(o.foam ?? (lava ? 0xfff0a0 : 0xffffff)) },
      uFlow: { value: new THREE.Vector2(...(o.flow ?? [0.25, 0.1])) },
      uWave: { value: o.wave ?? (lava ? 0.1 : 0.13) },
      uOpacity: { value: o.opacity ?? 0.86 },
      uSky: { value: new THREE.Color(o.sky ?? 0xcdefff) },
    },
    vertexShader: /* glsl */ `
      attribute float aDepth; varying vec3 vWPos; varying float vDepth; varying float vH;
      uniform float uTime; uniform float uWave;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        float h = sin(w.x * .55 + uTime * 1.3) + sin(w.z * .7 - uTime * 1.1) + .6 * sin((w.x + w.z) * 1.1 + uTime * 1.9);
        w.y += h * uWave * smoothstep(0.0, 1.0, aDepth); vH = h; vDepth = aDepth; vWPos = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vWPos; varying float vDepth; varying float vH;
      uniform float uTime; uniform vec3 uShallow, uDeep, uFoam, uSky, uSunColor; uniform vec2 uFlow; uniform float uOpacity; uniform float uCheap;
      ${FOG_PARS}
      vec2 h2(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
      // 저사양: 9칸을 뒤지는 대신 사인 물결 두 장으로 비슷한 무늬를 낸다. 반환 의미는 voro와 같다(가까움, 경계까지)
      vec2 waves(vec2 x) { float a = sin(x.x * 3.1 + sin(x.y * 2.3 + uTime * .7)), b = sin(x.y * 2.9 + sin(x.x * 2.6 - uTime * .6)); float k = abs(a + b) * .5; return vec2(.35 + .3 * k, k * .62); }
      vec2 voro(vec2 x) { vec2 n = floor(x), f = fract(x); float a = 8., b = 8.;
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)); vec2 o = h2(n + g); o = .5 + .4 * sin(uTime * .8 + 6.2831 * o); float d = length(g + o - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
        return vec2(a, b - a); }
      void main() {
        vec3 n = normalize(cross(dFdx(vWPos), dFdy(vWPos))); if (n.y < 0.) n = -n;
        vec3 v = normalize(cameraPosition - vWPos);
        float fr = pow(1.0 - max(dot(n, v), 0.0), 4.0);
        vec2 cell = vWPos.xz * .42 + uFlow * uTime; vec2 vo = uCheap > .5 ? waves(cell) : voro(cell);
        ${
          lava
            ? `
          float crust = smoothstep(.02, .32, vo.y);
          vec3 col = mix(uShallow * 2.3, uDeep * 1.05, crust); col = mix(col, uDeep * .45, smoothstep(.35, .8, vo.y) * .7);
          col += uShallow * smoothstep(1.0, 0.0, vDepth) * 1.2;
          float alpha = 1.0;`
            : `
          vec3 col = mix(uShallow, uDeep, smoothstep(0.1, 3.2, vDepth));
          col *= .86 + .2 * clamp(dot(n, uSunDir), 0., 1.) + vH * .025;
          col += (1.0 - smoothstep(.0, .09, vo.y)) * .16 * uFoam;
          col = mix(col, uSky, fr * .55);
          vec3 hv = normalize(v + uSunDir); col += uSunColor * pow(max(dot(n, hv), 0.), 90.) * 1.6;
          float edge = vDepth + sin(uTime * 1.4 + vWPos.x * .8 + vWPos.z * .6) * .08 + (vo.x - .5) * .22;
          float foam = max(smoothstep(.3, .2, edge), smoothstep(.07, .0, abs(edge - .62 - .1 * sin(uTime * .9))) * .45); col = mix(col, uFoam, foam * .8);
          float alpha = mix(uOpacity * .78, uOpacity, smoothstep(0.0, 1.6, vDepth)); alpha = max(alpha, foam * .9);`
        }
        gl_FragColor = vec4(applyWorldFog(col, vWPos), alpha);
      }`,
  });
}

/** 방사형 글로우 스프라이트용 재질 (additive) */
let _glowTex;
export function glowTexture() {
  if (_glowTex) return _glowTex;
  const n = 64,
    d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const r = Math.hypot(x - 31.5, y - 31.5) / 31.5,
        a = Math.max(0, 1 - r) ** 2.2 * 255,
        i = (y * n + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = 255;
      d[i + 3] = a;
    }
  _glowTex = new THREE.DataTexture(d, n, n);
  _glowTex.magFilter = _glowTex.minFilter = THREE.LinearFilter;
  _glowTex.needsUpdate = true;
  return _glowTex;
}
export function glowSprite(color, size = 2, opacity = 0.6) {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture(),
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    }),
  );
  s.scale.setScalar(size);
  // 다 꺼진 빛무리(opacity 0)는 드로우콜을 쓰지 않는다
  let want = true;
  Object.defineProperty(s, 'visible', {
    configurable: true,
    enumerable: true,
    get: () => want && s.material.opacity > 0.01,
    set: (v) => (want = v),
  });
  return s;
}

/** 처음 쓰일 때 화면이 멈칫하지 않도록, 아직 씬에 없는 공용 재질까지 미리 컴파일하기 위한 작은 물체들 */
let _warm;
export function warmMeshes() {
  if (_warm) return _warm;
  const geo = new THREE.TetrahedronGeometry(0.01);
  const n = geo.attributes.position.count;
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  geo.setAttribute('aSway', new THREE.BufferAttribute(new Float32Array(n), 1));
  const list = [];
  for (const key of ['std', 'foliage', 'glow', 'softglow', 'ice', 'glass', 'ghost', 'cloud']) {
    const m = new THREE.Mesh(geo, getMat(key));
    m.castShadow = m.receiveShadow = key === 'std' || key === 'foliage';
    list.push(m);
  }
  for (const key of ['std', 'foliage', 'grass', 'glow', 'softglow', 'ice', 'coin']) {
    const m = new THREE.InstancedMesh(geo, getMat(key), 1);
    m.setMatrixAt(0, new THREE.Matrix4());
    m.receiveShadow = true;
    list.push(m);
  }
  list.push(new THREE.Mesh(geo, makeFlame()), glowSprite(0xffffff, 0.01, 0.01));
  for (const m of list) m.position.y = -500;
  return (_warm = list);
}
