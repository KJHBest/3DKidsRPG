// 먹구름 대왕의 갑옷 조각과 공격 효과
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { glowSprite } from '../../../gfx/materials.js';
import { mesh } from '../../../world/entities.js';
import { CloudBody } from './Body.js';

const TAU = Math.PI * 2;

export class CloudFx extends CloudBody {
  /** 갑옷 조각은 페이즈마다 3덩이. 맞을 때마다 한 덩이씩 떨어진다 */
  _buildArmor() {
    const R = LP.rng(12),
      sector = (k, n, fn) => {
        const a = [];
        for (let i = 0; i < n; i++) a.push(fn((k * TAU) / 3 + (i / (n - 1) - 0.5) * 1.75 + Math.PI * 1.5, i));
        return LP.merge(a);
      };
    const low = (a) => (Math.sin(a) > 0.72 ? 0.55 : 1); // 얼굴 앞 조각은 낮게
    const ice = [0, 1, 2].map((k) =>
      mesh(
        LP.merge([
          sector(k, 6, (a, i) =>
            LP.place(
              LP.merge([
                LP.cyl(0.34, 0.42, 0.9 + (i % 2) * 0.5, 6, 0x8fdcff, { top: 0xe8fbff }),
                LP.cone(0.34, 0.6, 6, 0xffffff).translate(0, 0.9 + (i % 2) * 0.5, 0),
              ]),
              { x: Math.cos(a) * 2.05, z: Math.sin(a) * 1.95, y: 0.1, ry: Math.PI / 2 - a, rx: 0.32, s: low(a) },
            ),
          ),
          sector(k, 3, (a) =>
            LP.place(LP.cone(0.36, 1.15, 5, 0xc9f3ff), {
              x: Math.cos(a) * 1.55,
              z: Math.sin(a) * 1.5 - 0.2,
              y: 2.25,
              ry: Math.PI / 2 - a,
              rx: 0.6,
            }),
          ),
        ]),
        'ice',
      ),
    );
    const flame = (s) =>
      LP.merge(
        [
          [0xff5a1e, 1, 0],
          [0xffb03a, 0.62, 0.16],
          [0xffeb9a, 0.34, 0.3],
        ].map(([c, k, z]) =>
          LP.paint(LP.roughen(new THREE.ConeGeometry(0.42 * k * s, 1.5 * k * s, 6, 2), 0.05), c).translate(
            0,
            0.7 * k * s,
            z * s,
          ),
        ),
      );
    const fire = [0, 1, 2].map((k) =>
      mesh(
        LP.merge([
          sector(k, 6, (a, i) =>
            LP.place(flame(0.9 + (i % 2) * 0.35), {
              x: Math.cos(a) * 2.2,
              z: Math.sin(a) * 2.05,
              y: 0.1,
              ry: Math.PI / 2 - a,
              rx: 0.25,
              s: low(a),
            }),
          ),
          sector(k, 3, (a) =>
            LP.place(flame(0.95), {
              x: Math.cos(a) * 1.45,
              z: Math.sin(a) * 1.45 - 0.25,
              y: 2.35,
              ry: Math.PI / 2 - a,
              rx: 0.5,
            }),
          ),
        ]),
        'softglow',
        false,
      ),
    );
    const drop = (r, c, l) =>
      LP.merge([LP.ico(r, 1, c, { top: l }), LP.cone(r * 0.72, r * 1.3, 7, l).translate(0, r * 0.62, 0)]);
    const back = (a) => {
      const d = Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2));
      return Math.abs(d) < 1.05 ? Math.PI / 2 + (d < 0 ? -1 : 1) * (1.05 + Math.abs(d) * 0.3) : a;
    }; // 얼굴 앞 부채꼴은 비운다
    const wet = [0, 1, 2].map((k) =>
      mesh(
        LP.merge([
          sector(k, 4, (a0, i, a = back(a0)) =>
            LP.place(i % 2 ? drop(0.36, 0xff6a2e, 0xffd070) : drop(0.44, 0x3f9dff, 0xbdeaff), {
              x: Math.cos(a) * 3.05,
              z: Math.sin(a) * 3,
              y: 1 + (i % 3) * 0.75,
              rz: R.range(-0.3, 0.3),
            }),
          ),
          sector(k, 5, (a0, i, a = back(a0)) =>
            LP.place(LP.ico(0.6, 1, i % 2 ? 0x4aa8ff : 0x7fd0ff), {
              x: Math.cos(a) * 2.4,
              z: Math.sin(a) * 2.25,
              y: 0.36,
              sy: 0.7,
            }),
          ),
        ]),
        'softglow',
        false,
      ),
    );
    this.armorSets = [ice, fire, wet];
    this.armorG = new THREE.Group();
    this.body.add(this.armorG);
    for (const set of this.armorSets)
      for (const m of set) {
        m.visible = false;
        m.userData.k = 1;
        this.armorG.add(m);
      }
  }
  /** 충격파, 굴러가는 방울, 착지 예고 원, 정답 코인 빛기둥, 어지럼 별 */
  _buildFx() {
    const L = this.level,
      add = (m, v = false) => {
        m.visible = v;
        L.scene.add(m);
        return m;
      };
    this.waveMesh = new THREE.InstancedMesh(
      LP.merge([LP.ico(0.5, 1, 0xffffff, { jitter: 0.1 })]),
      new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x7088c0, emissiveIntensity: 0.35 }),
      72,
    );
    this.waveMesh.frustumCulled = false;
    this.waveMesh.count = 0;
    L.scene.add(this.waveMesh);
    this.ballMeshes = [0, 1, 2].map((ph) =>
      [0, 1, 2].map(() => {
        const c = [
            [0xa8e8ff, 0xffffff],
            [0xff6a2e, 0xffd070],
            [0x3f9dff, 0xc8f0ff],
          ][ph],
          g = LP.merge([
            LP.ico(0.72, 1, c[0], { top: c[1], jitter: 0.08 }),
            ...[-1, 1].map((s) => LP.ico(0.11, 1, 0x241c4a).translate(s * 0.25, 0.14, 0.64)),
            LP.box(0.24, 0.06, 0.08, 0x241c4a).translate(0, -0.12, 0.68),
          ]);
        return add(mesh(g, ph ? 'softglow' : 'std'));
      }),
    );
    this.mark = add(
      new THREE.Mesh(
        new THREE.RingGeometry(0.82, 1, 32).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0xff6a8a, transparent: true, opacity: 0.8, depthWrite: false }),
      ),
    );
    this.markIn = new THREE.Mesh(
      new THREE.CircleGeometry(0.82, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xff6a8a, transparent: true, opacity: 0.25, depthWrite: false }),
    );
    this.mark.add(this.markIn);
    this.mark.position.y = this.center.y + 0.07;
    this.beam = add(
      new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 1.3, 14, 14, 1, true).translate(0, 7, 0),
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          uniforms: { c: { value: new THREE.Color(0xffffff) }, t: { value: 0 } },
          vertexShader:
            'varying float y; varying float a; void main(){ y=uv.y; a=uv.x; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
          fragmentShader:
            'varying float y,a; uniform vec3 c; uniform float t; void main(){ float s=.6+.4*sin(a*50.+t*3.); gl_FragColor=vec4(c*s*pow(1.-y,1.6)*.75,1.); }',
        }),
      ),
    );
    this.stars = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const m = mesh(LP.ico(0.24, 0, 0xffe14a), 'glow', false);
      m.position.set(Math.cos((i * TAU) / 4) * 1.6, 0, Math.sin((i * TAU) / 4) * 1.6);
      this.stars.add(m);
    }
    this.stars.position.y = 4.5;
    this.stars.visible = false;
    this.body.add(this.stars);
    this.zzz = glowSprite(0xffe27a, 3, 0);
    this.zzz.position.y = 3;
    this.body.add(this.zzz);
    // 싸움 중에만 닫히는 구름 울타리
    const w = this.o.gate,
      puffs = [];
    for (let i = 0; i < 9; i++)
      puffs.push(
        LP.paint(LP.roughen(new THREE.IcosahedronGeometry(0.5 + (i % 3) * 0.1, 1), 0.05, i), 0x6f72ac, {
          top: 0xc4c6ea,
        }).translate((i / 8 - 0.5) * w.w, 0.25 + (i % 2) * 0.35, 0),
      );
    this.fence = add(mesh(LP.merge(puffs)));
    this.fence.position.set(w.x, w.y, w.z);
    const a = new THREE.Object3D();
    a.position.copy(this.fence.position);
    this.fenceCol = L.physics.addDynamic(new THREE.BoxGeometry(w.w + 2, 14, 0.8).translate(0, 7, 0), a, {
      entity: this,
      ghost: true,
    });
    this.fenceCol.enabled = false;
  }
}
