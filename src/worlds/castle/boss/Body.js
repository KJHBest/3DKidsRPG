// 먹구름 대왕의 몸과 얼굴
import * as THREE from 'three';
import * as LP from '../../../gfx/lowpoly.js';
import { patch } from '../../../gfx/materials.js';
import { mesh } from '../../../world/entities.js';
import { C } from '../parts.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
export const BODY_R = 2.1;

export class CloudBody {
  _buildBody() {
    const base = 0x7466d2, // 남색 바닥 위에서도 또렷하게 보이는 밝은 먹구름빛
      light = 0xe9dcff,
      B = this.body;
    this.skin = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { rim: 1.6 });
    const M = (g, cast = true) => {
      const m = mesh(g, this.skin, cast);
      m.receiveShadow = true;
      B.add(m);
      return m;
    };
    const blob = LP.roughen(new THREE.IcosahedronGeometry(BODY_R, 4), 0.045, 3).scale(1.06, 0.86, 1),
      p = blob.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, Math.max(-1.35, p.getY(i)));
    const parts = [LP.paint(blob.translate(0, 1.35, 0), base, { top: light, topMix: 0.85, jitter: 0.04 })];
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * TAU + 0.28,
        r = 0.62 + ((i * 7) % 5) * 0.08,
        front = Math.sin(a) > 0.75;
      parts.push(
        LP.paint(LP.roughen(new THREE.IcosahedronGeometry(front ? r * 0.75 : r, 1), 0.05, i), base, {
          top: light,
          topMix: 0.6,
          seed: i,
        }).translate(Math.cos(a) * 1.95, front ? 0.28 : 0.42, Math.sin(a) * 1.8),
      );
    } // 구름 치마
    for (const [x, y, z, r] of [
      [-1.55, 2.25, -0.35, 0.62],
      [1.55, 2.25, -0.35, 0.62],
      [-0.95, 2.8, -0.55, 0.66],
      [0.95, 2.8, -0.55, 0.66],
      [0, 2.7, -1.05, 0.8],
    ])
      parts.push(
        LP.paint(LP.roughen(new THREE.IcosahedronGeometry(r, 1), 0.05, r * 9), 0x8a7ce0, {
          top: 0xf6ecff,
          seed: 5,
        }).translate(x, y, z),
      ); // 뭉게 머리
    M(LP.merge(parts));
    const cheeks = LP.merge(
      [-1, 1].map((s) => LP.place(LP.ico(0.3, 1, 0xff9ab8), { x: s * 1.18, y: 1.32, z: 1.62, sz: 0.3, ry: s * 0.6 })),
    );
    B.add(mesh(cheeks, 'std', false));
    // 눈
    const white = LP.merge(
      [-1, 1].map((s) =>
        LP.place(LP.ico(0.47, 2, 0xffffff, { jitter: 0.01 }), {
          x: s * 0.66,
          y: 1.95,
          z: 1.72,
          sz: 0.42,
          ry: s * 0.32,
        }),
      ),
    );
    this.eyes = new THREE.Group();
    this.eyes.add(mesh(white, 'std', false));
    B.add(this.eyes);
    this.pupils = [-1, 1].map((s) => {
      const m = mesh(
        LP.merge([
          LP.place(LP.ico(0.25, 1, 0x241c4a, { jitter: 0 }), { sz: 0.35 }),
          LP.place(LP.ico(0.085, 0, 0xffffff), { x: 0.07, y: 0.1, z: 0.08 }),
        ]),
        'softglow',
        false,
      );
      m.userData.h = V(s * 0.62, 1.93, 1.94);
      m.position.copy(m.userData.h);
      this.eyes.add(m);
      return m;
    });
    const lid = (g, y = 1.92) => {
      const m = mesh(
        LP.merge([-1, 1].map((s) => LP.place(g.clone(), { x: s * 0.66, y, z: 1.95, ry: s * 0.28 }))),
        new THREE.MeshBasicMaterial({ color: 0x241c4a }),
        false,
      );
      m.visible = false;
      B.add(m);
      return m;
    };
    this.happyEyes = lid(LP.paint(new THREE.TorusGeometry(0.27, 0.065, 4, 8, Math.PI), 0), 1.84);
    this.sleepEyes = lid(LP.box(0.6, 0.09, 0.08, 0));
    this.dizzyEyes = lid(
      LP.merge(
        [0.8, -0.8].map((a) => LP.place(LP.box(0.62, 0.11, 0.08, 0).translate(0, -0.055, 0), { rz: a, z: 0.05 })),
      ),
    );
    // 눈썹
    this.brows = [-1, 1].map((s) => {
      const m = mesh(LP.bevelBox(0.92, 0.24, 0.26, 0.07, 0x38316e).translate(0, -0.12, 0), 'std', false);
      m.position.set(s * 0.68, 2.52, 1.75);
      m.rotation.order = 'YXZ';
      m.rotation.y = s * 0.3;
      m.userData.s = s;
      B.add(m);
      return m;
    });
    // 입 모양 4종
    const dark = 0x3a1f4a,
      mouth = (g) => {
        const m = mesh(g, 'std', false);
        m.position.set(0, 1.27, 2.07);
        m.visible = false;
        B.add(m);
        return m;
      },
      arc = (r, up, t = 0.09) => LP.paint(new THREE.TorusGeometry(r, t, 5, 9, Math.PI), dark).rotateZ(up ? Math.PI : 0);
    this.mouths = {
      frown: mouth(
        LP.merge([
          arc(0.44, false).translate(0, -0.2, 0),
          LP.place(LP.cone(0.12, 0.27, 4, 0xffffff), { x: 0.24, y: 0.14, rx: Math.PI, z: 0.06 }),
          LP.place(LP.cone(0.12, 0.27, 4, 0xffffff), { x: -0.24, y: 0.14, rx: Math.PI, z: 0.06 }),
        ]),
      ),
      shout: mouth(
        LP.merge([
          LP.place(LP.ico(0.44, 1, dark), { sz: 0.3, sy: 0.85 }),
          LP.place(LP.ico(0.24, 1, 0xff7a9a), { y: -0.18, z: 0.09, sz: 0.3, sy: 0.6 }),
          LP.box(0.4, 0.11, 0.1, 0xffffff).translate(0, 0.2, 0.08),
        ]),
      ),
      wobble: mouth(
        LP.merge(
          [-2, -1, 0, 1, 2].map((i) =>
            LP.place(LP.box(0.24, 0.09, 0.1, dark), { x: i * 0.17, y: i % 2 ? 0.07 : -0.03, rz: i % 2 ? 0.5 : -0.5 }),
          ),
        ),
      ),
      smile: mouth(LP.merge([arc(0.34, true).translate(0, 0.12, 0)])),
    };
    // 삐뚤어진 왕관
    const cr = [LP.cyl(0.98, 0.88, 0.42, 10, C.gold, { jitter: 0.06 })];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + Math.PI / 2;
      cr.push(
        LP.place(LP.cone(0.3, 0.72, 4, C.gold, { top: C.goldLt }), {
          x: Math.cos(a) * 0.78,
          z: Math.sin(a) * 0.78,
          y: 0.36,
        }),
        LP.ico(0.13, 1, C.goldLt).translate(Math.cos(a) * 0.78, 1.14, Math.sin(a) * 0.78),
        LP.place(LP.ico(0.15, 0, i % 2 ? 0x6fd0ff : 0xff5c86), {
          x: Math.cos(a) * 0.95,
          z: Math.sin(a) * 0.95,
          y: 0.2,
        }),
      );
    }
    this.crown = mesh(LP.merge(cr));
    this.crown.position.set(0.12, 3.05, -0.1);
    this.crown.rotation.set(-0.08, 0, -0.16);
    B.add(this.crown);
    // 친구가 되면 머리에 꽂아 줄 장미
    this.flower = mesh(
      LP.merge([
        LP.ico(0.34, 0, C.rose),
        ...[0, 1, 2, 3, 4].map((i) =>
          LP.place(LP.ico(0.32, 0, C.roseLt), {
            x: Math.cos(i * 1.257) * 0.36,
            y: Math.sin(i * 1.257) * 0.36,
            sz: 0.4,
          }),
        ),
      ]),
    );
    this.flower.position.set(-1.2, 2.75, 0.9);
    this.flower.visible = false;
    B.add(this.flower);
  }
  _face(kind) {
    this.mood = kind;
    const eyes = { sleep: 'sleepEyes', dizzy: 'dizzyEyes', happy: 'happyEyes', hurt: 'dizzyEyes' }[kind];
    this.eyes.visible = !eyes;
    for (const k of ['sleepEyes', 'dizzyEyes', 'happyEyes']) this[k].visible = k === eyes;
    const m = {
      sleep: 'wobble',
      grumpy: 'frown',
      attack: 'shout',
      dizzy: 'wobble',
      hurt: 'shout',
      sad: 'frown',
      happy: 'smile',
    }[kind];
    for (const k in this.mouths) this.mouths[k].visible = k === m;
    this.browTo = { sleep: 0, grumpy: 0.42, attack: 0.62, dizzy: -0.3, hurt: -0.45, sad: -0.5, happy: -0.12 }[kind];
  }
}
