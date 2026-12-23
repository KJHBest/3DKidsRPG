// 하늘 돔(그라데이션+태양+별+오로라) + 로우폴리 구름
import * as THREE from 'three';
import { U, getMat } from './materials.js';
import { cloud, rng, place } from './lowpoly.js';

export class Sky {
  constructor(theme) {
    const s = theme.sky;
    this.group = new THREE.Group();
    this.uniforms = {
      uTime: U.uTime,
      uSunDir: U.uSunDir,
      uSunColor: U.uSunColor,
      uTop: { value: new THREE.Color(s.top) },
      uMid: { value: new THREE.Color(s.mid) },
      uBot: { value: new THREE.Color(s.bottom) },
      uStars: { value: s.stars ?? 0 },
      uAurora: { value: s.aurora ?? 0 },
      uSunSize: { value: s.sunSize ?? 1 },
      uAur1: { value: new THREE.Color(s.aurora1 ?? 0x4dffc3) },
      uAur2: { value: new THREE.Color(s.aurora2 ?? 0xa06bff) },
    };
    const dome = new THREE.Mesh(
      new THREE.IcosahedronGeometry(400, 5),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        depthTest: false,
        uniforms: this.uniforms,
        vertexShader:
          'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position,1.); gl_Position = p; }',
        fragmentShader: /* glsl */ `
        varying vec3 vD; uniform float uTime, uStars, uAurora, uSunSize; uniform vec3 uTop, uMid, uBot, uSunDir, uSunColor, uAur1, uAur2;
        float h(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
        float h1(float p){ return fract(sin(p*91.7)*4375.5); }
        float n1(float x){ float i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(h1(i),h1(i+1.),f); }
        void main(){
          vec3 d = normalize(vD); float y = d.y;
          vec3 c = mix(uBot, uMid, smoothstep(-.06, .28, y)); c = mix(c, uTop, smoothstep(.2, .85, y));
          float sd = max(dot(d, uSunDir), 0.);
          c += uSunColor * (pow(sd, 8.) * .18 + pow(sd, 60.) * .35);
          c = mix(c, uSunColor * 2.4, smoothstep(.9985 - .0016*uSunSize, .9988 - .0012*uSunSize, sd) * step(.01, uSunSize));
          if (uStars > 0.) { vec3 g = floor(d * 110.); float r = h(g); vec3 q = fract(d*110.)-.5;
            float st = step(.992, r) * smoothstep(.42, .05, length(q)); st *= .55 + .45*sin(uTime*2. + r*600.);
            c += st * uStars * 1.8 * smoothstep(-.02,.25,y); }
          if (uAurora > 0. && y > 0.02) { vec2 p = d.xz / (y + .22); float a = 0.;
            for (int i=0;i<3;i++){ float fi=float(i); float x = p.x*(1.1+fi*.35)+fi*3.1; float ln = p.y*.9 - 1.1 + fi*.75 + (n1(x*1.3+uTime*.12+fi*9.)-.5)*1.5;
              float band = exp(-abs(ln)*(ln>0.?2.2:9.)); a += band*(.5+.5*n1(x*9.+uTime*.6)); }
            c += mix(uAur1, uAur2, clamp(y*1.8,0.,1.)) * a * uAurora * smoothstep(.02,.18,y) * .75; }
          gl_FragColor = vec4(c, 1.);
        }`,
      }),
    );
    dome.renderOrder = -10;
    dome.frustumCulled = false;
    this.group.add(dome);
    // 구름
    this.clouds = [];
    const cl = theme.clouds ?? { count: 14 };
    const R = rng(cl.seed ?? 5);
    for (let i = 0; i < (cl.count ?? 14); i++) {
      const a = R() * 6.28,
        r = R.range(cl.rMin ?? 90, cl.rMax ?? 210),
        sc = R.range(3, 8) * (cl.size ?? 1);
      const m = new THREE.Mesh(
        cloud({ s: sc, seed: i + 1, color: cl.color ?? 0xffffff, bottom: cl.bottom ?? 0xd6e6ff }),
        getMat('cloud'),
      );
      m.position.set(Math.cos(a) * r, R.range(cl.yMin ?? 38, cl.yMax ?? 80), Math.sin(a) * r);
      m.rotation.y = R() * 6.28;
      m.userData.speed = R.range(0.3, 1);
      this.clouds.push(m);
      this.group.add(m);
    }
  }
  update(dt, camPos) {
    this.group.position.x = camPos.x * 0.85;
    this.group.position.z = camPos.z * 0.85; // 약한 시차
    for (const c of this.clouds) {
      c.position.x += dt * c.userData.speed;
      if (c.position.x > 220) c.position.x = -220;
    }
  }
  dispose() {
    this.group.traverse((o) => {
      o.geometry?.dispose();
      if (o.material?.isShaderMaterial) o.material.dispose();
    });
  }
}
